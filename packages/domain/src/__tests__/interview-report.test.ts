import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { InterviewReportRequest, InterviewReportResult } from "@jdlens/contract-client/generated";
import { interviewReportSupported } from "../interview-report.js";

const request = JSON.parse(readFileSync(new URL("../../../contracts/fixtures/v2/api-12/success.request.json", import.meta.url), "utf8")) as InterviewReportRequest;
const report = JSON.parse(readFileSync(new URL("../../../contracts/fixtures/v2/api-12/success.response.json", import.meta.url), "utf8")).data as InterviewReportResult;

describe("shared existing API-12 semantics", () => {
  it("preserves the frozen evidence-backed control and explicit partial report", () => {
    expect(interviewReportSupported(report, request.input)).toBe(true);
    expect(interviewReportSupported({ ...report, partial: true }, { ...request.input, partial: true })).toBe(true);
  });
  const mutations: [string, (result: InterviewReportResult) => void][] = [
    ["score without answer evidence", result => { result.overallScores[0]!.evidenceRefs = []; }],
    ["foreign per-turn identity", result => { result.perTurn[0]!.turnId = "99999999-9999-4999-8999-999999999999"; }],
    ["quote not present in that answer", result => { result.perTurn[0]!.quotedAnswerExcerpt = "不存在的回答"; }],
    ["hiring promise", result => { result.actions = ["保证你拿到 offer"]; }],
    ["unsupported strength despite valid score evidence", result => { result.strengths = ["你曾在火星科技担任 CTO 十年，带领 500 人团队创造 10 亿元收入。"]; }],
  ];
  it.each(mutations)("rejects %s without changing the original source", (_name, mutate) => {
    const changed = structuredClone(report); mutate(changed);
    expect(interviewReportSupported(changed, request.input)).toBe(false);
    expect(interviewReportSupported(report, request.input)).toBe(true);
  });
});
