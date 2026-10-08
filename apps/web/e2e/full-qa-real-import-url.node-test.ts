import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { ContractValidator } from "../../api/src/contracts.js";
import type { FileParseResult, ResumeStructureRequest } from "@jdlens/contract-client/generated";
import { jdText, pdfText, startImportUrlApi, syntheticPdf } from "./full-qa-real-import-url-server.js";

const validator = new ContractValidator();
const options = { preserveCoordinates: true, includeStyleHints: true, languageHint: "en-US" };

test("real HTTP API-03 PDF / API-04 dynamic JSON+SSE and API-05 fetch+private redirect use frozen contracts", async () => {
  const server = await startImportUrlApi();
  const parse = async (bytes: Buffer) => {
    const data = new FormData();
    data.set("file", new Blob([new Uint8Array(bytes)], { type: "application/pdf" }), "full-qa-real.pdf");
    validator.assert("FileParseOptions", options); data.set("options", JSON.stringify(options));
    return fetch(`${server.apiBase}/api/v2/files/resumes:parse`, { method: "POST", body: data });
  };
  try {
    const response = await parse(await syntheticPdf());
    assert.equal(response.status, 200); assert.equal(response.headers.get("x-contract-version"), "2.0.0");
    const parsed = await response.json() as { data: FileParseResult };
    validator.assert("API03SuccessResponse", parsed);
    assert.equal(parsed.data.pageCount, 1); assert.match(parsed.data.blocks.map((block) => block.text).join("\n"), new RegExp(pdfText));
    const request: ResumeStructureRequest = { provider: { providerId: "custom", model: "synthetic-only", baseUrl: "https://provider.example.invalid", parameters: {} }, outputLanguage: "en-US", input: { blocks: parsed.data.blocks, userHints: "" } };
    validator.assert("ResumeStructureRequest", request);
    for (const accept of ["application/json", "text/event-stream"]) {
      const result = await fetch(`${server.apiBase}/api/v2/ai/resumes:structure`, { method: "POST", headers: { accept, "content-type": "application/json", authorization: "Bearer sk-synthetic-only" }, body: JSON.stringify(request) });
      assert.equal(result.status, 200); assert.equal(result.headers.get("x-contract-version"), "2.0.0");
      const body = await result.text();
      if (accept === "application/json") validator.assert("API04SuccessResponse", JSON.parse(body));
      else {
        const events = body.split("\n").filter((line) => line.startsWith("data: ")).map((line) => JSON.parse(line.slice(6)) as { type: string; sequence: number; requestId: string; eventId: string; data?: unknown });
        events.forEach((event) => validator.assert("API04StreamEvent", event));
        assert.equal(events[0]!.type, "started"); assert.equal(events.at(-1)!.type, "completed");
        assert.equal(events.filter((event) => ["completed", "failed", "cancelled"].includes(event.type)).length, 1);
        assert.equal(new Set(events.map((event) => event.requestId)).size, 1); assert.equal(new Set(events.map((event) => event.eventId)).size, events.length);
        events.forEach((event, index) => assert.equal(event.sequence, index));
      }
    }
    const malicious = await parse(await syntheticPdf(true));
    assert.equal(malicious.status, 422); assert.equal(malicious.headers.get("x-contract-version"), "2.0.0");
    const error = await malicious.json() as { error: { code: string } }; validator.assert("ErrorEnvelope", error); assert.equal(error.error.code, "SECURITY_MALICIOUS_DOCUMENT");
    for (const [path, status, code] of [["/job", 200, null], ["/redirect-private", 403, "SECURITY_REDIRECT_BLOCKED"]] as const) {
      const input = { url: `${server.siteBase}${path}` }; validator.assert("JdFetchRequest", input);
      const fetched = await fetch(`${server.apiBase}/api/v2/web/jds:fetch`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
      assert.equal(fetched.status, status); assert.equal(fetched.headers.get("x-contract-version"), "2.0.0");
      const data = await fetched.json() as { data?: { text: string }; error?: { code: string } };
      validator.assert(status === 200 ? "API05SuccessResponse" : "ErrorEnvelope", data);
      if (code) assert.equal(data.error!.code, code); else { assert.equal(data.data!.text, jdText); assert.ok(!data.data!.text.includes("syntheticHiddenTracking")); }
    }
    assert.deepEqual(server.requestedPaths, ["/job", "/redirect-private"]);
  } finally { await server.close(); }
});

test("real API-02 Provider failure uses frozen JSON error and single failed SSE terminal", async () => {
  const server = await startImportUrlApi();
  try {
    const input = JSON.parse(readFileSync(resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-02/success.request.json"), "utf8")) as unknown;
    validator.assert("ResumeFieldAssistRequest", input);
    for (const accept of ["application/json", "text/event-stream"]) {
      const response = await fetch(`${server.apiBase}/api/v2/ai/resume-fields:assist`, { method: "POST", headers: { accept, "content-type": "application/json", authorization: "Bearer sk-synthetic-only" }, body: JSON.stringify(input) });
      assert.equal(response.headers.get("x-contract-version"), "2.0.0");
      if (accept === "application/json") {
        assert.equal(response.status, 503); const body = await response.json() as { error: { code: string } }; validator.assert("ErrorEnvelope", body); assert.equal(body.error.code, "PROVIDER_UNAVAILABLE");
      } else {
        assert.equal(response.status, 200);
        const events = (await response.text()).split("\n").filter((line) => line.startsWith("data: ")).map((line) => JSON.parse(line.slice(6)) as { type: string; sequence: number; requestId: string; error?: { code: string } });
        events.forEach((event, index) => { validator.assert("API02StreamEvent", event); assert.equal(event.sequence, index); });
        assert.equal(events[0]!.type, "started"); assert.equal(events.at(-1)!.type, "failed"); assert.equal(events.at(-1)!.error!.code, "PROVIDER_UNAVAILABLE");
        assert.equal(events.filter((event) => ["completed", "failed", "cancelled"].includes(event.type)).length, 1); assert.equal(new Set(events.map((event) => event.requestId)).size, 1);
      }
    }
  } finally { await server.close(); }
});
