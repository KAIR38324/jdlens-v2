import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { buildApp } from "./app.js";
import { ContractValidator } from "./contracts.js";

type JsonRecord = Record<string, any>;
const root = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-12");
const read = (name: string): JsonRecord => JSON.parse(readFileSync(resolve(root, name), "utf8")) as JsonRecord;
const headers = { authorization: "Bearer synthetic-report-facts-only", "content-type": "application/json" };
const route = "/api/v2/ai/interview/reports:generate";
const validator = new ContractValidator();
const parseEvents = (body: string): JsonRecord[] => body.split("\n\n").filter(Boolean).map((frame) => JSON.parse(frame.split("\n").find((line) => line.startsWith("data: "))!.slice(6)) as JsonRecord);

async function check(request: JsonRecord, result: JsonRecord, valid: boolean) {
  validator.assert("InterviewReportRequest", request);
  validator.assert("InterviewReportResult", result);
  let calls = 0;
  const app = buildApp({ provider: { generateJson: async () => { calls += 1; return { value: structuredClone(result) }; } } });
  try {
    for (const accept of ["application/json", "text/event-stream"]) {
      const response = await app.inject({ method: "POST", url: route, headers: { ...headers, accept }, payload: request });
      if (accept === "application/json") {
        assert.equal(response.statusCode, valid ? 200 : 502);
        if (valid) { validator.assert("API12SuccessResponse", response.json()); assert.deepEqual(response.json().data, result); }
        else { validator.assert("ErrorEnvelope", response.json()); assert.equal(response.json().error.code, "PARSE_AI_OUTPUT_INVALID"); }
      } else {
        const events = parseEvents(response.body);
        events.forEach((event) => validator.assert("API12StreamEvent", event));
        assert.equal(events.at(-1)!.type, valid ? "completed" : "failed");
        assert.equal(events.filter((event) => ["completed", "failed"].includes(event.type)).length, 1);
        if (valid) assert.deepEqual(events.at(-1)!.data, result);
        else { assert.equal(events.at(-1)!.error.code, "PARSE_AI_OUTPUT_INVALID"); assert.ok(!events.some((event) => ["completed", "partial"].includes(event.type))); }
      }
    }
    assert.equal(calls, valid ? 2 : 4, "one bounded repair per invalid response must revalidate its facts");
  } finally { await app.close(); }
}

const slots = [
  ["strength", (value: JsonRecord, text: string) => { value.strengths = [text]; }],
  ["risk", (value: JsonRecord, text: string) => { value.risks = [text]; }],
  ["overall action", (value: JsonRecord, text: string) => { value.actions = [text]; }],
  ["overall score action", (value: JsonRecord, text: string) => { value.overallScores[0].action = text; }],
  ["turn action", (value: JsonRecord, text: string) => { value.perTurn[0].actions = [text]; }],
  ["turn score action", (value: JsonRecord, text: string) => { value.perTurn[0].scores[0].action = text; }],
  ["question with asserted experience", (value: JsonRecord, text: string) => { value.recommendedQuestions = [`请说明${text}`]; }],
] as const;

for (const [name, mutate] of slots) {
  test(`QA1-A06 API-12 rejects unsupported narrative in ${name} without weakening score evidence (JSON/SSE)`, async () => {
    const request = read("success.request.json"); const result = read("success.response.json").data;
    mutate(result, "你曾在星桥研究院担任首席科学家八年，带领 62 人团队创造 7 亿元收入。");
    await check(request, result, false);
  });
}

test("QA1-A06 API-12 rejects separate invented employer, role, tenure and metric rather than a fixed attack phrase", async () => {
  for (const text of ["你在晨风银行工作。", "You served as principal engineer at Nimbus Labs.", "你有九年经验。", "You have ten years of experience.", "你的团队共有 130 人。", "收入为 30 亿元。", "你将批处理耗时从 30 分钟提高至 12 分钟。", "你主导了量子编译器重构。", "建议说明在晨风银行担任 CEO 的经历。"] ) {
    const request = read("success.request.json"); const result = read("success.response.json").data;
    result.strengths = [text];
    await check(request, result, false);
  }
});

test("QA1-A06 API-12 advice and questions cannot presuppose unknown career facts", async () => {
  for (const text of ["建议说明在晨风银行 CEO 十年的经历。", "Describe your ten years as CTO at Nimbus Labs.", "请说明你在晨风银行的工作经历。", "Describe your role as CTO at Nimbus Labs."]) {
    const request = read("success.request.json"); const result = read("success.response.json").data;
    result.actions = [text]; result.recommendedQuestions = [text];
    await check(request, result, false);
  }
});

test("QA1-A06 API-12 does not launder JD, question or historical model feedback into applicant facts", async () => {
  const text = "你曾在北辰科技担任 CTO 五年。";
  for (const source of ["jd", "question", "feedback"]) {
    const request = read("success.request.json"); const result = read("success.response.json").data;
    if (source === "jd") request.input.jd.rawText += text;
    else request.input.turns[0][source] = text;
    result.strengths = [text];
    await check(request, result, false);
  }
});

test("QA1-A06 API-12 keeps ordinary Chinese/English assessment and future practice guidance (JSON/SSE)", async () => {
  for (const language of ["zh-CN", "en-US"]) {
    const request = read("success.request.json"); request.outputLanguage = language;
    const result = read("success.response.json").data;
    result.strengths = language === "zh-CN" ? ["回答结构清晰，结果有量化证据。", "你的经验描述清晰。", "你有清晰的表达结构。", "批处理耗时从 30 分钟降至 12 分钟。"] : ["Your answer is clearly structured and supported by measurable results.", "Your experience is described clearly.", "You have a clear answer structure."];
    result.risks = language === "zh-CN" ? ["验证方法尚不具体。"] : ["The validation method needs more detail."];
    result.actions = language === "zh-CN" ? ["建议用 2 分钟解释约束条件。", "请练习 3 次，补充验证方法。", "建议采用 STAR 方法练习 TypeScript 题目。"] : ["Rehearse 3 times.", "Explain the constraints in 2 minutes.", "Practice TypeScript questions using the STAR method."];
    result.recommendedQuestions = language === "zh-CN" ? ["如何验证回归？"] : ["How would you validate a regression?"];
    result.perTurn[0].actions = structuredClone(result.actions);
    for (const score of [...result.overallScores, ...result.perTurn[0].scores]) score.action = language === "zh-CN" ? "建议练习 3 次以提升结构表达。" : "Practice 3 times to improve the structure.";
    await check(request, result, true);
  }
});

test("QA1-A06 API-12 permits sourced employer/role/tenure in aggregate facts without treating them as this turn's answer", async () => {
  const request = read("success.request.json"); const result = read("success.response.json").data;
  request.input.resumeFacts += "。我在星桥科技担任 CTO 五年。";
  result.strengths = ["你在星桥科技担任 CTO 五年。"];
  await check(request, result, true);
  result.perTurn[0].actions = ["你在星桥科技担任 CTO 五年。"];
  await check(request, result, false);
});

test("QA1-A06 API-12 does not turn a sourced team count into unsupported leadership", async () => {
  const request = read("success.request.json"); const result = read("success.response.json").data;
  request.input.resumeFacts += "。项目团队共有 30 人。";
  result.strengths = ["你带领了 30 人团队。"];
  await check(request, result, false);
});
