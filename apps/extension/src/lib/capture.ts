/**
 * 抓取草稿 → 冻结 CapturePayload 的组装与确认门（ADR §2.3/§2.4）。
 * CapturePayload 的类型与冻结校验器来自 contract-client 生成产物，不手写语义重复。
 */
import type { CapturePayload } from "@jdlens/contract-client/generated";

/** 适配器/兜底提取出的草稿；sourceUrl 由提取器注入，用户可在预览中编辑前三项。 */
export interface CaptureDraft {
  title: string;
  company: string;
  location: string | null;
  rawText: string;
  adapterId: string | null;
  sourceType: CapturePayload["sourceType"];
}

/** 预览页展示的正文摘要：前 500 字 + 总长度（ADR §2.3）。 */
export const SUMMARY_LENGTH = 500;

export function summarizeRawText(rawText: string): { summary: string; totalLength: number } {
  return { summary: rawText.slice(0, SUMMARY_LENGTH), totalLength: rawText.length };
}

export interface Confirmability {
  ok: boolean;
  problems: string[];
}

/** ADR §2.3：rawText 为空或超 200,000 字符、title/company 超 300 字符时禁止确认。 */
export function checkConfirmable(draft: CaptureDraft): Confirmability {
  const problems: string[] = [];
  if (draft.rawText.length === 0) problems.push("正文为空");
  if (draft.rawText.length > 200_000) problems.push("正文超过 200,000 字符上限");
  if (draft.title.length > 300) problems.push("岗位名称超过 300 字符上限");
  if (draft.company.length > 300) problems.push("公司名称超过 300 字符上限");
  return { ok: problems.length === 0, problems };
}

export interface BuildCaptureInput {
  draft: CaptureDraft;
  sourceUrl: string;
  captureId: string;
  capturedAt: string;
}

/** 组装冻结 CapturePayload；userConfirmed 恒为 true（仅在用户点击确认后调用）。 */
export function buildCapturePayload(input: BuildCaptureInput): CapturePayload {
  return {
    captureId: input.captureId,
    capturedAt: input.capturedAt,
    sourceUrl: input.sourceUrl,
    sourceType: input.draft.sourceType,
    adapterId: input.draft.adapterId,
    title: input.draft.title,
    company: input.draft.company,
    location: input.draft.location,
    rawText: input.draft.rawText,
    userConfirmed: true,
  };
}
