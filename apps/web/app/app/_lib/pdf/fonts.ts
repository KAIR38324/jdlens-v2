/**
 * Font asset loading + measurement for the browser-side PDF writer (F05).
 *
 * Assets under /fonts/pdf/ are local Noto Sans and Serif SC subsets (OFL 1.1),
 * pre-deflated with zlib — the writer embeds them with /Filter /FlateDecode
 * exactly as served, so no runtime inflation is needed. metrics.json carries
 * units-per-em, global metrics and a {codepoint: [gid, advanceWidth]} table
 * used for line breaking, the /W array and the CIDToGIDMap stream.
 */

import hanCoverage from "./han-extension-v3.json";

export interface PdfFontMetrics {
  postScriptName: string;
  unitsPerEm: number;
  ascent: number;
  descent: number;
  capHeight: number;
  bbox: [number, number, number, number];
  italicAngle: number;
  stemV: number;
  flags: number;
  /** Uncompressed TTF byte length (FontFile2 /Length1). */
  ttfLength: number;
  deflatedLength: number;
  /** Decimal codepoint -> [glyphId, advanceWidth in font units]. */
  glyphs: Record<string, [number, number]>;
}

export interface PdfFontWeight {
  metrics: PdfFontMetrics;
  /** zlib-deflated subset TTF, embedded verbatim. */
  deflatedTtf: Uint8Array;
}

export interface PdfFonts {
  regular: PdfFontWeight;
  bold: PdfFontWeight;
}

export type PdfFontRole = keyof PdfFonts | "serif";

/** Injectable asset source so unit tests can read from disk. */
export interface PdfFontSource {
  json(url: string): Promise<unknown>;
  bytes(url: string): Promise<Uint8Array>;
}

const browserSource: PdfFontSource = {
  async json(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`字体度量加载失败：HTTP ${res.status}`);
    return res.json() as Promise<unknown>;
  },
  async bytes(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`字体文件加载失败：HTTP ${res.status}`);
    return new Uint8Array(await res.arrayBuffer());
  },
};

interface MetricsFile {
  regular: PdfFontMetrics;
  bold: PdfFontMetrics;
}

let cached: Promise<PdfFonts> | null = null;
let cachedSerif: Promise<PdfFontWeight> | null = null;
const hanFonts = new Map<PdfFontRole, Promise<PdfFontWeight>>();
const additionalHan = new Set(hanCoverage.characters);

export const PDF_SERIF_FAMILY = "JDLens Noto Serif SC";
export const HAN_SANS_FAMILY = "JDLens Han Sans";
export const HAN_SERIF_FAMILY = "JDLens Han Serif";
export const HAN_UNICODE_RANGE = hanCoverage.unicodeRange;

export function needsHanFont(text: string): boolean {
  for (const character of text) {
    if (additionalHan.has(character)) return true;
  }
  return false;
}

/** Load (once) the two subset weights + metrics. Export-time only. */
export function loadPdfFonts(source: PdfFontSource = browserSource): Promise<PdfFonts> {
  if (!cached) {
    cached = (async () => {
      const base = "/fonts/pdf";
      const metrics = (await source.json(`${base}/metrics.json`)) as MetricsFile;
      const [regular, bold] = await Promise.all([
        source.bytes(`${base}/NotoSansSC-Regular.subset.ttf.z`),
        source.bytes(`${base}/NotoSansSC-Bold.subset.ttf.z`),
      ]);
      return {
        regular: { metrics: metrics.regular, deflatedTtf: regular },
        bold: { metrics: metrics.bold, deflatedTtf: bold },
      };
    })();
    // A failed load must not poison later attempts.
    cached.catch(() => {
      cached = null;
    });
  }
  return cached;
}

/** The serif heading face is fetched only by templates that use it. */
export function loadPdfSerifFont(source: PdfFontSource = browserSource): Promise<PdfFontWeight> {
  if (!cachedSerif) {
    cachedSerif = Promise.all([
      source.json("/fonts/pdf/serif-metrics.json"),
      source.bytes("/fonts/pdf/NotoSerifSC-SemiBold.subset.ttf.z"),
    ]).then(([metrics, deflatedTtf]) => ({ metrics: metrics as PdfFontMetrics, deflatedTtf }));
    cachedSerif.catch(() => { cachedSerif = null; });
  }
  return cachedSerif;
}

/** Load the broader face only for a role that uses one of its extra glyphs. */
export function loadHanPdfFont(role: PdfFontRole, source: PdfFontSource = browserSource): Promise<PdfFontWeight> {
  const cachedFont = hanFonts.get(role);
  if (cachedFont) return cachedFont;
  const asset = `/fonts/pdf/han-extension-v3-${role}`;
  const font = Promise.all([source.json(`${asset}.json`), source.bytes(`${asset}.ttf.z`)])
    .then(([metrics, deflatedTtf]) => ({ metrics: metrics as PdfFontMetrics, deflatedTtf }));
  hanFonts.set(role, font);
  font.catch(() => {
    if (hanFonts.get(role) === font) hanFonts.delete(role);
  });
  return font;
}

/** Reset the module cache (tests). */
export function resetPdfFontCache(): void {
  cached = null;
  cachedSerif = null;
  hanFonts.clear();
}

/** Actionable preflight error: characters outside the embedded subset. */
export class PdfUnsupportedCharsError extends Error {
  readonly chars: string[];
  constructor(chars: string[]) {
    super(
      `以下字符不在内嵌字体子集内，无法导出：${chars.join(" ")}。请删除或替换后重试。`,
    );
    this.name = "PdfUnsupportedCharsError";
    this.chars = chars;
  }
}

/** Sorted unique characters of `text` missing from the weight's subset. */
export function findUnsupportedChars(weight: PdfFontWeight, text: string): string[] {
  const missing = new Set<string>();
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if ((cp >= 0xd800 && cp <= 0xdfff) || !(String(cp) in weight.metrics.glyphs)) missing.add(ch);
  }
  return [...missing].sort();
}

/** Advance width of `text` at `sizePt`, in PDF points. */
export function measureWidth(
  weight: PdfFontWeight,
  text: string,
  sizePt: number,
): number {
  const { unitsPerEm, glyphs } = weight.metrics;
  let units = 0;
  for (const ch of text) {
    const entry = glyphs[String(ch.codePointAt(0) ?? 0)];
    units += entry ? entry[1] : unitsPerEm; // preflight guards; fallback = full width
  }
  return (units / unitsPerEm) * sizePt;
}
