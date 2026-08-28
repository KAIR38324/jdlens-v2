import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { runM3Eval } from "./m3-eval.js";

test("M3 offline evaluation is deterministic, scenario-driven, and has zero severe fact errors", async () => {
  const first = await runM3Eval(); const second = await runM3Eval();
  const one = JSON.stringify(first); const two = JSON.stringify(second);
  assert.equal(one, two); assert.equal(createHash("sha256").update(one).digest("hex"), createHash("sha256").update(two).digest("hex"));
  const report = first as { cases: Array<{ id: string; pass: boolean; inputTraits: Record<string, boolean>; mutationTarget: string | null; actualChangedPaths: string[]; severeFactErrors: number }>; summary: { passed: number; total: number; severeFactErrors: number } };
  assert.equal(report.summary.passed, report.summary.total); assert.equal(report.summary.severeFactErrors, 0);
  for (const item of report.cases) {
    assert.equal(item.pass, true); assert.equal(item.severeFactErrors, 0);
    assert.equal(Object.values(item.inputTraits).every(Boolean), true, item.id);
    if (item.mutationTarget) assert.deepEqual(item.actualChangedPaths, [item.mutationTarget]);
  }
});
