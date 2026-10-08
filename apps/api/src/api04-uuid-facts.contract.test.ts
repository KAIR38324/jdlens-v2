import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";
import { ContractValidator } from "./contracts.js";
import type { Provider } from "./provider.js";

const fixtures = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-04");
const readFixture = (name: string): any => JSON.parse(readFileSync(resolve(fixtures, name), "utf8"));
type InjectResponse = { statusCode: number; body: string; json(): any };
const inject = (app: FastifyInstance, options: unknown): Promise<InjectResponse> => app.inject(options as never) as unknown as Promise<InjectResponse>;
const blockId = "33333333-3333-4333-8333-333333333333";
const alphabeticIds = {
  work: "cccccccc-cccc-4ccc-accc-cccccccccccc",
  education: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
  skills: "bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb",
};
const numericIds = {
  education: "123e4567-e89b-42d3-a456-426614174000",
  skills: "987e6543-e21b-42d3-a456-426614174000",
};

function caseData() {
  const request = readFixture("success.request.json");
  const result = readFixture("success.response.json").data;
  request.input.blocks[0].text = "林示例，上海，后端工程师。2023年1月在示例科技公司担任后端工程师，提升 80% 的处理效率，使用 TypeScript。毕业于示例大学计算机科学专业。工程技能：TypeScript。";
  result.draft.basics = { fullName: "林示例", headline: "后端工程师", email: null, phone: null, location: "上海", summary: "使用 TypeScript。", links: [] };
  result.draft.targetRoles = ["后端工程师"];
  result.draft.work[0] = {
    ...result.draft.work[0], itemId: alphabeticIds.work, title: "示例科技公司", subtitle: "后端工程师",
    bullets: ["提升 80% 的处理效率"], keywords: ["TypeScript"], details: {},
  };
  result.draft.education[0] = {
    ...result.draft.education[0], itemId: alphabeticIds.education, title: "示例大学", subtitle: "计算机科学",
    bullets: ["计算机科学"], keywords: [], details: {},
  };
  result.draft.skills[0] = {
    ...result.draft.skills[0], itemId: alphabeticIds.skills, title: "工程技能", subtitle: "",
    startDate: null, bullets: ["TypeScript"], keywords: ["TypeScript"], details: {},
  };
  result.fieldEvidence = [{ entityType: "sourceText", entityId: blockId, itemId: blockId, fieldPath: "/work/0/bullets/0", quote: "提升 80% 的处理效率", range: null }];
  new ContractValidator().assert("ResumeStructureResult", result);
  return { request, result };
}

async function invoke(request: unknown, result: unknown) {
  let calls = 0;
  const provider: Provider = { generateJson: async () => { calls += 1; return { value: result }; } };
  const app = buildApp({ provider });
  try {
    const response = await inject(app, {
      method: "POST", url: "/api/v2/ai/resumes:structure",
      headers: { "content-type": "application/json", authorization: "Bearer synthetic-key" }, payload: request,
    });
    return { response, calls };
  } finally { await app.close(); }
}

test("API-04 accepts ordinary numeric education and skills UUIDs while retaining source block evidence", async () => {
  const { request, result } = caseData();
  const alphabetic = await invoke(request, result);
  assert.equal(alphabetic.response.statusCode, 200, alphabetic.response.body);
  assert.equal(alphabetic.calls, 1);

  result.draft.education[0].itemId = numericIds.education;
  result.draft.skills[0].itemId = numericIds.skills;
  new ContractValidator().assert("ResumeStructureResult", result);
  const numeric = await invoke(request, result);
  assert.equal(numeric.response.statusCode, 200, numeric.response.body);
  assert.equal(numeric.calls, 1);
  new ContractValidator().assert("API04SuccessResponse", numeric.response.json());
  assert.equal(numeric.response.json().data.draft.education[0].itemId, numericIds.education);
  assert.equal(numeric.response.json().data.draft.skills[0].itemId, numericIds.skills);
  assert.equal(numeric.response.json().data.fieldEvidence[0].itemId, blockId);
  assert.ok(request.input.blocks.some((block: { blockId: string }) => block.blockId === numeric.response.json().data.fieldEvidence[0].itemId));
});

test("API-04 still rejects new metrics, dates, companies, schools, job titles, and detail values with numeric UUIDs", async () => {
  const { request, result } = caseData();
  result.draft.education[0].itemId = numericIds.education;
  result.draft.skills[0].itemId = numericIds.skills;
  const cases: Array<[string, (candidate: any) => void]> = [
    ["metric", (candidate) => { candidate.draft.work[0].bullets[0] = "提升 99% 的处理效率"; }],
    ["date", (candidate) => { candidate.draft.education[0].startDate.year = 2025; }],
    ["company", (candidate) => { candidate.draft.work[0].title = "虚构科技公司"; }],
    ["school", (candidate) => { candidate.draft.education[0].title = "虚构大学"; }],
    ["job title", (candidate) => { candidate.draft.work[0].subtitle = "首席架构师"; }],
    ["detail value under an itemId key", (candidate) => { candidate.draft.work[0].details.itemId = 99; }],
  ];
  for (const [name, mutate] of cases) {
    const candidate = structuredClone(result);
    mutate(candidate);
    new ContractValidator().assert("ResumeStructureResult", candidate);
    const { response, calls } = await invoke(request, candidate);
    assert.equal(calls, 2, name);
    assert.equal(response.statusCode, 502, name);
    assert.equal(response.json().error.code, "PARSE_AI_OUTPUT_INVALID", name);
  }
});
