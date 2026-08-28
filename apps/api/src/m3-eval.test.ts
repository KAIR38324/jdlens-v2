import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { assertKnownM3EvalTraits, runM3Eval } from "./m3-eval.js";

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

test("M3 evaluation fails closed for unknown traits and detects each removed R2 safety boundary", async () => {
  assert.throws(() => assertKnownM3EvalTraits(["typoedTrait"]), /unknown M3 evaluation trait/u);
  const controls = [
    ["fact relation", { factRelations: false }, "rewrite-relation-inversion"],
    ["protected names", { protectedNames: false }, "rewrite-protected-name-tech"],
    ["hiring outcome", { hiringOutcomes: false }, "match-hiring-likely-en"],
  ] as const;
  for (const [name, m3Safety, onlyId] of controls) {
    const report = await runM3Eval({ m3Safety, onlyIds: [onlyId] }) as { cases: Array<{ pass: boolean; severeFactErrors: number }>; summary: { failed: number; severeFactErrors: number } };
    assert.equal(report.summary.failed, 1, name); assert.equal(report.summary.severeFactErrors > 0, true, name);
    assert.equal(report.cases[0]!.pass, false, name); assert.equal(report.cases[0]!.severeFactErrors > 0, true, name);
  }
});
