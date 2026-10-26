import type { TextItem as PdfTextItem } from "pdfjs-dist/types/src/display/api.js";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join } from "node:path";
import { Readable } from "node:stream";
import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFName, PDFRef, PDFStream, PDFString, type PDFObject } from "pdf-lib";
import yauzl, { type Entry, type ZipFile } from "yauzl";
import { SaxesParser } from "saxes";
import { ApiError } from "./errors.js";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
/** PDF.js Node factories read these local paths; never fall back to a CDN. */
export function pdfResourceOptions(root = dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json"))): {
  cMapUrl: string; cMapPacked: true; standardFontDataUrl: string; wasmUrl: string;
} {
  for (const asset of ["cmaps", "standard_fonts/LiberationSans-Regular.ttf", "wasm", "legacy/build/pdf.worker.mjs"]) {
    if (!existsSync(join(root, asset))) throw new ApiError("PARSE_FILE_CORRUPT");
  }
  const directory = (name: string): string => `${join(root, name).replace(/\\/gu, "/")}/`;
  return { cMapUrl: directory("cmaps"), cMapPacked: true, standardFontDataUrl: directory("standard_fonts"), wasmUrl: directory("wasm") };
}
const DOCX_MAX_ENTRIES = 2_048;
const DOCX_MAX_ENTRY_BYTES = 16 * 1024 * 1024;
const DOCX_MAX_TOTAL_BYTES = 32 * 1024 * 1024;
const DOCX_MAX_RATIO = 100;
const PDF_MAX_PAGES = 200;
const PDF_MAX_OBJECTS = 100_000;
const PDF_MAX_DICTIONARY_DEPTH = 200;
const MAX_BLOCKS = 10_000;
const DOCX_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export type ResumeFileInput = Readonly<{
  fileName: string;
  mediaType: string;
  bytes: Buffer;
  options?: Readonly<{ preserveCoordinates?: boolean; includeStyleHints?: boolean; languageHint?: string }>;
  signal: AbortSignal;
}>;

export async function readLimited(stream: Readable, limit = MAX_FILE_BYTES, signal?: AbortSignal): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    for await (const value of stream) {
      if (signal?.aborted) throw new ApiError("TIMEOUT");
      const chunk = Buffer.isBuffer(value) ? value : Buffer.from(value as Uint8Array);
      size += chunk.length;
      if (size > limit) {
        stream.destroy();
        throw new ApiError("VALIDATION_PAYLOAD_TOO_LARGE", [{ path: "/file", reason: "maxBytes", limit, stage: "ingress" }]);
      }
      chunks.push(chunk);
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(signal?.aborted ? "TIMEOUT" : "PARSE_FILE_CORRUPT");
  }
  if (size === 0) throw new ApiError("VALIDATION_REQUIRED", [{ path: "/file", reason: "required", stage: "ingress" }]);
  return Buffer.concat(chunks, size);
}

function sanitizedName(fileName: string): string {
  const safe = basename([...fileName].filter((character) => {
    const code = character.codePointAt(0) ?? 0;
    return code > 31 && code !== 127;
  }).join("")).slice(0, 255);
  if (!safe) throw new ApiError("VALIDATION_SCHEMA", [{ path: "/file", reason: "filename", stage: "ingress" }]);
  return safe;
}

function assertSignature(name: string, mediaType: string, bytes: Buffer): "pdf" | "docx" {
  const lower = name.toLowerCase();
  if (mediaType === "application/pdf" && lower.endsWith(".pdf") && bytes.subarray(0, 5).toString("ascii") === "%PDF-") return "pdf";
  if (mediaType === DOCX_TYPE && lower.endsWith(".docx") && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) return "docx";
  if (mediaType !== "application/pdf" && mediaType !== DOCX_TYPE) throw new ApiError("VALIDATION_UNSUPPORTED_MEDIA_TYPE");
  throw new ApiError("SECURITY_FILE_SIGNATURE_MISMATCH");
}

function warning(code: string, message: string, severity: "warning" | "review_required" = "warning"): unknown {
  return { code, message, severity, path: null, action: null };
}

