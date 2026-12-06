/**
 * PDF layout engine (F05): consumes the same semantic RenderModel as the DOM
 * preview and produces print-optimized, fully text-selectable pages.
 *
 * Reading order, section order, hidden sections, paper size and template
 * composition all come from the shared render model. The vector output keeps
 * text selectable while preserving each template family's defining geometry.
 */

import { contrastRatio } from "@jdlens/domain";
import type { RenderEntry, RenderModel } from "../render/model";
import { formatDateRangeEn, percentFragment, sectionTitleEn, splitBilingual } from "../render/lang";
import { splitMixedName, splitWebAddresses, webAddressParts } from "../render/line-breaks";
import { planBilingualTwin } from "../../_components/templates/BilingualTwinTemplate";
import { getTemplate, resolveTemplateId } from "../templates";
import {
  findUnsupportedChars,
  measureWidth,
  PdfUnsupportedCharsError,
  type PdfFonts,
} from "./fonts";
import { buildPdf, createPdfTextEncoding, type PdfPageInput, type PdfTextEncoding } from "./writer";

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

const TEMPLATE_ACCENTS: Record<string, string> = {
  "inkline-ats": "#1b1e23", "classic-balance": "#303943", "han-elegant": "#6d5140",
  "stack-ledger": "#292c30", "arch-blueprint": "#385b70", "lead-vista": "#3c4f64",
  "consult-narrative": "#49556b", "product-case": "#315a68", "growth-pulse": "#16695d",
  "sales-compass": "#8a3a12", "campus-origin": "#0e7a5f", "scholar-record": "#4b5360",
  "global-english": "#334863", "bilingual-twin": "#334863", "portfolio-folio": "#6b4fa3",
};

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
const SUPPLEMENTARY_IDEOGRAPH_RE = /\p{Unified_Ideograph}/u;

/** Preserve whole words and prefer meaningful breaks in web addresses. */
export function tokenizeForWrap(text: string): string[] {
  const units: string[] = [];
  for (const { value, address } of splitWebAddresses(text)) {
    if (address) {
      units.push(...webAddressParts(value));
      continue;
    }
    let word = "";
    for (const ch of value) {
      const cjk = CJK_BREAK_RE.test(ch) || (ch.length > 1 && SUPPLEMENTARY_IDEOGRAPH_RE.test(ch));
      if (cjk || /\s/u.test(ch)) {
        if (word) units.push(word);
        word = "";
        units.push(cjk ? ch : " ");
      } else {
        word += ch;
      }
    }
    if (word) units.push(word);
  }
  return units;
}

export interface WrapOptions {
  size: number;
  bold: boolean;
  maxWidth: number;
  keepMixedName?: boolean;
}

/**
 * Greedy line wrap with real font metrics. An over-wide token is split even
 * when earlier text moved it to a fresh line.
 */
