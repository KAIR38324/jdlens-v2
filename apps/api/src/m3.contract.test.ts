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
      const completed = events.at(-1)!;
      validator.assert((entry.api === "api-07" ? "MatchReport" : "ResumeRewriteResult") as never, completed.data);
      assert.deepEqual(completed.data, json.json().data);
    }
  } finally { await app.close(); }
});

test("M3 drops invalid evidence and protected-fact rewrites before success", async () => {
  const api07 = m3Result("api-07"); const api08 = m3Result("api-08");
  const badMatch = structuredClone(api07); badMatch.capabilities[0].evidenceRefs[0].quote = "invented quote";
  const badRewrite = structuredClone(api08); badRewrite.proposals[0].suggestedText = "优化批处理流程，将耗时从 30 分钟降至 99 分钟。";
  for (const [path, request, initial] of [
    ["/api/v2/ai/matches:report", m3Request("api-07"), badMatch],
    ["/api/v2/ai/resumes:rewrite", m3Request("api-08"), badRewrite],
  ] as const) {
    let calls = 0; const requests: ProviderRequest[] = [];
    const provider: Provider = { generateJson: async (call) => { requests.push(call); calls += 1; return { value: initial }; } };
    const app = buildApp({ provider }); const response = await app.inject({ method: "POST", url: path, headers: headers(), payload: request }); await app.close();
    assert.equal(response.statusCode, 200); assert.equal(calls, 1);
    if (path.includes("rewrite")) assert.equal(response.json().data.proposals.length, 0);
    else assert.equal(response.json().data.capabilities.length, 0);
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
    const expectedE4 = current.name === "E4" ? 1 : 0;
    assert.equal(response.statusCode, 200, current.name); assert.equal(response.json().data.proposals.length, 0, current.name); assert.equal(response.json().data.rejectedE4Count, expectedE4, current.name);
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

test("API-07 sanitizes every EvidenceRef status and rejects empty or ambiguous locations", async () => {
  const base = m3Result("api-07");
  const variants = [
    { name: "empty quote", mutate: (value: any) => { value.capabilities[0].evidenceRefs[0].quote = ""; value.capabilities[0].evidenceRefs[0].range = null; } },
    { name: "zero range", mutate: (value: any) => { value.capabilities[0].evidenceRefs[0].quote = null; value.capabilities[0].evidenceRefs[0].range = { start: 1, end: 1, unit: "unicodeCodePoint" }; } },
    { name: "missing item", mutate: (value: any) => { value.capabilities[0].evidenceRefs[0].itemId = null; } },
    { name: "wrong item", mutate: (value: any) => { value.capabilities[0].evidenceRefs[0].itemId = "44444444-4444-4444-8444-444444444444"; } },
  ];
  for (const current of variants) {
    const responseValue = structuredClone(base); current.mutate(responseValue);
    const app = buildApp({ provider: { generateJson: async () => ({ value: responseValue }) } });
    const response = await app.inject({ method: "POST", url: "/api/v2/ai/matches:report", headers: headers(), payload: m3Request("api-07") }); await app.close();
    assert.equal(response.statusCode, 200, current.name); assert.equal(response.json().data.capabilities.length, 0, current.name);
  }
  const partial = structuredClone(base); partial.capabilities[0].status = "partial"; partial.capabilities[0].evidenceRefs[0].quote = "不存在的伪造引用";
  const app = buildApp({ provider: { generateJson: async () => ({ value: partial }) } });
  const response = await app.inject({ method: "POST", url: "/api/v2/ai/matches:report", headers: headers(), payload: m3Request("api-07") }); await app.close();
  assert.equal(response.statusCode, 200); assert.deepEqual(response.json().data.capabilities[0].evidenceRefs, []);
});

test("API-07 resolves escaped JSON Pointer segments and Unicode code-point ranges", async () => {
  const request = m3Request("api-07");
  const result = structuredClone(m3Result("api-07")); const ref = result.capabilities[0].evidenceRefs[0];
  ref.fieldPath = "/basics/summary"; ref.itemId = null; ref.quote = "靠"; ref.range = { start: 4, end: 5, unit: "unicodeCodePoint" };
  const app = buildApp({ provider: { generateJson: async () => ({ value: result }) } });
  const response = await app.inject({ method: "POST", url: "/api/v2/ai/matches:report", headers: headers(), payload: request }); await app.close();
  assert.equal(response.statusCode, 200); assert.equal(response.json().data.capabilities.length, 1);
  const escaped = structuredClone(result); escaped.capabilities[0].evidenceRefs[0].fieldPath = "/work/0/bullets/0~1escaped";
  const escapedApp = buildApp({ provider: { generateJson: async () => ({ value: escaped }) } });
  const escapedResponse = await escapedApp.inject({ method: "POST", url: "/api/v2/ai/matches:report", headers: headers(), payload: request }); await escapedApp.close();
  assert.equal(escapedResponse.statusCode, 200); assert.equal(escapedResponse.json().data.capabilities.length, 0);
});

test("API-08 preserves protected fact sequence and only allows semantic-safe normalization", async () => {
  const request = m3Request("api-08"); const source = "示例科技有限公司将批处理耗时从 30 分钟降至 12 分钟，营收增长 +20%。";
  request.input.resume.content.work[0].bullets[0] = source;
  const proposal = structuredClone(m3Result("api-08").proposals[0]);
  proposal.originalText = source; proposal.evidenceRefs[0].quote = source; proposal.evidenceRefs[0].range = null; proposal.suggestedText = source; proposal.jdRequirement = "性能优化经验";
  const unsafe = [
    "示例科技有限公司将耗时从 12 分钟增至 30 分钟，营收增长 +20%。",
    "已优化批处理流程。",
    "示例科技有限公司将批处理耗时从 30 分钟降至 12 分钟，营收增长 -20%。",
    "示例科技有限公司将批处理耗时从 30 分钟降至 12 分钟，营收增长 1.2%。",
    "示例科技有限公司未将批处理耗时从 30 分钟降至 12 分钟，营收增长 +20%。",
  ];
  for (const suggestedText of unsafe) {
    const result = { proposals: [{ ...proposal, suggestedText }], missingScopes: [], rejectedE4Count: 0, warnings: [] };
    const app = buildApp({ provider: { generateJson: async () => ({ value: result }) } }); const response = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: headers(), payload: request }); await app.close();
    assert.equal(response.statusCode, 200); assert.equal(response.json().data.proposals.length, 0); assert.equal(response.json().data.rejectedE4Count, 1);
  }
  const safe = { proposals: [{ ...proposal, normalizedOnly: true, riskFlags: [], suggestedText: "示例科技有限公司将批处理耗时从30分钟降至12分钟，营收增长＋20％。" }], missingScopes: [], rejectedE4Count: 0, warnings: [] };
  const app = buildApp({ provider: { generateJson: async () => ({ value: safe }) } }); const response = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: headers(), payload: request }); await app.close();
  assert.equal(response.statusCode, 200); assert.equal(response.json().data.proposals.length, 1);
});

