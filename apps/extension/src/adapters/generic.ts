import type { CaptureDraft } from "../lib/capture";
import { blockTextOf, textOf, type AdapterContext } from "./types";

/** 阅读模式候选块：常见正文容器，按语义优先级排序。 */
const READER_BLOCKS = [
  "article",
  "main",
  "[role='main']",
  "[class*='job-detail']",
  "[class*='jobdetail']",
  "[class*='description']",
  "[class*='content']",
] as const;

const MIN_READER_TEXT = 50;

/**
 * 通用兜底（ADR §2.2）：用户选中文本（selected-text）→ 阅读模式启发式
 * （reader-mode）→ null（popup 进入手工补录 manual/unknown）。
 */
export function extractGeneric(ctx: AdapterContext): CaptureDraft | null {
  const selection = ctx.selectionText.trim();
  if (selection.length > 0) {
    return {
      title: textOf(ctx.doc, ["h1"]) || ctx.doc.title || "",
      company: "",
      location: null,
      rawText: selection,
      adapterId: null,
      sourceType: "selected-text",
    };
  }
  const rawText = blockTextOf(ctx.doc, READER_BLOCKS, MIN_READER_TEXT);
  if (rawText) {
    return {
      title: textOf(ctx.doc, ["h1"]) || ctx.doc.title || "",
      company: "",
      location: null,
      rawText,
      adapterId: null,
      sourceType: "reader-mode",
    };
  }
  return null;
}
