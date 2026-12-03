/**
 * Minimal PDF 1.7 assembler (F05): pages with text content streams and
 * Type0 / Identity-H CIDFontType2 fonts (CID = Unicode codepoint).
 *
 * Deterministic by construction: fixed object order, no timestamps, no
 * random ids — the same inputs always produce byte-identical output, which
 * keeps tests and perf measurements reproducible.
 */

import { contactWebUrl } from "../render/contact-url";
import type { PdfFontWeight } from "./fonts";

interface PdfLinkInput {
  uri: string;
  /** Bounds in points from the top-left of the paper. */
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface PdfPageInput {
  widthPt: number;
  heightPt: number;
  /** Content stream ops (ASCII: hex glyph strings only). */
  content: string;
  links?: PdfLinkInput[];
}

export interface PdfFontInput {
  /** Resource name, e.g. "F1". */
  tag: string;
  weight: PdfFontWeight;
  /** Sorted unique codepoints rendered with this weight. */
  usedCodepoints: number[];
}

interface StreamBody {
  dict: string;
  data: Uint8Array;
}

type ObjectBody = string | StreamBody;

const encoder = new TextEncoder();

function hex16(value: number): string {
  return value.toString(16).padStart(4, "0");
}

/** /W array: runs of consecutive codepoints with their widths. */
function widthsArray(weight: PdfFontWeight, cids: readonly number[]): string {
  const { glyphs, unitsPerEm } = weight.metrics;
  const parts: string[] = [];
  let i = 0;
  while (i < cids.length) {
    let j = i;
    while (j + 1 < cids.length && cids[j + 1] === cids[j]! + 1) j += 1;
    const widths: number[] = [];
    for (let k = i; k <= j; k += 1) {
      const entry = glyphs[String(cids[k])];
      widths.push(Math.round(((entry ? entry[1] : unitsPerEm) / unitsPerEm) * 1000));
    }
    parts.push(`${cids[i]} [${widths.join(" ")}]`);
    i = j + 1;
  }
  return `[${parts.join(" ")}]`;
}

/** CIDToGIDMap: big-endian uint16 gid per CID, from 0 to max used CID. */
function cidToGidMap(weight: PdfFontWeight, cids: readonly number[]): Uint8Array {
  const max = cids.length > 0 ? cids[cids.length - 1]! : 0;
  const map = new Uint8Array((max + 1) * 2);
  const view = new DataView(map.buffer);
  for (const cid of cids) {
    const entry = weight.metrics.glyphs[String(cid)];
    view.setUint16(cid * 2, entry ? entry[0] : 0);
  }
  return map;
}

/** ToUnicode CMap — identity mapping (CID == codepoint), chunked bfchar. */
function toUnicodeCMap(cids: readonly number[]): string {
  const lines: string[] = [
    "/CIDInit /ProcSet findresource begin",
    "12 dict begin",
    "begincmap",
    "/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def",
    "/CMapName /JDLens-UCS def",
    "/CMapType 2 def",
    "1 begincodespacerange",
    "<0000> <FFFF>",
    "endcodespacerange",
  ];
  for (let i = 0; i < cids.length; i += 100) {
    const chunk = cids.slice(i, i + 100);
    lines.push(`${chunk.length} beginbfchar`);
    for (const cid of chunk) lines.push(`<${hex16(cid)}> <${hex16(cid)}>`);
    lines.push("endbfchar");
  }
  lines.push("endcmap", "CMapName currentdict /CMap defineresource pop", "end", "end");
  return lines.join("\n");
}

function streamObject(dict: string, data: Uint8Array): StreamBody {
  return { dict, data };
}

function linkAnnotation(link: PdfLinkInput, { widthPt, heightPt }: PdfPageInput): string | undefined {
  const uri = contactWebUrl(link.uri);
  if (!uri || ![link.left, link.right, link.top, link.bottom].every(Number.isFinite)) return;
  const rect = [
    Math.max(0, link.left),
    Math.max(0, heightPt - link.bottom),
    Math.min(widthPt, link.right),
    Math.min(heightPt, heightPt - link.top),
  ].map(value => Number(value.toFixed(3)));
  if (rect[2]! <= rect[0]! || rect[3]! <= rect[1]!) return;
  const hex = Array.from(encoder.encode(uri), byte => byte.toString(16).padStart(2, "0")).join("");
  return `<< /Type /Annot /Subtype /Link /Rect [${rect.join(" ")}] /Border [0 0 0] /A << /S /URI /URI <${hex}> >> >>`;
}

/**
 * Assemble the full PDF. `fonts` are shared by all pages; the BaseFont tag
 * marks the font as an embedded subset per PDF convention.
 */
export function buildPdf(pages: PdfPageInput[], fonts: PdfFontInput[]): Uint8Array {
  if (pages.length === 0) throw new Error("PDF 至少需要一个页面");
  const objects: ObjectBody[] = [];
  const add = (body: ObjectBody): number => objects.push(body) && objects.length;

  // Object numbering: catalog=1, pages=2, then per-font chains, then pages.
  const catalogId = add("");
  const pagesId = add("");

  const fontResourceEntries: string[] = [];
  for (const font of fonts) {
    const { weight, usedCodepoints } = font;
    const { metrics } = weight;
    const baseName = `JDLENS+${metrics.postScriptName ?? "NotoSansSC"}`;

    // The pre-deflated subset TTF is embedded verbatim: zlib == FlateDecode.
    const fontFileId = add(
      streamObject(
        `<< /Length ${weight.deflatedTtf.length} /Filter /FlateDecode ` +
          `/Length1 ${metrics.ttfLength} >>`,
        weight.deflatedTtf,
      ),
    );
    const descriptorId = add(
      `<< /Type /FontDescriptor /FontName /${baseName} /Flags ${metrics.flags} ` +
        `/FontBBox [${metrics.bbox.join(" ")}] /ItalicAngle ${metrics.italicAngle} ` +
        `/Ascent ${metrics.ascent} /Descent ${metrics.descent} ` +
        `/CapHeight ${metrics.capHeight} /StemV ${metrics.stemV} ` +
        `/FontFile2 ${fontFileId} 0 R >>`,
    );
    const cidMap = cidToGidMap(weight, usedCodepoints);
    const cidMapId = add(streamObject(`<< /Length ${cidMap.length} >>`, cidMap));
    const cidFontId = add(
      `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${baseName} ` +
        `/CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> ` +
        `/FontDescriptor ${descriptorId} 0 R /CIDToGIDMap ${cidMapId} 0 R /DW 1000 ` +
        `/W ${widthsArray(weight, usedCodepoints)} >>`,
    );
    const toUnicode = encoder.encode(toUnicodeCMap(usedCodepoints));
    const toUnicodeId = add(
      streamObject(`<< /Length ${toUnicode.length} >>`, toUnicode),
    );
    const type0Id = add(
      `<< /Type /Font /Subtype /Type0 /BaseFont /${baseName} /Encoding /Identity-H ` +
        `/DescendantFonts [${cidFontId} 0 R] /ToUnicode ${toUnicodeId} 0 R >>`,
    );
    fontResourceEntries.push(`/${font.tag} ${type0Id} 0 R`);
  }

  const pageIds: number[] = [];
  for (const page of pages) {
    const contentBytes = encoder.encode(page.content);
    const contentId = add(
      streamObject(`<< /Length ${contentBytes.length} >>`, contentBytes),
    );
    const annotations = page.links?.flatMap(link => {
      const body = linkAnnotation(link, page);
      return body ? [`${add(body)} 0 R`] : [];
    }) ?? [];
    const pageId = add(
      `<< /Type /Page /Parent ${pagesId} 0 R ` +
        `/MediaBox [0 0 ${page.widthPt} ${page.heightPt}] ` +
        `/Resources << /Font << ${fontResourceEntries.join(" ")} >> >> ` +
        (annotations.length ? `/Annots [${annotations.join(" ")}] ` : "") +
        `/Contents ${contentId} 0 R >>`,
    );
    pageIds.push(pageId);
  }

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] =
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] ` +
    `/Count ${pageIds.length} >>`;

  // ---- serialize ----
  const chunks: Uint8Array[] = [encoder.encode("%PDF-1.7\n%\xE2\xE3\xCF\xD3\n")];
  const offsets: number[] = [0];
  let position = chunks[0]!.length;
  const push = (part: string | Uint8Array) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    chunks.push(bytes);
    position += bytes.length;
  };
  objects.forEach((body, index) => {
    offsets.push(position);
    push(`${index + 1} 0 obj\n`);
    if (typeof body === "string") {
      push(`${body}\nendobj\n`);
    } else {
      push(`${body.dict}\nstream\n`);
      push(body.data);
      push("\nendstream\nendobj\n");
    }
  });

  const xrefStart = position;
  push(`xref\n0 ${objects.length + 1}\n`);
  push("0000000000 65535 f \n");
  for (let i = 1; i <= objects.length; i += 1) {
    push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  push(
    `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\n` +
      `startxref\n${xrefStart}\n%%EOF\n`,
  );

  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let cursor = 0;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return out;
}