test("API-08 rejects currency, decimal, and date mutations while allowing date formatting", async () => {
  const request = m3Request("api-08"); const source = "示例科技有限公司于 2024/01/02 将成本 ¥1.2 降至 -20%，耗时 12 分钟。";
  request.input.resume.content.work[0].bullets[0] = source;
  const proposal = structuredClone(m3Result("api-08").proposals[0]);
  proposal.originalText = source; proposal.suggestedText = source; proposal.jdRequirement = "性能优化经验"; proposal.evidenceRefs[0].quote = source; proposal.evidenceRefs[0].range = null;
  for (const suggestedText of [source.replace("¥1.2", "$1.2"), source.replace("12 分钟", "1.2 分钟"), source.replace("2024/01/02", "2024-01-03")]) {
    const result = { proposals: [{ ...proposal, suggestedText }], missingScopes: [], rejectedE4Count: 0, warnings: [] };
    const app = buildApp({ provider: { generateJson: async () => ({ value: result }) } }); const response = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: headers(), payload: request }); await app.close();
    assert.equal(response.statusCode, 200); assert.equal(response.json().data.proposals.length, 0); assert.equal(response.json().data.rejectedE4Count, 1);
  }
  const safe = { proposals: [{ ...proposal, normalizedOnly: true, riskFlags: [], suggestedText: "示例科技有限公司于2024-01-02将成本￥１.２降至－20％，耗时12分钟。" }], missingScopes: [], rejectedE4Count: 0, warnings: [] };
  const app = buildApp({ provider: { generateJson: async () => ({ value: safe }) } }); const response = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: headers(), payload: request }); await app.close();
  assert.equal(response.statusCode, 200); assert.equal(response.json().data.proposals.length, 1);
});

