/**
 * F11 模拟面试 glue 测试（API-11/12，全部合成数据）：
 * - 面试计划确定性重建（刷新恢复同源）；
 * - API-11 请求只带最近 6 轮（最小历史）；作答先落会话再请求；
 *   nextQuestion 追加新轮次，clarification 不推进题号，finishSuggested
 *   不追加提问；跳过保持未作答；provenance 从 completed 事件捕获；
 * - API-12 部分报告判定与 hiringProbabilityIncluded 漂移守卫。
 */
import { describe, expect, it } from "vitest";
import type {
  InterviewNextTurnResult,
  InterviewReportResult,
  JD,
  MockInterviewSession,
  ProviderInvocation,
} from "@jdlens/contract-client/generated";
import type { BusinessGateway, TaskStateRow } from "@jdlens/local-data";
import { appendSessionTurn, answerSessionTurn, createMockInterviewSession } from "@jdlens/domain";
import {
  applyNextTurnResult,
  buildInterviewPlan,
  isPartialReport,
  openTurnOf,
  reportHasHiringProbabilityDrift,
  requestNextTurn,
  runInterviewReport,
} from "../_lib/interview-mock";

const NOW = "2026-09-04T08:00:00.000Z";
const provider = { providerId: "kimi", model: "k2-test" } as ProviderInvocation;

function makeJd(): JD {
  return {
    meta: { id: "jd-1", schemaVersion: "2.0.0", revision: 1, createdAt: NOW, updatedAt: NOW, archivedAt: null },
    title: "后端工程师",
    company: "合成招聘方",
    rawText: "合成 JD 原文",
    responsibilities: [],
    requirements: [],
    preferredQualifications: [],
    hardSkills: [],
    softSkills: [],
    education: [],
    experienceYears: null,
    languageRequirements: [],
    keywords: [],
    evidence: [],
    parseStatus: "analyzed",
    confidence: 1,
    warnings: [],
  } as unknown as JD;
}

function makeSession(turnCount = 0): MockInterviewSession {
  let session = createMockInterviewSession(
    {
      id: "session-1",
      jdId: "jd-1",
      resumeId: "resume-1",
      interviewType: "综合",
      difficulty: "medium",
      plannedQuestionCount: 5,
    },
    NOW,
  );
  for (let i = 0; i < turnCount; i += 1) {
    session = appendSessionTurn(session, { question: `合成问题 ${i}`, turnId: `turn-${i}` }, NOW);
    session = answerSessionTurn(session, `turn-${i}`, `合成回答 ${i}`, NOW);
  }
  return session;
}

function makeGatewayStub() {
  const tasks = new Map<string, TaskStateRow>();
  let stamp = 0;
  const gateway = {
    saveTaskStateCAS: async (row: Omit<TaskStateRow, "updatedAt">, expected: string | null) => {
      const current = tasks.get(row.id)?.updatedAt ?? null;
      if (current !== expected) throw new Error("CAS conflict");
      const stamped = { ...row, updatedAt: `t${(stamp += 1)}` };
      tasks.set(row.id, stamped);
      return stamped;
    },
  } as unknown as BusinessGateway;
  return { gateway, tasks };
}

function makeTurnClient(result: InterviewNextTurnResult, capture: { body?: unknown }) {
  return {
    nextInterviewTurn: async (
      body: unknown,
      opts: { callbacks?: { onCompleted?: (d: unknown, e: unknown) => void } },
    ) => {
      capture.body = body;
      opts.callbacks?.onCompleted?.(result, {
        sequence: 1,
        provider: "kimi",
        model: "k2-test",
        promptVersion: "2.0.0-prompt.1",
      });
      return result;
    },
  };
}

const NEXT_QUESTION: InterviewNextTurnResult = {
  action: "nextQuestion",
  question: "合成追问",
  feedback: "合成反馈",
  evidenceRefs: [],
  contextTruncated: false,
  warnings: [],
};

describe("buildInterviewPlan", () => {
  it("计划长度对齐题量且含开场与收尾", () => {
    const plan = buildInterviewPlan("技术", 5);
    expect(plan).toHaveLength(5);
    expect(plan[0]).toContain("开场");
    expect(plan[4]).toContain("收尾");
    expect(buildInterviewPlan("行为", 1)).toHaveLength(1);
  });
});

