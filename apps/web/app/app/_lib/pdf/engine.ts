/**
 * PDF layout engine (F05): consumes the same semantic RenderModel as the DOM
 * preview and produces print-optimized, fully text-selectable pages.
 *
 * Reading order, section order, hidden sections and paper size all come from
 * the shared model, so preview and PDF are structurally identical; the PDF
 * uses one unified print typography (single column, ATS-safe hierarchy via
 * weight and rules — grayscale-readable by construction).
 */

import { contrastRatio } from "@jdlens/domain";
import type { RenderEntry, RenderModel } from "../render/model";
import {
  findUnsupportedChars,
  measureWidth,
  PdfUnsupportedCharsError,
  type PdfFonts,
} from "./fonts";
import { buildPdf, type PdfPageInput } from "./writer";

const MM_TO_PT = 72 / 25.4;

const PAPER_PT = {
  A4: { width: 210 * MM_TO_PT, height: 297 * MM_TO_PT },
  Letter: { width: 215.9 * MM_TO_PT, height: 279.4 * MM_TO_PT },
} as const;

/** Same margins as the DOM preview paper (padding: 14mm 16mm). */
const MARGIN = { top: 14 * MM_TO_PT, bottom: 14 * MM_TO_PT, left: 16 * MM_TO_PT, right: 16 * MM_TO_PT };

const LINE_HEIGHT = 1.5;

type Rgb = [number, number, number];
const INK: Rgb = [25 / 255, 28 / 255, 31 / 255];
const SOFT: Rgb = [74 / 255, 79 / 255, 84 / 255];
const HAIRLINE: Rgb = [227 / 255, 224 / 255, 216 / 255];

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function hexToRgb(hex: string): Rgb {
  return [
    parseInt(hex.slice(1, 3), 16) / 255,
    parseInt(hex.slice(3, 5), 16) / 255,
    parseInt(hex.slice(5, 7), 16) / 255,
  ];
}

// ---------------------------------------------------------------------------
// line breaking
// ---------------------------------------------------------------------------

/** CJK ideographs and CJK/fullwidth punctuation break between any two chars. */
const CJK_BREAK_RE = /[㐀-䶿一-鿿豈-﫿　-〿＀-￯]/;

/** Split text into wrappable units: latin words stay whole, CJK breaks free. */
export function tokenizeForWrap(text: string): string[] {
  const units: string[] = [];
  let word = "";
  for (const ch of text) {
    if (CJK_BREAK_RE.test(ch)) {
      if (word) units.push(word);
      word = "";
      units.push(ch);
    } else if (/\s/.test(ch)) {
      if (word) units.push(word);
      word = "";
      units.push(" ");
    } else {
      word += ch;
    }
  }
  if (word) units.push(word);
  return units;
}

export interface WrapOptions {
  size: number;
  bold: boolean;
  maxWidth: number;
}

/**
 * Greedy line wrap with real font metrics. An over-wide unbreakable word is
 * hard-split per character (the layout checker already reports it as a
 * blocking overflow; the PDF must still emit every character — no裁剪).
 */
export function wrapText(text: string, options: WrapOptions, fonts: PdfFonts): string[] {
  const { size, bold, maxWidth } = options;
  const weight = bold ? fonts.bold : fonts.regular;
  const measure = (value: string) => measureWidth(weight, value, size);

  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let current = "";
    for (const unit of tokenizeForWrap(paragraph)) {
      if (unit === " " && current === "") continue; // no leading spaces
      if (measure(current + unit) <= maxWidth || current === "") {
        if (current === "" && measure(unit) > maxWidth) {
          // Hard-split an unbreakable token that exceeds the line.
          let piece = "";
          for (const ch of unit) {
            if (piece !== "" && measure(piece + ch) > maxWidth) {
              lines.push(piece);
              piece = "";
            }
            piece += ch;
          }
          current = piece;
          continue;
        }
        current += unit;
        continue;
      }
      lines.push(unit === " " ? current : current.trimEnd());
      current = unit === " " ? "" : unit;
    }
    if (current !== "") lines.push(current.trimEnd());
    if (paragraph === "") lines.push("");
  }
  return lines.length > 0 ? lines : [""];
}