test("API-07 blocks probability and guarantee claims while accepting a coverage disclaimer", async () => {
  const base = m3Result("api-07");
  for (const text of ["录用概率 99%，你一定会被录用。", "Offer probability is 99%; guaranteed offer.", "面试概率 90%，保证录用"]) {
    const result = structuredClone(base); result.scoring.explanation = text; result.strategies = [text];
    const app = buildApp({ provider: { generateJson: async () => ({ value: result }) } }); const response = await app.inject({ method: "POST", url: "/api/v2/ai/matches:report", headers: headers(), payload: m3Request("api-07") }); await app.close();
    assert.equal(response.statusCode, 502);
  }
  const app = buildApp({ provider: { generateJson: async () => ({ value: base }) } }); const response = await app.inject({ method: "POST", url: "/api/v2/ai/matches:report", headers: headers(), payload: m3Request("api-07") }); await app.close();
  assert.equal(response.statusCode, 200); assert.match(response.json().data.scoring.explanation, /输入间覆盖度/u);
});

test("API-07/API-08 reject the R2 relation, protected-name, and hiring-outcome counterexamples on real routes", async () => {
  const rewriteRequest = m3Request("api-08");
  const baseProposal = structuredClone(m3Result("api-08").proposals[0]);
  const rewriteCases = [
    ["relation inversion", "将批处理耗时从 30 分钟降至 12 分钟", "将批处理耗时从 30 分钟增至 12 分钟"],
    ["Chinese project name", "主导星河计划完成核心系统重构", "主导银河计划完成核心系统重构"],
    ["lowercase technical names", "integrated kubernetes with postgres", "integrated nomad with mysql"],
    ["abbreviation, hyphen, and mixed name", "使用 CI/CD 将 DataGo平台部署至生产环境", "使用 ETL-Pipeline 将 DataHub平台部署至生产环境"],
  ] as const;
  for (const [name, source, suggestedText] of rewriteCases) {
    const request = structuredClone(rewriteRequest); request.input.resume.content.work[0].bullets[0] = source;
    const proposal = { ...baseProposal, originalText: source, suggestedText, jdRequirement: "性能优化经验", evidenceRefs: [{ ...baseProposal.evidenceRefs[0], quote: source, range: null }] };
    const value = { proposals: [proposal], missingScopes: [], rejectedE4Count: 0, warnings: [] };
    const app = buildApp({ provider: { generateJson: async () => ({ value }) } }); const validator = new ContractValidator();
    try {
      const json = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: headers(), payload: request });
      assert.equal(json.statusCode, 200, name); assert.equal(json.json().data.proposals.length, 0, name); assert.equal(json.json().data.rejectedE4Count, 1, name);
      const stream = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: { ...headers(), accept: "text/event-stream" }, payload: request });
      const completed = sse(stream.body).at(-1)!;
      assert.equal(completed.type, "completed", name); validator.assert("ResumeRewriteResult", completed.data);
      assert.equal(completed.data.proposals.length, 0, name); assert.equal(completed.data.rejectedE4Count, 1, name);
    } finally { await app.close(); }
  }
  for (const text of ["你拿到 offer 的可能性很高", "You are very likely to be hired."]) {
    const value = structuredClone(m3Result("api-07")); value.strategies = [text]; value.scoring.explanation = `输入覆盖度：${text}`;
    const app = buildApp({ provider: { generateJson: async () => ({ value }) } });
    try {
      const json = await app.inject({ method: "POST", url: "/api/v2/ai/matches:report", headers: headers(), payload: m3Request("api-07") });
      assert.equal(json.statusCode, 502, text); assert.equal(json.json().error.code, "PARSE_AI_OUTPUT_INVALID", text);
      const stream = await app.inject({ method: "POST", url: "/api/v2/ai/matches:report", headers: { ...headers(), accept: "text/event-stream" }, payload: m3Request("api-07") });
      const terminal = sse(stream.body).at(-1)!;
      assert.equal(terminal.type, "failed", text); assert.equal(terminal.error.code, "PARSE_AI_OUTPUT_INVALID", text);
    } finally { await app.close(); }
  }
});

