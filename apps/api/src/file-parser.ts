import { randomUUID } from "node:crypto";
import { basename } from "node:path";
import { Readable } from "node:stream";
import { inflateSync } from "node:zlib";
import yauzl, { type Entry, type ZipFile } from "yauzl";
import { SaxesParser } from "saxes";
import { ApiError } from "./errors.js";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
const DOCX_MAX_ENTRIES = 2_048;
const DOCX_MAX_ENTRY_BYTES = 16 * 1024 * 1024;
const DOCX_MAX_TOTAL_BYTES = 32 * 1024 * 1024;
const DOCX_MAX_RATIO = 100;
const PDF_MAX_PAGES = 200;
const PDF_MAX_OBJECTS = 100_000;
const PDF_MAX_DICTIONARY_DEPTH = 200;
const PDF_MAX_OBJECT_STREAM_BYTES = 32 * 1024 * 1024;
const PDF_MAX_OBJECT_STREAMS = 2_048;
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

export function pdfSafetyScan(bytes: Buffer): void {
  const source = bytes.toString("latin1");
  const objectCount = (source.match(/\bobj\b/gu) ?? []).length;
  if (objectCount > PDF_MAX_OBJECTS) {
    throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
  }
  let depth = 0;
  let maxDepth = 0;
  for (const token of source.match(/<<|>>/gu) ?? []) {
    depth += token === "<<" ? 1 : -1;
    maxDepth = Math.max(maxDepth, depth);
    if (depth < 0 || maxDepth > PDF_MAX_DICTIONARY_DEPTH) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
  }
  if (/\/Encrypt\b/gu.test(source)) throw new ApiError("PARSE_FILE_ENCRYPTED");
}

export function decodedPdfActiveNames(bytes: Buffer): string[] {
  const watched = new Set(["JavaScript", "JS", "Launch", "EmbeddedFile", "OpenAction", "SubmitForm"]);
  return lexPdf(bytes.toString("latin1")).filter((token) => token.kind === "name" && watched.has(token.value)).map((token) => token.value);
}

