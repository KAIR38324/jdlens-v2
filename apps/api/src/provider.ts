import { Agent, fetch as undiciFetch } from "undici";
import { ApiError } from "./errors.js";
import { resolveUrlTarget, type LookupAll } from "./net-safety.js";

export type ProviderInvocation = Readonly<{
  providerId: string;
  model: string;
  baseUrl?: string;
  parameters?: Record<string, unknown>;
}>;

export type ProviderRequest = Readonly<{
  provider: ProviderInvocation;
  apiKey: string;
  messages: ReadonlyArray<{ role: "system" | "user"; content: string }>;
  signal: AbortSignal;
  /** JSON-only complete-result operations cannot accept a token-limit stop. */
  rejectIncomplete?: boolean;
  /** Internal preference for bounded extraction; never part of the public invocation. */
  disableThinking?: true;
}>;

export type ProviderUsage = Readonly<{ inputTokens: number; outputTokens: number; totalTokens: number }>;
export type ProviderResult = Readonly<{ value: unknown; usage?: ProviderUsage }>;
export type ProviderStreamEvent = Readonly<{ type: "token"; text: string } | { type: "completed"; result: ProviderResult }>;
export type ProviderCapabilities = Readonly<{ nativeJson: boolean; streaming: boolean; longContext: boolean }>;
export type ConnectionProbe = Readonly<{ requireJson: boolean; requireStreaming: boolean }>;
export type ConnectionProbeResult = Readonly<{
  latencyMs: number;
  capabilities: ReadonlyArray<"json" | "streaming" | "long-context" | "unknown">;
  diagnosticWarnings: unknown[];
  usage?: ProviderUsage;
}>;

export interface Provider {
  testConnection?(request: ProviderRequest, probe: ConnectionProbe): Promise<ConnectionProbeResult>;
  generateJson(request: ProviderRequest): Promise<ProviderResult>;
  streamJson?(request: ProviderRequest): AsyncIterable<ProviderStreamEvent>;
  classifyError?(status: number): ApiError;
  capabilities?(providerId: string): ProviderCapabilities;
  cancel?(controller: AbortController): void;
}

type ProviderMetadata = Readonly<{ baseUrl: string; nativeJson: boolean; streaming: boolean; longContext: boolean }>;

