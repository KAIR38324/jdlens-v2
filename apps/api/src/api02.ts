import { randomUUID } from "node:crypto";
import { CONTRACT_VERSION, ContractValidationError, ContractValidator } from "./contracts.js";
import { ApiError } from "./errors.js";
import { resolveApi02Prompt, type ResolvedApi02Prompt } from "./prompts.js";
import type { Provider } from "./provider.js";

type InputRecord = Record<string, unknown>;

function asRecord(value: unknown): InputRecord | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as InputRecord) : undefined;
}

function toErrorDetails(error: ContractValidationError): unknown[] {
  return (error.errors ?? []).slice(0, 50).map((detail) => ({
    path: detail.instancePath || null,
    reason: detail.keyword,
    limit: typeof detail.params.limit === "number" || typeof detail.params.limit === "string" ? detail.params.limit : null,
    stage: "ingress",
    upstreamCategory: null,
    upstreamStatusClass: null,
    retryAfterSeconds: null,
  }));
}

function stringsFromFacts(input: InputRecord | undefined): string[] {
  const context = Array.isArray(input?.factualContext) ? input.factualContext.map(asRecord).filter(Boolean) : [];
  return [typeof input?.currentValue === "string" ? input.currentValue : "", ...context.flatMap((entry) => typeof entry?.text === "string" ? [entry.text] : [])];
}

function protectedFacts(text: string): string[] {
  const facts = new Set<string>();
  for (const match of text.matchAll(/\b\d+(?:[.,]\d+)?\b/g)) facts.add(match[0]);
  for (const match of text.matchAll(/\b[A-Z][A-Za-z0-9&.-]{1,}\b/g)) facts.add(match[0]);
  for (const match of text.matchAll(/[\u4e00-\u9fffA-Za-z]{2,}(?:公司|集团|大学|学院|学校|研究院|研究所|实验室|银行|科技|中心)/g)) facts.add(match[0]);
  for (const match of text.matchAll(/(?:高级|资深|首席|平台主管|产品|项目|研发|软件|数据|算法|测试|运营|销售|人力资源|财务){0,4}(?:工程师|经理|总监|专家|顾问|架构师|分析师|设计师|科学家|研究员)/g)) facts.add(match[0]);
  return [...facts];
}

function hasUnsupportedProtectedFact(candidateText: string, sources: string[]): boolean {
  return protectedFacts(candidateText).some((fact) => !sources.some((source) => source.includes(fact)));
}

function validateEvidence(result: unknown, request: InputRecord): { value: unknown; warnings: unknown[] } {
  const response = asRecord(result);
  const input = asRecord(request.input);
  const context = Array.isArray(input?.factualContext) ? input.factualContext.map(asRecord).filter(Boolean) : [];
  const sourceTexts = stringsFromFacts(input);
  const candidates = Array.isArray(response?.candidates) ? response.candidates : [];
  const accepted: unknown[] = [];
  let dropped = 0;

  for (const candidate of candidates) {
    const candidateRecord = asRecord(candidate);
    const references = Array.isArray(candidateRecord?.evidenceRefs) ? candidateRecord.evidenceRefs.map(asRecord).filter(Boolean) : [];
    const level = candidateRecord?.evidenceLevel;
    const text = candidateRecord?.text;
    const questionOnly = level === "E3" && typeof text === "string" && /[?？]$/.test(text);
    const supported = references.length > 0 && references.every((reference) => context.some((source) => {
      if (!source || !reference) return false;
      const quote = reference.quote;
      return source.entityId === reference.entityId
        && source.itemId === reference.itemId
        && source.fieldPath === reference.fieldPath
        && (typeof quote !== "string" || typeof source.text !== "string" || source.text.includes(quote));
    }));
    const introducesUnsupportedFact = typeof text === "string" && hasUnsupportedProtectedFact(text, sourceTexts);
    if ((level === "E1" || level === "E2") && supported && !introducesUnsupportedFact) accepted.push(candidate);
    else if (questionOnly && supported) accepted.push(candidate);
    else dropped += 1;
  }

  return {
    value: { candidates: accepted, missingQuestions: Array.isArray(response?.missingQuestions) ? response.missingQuestions : [] },
    warnings: dropped === 0 ? [] : [{ code: "FACT_ITEM_DROPPED", message: "未通过事实校验的候选项已移除", severity: "warning", path: null, action: null }],
  };
}

