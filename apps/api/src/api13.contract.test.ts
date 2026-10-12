import assert from "node:assert/strict";
import test from "node:test";
import { buildApp } from "./app.js";
import { ApiError } from "./errors.js";
import { composeFixture, composeHeaders, composePath, rewriteExchange } from "./api13-fixtures.js";
import type { ResumeComposeRequest, ResumeComposeResult } from "@jdlens/contract-client/generated/current";

for (const mode of ["rewrite", "suggestions"] as const) test(`API13 ${mode} real route returns complete JSON and 2.1 identity`, async () => {
  const request = composeFixture<ResumeComposeRequest>(`${mode}.request.json`);
  const result = composeFixture<{ data: ResumeComposeResult }>(`${mode}.response.json`).data;
  const before = structuredClone(request);
  const app = buildApp({ provider: { generateJson: async () => ({ value: result }) } });
  try {
    const response = await app.inject({ method: "POST", url: composePath, headers: composeHeaders, payload: request });
    assert.equal(response.statusCode, 200); assert.equal(response.headers["x-contract-version"], "2.1.0");
    assert.match(String(response.headers["content-type"]), /application\/json/u);
    assert.equal(response.json().requestId, response.headers["x-request-id"]);
    assert.equal(response.json().data.mode, request.mode); assert.deepEqual(request, before);
  } finally { await app.close(); }
});

test("API13 rejects non-JSON Accept before provider according to the formal header const", async () => {
  const { request, result } = rewriteExchange(); let calls = 0;
  const app = buildApp({ provider: { generateJson: async () => { calls++; return { value: result }; } } });
  try {
    const response = await app.inject({ method: "POST", url: composePath, headers: { ...composeHeaders, accept: "text/event-stream" }, payload: request });
    assert.equal(response.statusCode, 400); assert.equal(response.json().error.code, "VALIDATION_SCHEMA"); assert.equal(response.headers["x-contract-version"], "2.1.0"); assert.equal(calls, 0);
  } finally { await app.close(); }
});

for (const [name, mutate] of [
  ["mode", (r: ReturnType<typeof rewriteExchange>) => { Object.assign(r.request, { mode: "invalid" }); }],
  ["target original", (r: ReturnType<typeof rewriteExchange>) => { r.request.input.allowedTargets[0]!.originalText = "wrong"; }],
  ["target binding", (r: ReturnType<typeof rewriteExchange>) => { r.request.input.allowedTargets[0]!.mapping.sourceFieldPath = "/work/0/bullets/0"; }],
  ["duplicate targets", (r: ReturnType<typeof rewriteExchange>) => { r.request.input.allowedTargets.push(structuredClone(r.request.input.allowedTargets[0]!)); }],
  ["unselected card", (r: ReturnType<typeof rewriteExchange>) => { r.request.input.snapshot.work.push({ ...structuredClone(r.request.input.snapshot.work[0]!), itemId: "99999999-9999-4999-8999-999999999999" }); }],
] as const) test(`API13 rejects input ${name} before provider`, async () => {
  const exchange = rewriteExchange(); mutate(exchange); let calls = 0;
  const app = buildApp({ provider: { generateJson: async () => { calls++; return { value: exchange.result }; } } });
  try {
    const response = await app.inject({ method: "POST", url: composePath, headers: composeHeaders, payload: exchange.request });
    assert.equal(response.statusCode, 400); assert.equal(response.json().error.code, "VALIDATION_SCHEMA");
    assert.equal(response.headers["x-contract-version"], "2.1.0"); assert.equal(calls, 0);
  } finally { await app.close(); }
});

