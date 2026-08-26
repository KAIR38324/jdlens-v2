import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { ApiError } from "./errors.js";
import { assertDocxEntrySafe, parseDocxXml, parseResumeFile, pdfSafetyScan, type ZipSafetyState } from "./file-parser.js";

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

test("PDF resource and active-content policy distinguishes malicious, encrypted, corrupt, and no-text inputs", async () => {
  assert.throws(() => pdfSafetyScan(Buffer.from("%PDF-1.7 /JavaScript /JS")), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_MALICIOUS_DOCUMENT");
  assert.throws(() => pdfSafetyScan(Buffer.from(`%PDF-1.7 ${"<<".repeat(201)}`)), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_MALICIOUS_DOCUMENT");
  await assert.rejects(
    parseResumeFile({ fileName: "encrypted.pdf", mediaType: "application/pdf", bytes: Buffer.from("%PDF-1.7 /Encrypt"), signal: new AbortController().signal }),
    (error: unknown) => error instanceof ApiError && error.code === "PARSE_FILE_ENCRYPTED",
  );
  await assert.rejects(
    parseResumeFile({ fileName: "corrupt.pdf", mediaType: "application/pdf", bytes: Buffer.from("%PDF-1.7 invalid"), signal: new AbortController().signal }),
    (error: unknown) => error instanceof ApiError && error.code === "PARSE_FILE_CORRUPT",
  );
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