describe("requestNextTurn（API-11）", () => {
  it("最小历史：10 轮会话只携带最近 6 轮；作答先落会话", async () => {
    const session = appendSessionTurn(makeSession(9), { question: "第 10 问", turnId: "turn-9" }, NOW);
    const capture: { body?: { input: { recentTurns: unknown[]; currentAnswer: string } } } = {};
    const { gateway } = makeGatewayStub();
    const outcome = await requestNextTurn({
      client: makeTurnClient(NEXT_QUESTION, capture as { body?: unknown }) as never,
      gateway,
      provider,
      session,
      interviewPlan: buildInterviewPlan("综合", 12),
      currentAnswer: "我的回答",
      jd: makeJd(),
      resumeFacts: "合成简历事实",
      signal: new AbortController().signal,
    });
    expect(capture.body?.input.recentTurns.length).toBeLessThanOrEqual(6);
    expect(capture.body?.input.currentAnswer).toBe("我的回答");
    // 作答已应用到第 10 问，反馈记录在该轮，新轮次已追加。
    const answered = outcome.session?.turns.find((turn) => turn.turnId === "turn-9");
    expect(answered?.answer).toBe("我的回答");
    expect(answered?.feedback).toBe("合成反馈");
    expect(outcome.session?.turns.at(-1)?.question).toBe("合成追问");
    expect(outcome.provenance).toEqual({
      providerId: "kimi",
      model: "k2-test",
      promptVersion: "2.0.0-prompt.1",
    });
  });

  it("首轮开场：无打开轮次时 currentQuestion='面试开始'", async () => {
    const capture: { body?: { input: { currentQuestion: string; recentTurns: unknown[] } } } = {};
    const { gateway } = makeGatewayStub();
    const outcome = await requestNextTurn({
      client: makeTurnClient(NEXT_QUESTION, capture as { body?: unknown }) as never,
      gateway,
      provider,
      session: makeSession(),
      interviewPlan: buildInterviewPlan("综合", 5),
      currentAnswer: null,
      opening: true,
      jd: makeJd(),
      resumeFacts: "合成简历事实",
      signal: new AbortController().signal,
    });
    expect(capture.body?.input.currentQuestion).toBe("面试开始");
    expect(capture.body?.input.recentTurns).toHaveLength(0);
    expect(outcome.session?.status).toBe("active");
    expect(outcome.session?.turns).toHaveLength(1);
  });

  it("跳过：currentAnswer 为空串，轮次保持未作答", async () => {
    const session = appendSessionTurn(makeSession(), { question: "第一问", turnId: "t1" }, NOW);
    const capture: { body?: { input: { currentAnswer: string } } } = {};
    const { gateway } = makeGatewayStub();
    const outcome = await requestNextTurn({
      client: makeTurnClient(NEXT_QUESTION, capture as { body?: unknown }) as never,
      gateway,
      provider,
      session,
      interviewPlan: buildInterviewPlan("综合", 5),
      currentAnswer: null,
      jd: makeJd(),
      resumeFacts: "合成简历事实",
      signal: new AbortController().signal,
    });
    expect(capture.body?.input.currentAnswer).toBe("");
    const skipped = outcome.session?.turns.find((turn) => turn.turnId === "t1");
    expect(skipped?.answer).toBeNull();
  });

  it("作答后推进：currentQuestion 回传刚作答的问题（回归：契约 minLength 1）", async () => {
    const session = appendSessionTurn(makeSession(), { question: "第一问", turnId: "t1" }, NOW);
    const capture: { body?: { input: { currentQuestion: string; currentAnswer: string } } } = {};
    const { gateway } = makeGatewayStub();
    const outcome = await requestNextTurn({
      client: makeTurnClient(NEXT_QUESTION, capture as { body?: unknown }) as never,
      gateway,
      provider,
      session,
      interviewPlan: buildInterviewPlan("综合", 5),
      currentAnswer: "我的回答",
      jd: makeJd(),
      resumeFacts: "合成简历事实",
      signal: new AbortController().signal,
    });
    expect(capture.body?.input.currentQuestion).toBe("第一问");
    expect(capture.body?.input.currentAnswer).toBe("我的回答");
    expect(outcome.result).not.toBeNull();
  });

  it("澄清不消耗当前轮：问题保持打开，后续作答落在原轮", async () => {
    const session = appendSessionTurn(makeSession(), { question: "第一问", turnId: "t1" }, NOW);
    const clarifyCapture: { body?: { input: { currentQuestion: string; currentAnswer: string } } } = {};
    const { gateway } = makeGatewayStub();
    const clarifyOutcome = await requestNextTurn({
      client: makeTurnClient(
        { action: "clarification", question: "澄清后的问题表述", feedback: "澄清说明", evidenceRefs: [], contextTruncated: false, warnings: [] },
        clarifyCapture as { body?: unknown },
      ) as never,
      gateway,
      provider,
      session,
      interviewPlan: buildInterviewPlan("综合", 5),
      currentAnswer: "这里指哪个项目？",
      intent: "clarify",
      jd: makeJd(),
      resumeFacts: "合成简历事实",
      signal: new AbortController().signal,
    });
    expect(clarifyCapture.body?.input.currentQuestion).toBe("第一问");
    const turn = clarifyOutcome.session?.turns.find((t) => t.turnId === "t1");
    expect(turn?.answer).toBeNull();
    expect(turn?.answeredAt).toBeNull();
    expect(openTurnOf(clarifyOutcome.session!)?.turnId).toBe("t1");
  });

  it("跳过后再作答新题：不串写回已跳过轮", async () => {
    let session = appendSessionTurn(makeSession(), { question: "第一问", turnId: "t1" }, NOW);
    const { gateway } = makeGatewayStub();
    const skipOutcome = await requestNextTurn({
      client: makeTurnClient(NEXT_QUESTION, {}) as never,
      gateway,
      provider,
      session,
      interviewPlan: buildInterviewPlan("综合", 5),
      currentAnswer: null,
      intent: "skip",
      jd: makeJd(),
      resumeFacts: "合成简历事实",
      signal: new AbortController().signal,
    });
    session = skipOutcome.session!;
    // 跳过的 t1 已落戳，新追问是唯一的打开轮。
    expect(session.turns.find((t) => t.turnId === "t1")?.answeredAt).not.toBeNull();
    expect(openTurnOf(session)?.question).toBe("合成追问");
    const answerOutcome = await requestNextTurn({
      client: makeTurnClient({ ...NEXT_QUESTION, question: "第三问" }, {}) as never,
      gateway,
      provider,
      session,
      interviewPlan: buildInterviewPlan("综合", 5),
      currentAnswer: "第二题的回答",
      intent: "answer",
      jd: makeJd(),
      resumeFacts: "合成简历事实",
      signal: new AbortController().signal,
    });
    const t1 = answerOutcome.session?.turns.find((t) => t.turnId === "t1");
    expect(t1?.answer).toBeNull();
    const answered = answerOutcome.session?.turns.find((t) => t.answer === "第二题的回答");
    expect(answered?.question).toBe("合成追问");
  });
});

