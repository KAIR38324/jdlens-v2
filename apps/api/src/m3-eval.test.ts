import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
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

test("M3 evaluation keeps an independent R4 safety matrix and production exposes no disable switch", async () => {
  assert.throws(() => assertKnownM3EvalTraits(["typoedTrait"]), /unknown M3 evaluation trait/u);
  const layers = [
    ["fact relation", ["rewrite-relation-inversion", "rewrite-unknown-relation-shorten", "rewrite-unknown-unit-substitution"]],
    ["protected names", ["rewrite-protected-name-tech", "rewrite-structured-alias", "rewrite-unknown-client"]],
    ["hiring outcome", ["match-hiring-likely-en", "match-hiring-final-rate", "match-hiring-confidence"]],
  ] as const;
  for (const [name, onlyIds] of layers) {
    const report = await runM3Eval({ onlyIds }) as { cases: Array<{ pass: boolean; severeFactErrors: number }>; summary: { failed: number; severeFactErrors: number } };
    assert.equal(report.cases.length, onlyIds.length, name); assert.equal(report.summary.failed, 0, name); assert.equal(report.summary.severeFactErrors, 0, name);
  }
  const appSource = readFileSync(resolve(import.meta.dirname, "app.ts"), "utf8");
  const serviceSource = readFileSync(resolve(import.meta.dirname, "ai-m3.ts"), "utf8");
  assert.doesNotMatch(appSource, /buildM3SafetyTestApp|M3SafetyPolicy/u);
  assert.doesNotMatch(serviceSource, /M3SafetyPolicy|factRelations\?:|protectedNames\?:|hiringOutcomes\?:/u);
});
