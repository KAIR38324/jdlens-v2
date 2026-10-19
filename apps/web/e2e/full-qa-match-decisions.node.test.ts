import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test } from "node:test";
import type { MatchReportRequest, ResumeRewriteRequest } from "@jdlens/contract-client/generated";
import { matchApis, matchEvents, matchSeed, matchValidator, missingSkill, startMatchDecisionsStack, syntheticMatchKey } from "./full-qa-match-decisions-helper.js";

test("real Fastify API07/08 JSON and SSE derive evidence and three targets from actual seeded input", async () => {
  const stack = await startMatchDecisionsStack(false);
  try {
    const seed = matchSeed();
    for (const api of matchApis) for (const stream of [false, true]) {
      const root = resolve(import.meta.dirname, "../../..");
      const request = JSON.parse(readFileSync(resolve(root, `packages/contracts/fixtures/v2/api-${api.api}/success.request.json`), "utf8")) as MatchReportRequest | ResumeRewriteRequest;
      request.input.resume = { id: seed.resume.meta.id, content: seed.resume.content };
      // Retain only snapshot fields present in the frozen HTTP request shape.
      const fields = Object.keys(request.input.jd);
      request.input.jd = Object.fromEntries(fields.map((key) => [key, key === "id" ? seed.jd.meta.id : seed.jd[key as keyof typeof seed.jd]])) as typeof request.input.jd;
      matchValidator.assert(api.request, request);
      const requestId = randomUUID();
      const response = await fetch(`${stack.apiBase}${api.path}`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${syntheticMatchKey}`, accept: stream ? "text/event-stream" : "application/json", "x-request-id": requestId }, body: JSON.stringify(request) });
      assert.equal(response.status, 200, await response.clone().text()); assert.equal(response.headers.get("x-contract-version"), "2.0.0");
      assert.equal(response.headers.get("x-request-id"), requestId);
      const body = await response.text();
      const events = stream ? matchEvents(body, api.api) : [];
      for (const event of [...events, ...stack.wire.at(-1)!.sourceEvents]) assert.equal(event.requestId, requestId);
      const result = stream ? events.at(-1)!.data : JSON.parse(body).data;
      matchValidator.assert(api.result, result);
      if (api.api === "07") {
        const report = result as { capabilities: Array<{ capability: string; status: string; evidenceRefs: Array<{ entityId: string; fieldPath: string; quote: string }> }>; questions: string[] };
        assert.equal(report.capabilities[0]!.status, "demonstrated"); assert.equal(report.capabilities[0]!.evidenceRefs[0]!.entityId, seed.resume.meta.id);
        assert.equal(report.capabilities[0]!.evidenceRefs[0]!.quote, seed.resume.content.work[0]!.bullets[0]);
        assert.equal(report.capabilities[1]!.capability, missingSkill); assert.equal(report.capabilities[1]!.status, "missing"); assert.deepEqual(report.capabilities[1]!.evidenceRefs, []);
        assert.ok(report.questions.some((question) => question.includes(missingSkill)));
      } else {
        const proposals = (result as { proposals: Array<{ targetField: string; originalText: string; evidenceRefs: Array<{ entityId: string }> }> }).proposals;
        assert.equal(proposals.length, 3); assert.equal(new Set(proposals.map((proposal) => proposal.targetField)).size, 3);
        for (let index = 0; index < 3; index++) { assert.equal(proposals[index]!.originalText, seed.resume.content.work[0]!.bullets[index]); assert.equal(proposals[index]!.evidenceRefs[0]!.entityId, seed.resume.meta.id); }
      }
    }
    assert.equal(stack.wire.length, 4);
  } finally { await stack.close(); }
});

test("network EOF forwards a real validated partial; upstream completes independently without fabricated event", async () => {
  const stack = await startMatchDecisionsStack();
  try {
    const request = JSON.parse(readFileSync(resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-08/success.request.json"), "utf8")) as ResumeRewriteRequest;
    const seed = matchSeed(); request.input.resume = { id: seed.resume.meta.id, content: seed.resume.content };
    request.input.jd.rawText = seed.jd.rawText; request.input.jd.requirements = seed.jd.requirements;
    const requestId = randomUUID();
    const response = await fetch(`${stack.apiBase}${matchApis[1].path}`, { method: "POST", headers: { "content-type": "application/json", accept: "text/event-stream", authorization: `Bearer ${syntheticMatchKey}`, "x-request-id": requestId }, body: JSON.stringify(request) });
    assert.equal(response.status, 200, await response.clone().text());
    assert.equal(response.headers.get("x-request-id"), requestId);
    const delivered = matchEvents(await response.text(), "08");
    for (const event of [...delivered, ...stack.wire[0]!.sourceEvents]) assert.equal(event.requestId, requestId);
    assert.equal(delivered.at(-1)!.type, "partial"); assert.equal(stack.wire[0]!.sourceEvents.at(-1)!.type, "completed");
    assert.deepEqual(delivered, stack.wire[0]!.sourceEvents.slice(0, -1));
    assert.equal(stack.wire[0]!.networkFault, "eof-after-first-partial");
    assert.equal((delivered.at(-1)!.data as { proposals: unknown[] }).proposals.length, 3);
  } finally { await stack.close(); }
});