test("API-08 keeps the complete metric-direction-comparison tuple for Chinese and English relations", async () => {
  const request = m3Request("api-08"); const baseProposal = structuredClone(m3Result("api-08").proposals[0]);
  const cases = [
    ["提升", "吞吐量提升 20%", "吞吐量降低 20%"], ["降低", "错误率降低 20%", "错误率提升 20%"],
    ["增至", "用户数从 30 增至 12", "用户数从 30 降至 12"], ["降至", "耗时从 30 分钟降至 12 分钟", "耗时从 30 分钟增至 12 分钟"],
    ["超过", "响应时间超过 30 分钟", "响应时间不足 30 分钟"], ["不足", "响应时间不足 30 分钟", "响应时间超过 30 分钟"],
    ["至少", "服务至少支持 3 个区域", "服务至多支持 3 个区域"], ["至多", "服务至多支持 3 个区域", "服务至少支持 3 个区域"],
    ["English decrease", "Latency reduced from 30 minutes to 12 minutes", "Latency increased from 30 minutes to 12 minutes"],
    ["English at least", "Service supports at least 3 regions", "Service supports at most 3 regions"],
    ["English greater-than", "Latency is over 30 minutes", "Latency is under 30 minutes"],
  ] as const;
  for (const [name, source, suggestedText] of cases) {
    const input = structuredClone(request); input.input.resume.content.work[0].bullets[0] = source;
    const proposal = { ...baseProposal, originalText: source, suggestedText, jdRequirement: "性能优化经验", evidenceRefs: [{ ...baseProposal.evidenceRefs[0], quote: source, range: null }] };
    const app = buildApp({ provider: { generateJson: async () => ({ value: { proposals: [proposal], missingScopes: [], rejectedE4Count: 0, warnings: [] } }) } });
    try {
      const response = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: headers(), payload: input });
      assert.equal(response.statusCode, 200, name); assert.equal(response.json().data.proposals.length, 0, name); assert.equal(response.json().data.rejectedE4Count, 1, name);
    } finally { await app.close(); }
  }
});

test("API-07/API-08 fail closed for the independent R3 mutations while retaining legal rewrites and interview advice", async () => {
  const baseProposal = structuredClone(m3Result("api-08").proposals[0]);
  const rewriteCases = [
    ["shorten/lengthen", "耗时缩短 20%", "耗时延长 20%"],
    ["halve/double", "处理耗时减半至 12 分钟", "处理耗时翻倍至 12 分钟"],
    ["ms relation", "接口延迟从 300ms 降至 120ms", "接口延迟从 300ms 增至 120ms"],
    ["open unit", "接口延迟从 300ms 降至 120ms", "接口延迟从 300s 降至 120s"],
    ["structured Acme", "Led migration at Acme", "Led migration at Globex"],
    ["unknown Chinese client", "服务星河客户完成迁移", "服务银河客户完成迁移"],
    ["Chinese product", "主导飞书迁移", "主导钉钉迁移"],
    ["CamelCase product", "Configured alerts in Datadog", "Configured alerts in NewRelic"],
  ] as const;
  for (const [name, source, suggestedText] of rewriteCases) {
    const request = m3Request("api-08"); request.input.resume.content.work[0].bullets[0] = source;
    if (name === "structured Acme") request.input.resume.content.work[0].title = "Acme";
    const proposal = { ...baseProposal, originalText: source, suggestedText, jdRequirement: "性能优化经验", evidenceRefs: [{ ...baseProposal.evidenceRefs[0], quote: source, range: null }] };
    const app = buildApp({ provider: { generateJson: async () => ({ value: { proposals: [proposal], missingScopes: [], rejectedE4Count: 0, warnings: [] } }) } });
    try {
      for (const accept of ["application/json", "text/event-stream"]) {
        const response = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: { ...headers(), accept }, payload: request });
        const data = accept === "application/json" ? response.json().data : sse(response.body).at(-1)!.data;
        assert.equal(data.proposals.length, 0, `${name}/${accept}`); assert.equal(data.rejectedE4Count, 1, `${name}/${accept}`);
      }
    } finally { await app.close(); }
  }
  for (const [source, suggestedText] of [["主导星河计划完成核心系统重构", "牵头核心系统重构，推动星河计划落地"], ["将批处理耗时从 30 分钟降至 12 分钟", "把批处理处理时间从 30 分钟降低至 12 分钟"]] as const) {
    const request = m3Request("api-08"); request.input.resume.content.work[0].bullets[0] = source;
    const proposal = { ...baseProposal, originalText: source, suggestedText, jdRequirement: "性能优化经验", evidenceRefs: [{ ...baseProposal.evidenceRefs[0], quote: source, range: null }] };
    const app = buildApp({ provider: { generateJson: async () => ({ value: { proposals: [proposal], missingScopes: [], rejectedE4Count: 0, warnings: [] } }) } });
    try { const response = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: headers(), payload: request }); assert.equal(response.json().data.proposals.length, 1, source); } finally { await app.close(); }
  }
  const blocked = ["录用希望很大", "面试十拿九稳", "下一轮概率 90%", "终面通过率 80%", "There is a strong likelihood of an offer.", "We have high confidence you will receive an offer.", "You have a strong likelihood of landing the role."];
  for (const text of blocked) {
    const value = structuredClone(m3Result("api-07")); value.strategies = [text]; value.scoring.explanation = `输入覆盖度：${text}`;
    const app = buildApp({ provider: { generateJson: async () => ({ value }) } });
    try {
      for (const accept of ["application/json", "text/event-stream"]) {
        const response = await app.inject({ method: "POST", url: "/api/v2/ai/matches:report", headers: { ...headers(), accept }, payload: m3Request("api-07") });
        assert.equal(accept === "application/json" ? response.statusCode : sse(response.body).at(-1)!.error.code === "PARSE_AI_OUTPUT_INVALID" ? 502 : 0, 502, `${text}/${accept}`);
      }
    } finally { await app.close(); }
  }
  for (const text of ["面试中有机会向团队提问。", "Use the interview as a chance to explain your work."]) {
    const value = structuredClone(m3Result("api-07")); value.strategies = [text]; value.scoring.explanation = "输入覆盖度说明。";
    const app = buildApp({ provider: { generateJson: async () => ({ value }) } });
    try { const response = await app.inject({ method: "POST", url: "/api/v2/ai/matches:report", headers: headers(), payload: m3Request("api-07") }); assert.equal(response.statusCode, 200, text); } finally { await app.close(); }
  }
});

