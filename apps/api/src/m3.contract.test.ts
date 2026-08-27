import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { buildApp } from "./app.js";
import { ContractValidator } from "./contracts.js";
import type { Provider, ProviderRequest, ProviderResult } from "./provider.js";

const root = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2");
const requestId = "11111111-1111-4111-8111-111111111111";
const read = <T>(api: string, name: string): T => JSON.parse(readFileSync(resolve(root, api, name), "utf8")) as T;
const headers = (key = "synthetic-key"): Record<string, string> => ({ "content-type": "application/json", authorization: `Bearer ${key}`, "x-request-id": requestId });
const sse = (body: string): any[] => body.split("\n\n").filter(Boolean).map((chunk) => JSON.parse(chunk.split("\n").find((line) => line.startsWith("data: "))!.slice(6)));

function m3Request(api: "api-07" | "api-08"): any {
  const request = read<any>(api, "success.request.json");
  if (api === "api-08") request.input.jd.rawText += " 性能优化经验。";
  return request;
}
function m3Result(api: "api-07" | "api-08"): any { return read<any>(api, "success.response.json").data; }
class FixtureProvider implements Provider {
  readonly requests: ProviderRequest[] = [];
  constructor(private readonly api07: unknown, private readonly api08: unknown) {}
  async generateJson(request: ProviderRequest): Promise<ProviderResult> {
    this.requests.push(request);
    return { value: request.messages[0]?.content.includes("API-07") ? this.api07 : this.api08, usage: { inputTokens: 10, outputTokens: 20, totalTokens: 30 } };
  }
}

test("API-07/API-08 consume frozen JSON and SSE contracts for every provider", async () => {
  const api07 = m3Result("api-07"); const api08 = m3Result("api-08");
  const provider = new FixtureProvider(api07, api08); const app = buildApp({ provider }); const validator = new ContractValidator();
  try {
    for (const providerId of ["kimi", "deepseek", "qwen", "glm", "custom"]) for (const entry of [
      { path: "/api/v2/ai/matches:report", api: "api-07" as const, response: "API07SuccessResponse", event: "API07StreamEvent" },
      { path: "/api/v2/ai/resumes:rewrite", api: "api-08" as const, response: "API08SuccessResponse", event: "API08StreamEvent" },
    ]) {
      const request = m3Request(entry.api); request.provider.providerId = providerId;
      if (providerId === "custom") request.provider.baseUrl = "https://provider.example.invalid/v1";
      const json = await app.inject({ method: "POST", url: entry.path, headers: headers(), payload: request });
      assert.equal(json.statusCode, 200, `${entry.api}/${providerId}`); validator.assert(entry.response as never, json.json());
      const stream = await app.inject({ method: "POST", url: entry.path, headers: { ...headers(), accept: "text/event-stream" }, payload: request });
      const events = sse(stream.body); assert.deepEqual(events.map((event) => event.type), ["started", "progress", "partial", "completed"]);
      events.forEach((event) => validator.assert(entry.event as never, event));
      assert.equal(events.filter((event) => ["completed", "failed"].includes(event.type)).length, 1);
    }
  } finally { await app.close(); }
});

test("M3 repairs malformed match output once and drops protected-fact rewrites", async () => {
  const api07 = m3Result("api-07"); const api08 = m3Result("api-08");
  const badMatch = structuredClone(api07); badMatch.capabilities[0].evidenceRefs[0].quote = "invented quote";
  const badRewrite = structuredClone(api08); badRewrite.proposals[0].suggestedText = "优化批处理流程，将耗时从 30 分钟降至 99 分钟。";
  for (const [path, request, initial, repaired, expectedCalls] of [
    ["/api/v2/ai/matches:report", m3Request("api-07"), badMatch, api07, 2],
    ["/api/v2/ai/resumes:rewrite", m3Request("api-08"), badRewrite, api08, 1],
  ] as const) {
    let calls = 0; const requests: ProviderRequest[] = [];
    const provider: Provider = { generateJson: async (call) => { requests.push(call); return { value: ++calls === 1 ? initial : repaired }; } };
    const app = buildApp({ provider }); const response = await app.inject({ method: "POST", url: path, headers: headers(), payload: request }); await app.close();
    assert.equal(response.statusCode, 200); assert.equal(calls, expectedCalls);
    if (expectedCalls === 2) {
      assert.equal(requests[1]!.messages.filter((message) => message.role === "system").length, 2);
      const repair = JSON.parse(requests[1]!.messages.at(-1)!.content); assert.equal(repair.kind, "untrusted-structural-repair-input");
    } else assert.equal(response.json().data.proposals.length, 0);
  }
});