// ---------------------------------------------------------------------------
// layout
// ---------------------------------------------------------------------------

interface PdfRun {
  text: string;
  bold: boolean;
  size: number;
  color: Rgb;
  /** Absolute x; defaults to the left content edge when omitted. */
  x?: number;
}

interface PdfLine {
  runs: PdfRun[];
  height: number;
  gapBefore: number;
  keepWithNext: boolean;
  /** Draw a hairline rule just below this line (section headings). */
  ruleBelow?: boolean;
}

type PageOp =
  | { type: "text"; x: number; y: number; size: number; bold: boolean; color: Rgb; text: string }
  | { type: "rule"; x1: number; x2: number; y: number; color: Rgb; width: number };

export interface PdfLayoutResult {
  pages: PdfPageInput[];
  fonts: {
    regular: number[];
    bold: number[];
  };
}

function collectCodepoints(text: string, into: Set<number>): void {
  for (const ch of text) into.add(ch.codePointAt(0) ?? 0);
}

/**
 * Lay out the render model into paginated PDF pages. Throws
 * PdfUnsupportedCharsError when the document needs glyphs outside the
 * embedded subset (actionable preflight — never silent .notdef output).
 */
export function layoutPdf(
  model: RenderModel,
  fonts: PdfFonts,
  options: { accentColor?: string | null } = {},
): PdfLayoutResult {
  // ---- preflight: every rendered character must be embeddable ----
  const allText = [
    model.fullName,
    model.headline,
    model.summary,
    ...model.contact,
    ...model.sections.flatMap((section) => [
      section.title,
      ...section.entries.flatMap((entry) => [
        entry.title,
        entry.subtitle ?? "",
        entry.dateRange ?? "",
        ...entry.bullets,
        ...entry.keywords,
      ]),
    ]),
  ].join("\n");
  const unsupported = new Set<string>([
    ...findUnsupportedChars(fonts.regular, allText),
    ...findUnsupportedChars(fonts.bold, allText),
  ]);
  // Whitespace/control chars are normalized away during tokenization.
  unsupported.delete(" ");
  unsupported.delete("\n");
  unsupported.delete("　");
  if (unsupported.size > 0) throw new PdfUnsupportedCharsError([...unsupported].sort());

  const paper = PAPER_PT[model.paper];
  const contentWidth = paper.width - MARGIN.left - MARGIN.right;
  const contentHeight = paper.height - MARGIN.top - MARGIN.bottom;
  const left = MARGIN.left;
  const right = paper.width - MARGIN.right;

  const accent: Rgb =
    options.accentColor && HEX_RE.test(options.accentColor) && contrastRatio(options.accentColor, "#ffffff") >= 3
      ? hexToRgb(options.accentColor)
      : INK;

  const lines: PdfLine[] = [];
  const pushTextLines = (
    text: string,
    style: { size: number; bold?: boolean; color?: Rgb },
    opts: { gapBefore?: number; keepWithNext?: boolean; ruleBelow?: boolean; maxWidth?: number } = {},
  ) => {
    const wrapped = wrapText(text, {
      size: style.size,
      bold: style.bold ?? false,
      maxWidth: opts.maxWidth ?? contentWidth,
    }, fonts);
    wrapped.forEach((line, index) => {
      lines.push({
        runs: [{ text: line, bold: style.bold ?? false, size: style.size, color: style.color ?? INK }],
        height: style.size * LINE_HEIGHT,
        gapBefore: index === 0 ? (opts.gapBefore ?? 0) : 0,
        keepWithNext: (opts.keepWithNext ?? false) || index < wrapped.length - 1,
        ...(opts.ruleBelow && index === wrapped.length - 1 ? { ruleBelow: true } : {}),
      });
    });
  };

  // ---- header ----
  pushTextLines(model.fullName || "（未填写姓名）", { size: 16, bold: true }, { keepWithNext: true });
  if (model.headline) {
    pushTextLines(model.headline, { size: 9.5, color: SOFT }, { keepWithNext: true });
  }
  if (model.contact.length > 0) {
    pushTextLines(model.contact.join("　·　"), { size: 8, color: SOFT }, { gapBefore: 2 });
  }

  // ---- summary ----
  if (model.summary.trim()) {
    pushTextLines("个人总结", { size: 9.5, bold: true, color: accent }, { gapBefore: 12, keepWithNext: true, ruleBelow: true });
    pushTextLines(model.summary, { size: 8.5 }, { gapBefore: 3 });
  }

  // ---- sections ----
  for (const section of model.sections) {
    pushTextLines(section.title, { size: 9.5, bold: true, color: accent }, {
      gapBefore: 12,
      keepWithNext: true,
      ruleBelow: true,
    });
    section.entries.forEach((entry, entryIndex) => {
      appendEntry(lines, entry, fonts, { contentWidth, left, right, gapBefore: entryIndex === 0 ? 4 : 8 });
    });
  }

  // ---- pagination: keep-with-next groups stay on one page ----
  const pages: PageOp[][] = [];
  let ops: PageOp[] = [];
  let y = 0; // distance from the top content edge
  let index = 0;
  const startPage = () => {
    ops = [];
    y = 0;
  };
  const closePage = () => {
    pages.push(ops);
    startPage();
  };
  startPage();

  while (index < lines.length) {
    // Group = line + all following lines chained by keepWithNext.
    let end = index;
    while (lines[end]!.keepWithNext && end + 1 < lines.length) end += 1;
    let groupHeight = 0;
    for (let k = index; k <= end; k += 1) {
      groupHeight += (k === index && y === 0 ? 0 : lines[k]!.gapBefore) + lines[k]!.height;
    }
    if (y > 0 && y + groupHeight > contentHeight) closePage();

    for (let k = index; k <= end; k += 1) {
      const line = lines[k]!;
      const gap = y === 0 ? 0 : line.gapBefore;
      y += gap;
      const baseline = MARGIN.top + y + line.height * 0.78;
      for (const run of line.runs) {
        ops.push({
          type: "text",
          x: run.x ?? left,
          y: paper.height - baseline,
          size: run.size,
          bold: run.bold,
          color: run.color,
          text: run.text,
        });
      }
      if (line.ruleBelow) {
        ops.push({
          type: "rule",
          x1: left,
          x2: right,
          y: paper.height - (MARGIN.top + y + line.height) + 1,
          color: HAIRLINE,
          width: 0.7,
        });
      }
      y += line.height;
      // Safety: a single line taller than the page still must be emitted.
      if (y > contentHeight && k < end) break;
    }
    index = end + 1;
  }
  closePage();

  // ---- content streams + used codepoints ----
  const usedRegular = new Set<number>();
  const usedBold = new Set<number>();
  const pdfPages: PdfPageInput[] = pages
    .filter((page) => page.length > 0)
    .map((page) => ({
      widthPt: round2(paper.width),
      heightPt: round2(paper.height),
      content: serializeOps(page, usedRegular, usedBold),
    }));

  return {
    pages: pdfPages.length > 0 ? pdfPages : [{
      widthPt: round2(paper.width),
      heightPt: round2(paper.height),
      content: "",
    }],
    fonts: {
      regular: [...usedRegular].sort((a, b) => a - b),
      bold: [...usedBold].sort((a, b) => a - b),
    },
  };
}