test("API-07/API-08 enforce R4 claim-local quantities, uncued entities, and clause-local outcome advice", async () => {
  const baseProposal = structuredClone(m3Result("api-08").proposals[0]);
  const blockedRewrites = [
    ["both directions", "收入提升 20%，成本降低 10%", "收入降低 20%，成本提升 10%"],
    ["one direction", "收入提升 20%，成本降低 10%", "收入提升 20%，成本提升 10%"],
    ["English connector", "Revenue increased 20% and costs decreased 10%", "Revenue increased 20% and costs increased 10%"],
    ["distant English", "Latency reduced after comprehensive optimization across distributed processing pipelines and service layers, reaching 30%.", "Latency increased after comprehensive optimization across distributed processing pipelines and service layers, reaching 30%."],
    ["three metrics", "收入提升 20%，成本降低 10%，满意度提升 5%", "收入降低 20%，成本提升 10%，满意度降低 5%"],
    ["uncued product", "负责飞书迁移", "负责钉钉迁移"],
    ["unknown plan", "负责银河星河计划迁移", "负责宇宙星河计划迁移"],
    ["first entity only", "负责飞书与钉钉迁移", "负责企业微信与钉钉迁移"],
  ] as const;
  for (const [name, source, suggestedText] of blockedRewrites) {
    const request = m3Request("api-08"); request.input.resume.content.work[0].bullets[0] = source;
    const proposal = { ...baseProposal, originalText: source, suggestedText, jdRequirement: "性能优化经验", evidenceRefs: [{ ...baseProposal.evidenceRefs[0], quote: source, range: null }] };
    const app = buildApp({ provider: { generateJson: async () => ({ value: { proposals: [proposal], missingScopes: [], rejectedE4Count: 0, warnings: [] } }) } });
    try {
      for (const accept of ["application/json", "text/event-stream"]) {
        const response = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: { ...headers(), accept }, payload: request });
        const data = accept === "application/json" ? response.json().data : sse(response.body).at(-1)!.data;
        assert.equal(data.proposals.length, 0, `${name}/${accept}`); assert.equal(data.rejectedE4Count, 1, `${name}/${accept}`);
      }
    } finally { await app.close(); }
  }
  for (const [source, suggestedText] of [["收入提升 20%，成本降低 10%", "成本降低 10%，收入提升 20%"], ["Led migration at Acme", "Managed migration at Acme"]] as const) {
    const request = m3Request("api-08"); request.input.resume.content.work[0].bullets[0] = source;
    const proposal = { ...baseProposal, originalText: source, suggestedText, jdRequirement: "性能优化经验", evidenceRefs: [{ ...baseProposal.evidenceRefs[0], quote: source, range: null }] };
    const app = buildApp({ provider: { generateJson: async () => ({ value: { proposals: [proposal], missingScopes: [], rejectedE4Count: 0, warnings: [] } }) } });
    try { const response = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: headers(), payload: request }); assert.equal(response.json().data.proposals.length, 1, source); } finally { await app.close(); }
  }
  for (const text of ["面试中有机会向团队提问，但你被选中的希望很大", "Use the interview as a chance to explain your work, but you are likely to receive an offer.", "被选中的希望很大", "Your candidacy is well positioned for selection."]) {
    const value = structuredClone(m3Result("api-07")); value.strategies = [text]; value.scoring.explanation = `输入覆盖度：${text}`;
    const app = buildApp({ provider: { generateJson: async () => ({ value }) } });
    try {
      const json = await app.inject({ method: "POST", url: "/api/v2/ai/matches:report", headers: headers(), payload: m3Request("api-07") });
      assert.equal(json.statusCode, 502, text); assert.equal(json.json().error.code, "PARSE_AI_OUTPUT_INVALID", text);
      const stream = await app.inject({ method: "POST", url: "/api/v2/ai/matches:report", headers: { ...headers(), accept: "text/event-stream" }, payload: m3Request("api-07") });
      assert.equal(sse(stream.body).at(-1)!.type, "failed", text);
    } finally { await app.close(); }
  }
});

