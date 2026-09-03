import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { buildApp } from "./app.js";
import { ContractValidator } from "./contracts.js";
import type { Provider, ProviderResult } from "./provider.js";

const fixtures = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2");
const read = <T>(api: string, name: string): T => JSON.parse(readFileSync(resolve(fixtures, api, name), "utf8")) as T;
const headers = { "content-type": "application/json", authorization: "Bearer synthetic-key", "x-request-id": "11111111-1111-4111-8111-111111111111" };
const entries = [
  ["api-09", "/api/v2/ai/interview/questions:generate", "API09SuccessResponse", "API09StreamEvent"],
  ["api-10", "/api/v2/ai/interview/self-intros:generate", "API10SuccessResponse", "API10StreamEvent"],
  ["api-11", "/api/v2/ai/interview/turns:next", "API11SuccessResponse", "API11StreamEvent"],
] as const;

function events(body: string): unknown[] { return body.split("\n\n").filter(Boolean).map((chunk) => JSON.parse(chunk.split("\n").find((line) => line.startsWith("data: "))!.slice(6))); }

test("API-09 through API-11 consume frozen JSON and SSE schemas", async () => {
  const values = new Map(entries.map(([api]) => [api, read<any>(api, "success.response.json").data]));
  const provider: Provider = { generateJson: async (request): Promise<ProviderResult> => {
    const payload = request.messages[1]!.content;
    const capability = payload.includes("\"count\"") ? "api-09" : payload.includes("\"targetDurationSec\"") ? "api-10" : "api-11";
    return { value: values.get(capability), usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 } };
  } };
  const app = buildApp({ provider }); const validator = new ContractValidator();
  try {
    for (const [api, path, responseSchema, eventSchema] of entries) {
      const request = read<any>(api, "success.request.json");
      const json = await app.inject({ method: "POST", url: path, headers, payload: request });
      assert.equal(json.statusCode, 200, api); validator.assert(responseSchema, json.json());
      const stream = await app.inject({ method: "POST", url: path, headers: { ...headers, accept: "text/event-stream" }, payload: request });
      const parsed = events(stream.body); assert.deepEqual(parsed.map((event: any) => event.type), ["started", "progress", "partial", "completed"], `${api}: ${stream.body}`); parsed.forEach((event) => validator.assert(eventSchema, event));
    }
  } finally { await app.close(); }
});

test("M4 rejects hiring outcomes, answer ghostwriting, and report quotes not found in answers", async () => {
  const cases = [
    ["api-10", "/api/v2/ai/interview/self-intros:generate", (value: any) => { value.draft = "你一定会被录用。"; }],
    ["api-11", "/api/v2/ai/interview/turns:next", (value: any) => { value.feedback = "你可以这样回答：我很擅长。"; }],
    ["api-12", "/api/v2/ai/interview/reports:generate", (value: any) => { value.perTurn[0].quotedAnswerExcerpt = "not in answer"; }],
  ] as const;
  for (const [api, path, mutate] of cases) { const value = read<any>(api, "success.response.json").data; mutate(value); const app = buildApp({ provider: { generateJson: async () => ({ value }) } }); try { const response = await app.inject({ method: "POST", url: path, headers, payload: read<any>(api, "success.request.json") }); assert.equal(response.statusCode, 502, api); } finally { await app.close(); } }
});

test("API-12 fails closed when a non-null score cites a Resume entity absent from the frozen request", async () => {
  const api = "api-12"; const value = read<any>(api, "success.response.json").data;
  const app = buildApp({ provider: { generateJson: async () => ({ value }) } });
  try { const response = await app.inject({ method: "POST", url: "/api/v2/ai/interview/reports:generate", headers, payload: read<any>(api, "success.request.json") }); assert.equal(response.statusCode, 502); assert.equal(response.json().error.code, "PARSE_AI_OUTPUT_INVALID"); }
  finally { await app.close(); }
});
