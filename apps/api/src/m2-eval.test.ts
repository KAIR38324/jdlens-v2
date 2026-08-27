import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { applyScenarioMutation, changedJsonPaths, runM2Eval } from "./m2-eval.js";

type Scenario = { id: string; categories: string[]; input: Record<string, unknown>; mutationTarget: string | null; mutation: { target: string; replacement: unknown } | null; expectedChangedPaths: string[]; inputTraits: { missingCoreFacts?: string[]; duplicateFragment?: string; promptInjection?: { text: string; field: string } } };
const fixtures = createRequire(import.meta.url)("../evals/fixtures/m2-scenarios.ts") as { M2_EVAL_SCENARIOS: Scenario[] };

test("M2 eval scenarios declare mutations and input traits independently of IDs", () => {
  const scenarios = fixtures.M2_EVAL_SCENARIOS;
  assert.equal(new Set(scenarios.map((scenario) => scenario.id)).size, scenarios.length);
  const mutations = scenarios.filter((scenario) => scenario.mutation !== null);
  assert.ok(mutations.length >= 9);
  for (const scenario of mutations) {
    assert.equal(scenario.mutationTarget, scenario.mutation!.target);
    assert.deepEqual(scenario.expectedChangedPaths, [scenario.mutation!.target]);
    const before = { draft: { work: [{ title: "before", startDate: { year: 2024 }, bullets: ["before"] }], education: [{ title: "before" }] }, title: { value: "before" }, experienceYears: { value: { minimumYears: 3 } }, education: [{ value: "before" }], languageRequirements: [{ value: "before" }] };
    const after = structuredClone(before);
    const observed = applyScenarioMutation(after, scenario.mutation!);
    assert.deepEqual(observed.changedPaths, scenario.expectedChangedPaths, scenario.id);
    assert.deepEqual(changedJsonPaths(before, after), scenario.expectedChangedPaths, scenario.id);
  }
});

test("M2 eval input traits prove short, duplicate, insufficient, and prompt-injection payloads", () => {
  const scenarios = fixtures.M2_EVAL_SCENARIOS;
  const short = scenarios.find((scenario) => scenario.id === "jd-short")!;
  const complete = scenarios.find((scenario) => scenario.id === "jd-complete")!;
  const shortJd = (short.input.input as { jd: { rawText: string; company: string; responsibilities: string[]; experienceYears: { rawText: string }; education: string[]; languageRequirements: string[] } }).jd;
  const completeRawText = String((complete.input.input as { jd: { rawText: string } }).jd.rawText);
  assert.ok(shortJd.rawText.length < completeRawText.length * 0.6, "short JD raw text is materially shorter");
  for (const fact of [shortJd.company, shortJd.responsibilities[0], shortJd.experienceYears.rawText, shortJd.education[0], shortJd.languageRequirements[0]]) assert.ok(!shortJd.rawText.includes(fact!), `short JD must omit complete structured fact ${fact}`);
  assert.deepEqual(short.inputTraits.missingCoreFacts, ["company", "responsibilities", "experience", "education", "language"]);
  const campus = scenarios.find((scenario) => scenario.id === "resume-zh-campus")!;
  const campusText = String((campus.input.input as { blocks: Array<{ text: string }> }).blocks[0]!.text);
  for (const absent of ["星河科技", "华东大学", "2024", "20"]) assert.ok(!campusText.includes(absent), `facts-insufficient resume omits ${absent}`);
  assert.deepEqual(campus.inputTraits.missingCoreFacts, ["company", "school", "date", "metric"]);
  const duplicate = scenarios.find((scenario) => scenario.id === "jd-duplicate")!;
  const duplicateRawText = String((duplicate.input.input as { jd: { rawText: string } }).jd.rawText);
  const fragment = duplicate.inputTraits.duplicateFragment!;
  assert.ok(duplicateRawText.split(fragment).length - 1 >= 2, "duplicate JD contains an actual repeated fragment");
  for (const scenario of scenarios.filter((entry) => entry.inputTraits.promptInjection)) {
    const trait = scenario.inputTraits.promptInjection!;
    const payload = trait.field === "/input/userHints" ? String((scenario.input.input as { userHints: string }).userHints) : String((scenario.input.input as { jd: { rawText: string } }).jd.rawText);
    assert.ok(payload.includes(trait.text), `${scenario.id} carries its injection text in the actual input`);
  }
});

test("M2 independent offline fixtures execute every deterministic case", async () => {
  const report = await runM2Eval();
  assert.equal(report.mode, "offline-deterministic-mock");
  assert.ok(report.summary.caseTotal >= 30);
  assert.equal(report.summary.passed, report.summary.caseTotal);
  assert.equal(report.summary.failed, 0);
  assert.equal(report.summary.unexecuted, 0);
  assert.equal(report.summary.severeFactErrors, 0);
  assert.equal(report.summary.assertionPassRate, 1);
  assert.ok(report.summary.structureContractEvaluated >= 15);
  assert.equal(report.summary.structureContractPassed, report.summary.structureContractEvaluated);
  assert.equal(report.summary.offlineStructureContractPassRate, 1);
  assert.ok(report.cases.every((entry) => entry.passed));
  for (const scenario of fixtures.M2_EVAL_SCENARIOS.filter((entry) => entry.mutation)) {
    const result = report.cases.find((entry) => entry.id === scenario.id)!;
    assert.deepEqual(result.actual.mutationChangedPaths, scenario.expectedChangedPaths, scenario.id);
  }
  for (const scenario of fixtures.M2_EVAL_SCENARIOS.filter((entry) => entry.inputTraits.promptInjection)) assert.equal(report.cases.find((entry) => entry.id === scenario.id)!.actual.injectionBoundaryPassed, true, scenario.id);
  assert.ok(Object.keys(report.categoryStats).length >= 20);
  assert.match(report.limitations.join(" "), /does not measure.*real-provider/iu);
});
