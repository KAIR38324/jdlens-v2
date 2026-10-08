import { test } from "node:test";
import { strict as assert } from "node:assert";
import { makeBaseGraph, makeInterviewGraph } from "./full-qa-graph-roundtrip-seed.js";

test("graph browser seed validates frozen schemas before any browser write", () => {
  const base = makeBaseGraph();
  const history = makeInterviewGraph(base, "a0000026-0000-4000-8000-000000000026");
  assert.equal(base.variant.parentResumeId, base.master.meta.id);
  assert.equal(base.variant.targetJdId, base.jd.meta.id);
  assert.equal(history.session.resumeId, base.master.meta.id);
  assert.equal(history.question.mockInterviewSessionId, history.session.meta.id);
});