for (const [name, mutate] of [
  ["number", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.suggestedText = "销售额提升 500 万元。"; }],
  ["unit", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.suggestedText = "将批处理耗时从 30 小时降至 12 小时。"; }],
  ["relation", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.suggestedText = "将批处理耗时从 30 分钟增至 12 分钟。"; }],
  ["duty without numbers", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.suggestedText += "；负责企业销售。"; }],
  ["qualification", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.suggestedText += "；持有 PMP 证书。"; }],
  ["guarantee", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.suggestedText += "；保证录用。"; }],
  ["empty evidence", (r: ReturnType<typeof rewriteExchange>) => { Object.assign(r.result.proposals[0]!, { evidenceRefs: [] }); }],
  ["source as evidence index", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.evidenceRefs[0]!.fieldPath = "/work/3/bullets/0"; }],
  ["quote", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.evidenceRefs[0]!.quote = "not present"; }],
  ["range", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.evidenceRefs[0]!.range = { start: 0, end: 999, unit: "unicodeCodePoint" }; }],
  ["prototype path", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.evidenceRefs[0]!.fieldPath = "/__proto__/summary"; }],
  ["duplicate proposals", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals.push(structuredClone(r.result.proposals[0]!)); }],
  ["unknown target", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.targetId = "99999999-9999-4999-8999-999999999999"; }],
  ["output original", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.originalText = "wrong original"; }],
  ["output mapping", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.mapping.sourceFieldPath = "/work/0/bullets/0"; }],
  ["range quote mismatch", (r: ReturnType<typeof rewriteExchange>) => { r.result.proposals[0]!.evidenceRefs[0]!.range = { start: 0, end: 1, unit: "unicodeCodePoint" }; }],
  ["wrong range unit", (r: ReturnType<typeof rewriteExchange>) => { Object.assign(r.result.proposals[0]!.evidenceRefs[0]!, { range: { start: 0, end: 1, unit: "utf16" } }); }],
  ["stale identity", (r: ReturnType<typeof rewriteExchange>) => { r.result.inputRevision++; }],
  ["wrong output mode", (r: ReturnType<typeof rewriteExchange>) => { Object.assign(r.result, { mode: "selection-suggestions" }); }],
] as const) test(`API13 fails whole response for ${name}`, async () => {
  const exchange = rewriteExchange(); mutate(exchange);
  const app = buildApp({ provider: { generateJson: async () => ({ value: exchange.result }) } });
  try {
    const response = await app.inject({ method: "POST", url: composePath, headers: composeHeaders, payload: exchange.request });
    assert.equal(response.statusCode, 502); assert.equal(response.json().error.code, "PROVIDER_RESPONSE_INVALID");
    assert.equal(response.headers["x-contract-version"], "2.1.0"); assert.equal(response.json().data, undefined);
  } finally { await app.close(); }
});

test("API13 preserves organization, role, school, date, percentage and every evidence identity", async () => {
  for (const [original, suggested] of [
    ["在合成科技担任软件工程师。", "在另一科技担任软件工程师。"],
    ["在合成科技担任软件工程师。", "在合成科技担任销售经理。"],
    ["毕业于合成大学。", "毕业于另一大学。"],
    ["于 2024-01-02 完成迁移。", "于 2024-01-03 完成迁移。"],
    ["使用 TypeScript 维护批处理。", "使用 TypeScript 维护批处理；销售额提升 30%。"],
  ] as const) {
    const { request, result } = rewriteExchange(original, suggested);
    const app = buildApp({ provider: { generateJson: async () => ({ value: result }) } });
    try { const response = await app.inject({ method: "POST", url: composePath, headers: composeHeaders, payload: request }); assert.equal(response.statusCode, 502, suggested); } finally { await app.close(); }
  }
  for (const field of ["entityId", "itemId"] as const) {
    const { request, result } = rewriteExchange(); result.proposals[0]!.evidenceRefs[0]![field] = "99999999-9999-4999-8999-999999999999";
    const app = buildApp({ provider: { generateJson: async () => ({ value: result }) } });
    try { const response = await app.inject({ method: "POST", url: composePath, headers: composeHeaders, payload: request }); assert.equal(response.statusCode, 502, field); } finally { await app.close(); }
  }
});

