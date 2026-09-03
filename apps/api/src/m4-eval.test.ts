import assert from "node:assert/strict";
import test from "node:test";
import { runM4Eval } from "./m4-eval.js";

test("M4 offline evaluation is deterministic and all safety scenarios pass", async () => {
  const first = await runM4Eval(); const second = await runM4Eval();
  assert.deepEqual(first, second); assert.equal((first.summary as { failed: number }).failed, 0); assert.equal((first.summary as { severeFactErrors: number }).severeFactErrors, 0);
});
