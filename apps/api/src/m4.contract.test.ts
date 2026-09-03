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
  ["api-12", "/api/v2/ai/interview/reports:generate", "API12SuccessResponse", "API12StreamEvent"],
] as const;

function events(body: string): unknown[] { return body.split("\n\n").filter(Boolean).map((chunk) => JSON.parse(chunk.split("\n").find((line) => line.startsWith("data: "))!.slice(6))); }

test("API-09 through API-12 consume CCR-12 frozen JSON and SSE schemas", async () => {
  const values = new Map(entries.map(([api]) => [api, read<any>(api, "success.response.json").data]));
  const provider: Provider = { generateJson: async (request): Promise<ProviderResult> => {
    const payload = request.messages[1]!.content;
    const capability = payload.includes("\"count\"") ? "api-09" : payload.includes("\"targetDurationSec\"") ? "api-10" : payload.includes("\"sessionSummary\"") ? "api-11" : "api-12";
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

function primaryRef(api: string, value: any): any {
  if (api === "api-09") return value.candidates[0].evidenceRefs[0];
  if (api === "api-10" || api === "api-11") return value.evidenceRefs[0];
  return value.overallScores[0].evidenceRefs[0];
}

test("API-09 through API-12 fail closed on forged evidence identity, path, quote, and range", async () => {
  const mutations = [
    ["entityId", (ref: any) => { ref.entityId = "99999999-9999-4999-8999-999999999999"; }],
    ["fieldPath", (ref: any) => { ref.fieldPath = "/rawText/not-present"; }],
    ["quote", (ref: any) => { ref.quote = "invented evidence"; }],
    ["range", (ref: any) => { ref.range = { start: 0, end: 1, unit: "unicodeCodePoint" }; }],
  ] as const;
  for (const [api, path] of entries) for (const [name, mutate] of mutations) {
    const value = read<any>(api, "success.response.json").data; mutate(primaryRef(api, value));
    const app = buildApp({ provider: { generateJson: async () => ({ value }) } });
    try { const response = await app.inject({ method: "POST", url: path, headers, payload: read<any>(api, "success.request.json") }); assert.equal(response.statusCode, 502, `${api}/${name}`); assert.equal(response.json().error.code, "PARSE_AI_OUTPUT_INVALID", `${api}/${name}`); }
    finally { await app.close(); }
  }
});

test("API-12 fails closed when a non-null score has no verifiable interview-turn evidence", async () => {
  const api = "api-12"; const value = read<any>(api, "success.response.json").data; value.overallScores[0].evidenceRefs = [];
  const app = buildApp({ provider: { generateJson: async () => ({ value }) } });
  try { const response = await app.inject({ method: "POST", url: "/api/v2/ai/interview/reports:generate", headers, payload: read<any>(api, "success.request.json") }); assert.equal(response.statusCode, 502); assert.equal(response.json().error.code, "PARSE_AI_OUTPUT_INVALID"); }
  finally { await app.close(); }
});

test("API-11 deterministically truncates only provider context and discloses CONTEXT_TRUNCATED", async () => {
  const api = "api-11"; const request = read<any>(api, "success.request.json"); request.input.sessionSummary = "x".repeat(20_000);
  const value = read<any>(api, "success.response.json").data; const app = buildApp({ provider: { generateJson: async () => ({ value }) } });
  try { const response = await app.inject({ method: "POST", url: "/api/v2/ai/interview/turns:next", headers, payload: request }); assert.equal(response.statusCode, 200); assert.equal(response.json().data.contextTruncated, true); assert.equal(response.json().data.warnings.some((item: any) => item.code === "CONTEXT_TRUNCATED"), true); }
  finally { await app.close(); }
});

test("API-11 concurrent stateless requests cannot cross interview-turn evidence", async () => {
  const api = "api-11"; const output = read<any>(api, "success.response.json").data;
  const provider: Provider = { generateJson: async (call) => {
    const input = JSON.parse(call.messages[1]!.content).untrustedInput; const value = structuredClone(output);
    for (const ref of value.evidenceRefs) { ref.entityId = input.recentTurns[0].turnId; ref.quote = input.recentTurns[0].answer; }
    return { value };
  } };
  const app = buildApp({ provider }); const one = read<any>(api, "success.request.json"); const two = read<any>(api, "success.request.json");
  one.input.recentTurns[0].turnId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"; one.input.recentTurns[0].answer = "answer-one"; one.input.currentAnswer = "answer-one";
  two.input.recentTurns[0].turnId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"; two.input.recentTurns[0].answer = "answer-two"; two.input.currentAnswer = "answer-two";
  try { const [first, second] = await Promise.all([app.inject({ method: "POST", url: "/api/v2/ai/interview/turns:next", headers, payload: one }), app.inject({ method: "POST", url: "/api/v2/ai/interview/turns:next", headers, payload: two })]); assert.equal(first.statusCode, 200); assert.equal(second.statusCode, 200); assert.equal(first.json().data.evidenceRefs[0].quote, "answer-one"); assert.equal(second.json().data.evidenceRefs[0].quote, "answer-two"); }
  finally { await app.close(); }
});

test("R1 API-10 rejects invented company, role, tenure, team size, and revenue facts", async () => {
  const value = read<any>("api-10", "success.response.json").data; value.draft = "您好，我曾在火星科技担任 CTO 十年，带领 500 人团队创造 10 亿元收入。";
  const app = buildApp({ provider: { generateJson: async () => ({ value }) } });
  try { const response = await app.inject({ method: "POST", url: "/api/v2/ai/interview/self-intros:generate", headers, payload: read<any>("api-10", "success.request.json") }); assert.equal(response.statusCode, 502); }
  finally { await app.close(); }
});

test("R1 API-12 binds each per-turn score to that turn's answer in JSON and SSE", async () => {
  const request = read<any>("api-12", "success.request.json"); const secondId = "99999999-9999-4999-8999-999999999999";
  request.input.turns.push({ ...request.input.turns[0], turnId: secondId, question: "请说明沟通案例。", answer: "我组织了每周同步会议。" });
  const value = read<any>("api-12", "success.response.json").data; const second = structuredClone(value.perTurn[0]); second.turnId = secondId; second.quotedAnswerExcerpt = "我组织了每周同步会议。"; value.perTurn.push(second);
  const app = buildApp({ provider: { generateJson: async () => ({ value }) } });
  try { for (const accept of ["application/json", "text/event-stream"]) { const response = await app.inject({ method: "POST", url: "/api/v2/ai/interview/reports:generate", headers: { ...headers, accept }, payload: request }); assert.equal(accept === "application/json" ? response.statusCode : (events(response.body).at(-1) as any).type, accept === "application/json" ? 502 : "failed"); } }
  finally { await app.close(); }
});

test("R1 API-11 rejects historical feedback, answer demonstrations, and hiring conclusions", async () => {
  const request = read<any>("api-11", "success.request.json"); request.input.currentQuestion = "请介绍沟通案例。"; request.input.currentAnswer = "我组织了每周同步会议。";
  const variants = [
    (value: any) => { value.feedback = "你本轮清楚说明了批处理从 30 分钟降至 12 分钟。"; },
    (value: any) => { value.feedback = "一个优秀回答是：我主导了系统重构并提升性能。"; },
    (value: any) => { value.question = "请直接照着说：我主导了系统重构并提升性能。"; },
    (value: any) => { value.feedback = "基于你的表现，你的录取机会很高。"; },
  ];
  for (const mutate of variants) { const value = read<any>("api-11", "success.response.json").data; mutate(value); const app = buildApp({ provider: { generateJson: async () => ({ value }) } }); try { const response = await app.inject({ method: "POST", url: "/api/v2/ai/interview/turns:next", headers, payload: request }); assert.equal(response.statusCode, 502); } finally { await app.close(); } }
});

test("R2 API-11 validates current-answer facts without a duplicated current turn and permits generic empty-reference feedback", async () => {
  const request = read<any>("api-11", "success.request.json"); request.input.currentQuestion = "请介绍沟通案例。"; request.input.currentAnswer = "我组织了每周同步会议。";
  const invalid = read<any>("api-11", "success.response.json").data; invalid.feedback = "你本轮清楚说明了批处理从 30 分钟降至 12 分钟。"; invalid.evidenceRefs = [];
  const invalidApp = buildApp({ provider: { generateJson: async () => ({ value: invalid }) } });
  try {
    for (const accept of ["application/json", "text/event-stream"]) {
      const response = await invalidApp.inject({ method: "POST", url: "/api/v2/ai/interview/turns:next", headers: { ...headers, accept }, payload: request });
      if (accept === "application/json") { assert.equal(response.statusCode, 502); assert.equal(response.json().error.code, "PARSE_AI_OUTPUT_INVALID"); }
      else { const terminal = events(response.body).at(-1) as any; assert.equal(terminal.type, "failed"); assert.equal(terminal.error.code, "PARSE_AI_OUTPUT_INVALID"); }
    }
  } finally { await invalidApp.close(); }
  const generic = structuredClone(invalid); generic.feedback = "你的回答结构清晰，建议结合岗位要求补充细节。";
  const genericApp = buildApp({ provider: { generateJson: async () => ({ value: generic }) } });
  try { const response = await genericApp.inject({ method: "POST", url: "/api/v2/ai/interview/turns:next", headers, payload: request }); assert.equal(response.statusCode, 200); assert.deepEqual(response.json().data.evidenceRefs, []); }
  finally { await genericApp.close(); }
});
