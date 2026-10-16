import { ContractError, createContractClient, validateCurrentSchema, type ContractClient } from "@jdlens/contract-client";
import { assembleResume, canonicalStringify } from "@jdlens/domain";
import type { ProviderInvocation, ResumeAssemblyEvidenceRef, ResumeComposeRequest, ResumeComposeResult, ResumeContent } from "@jdlens/contract-client/generated/current";
import type { AssemblyTaskPayload, ProviderConfigMasked, SecretsGateway } from "@jdlens/local-data";
import { getApiBaseUrl, getSecretsGateway, reportingFetch } from "../../../_lib/runtime";

export type SuggestionRequest = Extract<ResumeComposeRequest, { mode: "selection-suggestions" }>;
export type SuggestionResult = Extract<ResumeComposeResult, { mode: "selection-suggestions" }>;
export interface AssemblyAiSession { provider: ProviderInvocation; client: Pick<ContractClient, "composeResume"> }
export interface AssemblyAiAccess {
  listConfigs(): Promise<ProviderConfigMasked[]>;
  capture(config: ProviderConfigMasked): AssemblyAiSession;
}

/** Each client closes over one masked configuration, never the mutable global
 * active provider. Only its auth callback touches the existing secret channel. */
export function assemblyAiAccess(secrets: Pick<SecretsGateway, "listMasked" | "getMasked" | "getApiKey"> = getSecretsGateway()): AssemblyAiAccess {
  return {
    listConfigs: () => secrets.listMasked(),
    capture(config) {
      const captured = structuredClone(config);
      const provider: ProviderInvocation = { providerId: captured.providerId as ProviderInvocation["providerId"], model: captured.model, ...(captured.baseUrl ? { baseUrl: captured.baseUrl } : {}) };
      const matches = async () => {
        const current = await secrets.getMasked(captured.id);
        if (!current || current.updatedAt !== captured.updatedAt || current.providerId !== captured.providerId || current.model !== captured.model || current.baseUrl !== captured.baseUrl) throw new Error("AI configuration changed");
      };
      return { provider, client: createContractClient({ baseUrl: getApiBaseUrl(), fetchImpl: reportingFetch, getAuthToken: async () => {
        await matches();
        const key = await secrets.getApiKey(captured.id);
        await matches();
        if (!key) throw new Error("AI key missing");
        return key;
      } }) };
    },
  };
}

export function prepareSuggestions(task: AssemblyTaskPayload, provider: ProviderInvocation): SuggestionRequest {
  if (!task.source || !task.sourceContentSnapshot || !task.sourcePresentationSnapshot || !task.direction) throw new Error("请选择母版并完整填写职能大类和具体岗位");
  const content = task.sourceContentSnapshot;
  const selectedItems = [
    ...(["work", "projects", "education", "skills", "certifications", "awards", "languages"] as const).flatMap(category => (content[category] ?? []).map(item => ({ kind: "item" as const, category, itemId: item.itemId }))),
    ...(content.customSections ?? []).flatMap(section => section.items.map(item => ({ kind: "item" as const, category: "customSections" as const, sectionId: section.sectionId, itemId: item.itemId }))),
  ];
  const assembly = assembleResume({ sourceContent: content, sourcePresentation: task.sourcePresentationSnapshot, selectedItems, includeSummary: true, validator: validateCurrentSchema });
  const request: SuggestionRequest = { mode: "selection-suggestions", provider: structuredClone(provider), outputLanguage: task.language === "en-US" ? "en-US" : "zh-CN", input: { assemblyTaskId: task.taskId, resultId: task.resultId, inputRevision: task.inputRevision, snapshotId: task.snapshotId, source: task.source, snapshot: structuredClone(content), direction: task.direction, availableItems: assembly.selection.items as SuggestionRequest["input"]["availableItems"] } };
  if (!validateCurrentSchema("ResumeComposeRequest", request).valid) throw new Error("建议请求未通过正式结构校验");
  return request;
}

