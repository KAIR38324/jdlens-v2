/** Synthetic, fixed API13 evaluation inputs. No network or user data. */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { ResumeComposeRequest, ResumeComposeResult } from "@jdlens/contract-client/generated/current";

export type RewriteRequest = Extract<ResumeComposeRequest, { mode: "rewrite" }>;
export type RewriteResult = Extract<ResumeComposeResult, { mode: "rewrite" }>;
export const composePath = "/api/v2/ai/resumes:compose";
export const composeHeaders = { "content-type": "application/json", accept: "application/json", authorization: "Bearer synthetic-compose-key", "x-request-id": "11111111-1111-4111-8111-111111111111" };
const fixtures = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2.1");
export function composeFixture<T>(name: string): T { return JSON.parse(readFileSync(resolve(fixtures, name), "utf8")) as T; }
export function rewriteExchange(text = "将批处理耗时从 30 分钟降至 12 分钟。", suggested = "优化批处理，将耗时从 30 分钟降至 12 分钟。"): { request: RewriteRequest; result: RewriteResult } {
  const request = composeFixture<RewriteRequest>("rewrite.request.json");
  const result = composeFixture<{ data: RewriteResult }>("rewrite.response.json").data;
  request.input.snapshot.work[0]!.bullets[0] = text;
  request.input.allowedTargets[0]!.originalText = text;
  result.proposals[0]!.originalText = text;
  result.proposals[0]!.suggestedText = suggested;
  result.proposals[0]!.evidenceRefs[0]!.quote = text;
  return { request, result };
}
