import { randomUUID } from "node:crypto";
import { ContractValidationError, ContractValidator } from "./contracts.js";
import { ApiError } from "./errors.js";
import type { ConnectionProbe, Provider, ProviderInvocation } from "./provider.js";

type JsonRecord = Record<string, unknown>;
const stablePromptVersion = "2.0.0-prompt.1";

function asRecord(value: unknown): JsonRecord | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? value as JsonRecord : undefined;
}

export class Api01Service {
  constructor(private readonly validator: ContractValidator, private readonly provider: Provider) {}

  validateRequest(body: unknown): JsonRecord {
    try {
      this.validator.assert("ConnectionTestRequest", body);
    } catch (error) {
      if (error instanceof ContractValidationError) {
        throw new ApiError("VALIDATION_SCHEMA", (error.errors ?? []).slice(0, 50).map((detail) => ({ path: detail.instancePath || null, reason: detail.keyword, stage: "ingress" })));
      }
      throw error;
    }
    const request = body as JsonRecord;
    if (request.promptVersion !== undefined && request.promptVersion !== stablePromptVersion) {
      throw new ApiError("VALIDATION_SCHEMA", [{ path: "/promptVersion", reason: "unsupported", stage: "ingress" }]);
    }
    return request;
  }

  async test(request: JsonRecord, apiKey: string, signal: AbortSignal): Promise<unknown> {
    const provider = asRecord(request.provider)!;
    const invocation: ProviderInvocation = {
      providerId: String(provider.providerId), model: String(provider.model),
      ...(typeof provider.baseUrl === "string" ? { baseUrl: provider.baseUrl } : {}),
      ...(asRecord(provider.parameters) ? { parameters: asRecord(provider.parameters)! } : {}),
    };
    const probeRecord = asRecord(request.probe);
    const probe: ConnectionProbe = { requireJson: probeRecord?.requireJson !== false, requireStreaming: probeRecord?.requireStreaming === true };
    const providerRequest = { provider: invocation, apiKey, messages: [], signal };
    let tested;
    if (this.provider.testConnection) {
      tested = await this.provider.testConnection(providerRequest, probe);
    } else {
      const started = performance.now();
      const generated = await this.provider.generateJson({ ...providerRequest, messages: [{ role: "user", content: "Synthetic connectivity probe: return {\"ok\":true}." }] });
      tested = {
        latencyMs: Math.max(0, Math.round(performance.now() - started)),
        capabilities: ["json" as const], diagnosticWarnings: [], ...(generated.usage ? { usage: generated.usage } : {}),
      };
    }
    const data = {
      providerId: invocation.providerId,
      model: invocation.model,
      latencyMs: tested.latencyMs,
      capabilities: tested.capabilities,
      diagnosticWarnings: tested.diagnosticWarnings,
    };
    const body = {
      requestId: randomUUID(), data, warnings: [], provider: invocation.providerId, model: invocation.model,
      promptVersion: stablePromptVersion, ...(tested.usage ? { usage: tested.usage } : {}),
    };
    try {
      this.validator.assert("API01SuccessResponse", body);
    } catch {
      throw new ApiError("PROVIDER_RESPONSE_INVALID");
    }
    return body;
  }
}
