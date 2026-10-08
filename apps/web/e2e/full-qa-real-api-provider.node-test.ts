import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { ContractValidator, type ContractName } from "../../api/src/contracts.js";
import { apiCases, createRealApiTestApp } from "./full-qa-real-api-provider.js";

const validator = new ContractValidator();
const fixtureRoot = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2");
type RecordValue = Record<string, unknown>;
const object = (value: unknown) => value as RecordValue;
const jdId = randomUUID();
const resumeId = randomUUID();
const workId = randomUUID();
const turnId = randomUUID();
const jdText = "后端工程师\n实时合成招聘公司\n开发可靠服务\nTypeScript\n性能优化经验";

test("real Fastify HTTP JSON and SSE accept dynamically bound API-06 through API-12 outputs", async () => {
  const app = createRealApiTestApp();
  await app.listen({ host: "127.0.0.1", port: 0 });
  const address = app.server.address();
  assert.ok(address && typeof address !== "string");
  try {
    for (const entry of apiCases) {
      const request = object(JSON.parse(readFileSync(resolve(fixtureRoot, `api-${entry.api}/success.request.json`), "utf8")));
      request.provider = { providerId: "custom", model: "full-qa-dynamic", baseUrl: "https://provider.example.invalid", parameters: {} };
      const input = object(request.input);
      const jd = object(input.jd);
      Object.assign(jd, { id: jdId, title: "后端工程师", company: "实时合成招聘公司", rawText: jdText, requirements: ["性能优化经验"], hardSkills: ["TypeScript"] });
      if (input.resume) {
        const resume = object(input.resume); resume.id = resumeId;
        const content = object(resume.content); const work = object((content.work as unknown[])[0]); work.itemId = workId;
        work.bullets = ["将批处理耗时从 40 分钟降至 15 分钟"]; work.keywords = ["TypeScript"];
      }
      const turn = { turnId, question: "请介绍一个性能优化案例。", answer: "我将批处理耗时从 40 分钟降至 15 分钟。", feedback: null, askedAt: new Date().toISOString(), answeredAt: new Date().toISOString() };
      if (entry.api === "11") Object.assign(input, { recentTurns: [turn], currentQuestion: turn.question, currentAnswer: turn.answer });
      if (entry.api === "12") Object.assign(input, { sessionId: randomUUID(), turns: [turn], partial: true });
      validator.assert(entry.request, request);
      for (const stream of [false, true]) {
        const response: Response = await fetch(`http://127.0.0.1:${address.port}${entry.path}${stream ? "?stream=true" : ""}`, {
          method: "POST", headers: { "content-type": "application/json", authorization: "Bearer sk-full-qa-synthetic-only", accept: stream ? "text/event-stream" : "application/json" }, body: JSON.stringify(request),
        });
        const text = await response.text();
        assert.equal(response.status, 200, `${entry.api} ${stream ? "SSE" : "JSON"}: ${text}`);
        assert.equal(response.headers.get("x-contract-version"), "2.0.0");
        if (!stream) {
          const body = object(JSON.parse(text));
          validator.assert(`API${entry.api}SuccessResponse` as ContractName, body);
          validator.assert(entry.result, body.data);
        } else {
          assert.match(response.headers.get("content-type") ?? "", /text\/event-stream/);
          const events = text.split("\n").filter((line) => line.startsWith("data: ")).map((line) => object(JSON.parse(line.slice(6))));
          for (const event of events) validator.assert(`API${entry.api}StreamEvent` as ContractName, event);
          assert.equal(events[0]?.type, "started");
          assert.equal(events.filter((event) => ["completed", "failed", "cancelled"].includes(String(event.type))).length, 1);
          assert.equal(events.at(-1)?.type, "completed", text);
          assert.equal(new Set(events.map((event) => event.requestId)).size, 1);
          assert.equal(new Set(events.map((event) => event.eventId)).size, events.length);
        }
      }
    }
  } finally { app.beginShutdown(); await app.close(); }
});