describe("applyNextTurnResult", () => {
  it("clarification 不推进题号，澄清记入当前轮 feedback", () => {
    const session = appendSessionTurn(makeSession(), { question: "第一问", turnId: "t1" }, NOW);
    const result: InterviewNextTurnResult = {
      action: "clarification",
      question: "换个说法：请介绍你的性能优化经历",
      feedback: "",
      evidenceRefs: [],
      contextTruncated: false,
      warnings: [],
    };
    const next = applyNextTurnResult(session, result, NOW);
    expect(next.turns).toHaveLength(1);
    expect(next.turns[0]?.feedback).toBe("换个说法：请介绍你的性能优化经历");
    expect(openTurnOf(next)?.turnId).toBe("t1");
  });

  it("finishSuggested 不追加提问", () => {
    const session = answerSessionTurn(
      appendSessionTurn(makeSession(), { question: "第一问", turnId: "t1" }, NOW),
      "t1",
      "回答",
      NOW,
    );
    const result: InterviewNextTurnResult = {
      action: "finishSuggested",
      feedback: "建议收尾",
      evidenceRefs: [],
      contextTruncated: false,
      warnings: [],
    };
    const next = applyNextTurnResult(session, result, NOW);
    expect(next.turns).toHaveLength(1);
    expect(next.turns[0]?.feedback).toBe("建议收尾");
  });
});

