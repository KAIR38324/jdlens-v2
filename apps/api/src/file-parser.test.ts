import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { ApiError } from "./errors.js";
import { assertDocxEntrySafe, parseDocxXml, parseResumeFile, scanPdfObjectGraph, type ZipSafetyState } from "./file-parser.js";
import { activePdfFixture, compressedObjectStreamPdfFixture, type ActivePdfFixtureName, type CompressedObjectStreamFixtureName } from "./test-fixtures/pdf-active-content.js";

const fixtureRoot = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-03");
function fixture(name: string): { fileName: string; mediaType: string; contentBase64: string; options: Record<string, unknown> } {
  return JSON.parse(readFileSync(resolve(fixtureRoot, name), "utf8")) as { fileName: string; mediaType: string; contentBase64: string; options: Record<string, unknown> };
}

test("real PDF and DOCX fixtures are parsed in memory into ordered contract blocks", async () => {
  for (const name of ["valid-pdf.request.json", "valid-docx.request.json"]) {
    const input = fixture(name);
    const result = await parseResumeFile({ ...input, bytes: Buffer.from(input.contentBase64, "base64"), signal: new AbortController().signal }) as { pageCount: number | null; blocks: Array<{ blockIndex: number; pageNumber: number | null; text: string }> };
    assert.ok(result.blocks.length > 0);
    assert.deepEqual(result.blocks.map((block) => block.blockIndex), result.blocks.map((_block, index) => index));
    assert.match(result.blocks.map((block) => block.text).join(" "), /Synthetic resume text/u);
    assert.equal(name.startsWith("valid-docx"), result.pageCount === null);
    if (name.startsWith("valid-docx")) assert.ok(result.blocks.every((block) => block.pageNumber === null));
  }
});

test("DOCX ZIP metadata policy blocks traversal, duplicate entries, encryption, oversized entries, and bombs", () => {
  const cases = [
    [{ name: "../word/document.xml", compressedSize: 10, uncompressedSize: 10 }],
    [{ name: "word/document.xml", compressedSize: 10, uncompressedSize: 10 }, { name: "WORD/document.xml", compressedSize: 10, uncompressedSize: 10 }],
    [{ name: "word/document.xml", compressedSize: 10, uncompressedSize: 10, encrypted: true }],
    [{ name: "word/document.xml", compressedSize: 1, uncompressedSize: 1_000_000 }],
    [{ name: "word/document.xml", compressedSize: 10, uncompressedSize: 17 * 1024 * 1024 }],
  ];
  for (const entries of cases) {
    const state: ZipSafetyState = { count: 0, total: 0, seen: new Set() };
    assert.throws(() => entries.forEach((entry) => assertDocxEntrySafe(entry, state)), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_MALICIOUS_DOCUMENT");
  }
});

test("PDF resource policy fail-closes corrupt inputs", async () => {
  await assert.rejects(
    parseResumeFile({ fileName: "corrupt.pdf", mediaType: "application/pdf", bytes: Buffer.from("%PDF-1.7 invalid"), signal: new AbortController().signal }),
    (error: unknown) => error instanceof ApiError && error.code === "PARSE_FILE_CORRUPT",
  );
});

test("parseable malicious PDFs hit parser-level JavaScript, page action, attachment, indirect object, and defensive Name checks", async () => {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const names: ActivePdfFixtureName[] = ["javascript", "hex-escaped-javascript", "launch-open-action", "embedded-file", "indirect-javascript", "page-javascript"];
  for (const name of names) {
    const bytes = activePdfFixture(name);
    const task = pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, disableFontFace: true, useWorkerFetch: false, disableAutoFetch: true, disableStream: true });
    try {
      const document = await task.promise;
      assert.equal(document.numPages, 1, `${name} must be a genuinely parseable PDF`);
      const page = await document.getPage(1);
      const signals = {
        documentActions: await document.getJSActions(),
        attachments: await document.getAttachments(),
        openAction: await document.getOpenAction(),
        pageActions: await page.getJSActions(),
      };
      if (name === "javascript" || name === "hex-escaped-javascript" || name === "indirect-javascript") assert.ok(signals.documentActions, name);
      if (name === "embedded-file") assert.ok(signals.attachments, name);
      if (name === "page-javascript") assert.ok(signals.pageActions, name);
    } finally { await task.destroy(); }
    await assert.rejects(
      parseResumeFile({ fileName: `${name}.pdf`, mediaType: "application/pdf", bytes, signal: new AbortController().signal }),
      (error: unknown) => error instanceof ApiError && error.code === "SECURITY_MALICIOUS_DOCUMENT",
      `${name} must reach active-content rejection rather than corrupt-file fallback`,
    );
  }
});