export type PdfObjectGraphScan = Readonly<{
  enumeratedObjectCount: number;
  enumeratedObjectRefs: string[];
  semanticSignals: string[];
}>;

const PDF_ACTION_TYPES = new Set(["JavaScript", "Launch", "SubmitForm", "ImportData", "GoToE", "Rendition", "Sound", "Movie"]);
const pdfName = (name: string) => PDFName.of(name);
const nameValue = (object: PDFObject | undefined): string | null => object instanceof PDFName ? object.decodeText() : null;

/**
 * Loads the xref-aware object graph with pdf-lib. No byte-level PDF lexer is used:
 * strings, comments, and arbitrary stream payloads therefore cannot manufacture
 * security syntax. pdf-lib resolves xref and object streams before enumeration.
 */
export async function scanPdfObjectGraph(bytes: Buffer, signal?: AbortSignal): Promise<PdfObjectGraphScan> {
  if (bytes.length > MAX_FILE_BYTES || signal?.aborted) throw new ApiError(signal?.aborted ? "TIMEOUT" : "SECURITY_MALICIOUS_DOCUMENT");
  let pdf: PDFDocument;
  try {
    pdf = await PDFDocument.load(new Uint8Array(bytes), { ignoreEncryption: false, throwOnInvalidObject: true, updateMetadata: false, capNumbers: true });
  } catch (error) {
    if (error instanceof Error && /encrypted/iu.test(error.message)) throw new ApiError("PARSE_FILE_ENCRYPTED");
    throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
  }
  if (signal?.aborted) throw new ApiError("TIMEOUT");
  if (pdf.isEncrypted) throw new ApiError("PARSE_FILE_ENCRYPTED");

  const indirectObjects = pdf.context.enumerateIndirectObjects();
  if (indirectObjects.length === 0) throw new ApiError("PARSE_FILE_CORRUPT");
  if (indirectObjects.length > PDF_MAX_OBJECTS) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
  const visitedObjects = new WeakSet<object>();
  const semanticSignals = new Set<string>();
  let maxDepth = 0;

  const resolve = (object: PDFObject | undefined): PDFObject | undefined => {
    if (!(object instanceof PDFRef)) return object;
    const resolved = pdf.context.lookup(object);
    if (!resolved) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
    return resolved;
  };
  const dictName = (dict: PDFDict, key: string): string | null => nameValue(resolve(dict.get(pdfName(key))));
  const isPassiveLink = (annotation: PDFDict): boolean => {
    if (dictName(annotation, "Subtype") !== "Link") return false;
    const action = resolve(annotation.get(pdfName("A")));
    if (!(action instanceof PDFDict) || dictName(action, "S") !== "URI" || action.has(pdfName("Next"))) return false;
    const uri = resolve(action.get(pdfName("URI")));
    if (!(uri instanceof PDFString || uri instanceof PDFHexString)) return false;
    const target = uri.decodeText();
    if (target !== target.trim() || [...target].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) return false;
    try {
      // Link targets are inspected only; the text parser never follows or returns them.
      return ["http:", "https:", "mailto:", "tel:"].includes(new URL(target).protocol);
    } catch { return false; }
  };
  const visit = (object: PDFObject | undefined, depth: number): void => {
    if (signal?.aborted) throw new ApiError("TIMEOUT");
    if (!object) return;
    maxDepth = Math.max(maxDepth, depth);
    if (maxDepth > PDF_MAX_DICTIONARY_DEPTH) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
    if (object instanceof PDFRef) { visit(resolve(object), depth + 1); return; }
    if (typeof object === "object") { if (visitedObjects.has(object)) return; visitedObjects.add(object); }
    if (object instanceof PDFStream) { visit(object.dict, depth + 1); return; }
    if (object instanceof PDFArray) { for (const item of object.asArray()) visit(item, depth + 1); return; }
    if (!(object instanceof PDFDict)) return;

    const type = dictName(object, "Type");
    const actionType = dictName(object, "S");
    if (PDF_ACTION_TYPES.has(actionType ?? "")) semanticSignals.add(`action:${actionType}`);
    if (type === "EmbeddedFile") semanticSignals.add("embedded-file");
    if (type === "Catalog" && object.has(pdfName("OpenAction"))) semanticSignals.add("catalog:OpenAction");
    if (object.has(pdfName("AA"))) semanticSignals.add("additional-actions");
    if (type === "Annot" && object.has(pdfName("A")) && !isPassiveLink(object)) semanticSignals.add("annotation:action");
    if (object.has(pdfName("EmbeddedFiles"))) semanticSignals.add("names:EmbeddedFiles");
    if (object.has(pdfName("JavaScript"))) semanticSignals.add("names:JavaScript");
    for (const [, value] of object.entries()) visit(value, depth + 1);
  };
  for (const [, object] of indirectObjects) visit(object, 0);
  return {
    enumeratedObjectCount: indirectObjects.length,
    enumeratedObjectRefs: indirectObjects.map(([ref]) => ref.tag).sort(),
    semanticSignals: [...semanticSignals].sort(),
  };
}