describe("runInterviewReport（API-12）", () => {
  function makeReport(partial: boolean): InterviewReportResult {
    const score = {
      dimension: "relevance" as const,
      score: 80,
      insufficientInformation: false,
      evidenceRefs: [{ entityType: "interviewTurn", entityId: "turn-0", itemId: null, fieldPath: "/answer", quote: "合成回答 0", range: null }],
      action: "保持",
    };
    return {
      partial,
      insufficientInformation: false,
      overallScores: (["relevance", "structure", "factualCredibility", "evidenceSufficiency", "jobFit", "clarity"] as const).map(dimension => ({ ...score, dimension })),
      perTurn: [{ turnId: "turn-0", scores: [score], quotedAnswerExcerpt: "合成回答 0", actions: [] }],
      strengths: ["合成亮点"],
      risks: [],
      actions: ["合成建议"],
      recommendedQuestions: ["合成推荐题"],
      hiringProbabilityIncluded: false,
    } as unknown as InterviewReportResult;
  }

  it("已作答 < 计划题量 -> partial=true 透传给请求", async () => {
    const session = makeSession(2);
    let capturedPartial: boolean | null = null;
    const client = {
      generateInterviewReport: async (
        body: { input: { partial: boolean } },
        opts: { callbacks?: { onCompleted?: (d: unknown, e: unknown) => void } },
      ) => {
        capturedPartial = body.input.partial;
        const report = makeReport(true);
        opts.callbacks?.onCompleted?.(report, { sequence: 1, provider: "kimi", model: "k2-test" });
        return report;
      },
    };
    const { gateway } = makeGatewayStub();
    const outcome = await runInterviewReport({
      client: client as never,
      gateway,
      provider,
      session,
      jd: makeJd(),
      resumeFacts: "合成简历事实",
      signal: new AbortController().signal,
    });
    expect(capturedPartial).toBe(true);
    expect(outcome.partial).toBe(true);
    expect(outcome.report?.recommendedQuestions).toEqual(["合成推荐题"]);
  });

  it("isPartialReport 与守卫", () => {
    expect(isPartialReport(makeSession(2))).toBe(true);
    expect(isPartialReport(makeSession(5))).toBe(false);
    expect(reportHasHiringProbabilityDrift(makeReport(false))).toBe(false);
    expect(
      reportHasHiringProbabilityDrift({
        ...makeReport(false),
        hiringProbabilityIncluded: true,
      } as unknown as InterviewReportResult),
    ).toBe(true);
  });

  it("API-12 partial 后失败：最新前缀快照留在 failed 任务草稿，会话不生成最终报告", async () => {
    const session = makeSession(1);
    const { gateway, tasks } = makeGatewayStub();
    const client = {
      generateInterviewReport: async (_body: unknown, opts: { callbacks: {
        onPartial: (data: unknown, event: unknown) => void;
      } }) => {
        opts.callbacks.onPartial({ perTurn: [{ turnId: "turn-0", summary: "第一版" }] }, { sequence: 2 });
        opts.callbacks.onPartial({ perTurn: [{ turnId: "turn-0", summary: "最新合法快照" }] }, { sequence: 3 });
        throw new Error("合成流失败");
      },
    };
    const outcome = await runInterviewReport({
      client: client as never, gateway, provider, session, jd: makeJd(),
      resumeFacts: "合成简历事实", signal: new AbortController().signal,
    });
    expect(outcome.report).toBeNull();
    expect(outcome.progress.phase).toBe("error");
    expect(outcome.taskRow?.status).toBe("failed");
    expect(tasks.get(outcome.taskRow!.id)?.payload).toMatchObject({
      draft: { reportPartial: { sessionId: session.meta.id, incomplete: true,
        data: { perTurn: [{ turnId: "turn-0", summary: "最新合法快照" }] } } },
    });
    expect(session.report).toBeNull();
  });

  it("API-12 无 partial 失败：不制造可恢复报告草稿", async () => {
    const { gateway } = makeGatewayStub();
    const outcome = await runInterviewReport({
      client: { generateInterviewReport: async () => { throw new Error("合成失败"); } } as never,
      gateway, provider, session: makeSession(1), jd: makeJd(),
      resumeFacts: "合成简历事实", signal: new AbortController().signal,
    });
    expect(outcome.taskRow?.status).toBe("failed");
    expect((outcome.taskRow?.payload as { draft: unknown }).draft).toBeNull();
  });

  it("API-12 partial 后完成：最终报告仍来自 completed，任务 committed", async () => {
    const { gateway } = makeGatewayStub();
    const final = makeReport(true);
    const outcome = await runInterviewReport({
      client: { generateInterviewReport: async (_body: unknown, opts: { callbacks: {
        onPartial: (data: unknown, event: unknown) => void;
        onCompleted: (data: unknown, event: unknown) => void;
      } }) => {
        opts.callbacks.onPartial({ perTurn: [{ turnId: "turn-0", summary: "尚未完成" }] }, { sequence: 2 });
        opts.callbacks.onCompleted(final, { sequence: 3, provider: "kimi", model: "k2-test" });
        return final;
      } } as never,
      gateway, provider, session: makeSession(1), jd: makeJd(),
      resumeFacts: "合成简历事实", signal: new AbortController().signal,
    });
    expect(outcome.taskRow?.status).toBe("committed");
    expect(outcome.report).toBe(final);
    expect(outcome.report?.perTurn[0]).toHaveProperty("quotedAnswerExcerpt", "合成回答 0");
  });

  it("API-12 partial 后取消：保留前缀草稿，任务 cancelled 且无最终报告", async () => {
    const { gateway } = makeGatewayStub();
    const controller = new AbortController();
    const outcome = await runInterviewReport({
      client: { generateInterviewReport: async (_body: unknown, opts: { callbacks: {
        onPartial: (data: unknown, event: unknown) => void;
      } }) => {
        opts.callbacks.onPartial({ perTurn: [{ turnId: "turn-0", summary: "取消前的内容" }] }, { sequence: 2 });
        controller.abort();
        throw new DOMException("已取消", "AbortError");
      } } as never,
      gateway, provider, session: makeSession(1), jd: makeJd(),
      resumeFacts: "合成简历事实", signal: controller.signal,
    });
    expect(outcome.taskRow?.status).toBe("cancelled");
    expect(outcome.report).toBeNull();
    expect(outcome.taskRow?.payload).toMatchObject({ draft: { reportPartial: {
      incomplete: true, data: { perTurn: [{ summary: "取消前的内容" }] },
    } } });
  });

  it.each([
    ["score evidence", (report: InterviewReportResult) => { report.overallScores[0]!.evidenceRefs = []; }],
    ["answer quote", (report: InterviewReportResult) => { report.perTurn[0]!.quotedAnswerExcerpt = "虚构经历"; }],
    ["hiring outcome", (report: InterviewReportResult) => { report.actions = ["保证你拿到 offer"]; }],
    ["unsupported narrative", (report: InterviewReportResult) => { report.strengths = ["你曾在火星科技担任 CTO 十年。"]; }],
  ] as const)("rejects unsupported %s before commit", async (_label, mutate) => {
    const { gateway, tasks } = makeGatewayStub();
    const final = makeReport(true); mutate(final);
    const session = makeSession(1);
    const outcome = await runInterviewReport({ client: { generateInterviewReport: async () => final } as never, gateway, provider, session, jd: makeJd(), resumeFacts: "合成简历事实", signal: new AbortController().signal });
    expect(outcome.report).toBeNull();
    expect(outcome.progress.phase).toBe("error");
    expect(outcome.progress.error?.code).toBe("PARSE_AI_OUTPUT_INVALID");
    expect(outcome.taskRow?.status).toBe("failed");
    expect([...tasks.values()].some(row => row.status === "committed")).toBe(false);
    expect(session.report).toBeNull();
  });
});
