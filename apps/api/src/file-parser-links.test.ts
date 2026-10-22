import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { resolve } from "node:path";
import test from "node:test";
import { PDFDocument, PDFHexString, PDFName, PDFString, type PDFObject } from "pdf-lib";
import { ApiError } from "./errors.js";
import { parseResumeFile, scanPdfObjectGraph } from "./file-parser.js";

const fixture = JSON.parse(readFileSync(resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-03/valid-pdf.request.json"), "utf8")) as { contentBase64: string };
type Link = { uri?: PDFObject | undefined; subtype?: string; action?: string; next?: boolean; nextPassive?: boolean; additional?: boolean };

async function linkedPdf(links: Link[], compressed = true): Promise<Buffer> {
  const pdf = await PDFDocument.load(Buffer.from(fixture.contentBase64, "base64"));
  const annotations = links.map((link) => {
    const action = pdf.context.obj({ S: link.action ?? "URI" });
    if (link.uri !== undefined) action.set(PDFName.of("URI"), pdf.context.register(link.uri));
    if (link.next) action.set(PDFName.of("Next"), pdf.context.obj({ S: "JavaScript", JS: PDFString.of("throw 'must never execute'") }));
    if (link.nextPassive) action.set(PDFName.of("Next"), pdf.context.obj({ S: "URI", URI: PDFString.of("https://example.invalid/next") }));
    const annotation = pdf.context.obj({ Type: "Annot", Subtype: link.subtype ?? "Link", Rect: [0, 0, 100, 20], A: pdf.context.register(action) });
    if (link.additional) annotation.set(PDFName.of("AA"), pdf.context.obj({ E: { S: "Launch", F: PDFString.of("not-a-real-program") } }));
    return pdf.context.register(annotation);
  });
  pdf.getPage(0).node.set(PDFName.of("Annots"), pdf.context.obj(annotations));
  return Buffer.from(await pdf.save({ useObjectStreams: compressed }));
}

function parse(bytes: Buffer) {
  return parseResumeFile({ fileName: "synthetic-links.pdf", mediaType: "application/pdf", bytes, signal: new AbortController().signal });
}

for (const compressed of [false, true]) {
  test(`ordinary resume links remain text-only imports (${compressed ? "compressed" : "plain"} objects)`, async () => {
    const uris = ["https://example.invalid/portfolio", "http://example.invalid/work", "mailto:synthetic@example.invalid", "tel:+8613800000000", "HTTPS://example.invalid/research"];
    const bytes = await linkedPdf(uris.map((uri, index) => ({ uri: index % 2 ? PDFHexString.fromText(uri) : PDFString.of(uri) })), compressed);
    assert.deepEqual((await scanPdfObjectGraph(bytes)).semanticSignals, []);
    const parsed = await parse(bytes) as { blocks: Array<{ text: string }> };
    assert.match(parsed.blocks.map((block) => block.text).join(" "), /Synthetic resume text/u);
    assert.ok(uris.every((uri) => !JSON.stringify(parsed).includes(uri)), "link targets are neither imported as content nor returned as executable actions");
  });
}

test("unsafe or malformed URI annotations remain blocked", async () => {
  const targets = ["javascript:alert(1)", "file:///C:/synthetic.exe", "data:text/html,synthetic", "ftp://example.invalid/file", "//example.invalid/file", "../synthetic.exe", "", "https://exam\nple.invalid/"];
  for (const target of targets) {
    await assert.rejects(parse(await linkedPdf([{ uri: PDFString.of(target) }])), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_MALICIOUS_DOCUMENT", target);
  }
  for (const uri of [undefined, PDFName.of("not-a-string")]) {
    await assert.rejects(parse(await linkedPdf([{ uri }])), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_MALICIOUS_DOCUMENT");
  }
});

test("ordinary URI targets cannot disguise non-link, chained, automatic, or active actions", async () => {
  const uri = PDFString.of("https://example.invalid/portfolio");
  for (const link of [{ uri, subtype: "Widget" }, { uri, action: "JavaScript" }, { uri, action: "Launch" }, { uri, action: "Unknown" }, { uri, next: true }, { uri, nextPassive: true }, { uri, additional: true }]) {
    await assert.rejects(parse(await linkedPdf([link])), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_MALICIOUS_DOCUMENT");
  }
});

test("importing a PDF never requests its ordinary HTTP link target", async () => {
  let requests = 0;
  const server = createServer((_request, response) => { requests += 1; response.end("must not be requested"); });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const bytes = await linkedPdf([{ uri: PDFString.of(`http://127.0.0.1:${address.port}/not-fetched`) }]);
    await parse(bytes);
    assert.equal(requests, 0);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
