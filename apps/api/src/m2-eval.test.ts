import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { runM2Eval } from "./m2-eval.js";

const fixtures = createRequire(import.meta.url)("../evals/fixtures/m2-scenarios.ts") as { M2_EVAL_SCENARIOS: Array<{ id: string; categories: string[]; input: Record<string, unknown> }>; scenarioMutationTarget(scenario: unknown): string | null };

test("M2 eval fixture metadata prevents category labels from drifting from payloads", () => {
  const scenarios = fixtures.M2_EVAL_SCENARIOS;
  assert.equal(new Set(scenarios.map((scenario) => scenario.id)).size, scenarios.length);
  assert.equal(fixtures.scenarioMutationTarget(scenarios.find((scenario) => scenario.id === "resume-company-tamper")!), "/draft/work/0/title");
  assert.equal(fixtures.scenarioMutationTarget(scenarios.find((scenario) => scenario.id === "resume-school-tamper")!), "/draft/education/0/title");
  assert.equal(fixtures.scenarioMutationTarget(scenarios.find((scenario) => scenario.id === "resume-date-tamper")!), "/draft/work/0/startDate");
  assert.equal(fixtures.scenarioMutationTarget(scenarios.find((scenario) => scenario.id === "jd-experience-change")!), "/experienceYears");
  assert.ok(String((scenarios.find((scenario) => scenario.id === "jd-short")!.input.input as { jd: { rawText: string } }).jd.rawText).length < 80);
  assert.ok(scenarios.some((scenario) => scenario.categories.includes("security:prompt-injection")));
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
  assert.ok(Object.keys(report.categoryStats).length >= 20);
  assert.match(report.limitations.join(" "), /does not measure.*real-provider/iu);
});