export function wrapText(text: string, options: WrapOptions, fonts: PdfFonts): string[] {
  const { size, bold, maxWidth, keepMixedName } = options;
  const weight = bold ? fonts.bold : fonts.regular;
  const measure = (value: string) => measureWidth(weight, value, size);

  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    const name = keepMixedName ? splitMixedName(paragraph) : null;
    const english = name?.english.replace(/\t/g, " ") ?? "";
    const units = name && measure(english) <= maxWidth
      ? [...tokenizeForWrap(name.leading), english, ...tokenizeForWrap(name.trailing)]
      : tokenizeForWrap(paragraph);
    let current = "";
    for (const unit of units) {
      if (unit === " " && current === "") continue;
      if (measure(current + unit) <= maxWidth) {
        current += unit;
        continue;
      }
      if (current) lines.push(current.trimEnd());
      current = "";
      if (unit === " ") continue;
      if (measure(unit) <= maxWidth) {
        current = unit;
        continue;
      }
      // Preserve escape sequences where a long path segment needs a hard break.
      for (const part of unit.match(/%[\da-f]{2}|[\s\S]/giu) ?? []) {
        if (current && measure(current + part) > maxWidth) {
          lines.push(current);
          current = "";
        }
        current += part;
      }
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
  | { type: "rule"; x1: number; x2: number; y: number; color: Rgb; width: number }
  | { type: "vertical-rule"; x: number; y1: number; y2: number; color: Rgb; width: number }
  | { type: "rect"; x: number; y: number; width: number; height: number; fill?: Rgb; stroke?: Rgb };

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
  encoding = createPdfTextEncoding([fonts.regular, fonts.bold]),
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

  const templateId = resolveTemplateId(model.templateId);
  const templateAccent = getTemplate(templateId)?.accent ?? TEMPLATE_ACCENTS[templateId];
  const accent: Rgb = templateAccent
    ? hexToRgb(templateAccent)
    : options.accentColor && HEX_RE.test(options.accentColor) && contrastRatio(options.accentColor, "#ffffff") >= 3
      ? hexToRgb(options.accentColor) : INK;

  if (templateId === "bilingual-twin" && planBilingualTwin(model).bilingual) {
    return layoutComposedPdf({ ...model, templateId }, fonts, paper, accent, "bilingual", encoding);
  }
  if (templateId === "portfolio-folio") {
    return layoutComposedPdf({ ...model, templateId }, fonts, paper, accent, "portfolio", encoding);
  }
  if (["stack-ledger", "arch-blueprint", "product-case", "sales-compass"].includes(templateId)) {
    return layoutComposedPdf({ ...model, templateId }, fonts, paper, accent, "rail", encoding);
  }

  const lines: PdfLine[] = [];
  const pushTextLines = (
    text: string,
    style: { size: number; bold?: boolean; color?: Rgb },
    opts: { gapBefore?: number; keepWithNext?: boolean; ruleBelow?: boolean; maxWidth?: number; center?: boolean; keepMixedName?: boolean } = {},
  ) => {
    const wrapped = wrapText(text, {
      size: style.size,
      bold: style.bold ?? false,
      maxWidth: opts.maxWidth ?? contentWidth,
      keepMixedName: opts.keepMixedName ?? false,
    }, fonts);
    wrapped.forEach((line, index) => {
      lines.push({
        runs: [{ text: line, bold: style.bold ?? false, size: style.size, color: style.color ?? INK,
          ...(opts.center ? { x: left + (contentWidth - measureWidth(style.bold ? fonts.bold : fonts.regular, line, style.size)) / 2 } : {}) }],
        height: style.size * LINE_HEIGHT,
        gapBefore: index === 0 ? (opts.gapBefore ?? 0) : 0,
        keepWithNext: (opts.keepWithNext ?? false) || index < wrapped.length - 1,
        ...(opts.ruleBelow && index === wrapped.length - 1 ? { ruleBelow: true } : {}),
      });
    });
  };

  // ---- header ----
  const centered = templateId === "classic-balance";
  pushTextLines(model.fullName || "（未填写姓名）", { size: centered ? 18 : 16, bold: true }, { keepWithNext: true, center: centered, keepMixedName: true });
  if (model.headline) {
    pushTextLines(model.headline, { size: 9.5, color: SOFT }, { keepWithNext: true, center: centered });
  }
  if (model.contact.length > 0) {
    pushTextLines(model.contact.join("　·　"), { size: 8, color: SOFT }, { gapBefore: 2, center: centered });
  }
  if (templateId === "lead-vista") {
    const facts = [
      model.facts.workYears ? `${model.facts.workYears} 年从业` : "",
      model.facts.workCount ? `${model.facts.workCount} 段任职` : "",
      model.facts.projectCount ? `${model.facts.projectCount} 个项目` : "",
      model.facts.languageCount ? `${model.facts.languageCount} 门语言` : "",
    ].filter(Boolean);
    if (facts.length) pushTextLines(facts.join("　|　"), { size: 9.5, bold: true, color: accent }, { gapBefore: 10 });
  }
  if (templateId === "growth-pulse") {
    const metrics = model.sections.flatMap((section) => section.sectionId === "work"
      ? section.entries.flatMap((entry) => entry.bullets.map(percentFragment).filter((part): part is string => Boolean(part)))
      : []).slice(0, 4);
    if (metrics.length) pushTextLines(metrics.join("　|　"), { size: 11, bold: true, color: accent }, { gapBefore: 10 });
  }

  // ---- summary ----
  if (model.summary.trim()) {
    pushTextLines(templateId === "global-english" ? "Summary" : "个人总结", { size: 9.5, bold: true, color: accent }, { gapBefore: 12, keepWithNext: true, ruleBelow: true, center: centered });
    pushTextLines(model.summary, { size: 8.5 }, { gapBefore: 3 });
  }

  // ---- sections ----
  for (const section of model.sections) {
    const sectionTitle = templateId === "global-english" ? sectionTitleEn(section.sectionId, section.title) : section.title;
    pushTextLines(sectionTitle, { size: 9.5, bold: true, color: accent }, {
      gapBefore: 12,
      keepWithNext: true,
      ruleBelow: true,
      center: centered,
    });
    section.entries.forEach((entry, entryIndex) => {
      appendEntry(lines, {
        ...entry,
        ...(templateId === "scholar-record" && section.sectionId === "projects" ? { title: `[${entryIndex + 1}] ${entry.title}` } : {}),
        ...(templateId === "global-english" && !model.appearance?.dateFormat ? { dateRange: formatDateRangeEn(entry) ?? entry.dateRange } : {}),
      }, fonts, { contentWidth, left, right, gapBefore: entryIndex === 0 ? 4 : 8 });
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

  if (templateId === "han-elegant") {
    pages[0]?.unshift({ type: "rect", x: left, y: paper.height - MARGIN.top - 33,
      width: contentWidth, height: 33, fill: hexToRgb("#f5f0e8") });
  }

  // ---- content streams + used codepoints ----
  const usedRegular = new Set<number>();
  const usedBold = new Set<number>();
  const pdfPages: PdfPageInput[] = pages
    .filter((page) => page.length > 0)
    .map((page) => ({
      widthPt: round2(paper.width),
      heightPt: round2(paper.height),
      content: serializeOps(page, usedRegular, usedBold, encoding),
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

type ComposeFamily = "bilingual" | "portfolio" | "rail";
type PaperSize = (typeof PAPER_PT)[keyof typeof PAPER_PT];
interface ColumnFlow {
  x: number;
  width: number;
  page: number;
  y: number;
  color: Rgb;
}

/** Draw the defining grids with vector text and rules, never a raster page. */
function layoutComposedPdf(
  model: RenderModel,
  fonts: PdfFonts,
  paper: PaperSize,
  userAccent: Rgb,
  family: ComposeFamily,
  encoding: PdfTextEncoding,
): PdfLayoutResult {
  const purple = hexToRgb("#6b4fa3");
  const accent = family === "portfolio" ? purple : userAccent;
  const pageOps: PageOp[][] = [[]];
  const left = MARGIN.left;
  const right = paper.width - MARGIN.right;
  const bodyBottom = paper.height - MARGIN.bottom;
  const continuationTop = MARGIN.top + 8;
  const ops = (page: number): PageOp[] => {
    while (pageOps.length <= page) pageOps.push([]);
    return pageOps[page]!;
  };
  const addText = (page: number, x: number, top: number, text: string, size: number, bold = false, color: Rgb = INK) => {
    if (!text) return;
    ops(page).push({ type: "text", x, y: paper.height - top - size, size, bold, color, text });
  };
  const addRule = (page: number, x1: number, x2: number, top: number, color: Rgb = HAIRLINE, width = 0.7) => {
    ops(page).push({ type: "rule", x1, x2, y: paper.height - top, color, width });
  };
  const addRect = (page: number, x: number, top: number, width: number, height: number, fill?: Rgb, stroke?: Rgb) => {
    ops(page).push({ type: "rect", x, y: paper.height - top - height, width, height, fill, stroke });
  };
  const addBackground = (page: number, x: number, top: number, width: number, height: number, fill: Rgb) => {
    ops(page).unshift({ type: "rect", x, y: paper.height - top - height, width, height, fill });
  };
  const makeFlow = (x: number, width: number, y: number, color: Rgb = INK, page = 0): ColumnFlow => ({ x, width, page, y, color });
  const ensure = (flow: ColumnFlow, height: number) => {
    if (flow.y + height <= bodyBottom || flow.y <= continuationTop) return;
    flow.page += 1;
    flow.y = continuationTop;
  };
  const paragraph = (
    flow: ColumnFlow,
    value: string,
    size = 8.5,
    bold = false,
    color: Rgb = flow.color,
    gap = 0,
    indent = 0,
  ) => {
    if (!value.trim()) return;
    const lines = wrapText(value, { size, bold, maxWidth: Math.max(20, flow.width - indent) }, fonts);
    const lineHeight = size * 1.36;
    flow.y += gap;
    for (const line of lines) {
      ensure(flow, lineHeight);
      addText(flow.page, flow.x + indent, flow.y, line, size, bold, color);
      flow.y += lineHeight;
    }
  };
  const heading = (flow: ColumnFlow, title: string) => {
    flow.y += 8;
    ensure(flow, 23);
    const darkRail = flow.color[0] === 1 && flow.color[1] === 1;
    paragraph(flow, title, 9.4, true, darkRail ? flow.color : accent);
    addRule(flow.page, flow.x, flow.x + flow.width, flow.y + 1, darkRail ? flow.color : HAIRLINE, 0.7);
    flow.y += 5;
  };
  const entry = (flow: ColumnFlow, item: RenderEntry) => {
    flow.y += 5;
    const muted = flow.color[0] === 1 && flow.color[1] === 1 ? hexToRgb("#e4e4e4") : SOFT;
    if (item.title) paragraph(flow, item.title, 8.8, true);
    if (item.subtitle) paragraph(flow, item.subtitle, 8, false, muted);
    if (item.dateRange) paragraph(flow, item.dateRange, 7.5, false, muted);
    for (const bullet of item.bullets) paragraph(flow, bullet, 8.1, false, flow.color, 2, 7);
    if (item.keywords.length > 0) paragraph(flow, `关键词：${item.keywords.join("、")}`, 7.3, false, muted, 2);
  };
  const section = (flow: ColumnFlow, title: string, entries: RenderEntry[]) => {
    if (entries.length === 0) return;
    heading(flow, title);
    for (const item of entries) entry(flow, item);
  };
  const cards = (flow: ColumnFlow, entries: RenderEntry[], cardAccent: Rgb) => {
    const gap = 12;
    const cardWidth = (flow.width - gap) / 2;
    for (let i = 0; i < entries.length; i += 2) {
      const pair = entries.slice(i, i + 2);
      const cardHeight = Math.max(...pair.map((item) => measureCard(item, cardWidth, fonts)));
      if (cardHeight + 7 > bodyBottom - continuationTop) {
        throw new Error("项目卡片超过单页可用高度，请缩短单条内容后再导出 PDF。");
      }
      ensure(flow, cardHeight + 7);
      pair.forEach((item, column) => {
        const x = flow.x + column * (cardWidth + gap);
        addRect(flow.page, x, flow.y, cardWidth, cardHeight, undefined, HAIRLINE);
        const cardFlow = makeFlow(x + 7, cardWidth - 14, flow.y + 7);
        cardFlow.page = flow.page;
        paragraph(cardFlow, item.title, 8.8, true, cardAccent);
        if (item.subtitle) paragraph(cardFlow, item.subtitle, 7.5, false, SOFT, 2);
        if (item.dateRange) paragraph(cardFlow, item.dateRange, 7.2, false, SOFT, 2);
        for (const bullet of item.bullets) paragraph(cardFlow, bullet, 7.8, false, INK, 2);
        if (item.keywords.length) paragraph(cardFlow, item.keywords.join(" · "), 7, false, cardAccent, 3);
      });
      flow.y += cardHeight + 7;
    }
  };

  const portfolioHeader = family === "portfolio";
  const headerInset = portfolioHeader ? 12 : 0;
  const headerWidth = right - left - headerInset * 2;
  const headerX = left + headerInset;
  const nameLines = wrapText(model.fullName || "（未填写姓名）", { size: 16, bold: true, maxWidth: headerWidth, keepMixedName: true }, fonts);
  const headlineLines = model.headline ? wrapText(model.headline, { size: 9, bold: false, maxWidth: headerWidth }, fonts) : [];
  const nameStep = 22;
  const headlineStep = 12.24;
  const extraName = (nameLines.length - 1) * nameStep;
  const extraHeadline = Math.max(0, headlineLines.length - 1) * headlineStep;
  const extraHeader = extraName + extraHeadline;
  const headerHeight = (portfolioHeader ? 63 : 54) + extraHeader;
  const nameTop = MARGIN.top + (portfolioHeader ? 10 : 0);
  const headlineTop = MARGIN.top + (portfolioHeader ? 32 : 21) + extraName;
  const white: Rgb = [1, 1, 1];
  if (portfolioHeader) addRect(0, left, MARGIN.top, right - left, headerHeight, purple);
  else addRule(0, left, right, MARGIN.top + 45 + extraHeader, accent, 1.2);
  nameLines.forEach((line, index) => addText(0, headerX, nameTop + index * nameStep, line, 16, true, portfolioHeader ? white : INK));
  headlineLines.forEach((line, index) => addText(0, headerX, headlineTop + index * headlineStep, line, 9, false, portfolioHeader ? white : SOFT));
  const contact = makeFlow(left, right - left, MARGIN.top + headerHeight + 6);
  if (model.contact.length > 0) {
    paragraph(contact, model.contact.join("　·　"), 7.5, false, SOFT);
    contact.y += 4;
  }
  const continueBody = contact.y + 24 > bodyBottom;
  const bodyPage = continueBody ? contact.page + 1 : contact.page;
  const bodyTop = continueBody ? continuationTop : contact.y;

  if (family === "bilingual") {
    const gap = 18;
    const colWidth = (right - left - gap) / 2;
    const zh = makeFlow(left, colWidth, bodyTop, INK, bodyPage);
    const en = makeFlow(left + colWidth + gap, colWidth, bodyTop, INK, bodyPage);
    const summaries = splitBilingual(model.summary);
    if (summaries.zh) { heading(zh, "个人总结"); paragraph(zh, summaries.zh); }
    if (summaries.en) { heading(en, "Summary"); paragraph(en, summaries.en); }
    const plan = planBilingualTwin(model);
    for (const group of plan.sections) {
      section(zh, group.zhTitle, group.entries.map((item) => item.zh));
      const enEntries = group.entries.map((item) => item.en).filter((item) =>
        Boolean(item.title || item.subtitle || item.bullets.length || item.keywords.length));
      section(en, group.enTitle, enEntries);
    }
    for (let page = bodyPage; page < pageOps.length; page += 1) {
      ops(page).push({ type: "vertical-rule", x: left + colWidth + gap / 2,
        y1: paper.height - (page === bodyPage ? bodyTop : continuationTop),
        y2: paper.height - bodyBottom, color: HAIRLINE, width: 0.8 });
    }
  } else if (family === "portfolio") {
    const main = makeFlow(left, right - left, bodyTop, INK, bodyPage);
    if (model.summary) { heading(main, "个人总结"); paragraph(main, model.summary); }
    for (const group of model.sections) {
      if (group.sectionId !== "projects") { section(main, group.title, group.entries); continue; }
      heading(main, group.title);
      cards(main, group.entries, purple);
    }
  } else {
    const railLeft = model.templateId === "stack-ledger";
    const railFraction = model.templateId === "stack-ledger" ? 0.31 : 0.28;
    const gap = 17;
    const railWidth = (right - left - gap) * railFraction;
    const mainWidth = right - left - gap - railWidth;
    const railX = railLeft ? left : left + mainWidth + gap;
    const mainX = railLeft ? left + railWidth + gap : left;
    const main = makeFlow(mainX, mainWidth, bodyTop, INK, bodyPage);
    const rail = makeFlow(railX + 7, railWidth - 14, bodyTop + 6,
      railLeft ? [1, 1, 1] : INK, bodyPage);
    const railIds = new Set(model.templateId === "sales-compass"
      ? ["skills", "languages", "education"]
      : ["skills", "languages", "certifications", "awards"]);
    if (model.summary) { heading(main, "个人总结"); paragraph(main, model.summary); }
    for (const group of model.sections) {
      if (railIds.has(group.sectionId)) section(rail, group.title, group.entries);
      else if (model.templateId === "product-case" && group.sectionId === "projects") {
        heading(main, group.title);
        cards(main, group.entries.slice(0, 2), accent);
        for (const item of group.entries.slice(2)) entry(main, item);
      }
      else section(main, group.title, group.entries);
    }
    for (let page = bodyPage; page < pageOps.length; page += 1) {
      const top = page === bodyPage ? bodyTop : continuationTop;
      addBackground(page, railX, top, railWidth, bodyBottom - top,
        railLeft ? hexToRgb("#292c30") : hexToRgb("#f3f1ec"));
    }
  }

  const usedRegular = new Set<number>();
  const usedBold = new Set<number>();
  const pages: PdfPageInput[] = pageOps.map((page) => ({
    widthPt: round2(paper.width),
    heightPt: round2(paper.height),
    content: serializeOps(page, usedRegular, usedBold, encoding),
  }));
  return { pages, fonts: { regular: [...usedRegular].sort((a, b) => a - b), bold: [...usedBold].sort((a, b) => a - b) } };
}

function measureCard(entry: RenderEntry, width: number, fonts: PdfFonts): number {
  const inner = width - 14;
  const height = (text: string, size: number, bold = false) =>
    text ? wrapText(text, { size, bold, maxWidth: inner }, fonts).length * size * 1.36 : 0;
  return 16 + height(entry.title, 8.8, true) + height(entry.subtitle ?? "", 7.5)
    + height(entry.dateRange ?? "", 7.2)
    + entry.bullets.reduce((total, line) => total + 2 + height(line, 7.8), 0)
    + height(entry.keywords.join(" · "), 7) + 9;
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

function serializeOps(ops: PageOp[], usedRegular: Set<number>, usedBold: Set<number>, encoding: PdfTextEncoding): string {
  const chunks: string[] = [];
  for (const op of ops) {
    if (op.type === "rect") {
      const commands = [];
      if (op.fill) commands.push(`${op.fill.map((c) => round2(c)).join(" ")} rg`);
      if (op.stroke) commands.push(`${op.stroke.map((c) => round2(c)).join(" ")} RG 0.7 w`);
      commands.push(`${round2(op.x)} ${round2(op.y)} ${round2(op.width)} ${round2(op.height)} re ${op.fill && op.stroke ? "B" : op.fill ? "f" : "S"}`);
      chunks.push(commands.join(" "));
      continue;
    }
    if (op.type === "vertical-rule") {
      chunks.push(`${op.color.map((c) => round2(c)).join(" ")} RG ${round2(op.width)} w ` +
        `${round2(op.x)} ${round2(op.y1)} m ${round2(op.x)} ${round2(op.y2)} l S`);
      continue;
    }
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
        `1 0 0 1 ${round2(op.x)} ${round2(op.y)} Tm <${encoding.encode(op.text)}> Tj ET`,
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
  const encoding = createPdfTextEncoding([fonts.regular, fonts.bold]);
  const layout = layoutPdf(model, fonts, options, encoding);
  return buildPdf(layout.pages, [
    { tag: "F1", weight: fonts.regular, usedCodepoints: layout.fonts.regular },
    { tag: "F2", weight: fonts.bold, usedCodepoints: layout.fonts.bold },
  ], encoding);
}
