import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import type { FileParseResult } from "@jdlens/contract-client/generated";
import { ContractValidator } from "./contracts.js";
import { ApiError } from "./errors.js";
import { parseResumeFile } from "./file-parser.js";
import { DOCX_BODY, DOCX_RELATIONSHIPS, OFFICE_RELATIONSHIP, syntheticDocx } from "./test-fixtures/docx-package.js";

const parse = (bytes: Buffer) => parseResumeFile({ fileName: "synthetic.docx", mediaType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", bytes, signal: new AbortController().signal }) as Promise<FileParseResult>;
const texts = (result: FileParseResult) => result.blocks.map(block => block.text);
const malicious = (error: unknown) => error instanceof ApiError && error.code === "SECURITY_MALICIOUS_DOCUMENT";
const relations = (inner: string) => `<Relationships xmlns="${DOCX_RELATIONSHIPS}">${inner}</Relationships>`;

async function canary(run: (url: string) => Promise<void>) {
  let requests = 0;
  const server = createServer((_request, response) => { requests++; response.end("MUST NOT ENTER RESUME"); });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address(); assert.ok(address && typeof address !== "string");
  try { await run(`http://127.0.0.1:${address.port}/image`); assert.equal(requests, 0, "DOCX parsing must not request hyperlinks or metadata entities"); }
  finally { await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
}

test("DOCX ordinary WPS/custom XML metadata is ignored without changing body blocks", async () => {
  const base = await parse(syntheticDocx());
  const result = await parse(syntheticDocx({ extraEntries: {
    "customXml/": "",
    "customXml/item1.xml": '<wps:customData xmlns:wps="http://www.wps.cn/officeDocument/2013/wpsCustomData"><wps:opaque>NOT RESUME TEXT</wps:opaque></wps:customData>',
    "customXml/itemProps1.xml": '<ds:datastoreItem xmlns:ds="http://schemas.openxmlformats.org/officeDocument/2006/customXml"/>',
    "customXml/_rels/item1.xml.rels": relations(`<Relationship Id="metadata" Type="${OFFICE_RELATIONSHIP}customXmlProps" Target="itemProps1.xml"/>`),
  } }));
  assert.deepEqual(texts(result), texts(base));
  assert.deepEqual(result.blocks.map(block => block.styleHints), base.blocks.map(block => block.styleHints));
  assert.ok(result.blocks.every((block, index) => block.blockIndex === index && block.pageNumber === null));
  assert.doesNotThrow(() => new ContractValidator().assert("API03SuccessResponse", { requestId: "11111111-1111-4111-8111-111111111111", data: result, warnings: [] }));
});

test("DOCX never parses or expands unconsumed custom metadata XML", async () => {
  await canary(async url => {
    for (const metadata of ["not XML at all", `<!DOCTYPE opaque SYSTEM "${url}"><opaque>NOT BODY</opaque>`]) {
      const result = await parse(syntheticDocx({ extraEntries: { "customXml/item1.xml": metadata } }));
      assert.deepEqual(texts(result), ["合成简历 Synthetic resume", "作品集 Portfolio"]);
    }
  });
});

test("DOCX internal portrait and separate external hyperlink remain passive and importable", async () => {
  await canary(async url => {
    for (const image of ["", `<Relationship Id="portrait" Type="${OFFICE_RELATIONSHIP}image" Target="media/image1.png"/>`]) {
      const result = await parse(syntheticDocx({ relationshipsXml: relations(`${image}<Relationship Id="link" Type="${OFFICE_RELATIONSHIP}hyperlink" Target="${url}" TargetMode="External"/>`), extraEntries: { "word/media/image1.png": Buffer.from([137, 80, 78, 71]) } }));
      assert.deepEqual(texts(result), ["合成简历 Synthetic resume", "作品集 Portfolio"]);
      const hints: unknown = result.blocks[1]?.styleHints;
      assert.ok(Array.isArray(hints) && hints.includes("hyperlink"));
    }
  });
});

test("DOCX still blocks each actual external resource relationship, including encoded attributes", async () => {
  for (const type of ["image", "oleObject", "package", "attachedTemplate"]) {
    for (const mode of ["External", "&#69;xternal"]) {
      const relationshipsXml = relations(`<Relationship Id="active" Target="https://example.test/resource" TargetMode="${mode}" Type="${OFFICE_RELATIONSHIP}${type}"/>`);
      await assert.rejects(parse(syntheticDocx({ relationshipsXml })), malicious, `${type}/${mode}`);
    }
  }
});

test("DOCX metadata allowance retains macro, OLE embedding and ActiveX rejection", async () => {
  for (const entry of ["word/vbaProject.bin", "word/embeddings/oleObject1.bin", "word/activeX/activeX1.bin"]) {
    await assert.rejects(parse(syntheticDocx({ extraEntries: { "customXml/item1.xml": "ignored metadata", [entry]: "synthetic active payload" } })), malicious, entry);
  }
});

test("DOCX ignored metadata still goes through ZIP compression budget checks", async () => {
  await assert.rejects(parse(syntheticDocx({ extraEntries: { "customXml/item1.xml": "x".repeat(1_000_000) } })), malicious);
});

test("DOCX consumed document and relationship XML reject DTD without network access", async () => {
  await canary(async url => {
    await assert.rejects(parse(syntheticDocx({ documentXml: `<!DOCTYPE w:document SYSTEM "${url}">${DOCX_BODY}` })), malicious);
    await assert.rejects(parse(syntheticDocx({ relationshipsXml: `<!DOCTYPE Relationships SYSTEM "${url}">${relations("")}` })), malicious);
  });
});

test("DOCX malformed consumed relationships are reported as corrupt", async () => {
  await assert.rejects(parse(syntheticDocx({ relationshipsXml: `<Relationships xmlns="${DOCX_RELATIONSHIPS}"><Relationship` })), (error: unknown) => error instanceof ApiError && error.code === "PARSE_FILE_CORRUPT");
});
