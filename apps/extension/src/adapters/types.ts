import type { CaptureDraft } from "../lib/capture";

export interface AdapterContext {
  doc: Document;
  /** 当前页面 URL（用于记录与诊断，不用于内容提取）。 */
  url: string;
  /** 用户当前选中的文本（无选中时为空串），供通用兜底使用。 */
  selectionText: string;
}

export interface SiteAdapter {
  readonly id: string;
  /** 匹配 location.hostname。 */
  readonly hosts: RegExp;
  /** 多策略提取；结构完全不匹配时返回 null（交给通用兜底）。 */
  extract(ctx: AdapterContext): CaptureDraft | null;
}

/** 依次尝试选择器，返回第一个非空纯文本（折叠空白）。 */
export function textOf(doc: ParentNode, selectors: readonly string[]): string {
  for (const selector of selectors) {
    const el = doc.querySelector(selector);
    const text = el?.textContent?.replace(/\s+/g, " ").trim();
    if (text) return text;
  }
  return "";
}

/** 正文块提取：返回第一个长度达标的块文本（保留换行）。 */
export function blockTextOf(doc: ParentNode, selectors: readonly string[], minLength = 30): string {
  for (const selector of selectors) {
    const el = doc.querySelector(selector);
    const text = el?.textContent?.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
    if (text && text.length >= minLength) return text;
  }
  return "";
}

export function makeDraft(
  adapterId: string,
  fields: { title: string; company: string; location: string; rawText: string },
): CaptureDraft | null {
  if (!fields.rawText) return null;
  return {
    title: fields.title,
    company: fields.company,
    location: fields.location || null,
    rawText: fields.rawText,
    adapterId,
    sourceType: "site-adapter",
  };
}