test("xref-stream PDFs inspect compressed object graphs without rejecting benign object streams", async () => {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const names: CompressedObjectStreamFixtureName[] = [
    "benign-compressed-object-stream", "launch-compressed-object-stream", "javascript-compressed-object-stream", "attachment-compressed-object-stream", "benign-escaped-objstm", "launch-escaped-objstm", "javascript-escaped-key", "launch-double-escaped", "launch-comment-whitespace", "launch-escaped-filter", "benign-literal-launch", "benign-comment-javascript", "launch-escaped-action",
  ];
  for (const name of names) {
    const bytes = compressedObjectStreamPdfFixture(name);
    const task = pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, disableFontFace: true, useWorkerFetch: false, disableAutoFetch: true, disableStream: true });
    try {
      const document = await task.promise;
      assert.equal(document.numPages, 1, `${name} must be a PDF.js-parseable xref-stream PDF`);
      const text = await (await document.getPage(1)).getTextContent();
      assert.match(text.items.map((item) => "str" in item ? item.str : "").join(" "), /Compressed object stream resume text/u);
      const graph = await scanPdfObjectGraph(bytes);
      assert.ok(graph.enumeratedObjectCount > 0, `${name} must enumerate xref-resolved indirect objects`);
      assert.ok(graph.enumeratedObjectRefs.includes("1 0 R"), `${name} must enumerate the catalog compressed in the object stream`);
      if (!name.startsWith("benign-")) assert.ok(graph.enumeratedObjectRefs.includes("6 0 R"), `${name} must enumerate the compressed action`);
      if (name.startsWith("benign-")) assert.deepEqual(graph.semanticSignals, []);
      if (!name.startsWith("benign-") && name.includes("launch")) assert.deepEqual(graph.semanticSignals, ["action:Launch", "catalog:OpenAction"], name);
      if (!name.startsWith("benign-") && name.includes("javascript")) assert.deepEqual(graph.semanticSignals.sort(), ["action:JavaScript", "catalog:OpenAction"], name);
      if (name === "attachment-compressed-object-stream") assert.deepEqual(graph.semanticSignals, ["embedded-file", "names:EmbeddedFiles"]);
    } finally { await task.destroy(); }
    if (name.startsWith("benign-")) {
      const parsed = await parseResumeFile({ fileName: `${name}.pdf`, mediaType: "application/pdf", bytes, signal: new AbortController().signal }) as { blocks: unknown[] };
      assert.ok(parsed.blocks.length > 0, "benign compressed object streams must remain importable");
    } else {
      await assert.rejects(
        parseResumeFile({ fileName: `${name}.pdf`, mediaType: "application/pdf", bytes, signal: new AbortController().signal }),
        (error: unknown) => error instanceof ApiError && error.code === "SECURITY_MALICIOUS_DOCUMENT",
        `${name} must reach the compressed-object active-content rejection branch`,
      );
    }
  }
});

test("stream payload desynchronization fixtures remain PDF.js-readable but are judged from parsed objects", async () => {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const malicious: CompressedObjectStreamFixtureName[] = [
    "stream-desync-before-objstm", "stream-desync-percent", "stream-desync-obj", "stream-desync-objstm",
    "stream-desync-flate-delimiter", "multiple-object-streams-malicious-last",
  ];
  for (const name of malicious) {
    const bytes = compressedObjectStreamPdfFixture(name);
    const task = pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, disableFontFace: true, useWorkerFetch: false, disableAutoFetch: true, disableStream: true });
    try {
      const document = await task.promise;
      assert.equal(document.numPages, 1, `${name} must remain a parseable one-page PDF`);
      assert.match((await (await document.getPage(1)).getTextContent()).items.map((item) => "str" in item ? item.str : "").join(" "), /Compressed object stream resume text/u);
    } finally { await task.destroy(); }
    const graph = await scanPdfObjectGraph(bytes);
    assert.ok(graph.enumeratedObjectRefs.includes("1 0 R"), `${name} must enumerate the compressed Catalog`);
    assert.ok(graph.enumeratedObjectRefs.includes("6 0 R"), `${name} must enumerate the compressed Launch action`);
    assert.deepEqual(graph.semanticSignals, ["action:Launch", "catalog:OpenAction"], name);
    await assert.rejects(
      parseResumeFile({ fileName: `${name}.pdf`, mediaType: "application/pdf", bytes, signal: new AbortController().signal }),
      (error: unknown) => error instanceof ApiError && error.code === "SECURITY_MALICIOUS_DOCUMENT",
    );
  }
  const bytes = compressedObjectStreamPdfFixture("benign-binary-stream-and-objstm");
  const graph = await scanPdfObjectGraph(bytes);
  assert.deepEqual(graph.semanticSignals, []);
  const parsed = await parseResumeFile({ fileName: "benign-binary-stream-and-objstm.pdf", mediaType: "application/pdf", bytes, signal: new AbortController().signal }) as { blocks: unknown[] };
  assert.ok(parsed.blocks.length > 0, "binary stream content and benign ObjStm must not be treated as names");
});

test("file parsing observes cancellation and never needs a filesystem path", async () => {
  const input = fixture("valid-pdf.request.json");
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(
    parseResumeFile({ ...input, bytes: Buffer.from(input.contentBase64, "base64"), signal: controller.signal }),
    (error: unknown) => error instanceof ApiError && error.code === "TIMEOUT",
  );
});

test("DOCX XML extraction preserves Chinese/English paragraph, list, table, and hyperlink order", () => {
  const xml = `<?xml version="1.0"?><w:document xmlns:w="urn:w"><w:body>
    <w:p><w:r><w:t>中文简历</w:t></w:r></w:p>
    <w:p><w:pPr><w:numPr/></w:pPr><w:r><w:t>Built reliable APIs</w:t></w:r></w:p>
    <w:tbl><w:tr><w:tc><w:p><w:r><w:t>TypeScript</w:t></w:r></w:p></w:tc></w:tr></w:tbl>
    <w:p><w:hyperlink><w:r><w:t>Portfolio</w:t></w:r></w:hyperlink></w:p>
  </w:body></w:document>`;
  const blocks = parseDocxXml(xml);
  assert.deepEqual(blocks.map((block) => block.text), ["中文简历", "Built reliable APIs", "TypeScript", "Portfolio"]);
  assert.deepEqual(blocks.map((block) => block.styleHints), [[], ["list"], ["table"], ["hyperlink"]]);
});