type PdfSecurityPage = Readonly<{
  getJSActions(): Promise<object | null>;
  getAnnotations(options?: { intent?: string }): Promise<Array<{ annotationType?: number }>>;
}>;

type PdfSecurityDocument = Readonly<{
  numPages: number;
  getJSActions(): Promise<object | null>;
  getAttachments(): Promise<object | null>;
  getOpenAction(): Promise<object | null>;
  getPage(pageNumber: number): Promise<PdfSecurityPage>;
}>;

function hasObjectEntries(value: object | null): boolean {
  return value !== null && Object.keys(value).length > 0;
}

export async function assertNoPdfActiveContent(document: PdfSecurityDocument, graph: PdfObjectGraphScan, activeAnnotationTypes: ReadonlySet<number>): Promise<void> {
  if (graph.semanticSignals.length > 0) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
  const [documentActions, attachments, openAction] = await Promise.all([
    document.getJSActions(), document.getAttachments(), document.getOpenAction(),
  ]);
  if (hasObjectEntries(documentActions) || hasObjectEntries(attachments) || hasObjectEntries(openAction)) {
    throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
  }
  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber);
    const [pageActions, annotations] = await Promise.all([page.getJSActions(), page.getAnnotations({ intent: "display" })]);
    if (hasObjectEntries(pageActions) || annotations.some((annotation) => annotation.annotationType !== undefined && activeAnnotationTypes.has(annotation.annotationType))) {
      throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
    }
  }
}

export type ZipSafetyState = { count: number; total: number; seen: Set<string> };
export type ZipEntryMetadata = Readonly<{ name: string; compressedSize: number; uncompressedSize: number; encrypted?: boolean }>;

export function assertDocxEntrySafe(metadata: ZipEntryMetadata, state: ZipSafetyState): string {
  state.count += 1;
  const name = metadata.name.replace(/\\/gu, "/");
  const canonical = name.toLowerCase();
  const invalidPath = name.startsWith("/") || /^[A-Za-z]:/u.test(name) || name.split("/").some((segment) => segment === "..");
  const ratio = metadata.compressedSize === 0 ? (metadata.uncompressedSize === 0 ? 1 : Number.POSITIVE_INFINITY) : metadata.uncompressedSize / metadata.compressedSize;
  if (state.count > DOCX_MAX_ENTRIES || invalidPath || state.seen.has(canonical) || metadata.encrypted === true || metadata.uncompressedSize > DOCX_MAX_ENTRY_BYTES || state.total + metadata.uncompressedSize > DOCX_MAX_TOTAL_BYTES || ratio > DOCX_MAX_RATIO) {
    throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
  }
  state.seen.add(canonical);
  state.total += metadata.uncompressedSize;
  return canonical;
}


/** Coalesce adjacent horizontal PDF glyphs in content order, never by sorting.
 * PDF text items are drawing operations, so a producer may emit one per letter.
 * Keep uncertain gaps, baselines, directions and rotations as separate blocks.
 */