test("API-08 separates actual E4 from other failures and reports unique missing scopes", async () => {
  const request = m3Request("api-08"); const valid = structuredClone(m3Result("api-08").proposals[0]);
  const e3 = { ...valid, proposalId: "88888888-8888-4888-8888-888888888888", evidenceLevel: "E3", suggestedText: null, question: "请补充性能优化证据。", evidenceRefs: [] };
  const e4 = { ...valid, proposalId: "99999999-9999-4999-8999-999999999999", evidenceLevel: "E4" };
  const immutable = { ...valid, proposalId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", targetField: "/work/0/title", originalText: request.input.resume.content.work[0].title, suggestedText: request.input.resume.content.work[0].title, evidenceRefs: [{ ...valid.evidenceRefs[0], fieldPath: "/work/0/title", quote: request.input.resume.content.work[0].title }] };
  const wrongOriginal = { ...valid, proposalId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", originalText: "wrong original" };
  const badEvidence = { ...valid, proposalId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc", evidenceRefs: [{ ...valid.evidenceRefs[0], quote: "missing" }] };
  const result = { proposals: [valid, e3, e4, immutable, wrongOriginal, badEvidence], missingScopes: [], rejectedE4Count: 77, warnings: [] };
  const app = buildApp({ provider: { generateJson: async () => ({ value: result }) } }); const response = await app.inject({ method: "POST", url: "/api/v2/ai/resumes:rewrite", headers: headers(), payload: request }); await app.close();
  assert.equal(response.statusCode, 200); assert.equal(response.json().data.proposals.length, 2); assert.equal(response.json().data.rejectedE4Count, 1);
  assert.deepEqual(response.json().data.missingScopes.sort(), ["/work/0/bullets/0", "/work/0/title"].sort());
});

test("API-07/API-08 propagate a real HTTP client abort without a synthetic terminal", async () => {
  for (const [path, api] of [["/api/v2/ai/matches:report", "api-07"], ["/api/v2/ai/resumes:rewrite", "api-08"]] as const) {
    let cancelled!: () => void; const observed = new Promise<void>((resolve) => { cancelled = resolve; });
    const provider: Provider = { generateJson: async (call) => new Promise((_resolve, reject) => call.signal.addEventListener("abort", () => { cancelled(); reject(new Error("aborted")); }, { once: true })) };
    const app = buildApp({ provider }); const origin = await app.listen({ port: 0, host: "127.0.0.1" }); const controller = new AbortController();
    try {
      const response = await fetch(`${origin}${path}`, { method: "POST", headers: { ...headers(), accept: "text/event-stream" }, body: JSON.stringify(m3Request(api)), signal: controller.signal });
      const first = await response.body!.getReader().read(); assert.match(new TextDecoder().decode(first.value), /event: started/u); controller.abort();
      await Promise.race([observed, new Promise<never>((_resolve, reject) => setTimeout(() => reject(new Error("abort not propagated")), 1_000))]);
    } finally { await app.close(); }
  }
});