test("API13 validates every proposal before returning any adopted expression", async () => {
  const { request, result } = rewriteExchange();
  request.input.snapshot.work[0]!.bullets.push("对接企业客户需求。");
  const target = structuredClone(request.input.allowedTargets[0]!); target.targetId = "99999999-9999-4999-8999-999999999999";
  target.originalText = request.input.snapshot.work[0]!.bullets[1]!;
  target.mapping.sourceFieldPath = "/work/3/bullets/1"; target.mapping.snapshotFieldPath = "/work/0/bullets/1"; target.mapping.targetFieldPath = "/work/0/bullets/1";
  request.input.allowedTargets.push(target);
  const unsafe = structuredClone(result.proposals[0]!); unsafe.proposalId = "88888888-8888-4888-8888-888888888888"; unsafe.targetId = target.targetId; unsafe.mapping = target.mapping; unsafe.originalText = target.originalText; unsafe.suggestedText = "负责企业客户销售。";
  unsafe.evidenceRefs[0]!.fieldPath = "/work/0/bullets/1"; unsafe.evidenceRefs[0]!.quote = target.originalText; result.proposals.push(unsafe);
  const app = buildApp({ provider: { generateJson: async () => ({ value: result }) } });
  try { const response = await app.inject({ method: "POST", url: composePath, headers: composeHeaders, payload: request }); assert.equal(response.statusCode, 502); assert.equal(response.json().data, undefined); } finally { await app.close(); }
});

test("API13 scoped custom-section IDs accept legacy duplicate item IDs and reject cross-section evidence", async () => {
  const exchange = rewriteExchange(); const { request, result } = exchange;
  const entry = structuredClone(request.input.snapshot.work[0]!);
  const sectionA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"; const sectionB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  request.input.snapshot.customSections = [{ sectionId: sectionA, title: "合成A", items: [structuredClone(entry)] }, { sectionId: sectionB, title: "合成B", items: [structuredClone(entry)] }];
  for (const [index, sectionId] of [sectionA, sectionB].entries()) request.input.selection.items.push({ locator: { kind: "item", category: "customSections", sectionId, itemId: entry.itemId }, sourcePath: `/customSections/${index + 2}/items/3`, snapshotPath: `/customSections/${index}/items/0`, targetPath: `/customSections/${index}/items/0` });
  const locator = { kind: "item" as const, category: "customSections" as const, sectionId: sectionA, itemId: entry.itemId };
  const mapping = { locator, sourceFieldPath: "/customSections/2/items/3/bullets/0", snapshotFieldPath: "/customSections/0/items/0/bullets/0", targetFieldPath: "/customSections/0/items/0/bullets/0" };
  const target = { targetId: "99999999-9999-4999-8999-999999999999", mapping, originalText: entry.bullets[0]! }; request.input.allowedTargets.push(target);
  const proposal = { ...structuredClone(result.proposals[0]!), proposalId: "88888888-8888-4888-8888-888888888888", targetId: target.targetId, mapping, originalText: target.originalText };
  proposal.evidenceRefs[0]!.fieldPath = mapping.snapshotFieldPath; result.proposals.push(proposal);
  for (const incorrect of [false, true]) {
    const output = structuredClone(result); if (incorrect) output.proposals[1]!.evidenceRefs[0]!.fieldPath = "/customSections/1/items/0/bullets/0";
    const app = buildApp({ provider: { generateJson: async () => ({ value: output }) } });
    try { const response = await app.inject({ method: "POST", url: composePath, headers: composeHeaders, payload: request }); assert.equal(response.statusCode, incorrect ? 502 : 200); } finally { await app.close(); }
  }
});

test("API13 framework, authentication and provider errors are 2.1; health stays 2.0", async () => {
  const { request } = rewriteExchange();
  const app = buildApp({ provider: { generateJson: async () => { throw new ApiError("PROVIDER_UNAVAILABLE"); } } });
  try {
    for (const options of [
      { headers: { "content-type": "application/json" }, payload: request, status: 401 },
      { headers: composeHeaders, payload: request, status: 503 },
      { headers: { ...composeHeaders, "content-type": "image/png" }, payload: "bad", status: 415 },
      { headers: composeHeaders, payload: "{", status: 400 },
      { headers: composeHeaders, payload: JSON.stringify({ text: "x".repeat(2 * 1024 * 1024) }), status: 413 },
    ]) {
      const response = await app.inject({ method: "POST", url: composePath, headers: options.headers, payload: options.payload });
      assert.equal(response.statusCode, options.status); assert.equal(response.headers["x-contract-version"], "2.1.0");
      assert.equal(response.headers["x-request-id"], response.json().requestId);
    }
    assert.equal((await app.inject("/health/live")).headers["x-contract-version"], "2.0.0");
    app.beginShutdown();
    assert.equal((await app.inject({ method: "POST", url: composePath, headers: composeHeaders, payload: request })).headers["x-contract-version"], "2.1.0");
  } finally { await app.close(); }
});