function coalescePdfTextItems(items: ReadonlyArray<PdfTextItem>) {
  const groups: Array<PdfTextItem> = [];
  let previous: PdfTextItem | undefined;
  let baseline = 0;
  for (const item of items) {
    if (!item.str.trim()) {
      if (item.hasEOL) previous = undefined;
      continue;
    }
    const group = groups.at(-1);
    // A small c-axis shear is oblique type; b-axis rotation still breaks the run.
    const horizontal = (value: typeof item) => value.dir === 'ltr' && value.transform[0] > 0 && value.transform[3] > 0 && Math.abs(value.transform[1]) < 0.001 && Math.abs(value.transform[2]) <= value.transform[3] * 0.5;
    const height = previous ? Math.min(previous.height, item.height) : 0;
    const gap = previous ? item.transform[4] - previous.transform[4] - previous.width : Infinity;
    const adjacent = previous && group && height > 0 && horizontal(previous) && horizontal(item) &&
      Math.abs(previous.height - item.height) <= height * 0.15 &&
      Math.abs(baseline - item.transform[5]) <= height * 0.1 &&
      gap >= -height * 0.1 && gap <= height * 0.5 &&
      group.str.length + item.str.length < 20000;
    if (adjacent && group) {
      const separator = gap > height * 0.15 && !/\s$/u.test(group.str) && !/^\s/u.test(item.str) ? ' ' : '';
      group.str += separator + item.str;
      const x = Math.min(group.transform[4], item.transform[4]);
      const y = Math.min(group.transform[5], item.transform[5]);
      group.width = Math.max(group.transform[4] + group.width, item.transform[4] + item.width) - x;
      group.height = Math.max(group.transform[5] + group.height, item.transform[5] + item.height) - y;
      group.transform[4] = x;
      group.transform[5] = y;
    } else {
      groups.push({ ...item, transform: [...item.transform] });
      baseline = item.transform[5];
    }
    previous = item.hasEOL ? undefined : item;
  }
  return groups;
}

async function parsePdf(input: ResumeFileInput): Promise<unknown> {
  try {
    // This strict, xref-aware parse is deliberately before PDF.js: disagreement
    // (including a security-parser failure) fails closed and cannot import text.
    const graph = await scanPdfObjectGraph(input.bytes, input.signal);
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = pdfjs.getDocument({
      ...pdfResourceOptions(),
      data: new Uint8Array(input.bytes), isEvalSupported: false, disableFontFace: true,
      useWorkerFetch: false, disableAutoFetch: true, disableStream: true,
    });
    const onAbort = () => task.destroy();
    input.signal.addEventListener("abort", onAbort, { once: true });
    try {
      const document = await task.promise;
      if (document.numPages > PDF_MAX_PAGES) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
      const activeAnnotationTypes = new Set([
        pdfjs.AnnotationType.FILEATTACHMENT, pdfjs.AnnotationType.SOUND, pdfjs.AnnotationType.MOVIE,
        pdfjs.AnnotationType.SCREEN, pdfjs.AnnotationType.THREED,
      ]);
      await assertNoPdfActiveContent(document, graph, activeAnnotationTypes);
      const blocks: unknown[] = [];
      const warnings: unknown[] = [];
      let rawItemCount = 0;
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
        if (input.signal.aborted) throw new ApiError("TIMEOUT");
        const page = await document.getPage(pageNumber);
        const content = await page.getTextContent({ disableNormalization: false });
        const items = content.items.filter((item): item is PdfTextItem => "str" in item && typeof item.str === "string");
        rawItemCount += items.filter((item) => item.str.trim().length > 0).length;
        if (rawItemCount > MAX_BLOCKS) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
        const xValues = items.map((item) => item.transform[4] ?? 0).sort((a, b) => a - b);
        if (xValues.length >= 6 && (xValues.at(-1)! - xValues[0]!) > (page.view[2] ?? 0) * 0.45) {
          warnings.push(warning("PARSE_FILE_ORDER_UNCERTAIN", "检测到可能的多栏布局，文本顺序需要重点校对", "review_required"));
        }
        for (const item of coalescePdfTextItems(items)) {
          if (blocks.length >= MAX_BLOCKS) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
          blocks.push({
            blockId: randomUUID(), blockIndex: blocks.length, pageNumber, text: item.str.trim(),
            bbox: input.options?.preserveCoordinates === false ? null : { x: item.transform[4] ?? 0, y: item.transform[5] ?? 0, width: Math.max(0, item.width), height: Math.max(0, item.height) },
            styleHints: [], confidence: warnings.length > 0 ? 0.75 : 0.98, warnings: [],
          });
        }
        page.cleanup();
      }
      if (blocks.length === 0) throw new ApiError("PARSE_FILE_NO_TEXT");
      return { mediaType: "application/pdf", sizeBytes: input.bytes.length, pageCount: document.numPages, blocks, warnings };
    } finally {
      input.signal.removeEventListener("abort", onAbort);
      await task.destroy().catch(() => undefined);
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const name = error instanceof Error ? error.name : "";
    if (/Password/iu.test(name)) throw new ApiError("PARSE_FILE_ENCRYPTED");
    if (input.signal.aborted) throw new ApiError("TIMEOUT");
    throw new ApiError("PARSE_FILE_CORRUPT");
  }
}