function pointer(root: unknown, path: string): unknown {
  if (!path.startsWith("/") || /~(?:[^01]|$)/u.test(path)) return undefined;
  let current = root;
  for (const part of path.slice(1).split("/")) {
    const key = part.replace(/~1/gu, "/").replace(/~0/gu, "~");
    if (["__proto__", "prototype", "constructor"].includes(key)) return undefined;
    if (Array.isArray(current)) { if (!/^(?:0|[1-9][0-9]*)$/u.test(key)) return undefined; current = current[Number(key)]; }
    else if (current && typeof current === "object" && Object.hasOwn(current, key)) current = (current as Record<string, unknown>)[key];
    else return undefined;
  }
  return current;
}

export function suggestionEvidenceQuote(content: ResumeContent, ref: ResumeAssemblyEvidenceRef): string {
  if (ref.quote != null) return ref.quote;
  const text = pointer(content, ref.fieldPath);
  return typeof text === "string" && ref.range ? [...text].slice(ref.range.start, ref.range.end).join("") : "";
}

/** UI admission of generated suggestions: scoped locator and exact evidence
 * must resolve in this immutable full source snapshot before offering adoption. */
export function validateSuggestions(request: SuggestionRequest, result: SuggestionResult): SuggestionResult {
  if (!validateCurrentSchema("ResumeComposeResult", result).valid || result.mode !== request.mode || ["assemblyTaskId", "resultId", "inputRevision", "snapshotId"].some(field => result[field as keyof SuggestionResult] !== request.input[field as keyof SuggestionRequest["input"]])) throw new Error("建议身份或结构不匹配");
  const ids = new Set<string>(); const locators = new Set<string>();
  for (const suggestion of result.suggestions) {
    const key = canonicalStringify(suggestion.locator);
    const matches = request.input.availableItems.filter(binding => canonicalStringify(binding.locator) === key);
    if (matches.length !== 1 || ids.has(suggestion.suggestionId) || locators.has(key)) throw new Error("建议包含未知、重复或歧义条目");
    ids.add(suggestion.suggestionId); locators.add(key);
    const binding = matches[0]!;
    for (const ref of suggestion.evidenceRefs) {
      const suffix = ref.fieldPath.slice(binding.snapshotPath.length);
      if (ref.entityType !== "resume" || ref.entityId !== request.input.source.resumeId || ref.itemId !== binding.locator.itemId || !ref.fieldPath.startsWith(`${binding.snapshotPath}/`) || !/^\/(?:title|subtitle|bullets\/(?:0|[1-9][0-9]*)|keywords\/(?:0|[1-9][0-9]*)|details\/[^/]+)$/u.test(suffix)) throw new Error("建议证据越界");
      const text = pointer(request.input.snapshot, ref.fieldPath);
      if (typeof text !== "string") throw new Error("建议证据不存在");
      let ranged: string | undefined;
      if (ref.range != null) {
        const points = [...text];
        if (ref.range.unit !== "unicodeCodePoint" || ref.range.end <= ref.range.start || ref.range.end > points.length) throw new Error("建议证据范围无效");
        ranged = points.slice(ref.range.start, ref.range.end).join("");
      }
      if (ref.quote != null && (!ref.quote.length || !text.includes(ref.quote) || ranged !== undefined && ref.quote !== ranged) || ref.quote == null && ranged === undefined) throw new Error("建议证据与原文不符");
    }
  }
  return structuredClone(result);
}

/** Provider text/stack never enters UI or a task. Static actionable diagnostics. */
export function assemblyAiError(error: unknown): string {
  if (error instanceof ContractError) {
    const descriptions: Record<string, string> = { RATE_LIMITED: "AI 请求受限，请稍后重试", TIMEOUT: "AI 请求超时，请重试", AI_KEY_MISSING: "尚未配置 AI Key，请前往 AI 设置", AI_KEY_INVALID: "AI Key 无效，请检查 AI 设置", PROVIDER_BALANCE_INSUFFICIENT: "AI 服务余额不足", CONTRACT_VERSION_MISMATCH: "当前 API 尚不支持方向生成，请升级服务", PROVIDER_RESPONSE_INVALID: "AI 结果不完整或事实校验未通过" };
    return `${descriptions[error.code] ?? "AI 服务未完成请求，请检查配置或稍后重试"}（${error.code}）`;
  }
  return "AI 请求未完成，可能是网络、配置变化、结果不完整或事实校验失败。输入仍保留，可重试或主动按原文生成。";
}
