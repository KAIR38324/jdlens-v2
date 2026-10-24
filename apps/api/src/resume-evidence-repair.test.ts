import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import type { ResumeStructureResult } from "@jdlens/contract-client/generated";
import { AiM2Service } from "./ai-m2.js";
import { resolveM2Prompt } from "./ai-prompts.js";
import { ContractValidator } from "./contracts.js";
import { ApiError } from "./errors.js";
import type { ProviderRequest } from "./provider.js";

const fixtureRoot = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-04");
const blockId = "33333333-3333-4333-8333-333333333333";
const wrongId = "44444444-4444-4444-8444-444444444444";
const marker = "UNTRUSTED_DO_NOT_PROMOTE_TO_SYSTEM";

function sample() {
  const request = JSON.parse(readFileSync(resolve(fixtureRoot, "success.request.json"), "utf8")) as Record<string, any>;
  request.input.blocks[0].text = "林示例 😀 后端工程师 TypeScript";
  request.input.userHints = marker;
  const result: ResumeStructureResult = {
    draft: { basics: { fullName: "林示例", summary: "后端工程师" }, work: [], projects: [], education: [], skills: [] },
    fieldEvidence: [{ entityType: "sourceText", entityId: blockId, itemId: blockId, fieldPath: "/basics/summary", quote: "后端工程师" }],
    confidence: 0.9, warnings: [], unclassifiedFragments: [],
  };
  const validator = new ContractValidator();
  validator.assert("ResumeStructureRequest", request);
  validator.assert("ResumeStructureResult", result);
  return { request, result, validator };
}

test("API04 supplies the exact failing source-reference path and safe reason to its one repair", async (t) => {
  for (const entry of [
    { change: { itemId: wrongId }, path: "/itemId", reason: "source-block-missing" },
    { change: { quote: marker }, path: "/quote", reason: "quote-not-literal" },
    { change: { range: { start: 0, end: 1000, unit: "unicodeCodePoint" } }, path: "/range", reason: "range-invalid" },
    { change: { range: { start: 7, end: 12, unit: "unicodeCodePoint" } }, path: "/range", reason: "range-quote-mismatch" },
    { change: { quote: null, range: null }, path: "", reason: "quote-or-range-missing" },
  ]) await t.test(entry.reason, async () => {
    const { request, result, validator } = sample();
    const invalid = structuredClone(result);
    Object.assign(invalid.fieldEvidence[0]!, entry.change);
    validator.assert("ResumeStructureResult", invalid);
    const seen: ProviderRequest[] = [];
    const service = new AiM2Service(validator, { generateJson: async input => {
      seen.push(input);
      return { value: seen.length === 1 ? invalid : result };
    } });
    const output = await service.run("API-04", request, "synthetic-key", new AbortController().signal);
    validator.assert("API04SuccessResponse", output.body);
    assert.equal(seen.length, 2);
    assert.deepEqual((output.result as ResumeStructureResult).draft, result.draft, "reference repair does not rewrite facts");
    const repair = seen[1]!;
    const validation = JSON.parse(repair.messages.at(-1)!.content).validation;
    assert.deepEqual(validation, { category: "source-evidence", code: "PARSE_AI_OUTPUT_INVALID", issues: [{ path: "/fieldEvidence/0" + entry.path, reason: entry.reason }] });
    assert.ok(repair.messages.filter(message => message.role === "system").every(message => !message.content.includes(marker)));
    const instructions = repair.messages.filter(message => message.role === "system").at(-1)!.content;
    assert.match(instructions, /source-reference metadata/u);
    assert.match(instructions, /omit.*range/iu);
    assert.doesNotMatch(JSON.stringify(validation), new RegExp(marker + "|" + wrongId));
  });
});

test("API04 source-reference diagnostics are bounded and missing evidence is actionable", async () => {
  for (const count of [0, 40]) {
    const { request, result, validator } = sample();
    const invalid = { ...result, fieldEvidence: Array.from({ length: count }, () => ({ ...result.fieldEvidence[0]!, quote: marker })) };
    const seen: ProviderRequest[] = [];
    const service = new AiM2Service(validator, { generateJson: async input => { seen.push(input); return { value: seen.length === 1 ? invalid : result }; } });
    await service.run("API-04", request, "synthetic-key", new AbortController().signal);
    const validation = JSON.parse(seen[1]!.messages.at(-1)!.content).validation;
    assert.ok(Array.isArray(validation.issues), "repair needs a bounded source-evidence issue list");
    assert.equal(validation.issues.length, count ? 20 : 1);
    if (!count) assert.deepEqual(validation.issues, [{ path: "/fieldEvidence", reason: "source-evidence-missing" }]);
    assert.doesNotMatch(JSON.stringify(validation), new RegExp(marker));
  }
});

test("API04 still rejects bad references and invented facts after exactly one repair", async () => {
  const { request, result, validator } = sample();
  const invalid = structuredClone(result);
  invalid.fieldEvidence[0]!.itemId = wrongId;
  const invented = structuredClone(result);
  invented.draft.basics.fullName = "不存在的人";
  for (const second of [invalid, invented]) {
    let calls = 0;
    const service = new AiM2Service(validator, { generateJson: async () => ({ value: ++calls === 1 ? invalid : second }) });
    await assert.rejects(service.run("API-04", request, "synthetic-key", new AbortController().signal), error => error instanceof ApiError && error.code === "PARSE_AI_OUTPUT_INVALID");
    assert.equal(calls, 2);
  }
});

test("API04 initial prompt recommends literal quote-only evidence without promoting source data", () => {
  const systems = resolveM2Prompt("API-04", undefined, "zh-CN", "deepseek", { blocks: [{ text: marker }] }).messages.filter(message => message.role === "system");
  assert.ok(systems.every(message => !message.content.includes(marker)));
  assert.match(systems.map(message => message.content).join("\n"), /prefer.*quote.*omit.*range/iu);
  const jdSystems = resolveM2Prompt("API-06", undefined, "zh-CN", "deepseek", {}).messages.filter(message => message.role === "system");
  assert.ok(jdSystems.every(message => !/prefer.*quote.*omit.*range/iu.test(message.content)));
});