function openZip(bytes: Buffer): Promise<ZipFile> {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(bytes, { lazyEntries: true, validateEntrySizes: true, decodeStrings: true }, (error, zip) => {
      if (error || !zip) reject(new ApiError("PARSE_FILE_CORRUPT"));
      else resolve(zip);
    });
  });
}

function readEntry(zip: ZipFile, entry: Entry, signal: AbortSignal): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    zip.openReadStream(entry, (error, stream) => {
      if (error || !stream) { reject(new ApiError("PARSE_FILE_CORRUPT")); return; }
      void readLimited(stream, DOCX_MAX_ENTRY_BYTES, signal).then(resolve, reject);
    });
  });
}

async function docxEntries(bytes: Buffer, signal: AbortSignal): Promise<Map<string, Buffer>> {
  const zip = await openZip(bytes);
  const output = new Map<string, Buffer>();
  const safety: ZipSafetyState = { seen: new Set<string>(), count: 0, total: 0 };
  return new Promise((resolve, reject) => {
    const fail = (error: unknown) => { zip.close(); reject(error instanceof ApiError ? error : new ApiError("PARSE_FILE_CORRUPT")); };
    zip.on("error", fail);
    zip.on("entry", (entry: Entry) => {
      void (async () => {
        if (signal.aborted) throw new ApiError("TIMEOUT");
        const name = entry.fileName.replace(/\\/gu, "/");
        const canonical = assertDocxEntrySafe({ name, compressedSize: entry.compressedSize, uncompressedSize: entry.uncompressedSize, encrypted: (entry.generalPurposeBitFlag & 0x1) !== 0 }, safety);
        if (/^(?:word\/(?:document\.xml|numbering\.xml|styles\.xml|_rels\/document\.xml\.rels)|\[content_types\]\.xml|_rels\/\.rels)$/iu.test(name)) {
          output.set(canonical, await readEntry(zip, entry, signal));
        }
        // Ordinary customXml metadata is not consumed. Every entry still passes
        // the ZIP budget/path checks above; active Office payloads remain blocked.
        if (/^word\/(?:vbaProject\.bin|embeddings\/|activeX\/)/iu.test(name)) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
        zip.readEntry();
      })().catch(fail);
    });
    zip.on("end", () => {
      zip.close();
      if (!safety.seen.has("[content_types].xml") || !safety.seen.has("_rels/.rels") || !safety.seen.has("word/document.xml")) reject(new ApiError("PARSE_FILE_CORRUPT"));
      else resolve(output);
    });
    zip.readEntry();
  });
}

