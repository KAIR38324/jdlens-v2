import { ApiError } from "./errors.js";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { Agent, fetch as undiciFetch } from "undici";

export type ProviderRequest = Readonly<{
  provider: { providerId: string; model: string; baseUrl?: string; parameters?: Record<string, unknown> };
  apiKey: string;
  messages: ReadonlyArray<{ role: "system" | "user"; content: string }>;
  signal: AbortSignal;
}>;

export type ProviderResult = Readonly<{ value: unknown; usage?: { inputTokens: number; outputTokens: number; totalTokens: number } }>;

export interface Provider {
  generateJson(request: ProviderRequest): Promise<ProviderResult>;
}

export type OpenAiCompatibleProviderOptions = Readonly<{ allowDevelopmentLoopbackHttp?: boolean }>;

const defaultBaseUrls: Readonly<Record<string, string>> = {
  kimi: "https://api.moonshot.cn/v1",
  deepseek: "https://api.deepseek.com/v1",
  qwen: "https://dashscope.aliyuncs.com/compatible-mode/v1",
  glm: "https://open.bigmodel.cn/api/paas/v4",
};

function isBlockedAddress(address: string): boolean {
  if (isIP(address) === 4) {
    const octets = address.split(".").map(Number);
    const [first, second] = octets;
    return first === 0 || first === 10 || first === 127 || first! >= 224
      || (first === 100 && second! >= 64 && second! <= 127)
      || (first === 169 && second === 254)
      || (first === 172 && second! >= 16 && second! <= 31)
      || (first === 192 && (second === 0 || second === 168))
      || (first === 198 && (second === 18 || second === 19 || second === 51))
      || (first === 203 && second === 0);
  }
  const normalized = address.toLowerCase();
  return normalized === "::" || normalized === "::1" || normalized.startsWith("fc") || normalized.startsWith("fd")
    || normalized.startsWith("fe8") || normalized.startsWith("fe9") || normalized.startsWith("fea") || normalized.startsWith("feb")
    || normalized.startsWith("ff") || normalized.startsWith("2001:db8")
    || (normalized.startsWith("::ffff:") && isBlockedAddress(normalized.slice(7)));
}

async function safeBaseUrl(provider: ProviderRequest["provider"], allowDevelopmentLoopbackHttp: boolean): Promise<{ url: URL; address: string; family: 4 | 6 }> {
  const raw = provider.baseUrl ?? defaultBaseUrls[provider.providerId];
  if (!raw) throw new ApiError("PROVIDER_UNAVAILABLE");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ApiError("SECURITY_ENDPOINT_BLOCKED");
  }
  const developmentLoopback = allowDevelopmentLoopbackHttp && url.protocol === "http:" && (url.hostname === "127.0.0.1" || url.hostname === "::1" || url.hostname === "localhost");
  if ((!developmentLoopback && url.protocol !== "https:") || url.username || url.password || url.hash) {
    throw new ApiError("SECURITY_ENDPOINT_BLOCKED");
  }
  try {
    const resolved = isIP(url.hostname)
      ? [{ address: url.hostname, family: isIP(url.hostname) as 4 | 6 }]
      : await lookup(url.hostname, { all: true, verbatim: true });
    if (resolved.length === 0 || resolved.some((entry) => isBlockedAddress(entry.address) && !developmentLoopback)) throw new ApiError("SECURITY_ENDPOINT_BLOCKED");
    const first = resolved[0]!;
    return { url, address: first.address, family: first.family as 4 | 6 };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("NETWORK_DNS_FAILED");
  }
}

const allowedParameters = new Set(["temperature", "top_p", "max_tokens", "max_completion_tokens", "presence_penalty", "frequency_penalty", "seed"]);
const reservedParameters = new Set(["model", "messages", "response_format", "stream", "tools", "tool_choice"]);

function safeParameters(parameters: ProviderRequest["provider"]["parameters"]): Record<string, unknown> {
  if (!parameters) return {};
  const output: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(parameters)) {
    if (reservedParameters.has(name) || !allowedParameters.has(name)) {
      throw new ApiError("VALIDATION_SCHEMA", [{ path: `/provider/parameters/${name}`, reason: reservedParameters.has(name) ? "reserved" : "unsupported", stage: "ingress" }]);
    }
    output[name] = value;
  }
  return output;
}

function classifyProviderStatus(status: number): ApiError {
  if (status === 401) return new ApiError("AI_KEY_INVALID");
  if (status === 402) return new ApiError("PROVIDER_BALANCE_INSUFFICIENT");
  if (status === 403) return new ApiError("AI_KEY_PERMISSION_DENIED");
  if (status === 404) return new ApiError("PROVIDER_MODEL_NOT_FOUND");
  if (status === 429) return new ApiError("RATE_LIMITED");
  if (status >= 500 && status <= 599) return new ApiError("PROVIDER_UNAVAILABLE");
  return new ApiError("PROVIDER_UNAVAILABLE");
}

export class OpenAiCompatibleProvider implements Provider {
  constructor(private readonly options: OpenAiCompatibleProviderOptions = {}) {}

  async generateJson(request: ProviderRequest): Promise<ProviderResult> {
    const base = await safeBaseUrl(request.provider, this.options.allowDevelopmentLoopbackHttp ?? false);
    const endpoint = new URL("chat/completions", `${base.url.href.replace(/\/$/, "")}/`);
    const parameters = safeParameters(request.provider.parameters);
    const dispatcher = new Agent({
      connect: {
        lookup(hostname, _options, callback) {
          if (hostname !== base.url.hostname) {
            callback(new Error("Unexpected upstream hostname"), "", 4);
            return;
          }
          callback(null, base.address, base.family);
        },
      },
    });
    let response: Awaited<ReturnType<typeof undiciFetch>> | undefined;
    try {
      response = await undiciFetch(endpoint, {
        method: "POST",
        headers: { authorization: `Bearer ${request.apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({ ...parameters, model: request.provider.model, messages: request.messages, response_format: { type: "json_object" }, stream: false }),
        signal: request.signal,
        dispatcher,
        redirect: "error",
      });
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        throw classifyProviderStatus(response.status);
      }
      const payload = (await response.json()) as { choices?: Array<{ message?: { content?: string } }>; usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number } };
      const text = payload.choices?.[0]?.message?.content;
      if (typeof text !== "string") throw new ApiError("PROVIDER_RESPONSE_INVALID");
      const usage = payload.usage
        ? { inputTokens: payload.usage.prompt_tokens ?? 0, outputTokens: payload.usage.completion_tokens ?? 0, totalTokens: payload.usage.total_tokens ?? 0 }
        : undefined;
      return usage
        ? { value: JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")), usage }
        : { value: JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, "")) };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (request.signal.aborted) throw new ApiError("TIMEOUT");
      if (error instanceof SyntaxError) throw new ApiError("PROVIDER_RESPONSE_INVALID");
      throw new ApiError("NETWORK_CONNECTION_FAILED");
    } finally {
      if (response && !response.bodyUsed) await response.body?.cancel().catch(() => undefined);
      await dispatcher.close();
    }
  }
}