export const providerMetadata: Readonly<Record<string, ProviderMetadata>> = Object.freeze({
  kimi: Object.freeze({ baseUrl: "https://api.moonshot.cn/v1", nativeJson: true, streaming: true, longContext: true }),
  deepseek: Object.freeze({ baseUrl: "https://api.deepseek.com", nativeJson: true, streaming: true, longContext: true }),
  qwen: Object.freeze({ baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1", nativeJson: true, streaming: true, longContext: true }),
  glm: Object.freeze({ baseUrl: "https://open.bigmodel.cn/api/paas/v4", nativeJson: true, streaming: true, longContext: true }),
  custom: Object.freeze({ baseUrl: "", nativeJson: false, streaming: true, longContext: false }),
});

export type OpenAiCompatibleProviderOptions = Readonly<{
  allowDevelopmentLoopbackHttp?: boolean;
  lookupAll?: LookupAll;
}>;

const allowedParameters = new Set(["temperature", "top_p", "max_tokens", "max_completion_tokens", "presence_penalty", "frequency_penalty", "seed"]);
const reservedParameters = new Set(["model", "messages", "response_format", "stream", "tools", "tool_choice"]);

function safeParameters(parameters: ProviderInvocation["parameters"]): Record<string, unknown> {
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


/** Flash defaults to thinking; literal extraction uses the bounded non-thinking mode.
 * Apply only to the known official adapter, never arbitrary compatible endpoints.
 */
function extractionMode(request: ProviderRequest, endpoint: URL): Record<string, unknown> {
  return request.disableThinking === true && request.provider.providerId === "deepseek" &&
    request.provider.model === "deepseek-flash" && endpoint.origin === "https://api.deepseek.com"
    ? { thinking: { type: "disabled" } } : {};
}

export function classifyProviderStatus(status: number): ApiError {
  if (status === 401) return new ApiError("AI_KEY_INVALID");
  if (status === 402) return new ApiError("PROVIDER_BALANCE_INSUFFICIENT");
  if (status === 403) return new ApiError("AI_KEY_PERMISSION_DENIED");
  if (status === 404) return new ApiError("PROVIDER_MODEL_NOT_FOUND");
  if (status === 429) return new ApiError("RATE_LIMITED");
  if (status === 400 || status === 409 || status === 422) return new ApiError("PROVIDER_CONTENT_POLICY");
  if (status >= 500 && status <= 599) return new ApiError("PROVIDER_UNAVAILABLE");
  return new ApiError("PROVIDER_UNAVAILABLE");
}

export function parseProviderJsonText(text: string): unknown {
  const trimmed = text.trim();
  const fenced = /^```(?:json)?\s*([\s\S]*?)\s*```$/iu.exec(trimmed);
  return JSON.parse(fenced?.[1] ?? trimmed);
}

function usageFrom(payload: unknown): ProviderUsage | undefined {
  const usage = typeof payload === "object" && payload !== null ? (payload as { usage?: Record<string, unknown> }).usage : undefined;
  if (!usage) return undefined;
  return {
    inputTokens: typeof usage.prompt_tokens === "number" ? usage.prompt_tokens : 0,
    outputTokens: typeof usage.completion_tokens === "number" ? usage.completion_tokens : 0,
    totalTokens: typeof usage.total_tokens === "number" ? usage.total_tokens : 0,
  };
}

function contentFrom(payload: unknown): string | undefined {
  const choices = typeof payload === "object" && payload !== null ? (payload as { choices?: Array<{ message?: { content?: unknown } }> }).choices : undefined;
  const content = choices?.[0]?.message?.content;
  return typeof content === "string" ? content : undefined;
}

export class OpenAiCompatibleProvider implements Provider {
  constructor(private readonly options: OpenAiCompatibleProviderOptions = {}) {}

  capabilities(providerId: string): ProviderCapabilities {
    const metadata = providerMetadata[providerId] ?? providerMetadata.custom!;
    return { nativeJson: metadata.nativeJson, streaming: metadata.streaming, longContext: metadata.longContext };
  }

  classifyError(status: number): ApiError {
    return classifyProviderStatus(status);
  }

  cancel(controller: AbortController): void {
    controller.abort();
  }

  private async endpoint(request: ProviderRequest): Promise<{ endpoint: URL; dispatcher: Agent }> {
    const metadata = providerMetadata[request.provider.providerId];
    const rawBase = request.provider.baseUrl ?? metadata?.baseUrl;
    if (!rawBase) throw new ApiError(request.provider.providerId === "custom" ? "SECURITY_ENDPOINT_BLOCKED" : "PROVIDER_UNAVAILABLE");
    const target = await resolveUrlTarget(rawBase, {
      purpose: "provider",
      requireHttps: true,
      allowDevelopmentLoopbackHttp: this.options.allowDevelopmentLoopbackHttp ?? false,
      allowIpLiteral: this.options.allowDevelopmentLoopbackHttp ?? false,
    }, this.options.lookupAll, request.signal);
    const endpoint = new URL("chat/completions", `${target.url.href.replace(/\/$/u, "")}/`);
    const dispatcher = new Agent({
      connect: {
        lookup(hostname, lookupOptions, callback) {
          if (hostname !== target.url.hostname) {
            callback(new Error("Unexpected upstream hostname"), "", 4);
            return;
          }
          if (lookupOptions.all) callback(null, [{ address: target.selected.address, family: target.selected.family }]);
          else callback(null, target.selected.address, target.selected.family);
        },
      },
    });
    return { endpoint, dispatcher };
  }

  async generateJson(request: ProviderRequest): Promise<ProviderResult> {
    const { endpoint, dispatcher } = await this.endpoint(request);
    const parameters = safeParameters(request.provider.parameters);
    const capability = this.capabilities(request.provider.providerId);
    let response: Awaited<ReturnType<typeof undiciFetch>> | undefined;
    try {
      response = await undiciFetch(endpoint, {
        method: "POST",
        headers: { authorization: `Bearer ${request.apiKey}`, "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ ...parameters, ...extractionMode(request, endpoint), model: request.provider.model, messages: request.messages, ...(capability.nativeJson ? { response_format: { type: "json_object" } } : {}), stream: false }),
        signal: request.signal,
        dispatcher,
        redirect: "manual",
      });
      if (response.status >= 300 && response.status <= 399) {
        await response.body?.cancel().catch(() => undefined);
        throw new ApiError("SECURITY_ENDPOINT_BLOCKED");
      }
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        throw this.classifyError(response.status);
      }
      const payload = await response.json();
      if (request.rejectIncomplete) {
        const choices = typeof payload === "object" && payload !== null ? (payload as { choices?: Array<{ finish_reason?: unknown }> }).choices : undefined;
        if (!Array.isArray(choices) || !choices.length || choices[0]?.finish_reason !== "stop") throw new ApiError("PROVIDER_RESPONSE_INVALID");
      }
      const text = contentFrom(payload);
      if (typeof text !== "string") throw new ApiError("PROVIDER_RESPONSE_INVALID");
      const usage = usageFrom(payload);
      const value = parseProviderJsonText(text);
      return usage ? { value, usage } : { value };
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

  async *streamJson(request: ProviderRequest): AsyncIterable<ProviderStreamEvent> {
    const { endpoint, dispatcher } = await this.endpoint(request);
    const parameters = safeParameters(request.provider.parameters);
    const capability = this.capabilities(request.provider.providerId);
    let response: Awaited<ReturnType<typeof undiciFetch>> | undefined;
    try {
      response = await undiciFetch(endpoint, {
        method: "POST",
        headers: { authorization: `Bearer ${request.apiKey}`, "content-type": "application/json", accept: "text/event-stream" },
        body: JSON.stringify({ ...parameters, ...extractionMode(request, endpoint), model: request.provider.model, messages: request.messages, ...(capability.nativeJson ? { response_format: { type: "json_object" } } : {}), stream: true }),
        signal: request.signal,
        dispatcher,
        redirect: "manual",
      });
      if (response.status >= 300 && response.status <= 399) {
        await response.body?.cancel().catch(() => undefined);
        throw new ApiError("SECURITY_ENDPOINT_BLOCKED");
      }
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        throw this.classifyError(response.status);
      }
      if (!response.body) throw new ApiError("NETWORK_UPSTREAM_RESET");
      const decoder = new TextDecoder();
      let pending = "";
      let completeText = "";
      for await (const chunk of response.body) {
        pending += decoder.decode(chunk, { stream: true });
        pending = pending.replace(/\r\n/gu, "\n");
        let boundary = pending.indexOf("\n\n");
        while (boundary >= 0) {
          const frame = pending.slice(0, boundary);
          pending = pending.slice(boundary + 2);
          for (const line of frame.split(/\r?\n/u)) {
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (!data || data === "[DONE]") continue;
            const payload = JSON.parse(data) as { choices?: Array<{ delta?: { content?: unknown } }> };
            const text = payload.choices?.[0]?.delta?.content;
            if (typeof text === "string" && text.length > 0) {
              completeText += text;
              yield { type: "token", text };
            }
          }
          boundary = pending.indexOf("\n\n");
        }
      }
      yield { type: "completed", result: { value: parseProviderJsonText(completeText) } };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (request.signal.aborted) throw new ApiError("TIMEOUT");
      if (error instanceof SyntaxError) throw new ApiError("PROVIDER_RESPONSE_INVALID");
      throw new ApiError("NETWORK_UPSTREAM_RESET");
    } finally {
      if (response && !response.bodyUsed) await response.body?.cancel().catch(() => undefined);
      await dispatcher.close();
    }
  }

  async testConnection(request: ProviderRequest, probe: ConnectionProbe): Promise<ConnectionProbeResult> {
    const started = performance.now();
    const result = await this.generateJson({
      ...request,
      messages: [
        { role: "system", content: "Return exactly one JSON object matching {\"ok\":true}. This is a synthetic connectivity probe and contains no user data." },
        { role: "user", content: "Synthetic probe: respond with {\"ok\":true}." },
      ],
    });
    const value = result.value as { ok?: unknown };
    if (value?.ok !== true) throw new ApiError("PROVIDER_RESPONSE_INVALID");
    const supported = this.capabilities(request.provider.providerId);
    if (probe.requireStreaming && supported.streaming) {
      let completed = false;
      for await (const event of this.streamJson({ ...request, messages: [{ role: "user", content: "Synthetic stream probe: return JSON {\"ok\":true}." }] })) {
        if (event.type === "completed") completed = true;
      }
      if (!completed) throw new ApiError("PROVIDER_RESPONSE_INVALID");
    }
    const capabilities: Array<"json" | "streaming" | "long-context"> = [];
    if (probe.requireJson || supported.nativeJson) capabilities.push("json");
    if (supported.streaming) capabilities.push("streaming");
    if (supported.longContext) capabilities.push("long-context");
    const diagnosticWarnings = !supported.nativeJson
      ? [{ code: "PROVIDER_CAPABILITY_LIMITED", message: "供应商未声明原生 JSON mode，已使用约束文本兼容路径", severity: "info", path: null, action: null }]
      : [];
    return { latencyMs: Math.max(0, Math.round(performance.now() - started)), capabilities, diagnosticWarnings, ...(result.usage ? { usage: result.usage } : {}) };
  }
}