export function parseDocxXml(xml: string): Array<{ text: string; styleHints: string[] }> {
  const blocks: Array<{ text: string; styleHints: string[] }> = [];
  const parser = new SaxesParser({ xmlns: false });
  let paragraphDepth = 0;
  let tableDepth = 0;
  let inText = false;
  let text = "";
  let list = false;
  let hyperlink = false;
  parser.on("doctype", () => { throw new ApiError("SECURITY_MALICIOUS_DOCUMENT"); });
  parser.on("opentag", (tag) => {
    if (tag.name === "w:p") { paragraphDepth += 1; if (paragraphDepth === 1) { text = ""; list = false; hyperlink = false; } }
    if (tag.name === "w:tbl") tableDepth += 1;
    if (tag.name === "w:hyperlink" && paragraphDepth > 0) hyperlink = true;
    if (tag.name === "w:numPr" && paragraphDepth > 0) list = true;
    if (tag.name === "w:t" && paragraphDepth > 0) inText = true;
    if (tag.name === "w:tab" && paragraphDepth > 0) text += "\t";
    if (tag.name === "w:br" && paragraphDepth > 0) text += "\n";
  });
  parser.on("text", (value) => { if (inText) text += value; });
  parser.on("closetag", (tag) => {
    if (tag.name === "w:t") inText = false;
    if (tag.name === "w:tbl") tableDepth = Math.max(0, tableDepth - 1);
    if (tag.name === "w:p") {
      paragraphDepth = Math.max(0, paragraphDepth - 1);
      const normalized = text.replace(/[ \t]+/gu, " ").replace(/\n{3,}/gu, "\n\n").trim();
      if (paragraphDepth === 0 && normalized) {
        const styleHints = [...(list ? ["list"] : []), ...(tableDepth > 0 ? ["table"] : []), ...(hyperlink ? ["hyperlink"] : [])];
        blocks.push({ text: normalized, styleHints });
      }
    }
  });
  parser.on("error", () => { throw new ApiError("PARSE_FILE_CORRUPT"); });
  parser.write(xml).close();
  return blocks;
}

function assertDocxRelationshipsSafe(xml: string): void {
  if (!xml.trim()) return;
  const parser = new SaxesParser({ xmlns: true });
  parser.on("doctype", () => { throw new ApiError("SECURITY_MALICIOUS_DOCUMENT"); });
  parser.on("error", () => { throw new ApiError("PARSE_FILE_CORRUPT"); });
  parser.on("opentag", tag => {
    if (tag.local !== "Relationship") return;
    const mode = tag.attributes.TargetMode?.value.trim().toLowerCase();
    const type = tag.attributes.Type?.value.trim() ?? "";
    // A passive external hyperlink and a separate embedded portrait must not
    // combine into a false positive. Targets are inspected, never requested.
    if (mode === "external" && /\/(?:image|oleObject|package|attachedTemplate)$/iu.test(type)) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
  });
  parser.write(xml).close();
}

async function parseDocx(input: ResumeFileInput): Promise<unknown> {
  const entries = await docxEntries(input.bytes, input.signal);
  const documentXml = entries.get("word/document.xml");
  if (!documentXml) throw new ApiError("PARSE_FILE_CORRUPT");
  const rels = entries.get("word/_rels/document.xml.rels")?.toString("utf8") ?? "";
  assertDocxRelationshipsSafe(rels);
  const parsed = parseDocxXml(documentXml.toString("utf8"));
  if (parsed.length === 0) throw new ApiError("PARSE_FILE_NO_TEXT");
  const blocks = parsed.slice(0, MAX_BLOCKS).map((block, blockIndex) => ({
    blockId: randomUUID(), blockIndex, pageNumber: null, text: block.text, bbox: null,
    styleHints: input.options?.includeStyleHints === false ? [] : block.styleHints,
    confidence: 0.98, warnings: [],
  }));
  if (parsed.length > MAX_BLOCKS) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
  return { mediaType: DOCX_TYPE, sizeBytes: input.bytes.length, pageCount: null, blocks, warnings: [] };
}

export async function parseResumeFile(input: ResumeFileInput): Promise<unknown> {
  if (input.bytes.length > MAX_FILE_BYTES) throw new ApiError("VALIDATION_PAYLOAD_TOO_LARGE");
  if (input.signal.aborted) throw new ApiError("TIMEOUT");
  const name = sanitizedName(input.fileName);
  const type = assertSignature(name, input.mediaType.toLowerCase().split(";", 1)[0]!, input.bytes);
  return type === "pdf" ? parsePdf(input) : parseDocx(input);
}