const ACTIVE_PDF_NAMES = new Set(["JavaScript", "JS", "Launch", "SubmitForm", "ImportData", "EmbeddedFile"]);
type PdfToken = Readonly<{ kind: "name" | "number" | "keyword" | "delimiter"; value: string; start: number; end: number }>;
const pdfWhitespace = /[\0\t\n\f\r ]/u;
const pdfDelimiter = /[()<>[\]{}/%]/u;
const decodePdfName = (value: string) => value.replace(/#([0-9a-f]{2})/giu, (_token, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)));

/** Bounded lexical scanner: comments and strings are skipped, while Name tokens are decoded per PDF #hh rules. */
export function lexPdf(source: string): PdfToken[] {
  const tokens: PdfToken[] = [];
  for (let index = 0; index < source.length;) {
    const start = index; const character = source[index]!;
    if (pdfWhitespace.test(character)) { index += 1; continue; }
    if (character === "%") { while (index < source.length && !/[\r\n]/u.test(source[index]!)) index += 1; continue; }
    if (character === "(") { let depth = 1; index += 1; while (index < source.length && depth > 0) { if (source[index] === "\\") index += 2; else { if (source[index] === "(") depth += 1; if (source[index] === ")") depth -= 1; index += 1; } } continue; }
    if (character === "<" && source[index + 1] !== "<") { index += 1; while (index < source.length && source[index] !== ">") index += 1; index += 1; continue; }
    if (character === "/") { index += 1; while (index < source.length && !pdfWhitespace.test(source[index]!) && !pdfDelimiter.test(source[index]!)) index += 1; tokens.push({ kind: "name", value: decodePdfName(source.slice(start + 1, index)), start, end: index }); continue; }
    if (source.startsWith("<<", index) || source.startsWith(">>", index)) { index += 2; tokens.push({ kind: "delimiter", value: source.slice(start, index), start, end: index }); continue; }
    if (pdfDelimiter.test(character)) { index += 1; tokens.push({ kind: "delimiter", value: character, start, end: index }); continue; }
    while (index < source.length && !pdfWhitespace.test(source[index]!) && !pdfDelimiter.test(source[index]!)) index += 1;
    const value = source.slice(start, index); tokens.push({ kind: /^[-+]?\d+(?:\.\d+)?$/u.test(value) ? "number" : "keyword", value, start, end: index });
  }
  return tokens;
}

function decodedPdfNames(source: string): string[] { return lexPdf(source).filter((token) => token.kind === "name" && ACTIVE_PDF_NAMES.has(token.value)).map((token) => token.value); }

export type PdfObjectGraphScan = Readonly<{
  directObjectCount: number;
  compressedObjectCount: number;
  objectStreamCount: number;
  inflatedBytes: number;
  activeNames: string[];
}>;

/**
 * Inspects every physically present indirect object and every object contained in a
 * Flate object stream. It deliberately does not trust PDF.js convenience APIs:
 * xref streams may point at objects that those APIs do not expose (notably /Launch).
 * Inflating is bounded both per stream and cumulatively before any decoded bytes are
 * retained, so this scanner cannot turn a small PDF into an unbounded allocation.
 */
export function scanPdfObjectGraph(bytes: Buffer): PdfObjectGraphScan {
  const source = bytes.toString("latin1");
  const activeNames = new Set(decodedPdfNames(source));
  const tokens = lexPdf(source);
  const objects = tokens.flatMap((token, index) => token.kind === "number" && tokens[index + 1]?.kind === "number" && tokens[index + 2]?.kind === "keyword" && tokens[index + 2]?.value === "obj" ? [{ start: token.start, bodyStart: tokens[index + 2]!.end, tokenIndex: index + 3 }] : []);
  if (objects.length > PDF_MAX_OBJECTS) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
  let compressedObjectCount = 0;
  let objectStreamCount = 0;
  let inflatedBytes = 0;
  for (let index = 0; index < objects.length; index += 1) {
    const object = objects[index]!; const objectEnd = objects[index + 1]?.start ?? source.length;
    const objectTokens = tokens.slice(object.tokenIndex).filter((token) => token.start < objectEnd);
    const streamIndex = objectTokens.findIndex((token) => token.kind === "keyword" && token.value === "stream");
    if (streamIndex < 0) continue;
    const dictionaryTokens = objectTokens.slice(0, streamIndex);
    const pairValue = (key: string) => { const keyIndex = dictionaryTokens.findIndex((token) => token.kind === "name" && token.value === key); return keyIndex >= 0 ? dictionaryTokens[keyIndex + 1] : undefined; };
    if (pairValue("Type")?.kind !== "name" || pairValue("Type")?.value !== "ObjStm") continue;
    objectStreamCount += 1;
    const filter = pairValue("Filter");
    if (objectStreamCount > PDF_MAX_OBJECT_STREAMS || filter?.kind !== "name" || !["FlateDecode", "Fl"].includes(filter.value)) {
      throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
    }
    const length = Number.parseInt(pairValue("Length")?.value ?? "", 10);
    const first = Number.parseInt(pairValue("First")?.value ?? "", 10);
    const count = Number.parseInt(pairValue("N")?.value ?? "", 10);
    if (!Number.isSafeInteger(length) || !Number.isSafeInteger(first) || !Number.isSafeInteger(count) || length < 1 || first < 1 || count < 1 || count > PDF_MAX_OBJECTS) {
      throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
    }
    let payloadStart = objectTokens[streamIndex]!.end; while (payloadStart < bytes.length && /[\r\n ]/u.test(source[payloadStart]!)) payloadStart += 1;
    const payload = bytes.subarray(payloadStart, payloadStart + length);
    if (payload.length !== length || inflatedBytes >= PDF_MAX_OBJECT_STREAM_BYTES) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
    let decoded: Buffer;
    try {
      decoded = inflateSync(payload, { maxOutputLength: PDF_MAX_OBJECT_STREAM_BYTES - inflatedBytes });
    } catch {
      throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
    }
    inflatedBytes += decoded.length;
    const decodedSource = decoded.toString("latin1");
    const header = decodedSource.slice(0, first).trim().split(/\s+/u);
    if (header.length !== count * 2 || header.some((entry) => !/^\d+$/u.test(entry))) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
    const offsets = header.filter((_entry, headerIndex) => headerIndex % 2 === 1).map((entry) => Number.parseInt(entry, 10));
    if (offsets.some((offset, offsetIndex) => !Number.isSafeInteger(offset) || offset < 0 || offset >= decoded.length - first || (offsetIndex > 0 && offset <= offsets[offsetIndex - 1]!))) {
      throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
    }
    compressedObjectCount += count;
    if (objects.length + compressedObjectCount > PDF_MAX_OBJECTS) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
    for (const name of decodedPdfNames(decodedSource.slice(first))) activeNames.add(name);
  }
  return { directObjectCount: objects.length, compressedObjectCount, objectStreamCount, inflatedBytes, activeNames: [...activeNames].sort() };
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

export async function assertNoPdfActiveContent(document: PdfSecurityDocument, bytes: Buffer, activeAnnotationTypes: ReadonlySet<number>): Promise<void> {
  const graph = scanPdfObjectGraph(bytes);
  if (graph.activeNames.length > 0) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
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
  // Retain the old raw-name check as a cheap defence-in-depth signal. The object
  // graph scan above is the security boundary for compressed object streams.
  if (decodedPdfActiveNames(bytes).length > 0) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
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

async function parsePdf(input: ResumeFileInput): Promise<unknown> {
  pdfSafetyScan(input.bytes);
  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
    const task = pdfjs.getDocument({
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
      await assertNoPdfActiveContent(document, input.bytes, activeAnnotationTypes);
      const blocks: unknown[] = [];
      const warnings: unknown[] = [];
      for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
        if (input.signal.aborted) throw new ApiError("TIMEOUT");
        const page = await document.getPage(pageNumber);
        const content = await page.getTextContent({ disableNormalization: false });
        const items = content.items.filter((item): item is typeof item & { str: string; transform: number[]; width: number; height: number } => "str" in item && typeof item.str === "string" && item.str.trim().length > 0);
        const xValues = items.map((item) => item.transform[4] ?? 0).sort((a, b) => a - b);
        if (xValues.length >= 6 && (xValues.at(-1)! - xValues[0]!) > (page.view[2] ?? 0) * 0.45) {
          warnings.push(warning("PARSE_FILE_ORDER_UNCERTAIN", "检测到可能的多栏布局，文本顺序需要重点校对", "review_required"));
        }
        for (const item of items) {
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
        if (/^(?:word\/(?:vbaProject\.bin|embeddings\/|activeX\/)|customXml\/)/iu.test(name)) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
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

async function parseDocx(input: ResumeFileInput): Promise<unknown> {
  const entries = await docxEntries(input.bytes, input.signal);
  const documentXml = entries.get("word/document.xml");
  if (!documentXml) throw new ApiError("PARSE_FILE_CORRUPT");
  const rels = entries.get("word/_rels/document.xml.rels")?.toString("utf8") ?? "";
  if (/TargetMode\s*=\s*["']External["']/iu.test(rels) && /(?:image|oleObject|package|attachedTemplate)/iu.test(rels)) throw new ApiError("SECURITY_MALICIOUS_DOCUMENT");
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