test("API-08 drops E4, immutable-target, mismatched-original, and normalization fact changes", async () => {
  const base = m3Result("api-08"); const request = m3Request("api-08");
  const cases = [
    { name: "E4", mutate: (value: any) => { value.proposals[0].evidenceLevel = "E4"; } },
    { name: "immutable", mutate: (value: any) => { value.proposals[0].targetField = "/work/0/title"; value.proposals[0].originalText = request.input.resume.content.work[0].title; request.input.strategy.immutableFieldPaths = ["/work/0/title"]; } },
    { name: "original", mutate: (value: any) => { value.proposals[0].originalText = "not source text"; } },
    { name: "normalization", mutate: (value: any) => { value.proposals[0].normalizedOnly = true; value.proposals[0].riskFlags = ["number-change"]; value.proposals[0].suggestedText = "优化批处理流程，将耗时从 30 分钟降至 99 分钟。"; } },
  ];
  for (const current of cases) {
    const result = structuredClone(base); const input = structuredClone(request); current.mutate(result);
    const provider: Provider = { generateJson: async () => ({ value: result }) }; const app = buildApp({ provider });
    const response = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: headers(), payload: input }); await app.close();
    assert.equal(response.statusCode, 200, current.name); assert.equal(response.json().data.proposals.length, 0, current.name); assert.equal(response.json().data.rejectedE4Count, 1, current.name);
    assert.equal(response.json().data.warnings.some((item: any) => item.code === "FACT_ITEM_DROPPED"), true, current.name);
  }
});

test("API-08 permits a labeled normalization that preserves the complete source value", async () => {
  const request = m3Request("api-08"); const normalized = read<any>("api-08", "normalization-only.response.json").data;
  request.input.resume.content.work[0].bullets[0] = normalized.proposals[0].originalText;
  request.input.jd.rawText += " 性能优化经验。";
  const provider: Provider = { generateJson: async () => ({ value: normalized }) }; const app = buildApp({ provider });
  const response = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: headers(), payload: request }); await app.close();
  assert.equal(response.statusCode, 200); assert.equal(response.json().data.proposals.length, 1); assert.equal(response.json().data.proposals[0].normalizedOnly, true);
  assert.equal(response.json().data.warnings.some((item: any) => item.code === "NORMALIZATION_APPLIED"), true);
});

test("M3 rejects unknown prompts, missing keys, and emits exactly one timeout terminal", async () => {
  for (const [path, api] of [["/api/v2/ai/matches:report", "api-07"], ["/api/v2/ai/resumes:rewrite", "api-08"]] as const) {
    const request = m3Request(api);
    const app = buildApp({ provider: new FixtureProvider(m3Result("api-07"), m3Result("api-08")), timeoutMs: 20 });
    const unknown = await app.inject({ method: "POST", url: path, headers: headers(), payload: { ...request, promptVersion: "2.0.0-prompt.999" } });
    const missing = await app.inject({ method: "POST", url: path, headers: { "content-type": "application/json" }, payload: request });
    await app.close(); assert.equal(unknown.json().error.code, "VALIDATION_SCHEMA"); assert.equal(missing.json().error.code, "AI_KEY_MISSING");
    const timedProvider: Provider = { generateJson: async (call) => new Promise((_resolve, reject) => call.signal.addEventListener("abort", () => reject(new Error("timeout")), { once: true })) };
    const timed = buildApp({ provider: timedProvider, timeoutMs: 10 }); const timeout = await timed.inject({ method: "POST", url: path, headers: { ...headers(), accept: "text/event-stream" }, payload: request }); await timed.close();
    const events = sse(timeout.body); assert.deepEqual(events.map((event) => event.type), ["started", "progress", "failed"]); assert.equal(events.at(-1).error.code, "TIMEOUT");
  }
});