function appendEntry(
  lines: PdfLine[],
  entry: RenderEntry,
  fonts: PdfFonts,
  ctx: { contentWidth: number; left: number; right: number; gapBefore: number },
): void {
  const { contentWidth, left, right, gapBefore } = ctx;
  const titleSize = 9;
  const dateSize = 8;
  const dateWidth = entry.dateRange
    ? measureWidth(fonts.regular, entry.dateRange, dateSize)
    : 0;
  const titleMaxWidth =
    entry.dateRange && measureWidth(fonts.bold, entry.title, titleSize) + 8 + dateWidth <= contentWidth
      ? contentWidth - dateWidth - 8
      : contentWidth;
  const titleLines = wrapText(entry.title, { size: titleSize, bold: true, maxWidth: titleMaxWidth }, fonts);
  const hasFollowing =
    Boolean(entry.subtitle) || entry.bullets.length > 0 || entry.keywords.length > 0;

  titleLines.forEach((line, i) => {
    const runs: PdfRun[] = [{ text: line, bold: true, size: titleSize, color: INK }];
    if (entry.dateRange && i === titleLines.length - 1 && titleMaxWidth < contentWidth) {
      runs.push({
        text: entry.dateRange,
        bold: false,
        size: dateSize,
        color: SOFT,
        x: right - dateWidth,
      });
    }
    lines.push({
      runs,
      height: titleSize * LINE_HEIGHT,
      gapBefore: i === 0 ? gapBefore : 0,
      keepWithNext: hasFollowing || i < titleLines.length - 1,
    });
  });
  if (entry.dateRange && titleMaxWidth === contentWidth) {
    lines.push({
      runs: [{ text: entry.dateRange, bold: false, size: dateSize, color: SOFT }],
      height: dateSize * LINE_HEIGHT,
      gapBefore: 0,
      keepWithNext: hasFollowing || Boolean(entry.subtitle),
    });
  }
  if (entry.subtitle) {
    pushSimple(lines, entry.subtitle, { size: 8.5, color: SOFT }, fonts, contentWidth, hasFollowing && entry.bullets.length > 0);
  }
  const bulletIndent = 8;
  for (const bullet of entry.bullets) {
    const wrapped = wrapText(bullet, {
      size: 8.5,
      bold: false,
      maxWidth: contentWidth - bulletIndent,
    }, fonts);
    wrapped.forEach((line, i) => {
      const runs: PdfRun[] = [];
      if (i === 0) runs.push({ text: "•", bold: false, size: 8.5, color: SOFT, x: left });
      runs.push({ text: line, bold: false, size: 8.5, color: INK, x: left + bulletIndent });
      lines.push({ runs, height: 8.5 * LINE_HEIGHT, gapBefore: 0, keepWithNext: i < wrapped.length - 1 });
    });
  }
  if (entry.keywords.length > 0) {
    pushSimple(lines, `关键词：${entry.keywords.join("、")}`, { size: 7.5, color: SOFT }, fonts, contentWidth, false);
  }
}

