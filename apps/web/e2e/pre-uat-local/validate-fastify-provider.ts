import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

process.env.PRE_UAT_VALIDATE_ONLY = "1";
const [{ AiM2Service }, { ContractValidator }, { syntheticResumeProvider }] = await Promise.all([
  import("../../../api/src/ai-m2.js"),
  import("../../../api/src/contracts.js"),
  import("./fastify-synthetic-server.js"),
]);

const fixturePath = resolve(import.meta.dirname, "../../../../packages/contracts/fixtures/v2/api-04/success.request.json");
const request = JSON.parse(readFileSync(fixturePath, "utf8")) as {
  provider: { providerId: string; model: string };
  outputLanguage: string;
  input: { blocks: Array<{ blockId: string; text: string; [key: string]: unknown }>; [key: string]: unknown };
};
const source = "林示例 后端工程师 示例大学 计算机科学 熟悉 TypeScript 待完善项目";
request.provider = { providerId: "custom", model: "pre-uat-synthetic" };
request.input.blocks = [{ ...request.input.blocks[0]!, blockId: "33333333-3333-4333-8333-333333333333", text: source }];

const validator = new ContractValidator();
const service = new AiM2Service(validator, syntheticResumeProvider);
const output = await service.run("API-04", request, "sk-pre-uat-fake-only", new AbortController().signal);
validator.assert("ResumeStructureResult", output.result);
const result = output.result as {
  draft: { basics: { fullName: string }; education: Array<{ itemId: string }>; skills: Array<{ itemId: string }> };
  fieldEvidence: Array<{ itemId: string }>;
  unclassifiedFragments: unknown[];
};
assert.equal(result.draft.basics.fullName, "林示例");
assert.equal(result.draft.education.length, 1);
assert.equal(result.draft.skills.length, 1);
assert.equal(result.fieldEvidence.length, 1);
assert.equal(result.fieldEvidence[0]?.itemId, request.input.blocks[0]?.blockId);
assert.equal(result.unclassifiedFragments.length, 1);

const numericIdProvider = {
  attempts: 0,
  async generateJson(providerRequest: Parameters<typeof syntheticResumeProvider.generateJson>[0]) {
    this.attempts += 1;
    const generated = await syntheticResumeProvider.generateJson(providerRequest);
    const mutated = structuredClone(generated.value) as typeof result;
    mutated.draft.education[0]!.itemId = "12345678-1234-4234-8234-123456789012";
    mutated.draft.skills[0]!.itemId = "98765432-9876-4876-8876-210987654321";
    validator.assert("ResumeStructureResult", mutated);
    return { ...generated, value: mutated };
  },
};
const numericIdService = new AiM2Service(validator, numericIdProvider);
try {
  const numericOutput = await numericIdService.run("API-04", request, "sk-pre-uat-fake-only", new AbortController().signal);
  validator.assert("ResumeStructureResult", numericOutput.result);
  const accepted = numericOutput.result as typeof result;
  assert.equal(accepted.draft.education[0]?.itemId, "12345678-1234-4234-8234-123456789012");
  assert.equal(accepted.draft.skills[0]?.itemId, "98765432-9876-4876-8876-210987654321");
  console.log("Numeric UUID diagnostic: API-04 accepted schema-valid education/skills itemIds.");
} catch (error) {
  if ((error as { code?: string }).code !== "PARSE_AI_OUTPUT_INVALID") throw error;
  assert.equal(numericIdProvider.attempts, 2, "record the current rejection after API-04's single retry");
  console.log("PRE-FIX DIAGNOSTIC: schema-valid ordinary numeric UUID itemIds were rejected as PARSE_AI_OUTPUT_INVALID after two attempts.");
}
