import assert from "node:assert/strict";
import test from "node:test";
import { runM2Eval } from "./m2-eval.js";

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