function pushSimple(
  lines: PdfLine[],
  text: string,
  style: { size: number; color: Rgb },
  fonts: PdfFonts,
  maxWidth: number,
  keepWithNext: boolean,
): void {
  const wrapped = wrapText(text, { size: style.size, bold: false, maxWidth }, fonts);
  wrapped.forEach((line, i) => {
    lines.push({
      runs: [{ text: line, bold: false, size: style.size, color: style.color }],
      height: style.size * LINE_HEIGHT,
      gapBefore: 0,
      keepWithNext: keepWithNext || i < wrapped.length - 1,
    });
  });
}

// ---------------------------------------------------------------------------
// content stream serialization
// ---------------------------------------------------------------------------

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function hexEncode(text: string): string {
  let hex = "";
  for (const ch of text) hex += (ch.codePointAt(0) ?? 0).toString(16).padStart(4, "0");
  return hex;
}

function serializeOps(ops: PageOp[], usedRegular: Set<number>, usedBold: Set<number>): string {
  const chunks: string[] = [];
  for (const op of ops) {
    if (op.type === "rule") {
      chunks.push(
        `${op.color.map((c) => round2(c)).join(" ")} RG ${round2(op.width)} w ` +
          `${round2(op.x1)} ${round2(op.y)} m ${round2(op.x2)} ${round2(op.y)} l S`,
      );
      continue;
    }
    const set = op.bold ? usedBold : usedRegular;
    collectCodepoints(op.text, set);
    chunks.push(
      `BT /${op.bold ? "F2" : "F1"} ${round2(op.size)} Tf ` +
        `${op.color.map((c) => round2(c)).join(" ")} rg ` +
        `1 0 0 1 ${round2(op.x)} ${round2(op.y)} Tm <${hexEncode(op.text)}> Tj ET`,
    );
  }
  return chunks.join("\n");
}

/** Full pipeline: layout + assemble the final PDF bytes. */
export function renderModelToPdfBytes(
  model: RenderModel,
  fonts: PdfFonts,
  options: { accentColor?: string | null } = {},
): Uint8Array {
  const layout = layoutPdf(model, fonts, options);
  return buildPdf(layout.pages, [
    { tag: "F1", weight: fonts.regular, usedCodepoints: layout.fonts.regular },
    { tag: "F2", weight: fonts.bold, usedCodepoints: layout.fonts.bold },
  ]);
}
