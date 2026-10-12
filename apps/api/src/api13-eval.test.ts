import assert from "node:assert/strict";
import test from "node:test";
import { runApi13Eval } from "./api13-eval.js";

test("API13 fixed real-route evaluation rejects serious facts, and removing each guard fails the same case", async () => {
  const report = await runApi13Eval();
  assert.equal(report.summary.failed, 0); assert.equal(report.summary.severeAccepted, 0); assert.equal(report.summary.passed, report.summary.total);
  assert.equal(report.summary.mutationGuardsKilled, 2);
  for (const mutation of report.mutations) { assert.equal(mutation.baselineStatus, 502); assert.equal(mutation.mutatedStatus, 200); assert.equal(mutation.sameCounterexampleFails, true); assert.notEqual(mutation.beforeSha256, mutation.afterSha256); }
});