export class Api02Service {
  constructor(
    private readonly validator: ContractValidator,
    private readonly provider: Provider,
  ) {}

  validateRequest(body: unknown): InputRecord {
    try {
      this.validator.assert("ResumeFieldAssistRequest", body);
    } catch (error) {
      if (error instanceof ContractValidationError) throw new ApiError("VALIDATION_SCHEMA", toErrorDetails(error));
      throw error;
    }
    return body as InputRecord;
  }

  resolvePrompt(request: InputRecord): ResolvedApi02Prompt {
    return resolveApi02Prompt(request.promptVersion);
  }

  async assist(request: InputRecord, apiKey: string, signal: AbortSignal, prompt = this.resolvePrompt(request)): Promise<{ body: unknown; result: unknown }> {
    const provider = asRecord(request.provider)!;
    const input = asRecord(request.input)!;
    const invoke = async (repair: boolean) => this.provider.generateJson({
      provider: {
        providerId: String(provider.providerId),
        model: String(provider.model),
        ...(typeof provider.baseUrl === "string" ? { baseUrl: provider.baseUrl } : {}),
        ...(asRecord(provider.parameters) ? { parameters: asRecord(provider.parameters)! } : {}),
      },
      apiKey,
      messages: repair
        ? [...prompt.render({ outputLanguage: String(request.outputLanguage), fieldPath: String(input.fieldPath), currentValue: String(input.currentValue), factualContext: input.factualContext, instruction: String(input.instruction) }), { role: "system", content: "Your prior JSON did not match the required schema. Repair structure only; do not add facts." }]
        : prompt.render({ outputLanguage: String(request.outputLanguage), fieldPath: String(input.fieldPath), currentValue: String(input.currentValue), factualContext: input.factualContext, instruction: String(input.instruction) }),
      signal,
    });
    let generated = await invoke(false);
    let checked: { value: unknown; warnings: unknown[] };
    try {
      checked = validateEvidence(generated.value, request);
      this.validator.assert("API02SuccessResponse", {
        requestId: randomUUID(), data: checked.value, warnings: checked.warnings,
        provider: provider.providerId, model: provider.model, promptVersion: prompt.version, usage: generated.usage,
      });
    } catch (error) {
      if (!(error instanceof ContractValidationError)) throw error;
      generated = await invoke(true);
      checked = validateEvidence(generated.value, request);
    }
    const body = {
      requestId: randomUUID(),
      data: checked.value,
      warnings: checked.warnings,
      provider: provider.providerId,
      model: provider.model,
      promptVersion: prompt.version,
      ...(generated.usage ? { usage: generated.usage } : {}),
    };
    try {
      this.validator.assert("API02SuccessResponse", body);
    } catch (error) {
      if (error instanceof ContractValidationError) throw new ApiError("PROVIDER_RESPONSE_INVALID");
      throw error;
    }
    return { body, result: checked.value };
  }

  event(requestId: string, sequence: number, type: string, fields: InputRecord = {}): unknown {
    const event = { eventId: randomUUID(), requestId, sequence, type, capability: "API-02", timestamp: new Date().toISOString(), ...fields };
    try {
      this.validator.assert("API02StreamEvent", event);
    } catch (error) {
      if (error instanceof ContractValidationError) throw new ApiError("INTERNAL_ERROR");
      throw error;
    }
    return event;
  }
}

export { CONTRACT_VERSION };
