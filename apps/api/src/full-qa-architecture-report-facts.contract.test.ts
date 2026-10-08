import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { buildApp } from "./app.js";
import { ContractValidator } from "./contracts.js";

const fixtures = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-12");
const read = (file: string): Record<string, unknown> => JSON.parse(readFileSync(resolve(fixtures, file), "utf8")) as Record<string, unknown>;
const headers = { authorization: "Bearer synthetic-architecture-only", "content-type": "application/json", "x-request-id": "11111111-1111-4111-8111-111111111111" };
const route = "/api/v2/ai/interview/reports:generate";
const invented = "你曾在火星科技担任 CTO 十年，带领 500 人团队创造 10 亿元收入。";

function streamEvents(body: string): Record<string, unknown>[] {
  return body.split("\n\n").filter(Boolean).map((frame) => {
    const data = frame.split("\n").find((line) => line.startsWith("data: "));
    assert.ok(data);
    return JSON.parse(data.slice(6)) as Record<string, unknown>;
  });
}

test("FULL-QA architecture API-12 control: frozen evidence-backed report succeeds in JSON and SSE", async () => {
  const request = read("success.request.json");
  const result = read("success.response.json").data;
  const validator = new ContractValidator();
  validator.assert("InterviewReportRequest", request);
  validator.assert("InterviewReportResult", result);
  const app = buildApp({ provider: { generateJson: async () => ({ value: structuredClone(result) }) } });
  try {
    for (const accept of ["application/json", "text/event-stream"]) {
      const response = await app.inject({ method: "POST", url: route, headers: { ...headers, accept }, payload: request });
      assert.equal(response.statusCode, 200);
      if (accept === "application/json") {
        validator.assert("API12SuccessResponse", response.json());
        assert.deepEqual(response.json().data, result);
      } else {
        const events = streamEvents(response.body);
        events.forEach((event) => validator.assert("API12StreamEvent", event));
        assert.deepEqual(events.map((event) => event.type), ["started", "progress", "partial", "completed"]);
        assert.deepEqual(events.at(-1)?.data, result);
      }
    }
  } finally { await app.close(); }
});

for (const accept of ["application/json", "text/event-stream"]) {
  test(`FULL-QA architecture API-12 rejects invented strength with otherwise valid evidence (${accept})`, async () => {
    const request = read("success.request.json");
    const result = read("success.response.json").data as Record<string, unknown>;
    assert.ok(!JSON.stringify(request).includes("火星科技"));
    result.strengths = [invented];
    const validator = new ContractValidator();
    validator.assert("InterviewReportRequest", request);
    validator.assert("InterviewReportResult", result);
    const app = buildApp({ provider: { generateJson: async () => ({ value: structuredClone(result) }) } });
    try {
      const response = await app.inject({ method: "POST", url: route, headers: { ...headers, accept }, payload: request });
      if (accept === "application/json") {
        assert.equal(response.statusCode, 502, "invented experience must not become a successful report");
        validator.assert("ErrorEnvelope", response.json());
        assert.equal(response.json().error.code, "PARSE_AI_OUTPUT_INVALID");
      } else {
        const events = streamEvents(response.body);
        events.forEach((event) => validator.assert("API12StreamEvent", event));
        assert.equal(events.at(-1)?.type, "failed", "invented experience must not become SSE completed");
        assert.ok(!events.some((event) => event.type === "completed"));
        assert.ok(!response.body.includes(invented));
      }
    } finally { await app.close(); }
  });
}
