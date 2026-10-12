import assert from "node:assert/strict";
import test from "node:test";
import { buildApp } from "./app.js";
import { composeHeaders, composePath, rewriteExchange } from "./api13-fixtures.js";

for (const [name, original, suggested] of [
  ["unregistered customer wording", "对接客户需求。", "沟通客户需求。"],
  ["unregistered short TypeScript wording", "使用 TypeScript 维护批处理。", "用 TypeScript 维护批处理。"],
  ["unregistered TypeScript maintenance wording", "使用 TypeScript 维护批处理。", "使用 TypeScript 进行批处理维护。"],
  ["以上 dependency", "使用 TypeScript 维护批处理；以上内容只用于记录。", "以上内容只用于记录；使用 TypeScript 维护批处理。"],
  ["一旦 condition", "对接企业客户需求；一旦条件满足再进行处理。", "一旦条件满足再进行处理；对接企业客户需求。"],
  ["above dependency", "Maintain batch processing; summarize above information.", "summarize above information; Maintain batch processing."],
] as const) test(`API13 retains existing domain boundary: ${name}`, async () => {
  const { request, result } = rewriteExchange(original, suggested);
  const app = buildApp({ provider: { generateJson: async () => ({ value: result }) } });
  try { const response = await app.inject({ method: "POST", url: composePath, headers: composeHeaders, payload: request }); assert.equal(response.statusCode, 502); assert.equal(response.json().error.code, "PROVIDER_RESPONSE_INVALID"); } finally { await app.close(); }
});
