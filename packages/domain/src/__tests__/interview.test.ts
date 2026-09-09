import { describe, expect, it } from "vitest";
import type { QuestionGenerateResult } from "@jdlens/contract-client/generated";
import {
  MASTERY_STATES,
  QUESTION_MASTERY_LABELS,
  RECENT_TURNS_LIMIT,
  SELF_INTRO_DURATIONS,
  answerSessionTurn,
  appendSessionTurn,
  appendTurnFeedback,
  buildNextTurnInput,
  buildReportInput,
  buildSelfIntroDraft,
  canFinishSession,
  computePrepOverview,
  createManualQuestion,
  createMockInterviewSession,
  isOpenTurn,
  isSessionResumable,
  questionCandidateToQuestion,
  recommendedQuestionsToBank,
  setQuestionMastery,
  skipSessionTurn,
} from "../interview.js";

const NOW = "2026-03-16T12:00:00.000Z";

let seq = 0;
function nextId(): string {
  seq += 1;
  return `00000000-0000-4000-8000-${String(seq).padStart(12, "0")}`;
}

describe("question mastery", () => {
  it("moves through the three states and stamps lastReviewedAt", () => {
    const question = createManualQuestion({ question: "自我介绍？", category: "behavioral" }, NOW);
    expect(question.mastery).toBe("not-started");
    expect(question.lastReviewedAt).toBeNull();
    const learning = setQuestionMastery(question, "learning", NOW);
    expect(learning.mastery).toBe("learning");
    expect(learning.lastReviewedAt).toBe(NOW);
    expect(setQuestionMastery(learning, "mastered", NOW).mastery).toBe("mastered");
    expect(MASTERY_STATES).toEqual(["not-started", "learning", "mastered"]);
    expect(QUESTION_MASTERY_LABELS.mastered).toBe("已掌握");
  });

  it("rejects unknown as an explicit mastery target", () => {
    const question = createManualQuestion({ question: "q", category: "hr" }, NOW);
    expect(() => setQuestionMastery(question, "unknown", NOW)).toThrow(/unknown/);
  });
});

describe("question factories", () => {
  it("turns an AI candidate into a not-started question draft", () => {
    const candidate: QuestionGenerateResult["candidates"][number] = {
      candidateId: "c1",
      question: "讲一个你解决过的线上事故",
      rationale: "考察排障能力",
      category: "technical",
      difficulty: "hard",
      evidenceRefs: [],
    };
    const jdId = nextId();
    const question = questionCandidateToQuestion(candidate, { jdId }, NOW);
    expect(question.source).toBe("ai");
    expect(question.mastery).toBe("not-started");
    expect(question.jdId).toBe(jdId);
    expect(question.mockInterviewSessionId).toBeNull();
    expect(question.answerOutline).toBe("");
    expect(question.fullAnswer).toBe("");
    expect(question.tags).toEqual([]);
  });

  it("creates a manual question", () => {
    const question = createManualQuestion(
      { question: "为什么想加入我们？", category: "hr", difficulty: "easy", tags: ["高频"] },
      NOW,
    );
    expect(question.source).toBe("manual");
    expect(question.difficulty).toBe("easy");
    expect(question.tags).toEqual(["高频"]);
  });
});

describe("buildSelfIntroDraft", () => {
  it("maps the AI result into a SelfIntroDraft with evidence refs", () => {
    const draft = buildSelfIntroDraft(
      {
        draft: "各位面试官好……",
        estimatedDurationSec: 55,
        evidenceRefs: [
          { entityType: "resume", entityId: nextId(), fieldPath: "/basics/summary", quote: "三年经验" },
        ],
        pendingConfirmations: [],
      },
      {
        resumeId: nextId(),
        jdId: null,
        language: "zh-CN",
        targetDurationSec: 60,
        tone: "稳重",
        focus: ["项目经验"],
      },
      NOW,
    );
    expect(draft.content).toBe("各位面试官好……");
    expect(draft.targetDurationSec).toBe(60);
    expect(draft.evidenceRefs).toHaveLength(1);
    expect(draft.focus).toEqual(["项目经验"]);
    expect(SELF_INTRO_DURATIONS).toEqual([30, 60, 90, 180]);
  });
});

describe("mock interview session", () => {
  const makeSession = () =>
    createMockInterviewSession(
      { jdId: nextId(), resumeId: nextId(), interviewType: "技术面", difficulty: "medium", plannedQuestionCount: 8 },
      NOW,
    );

  it("creates a draft session and clamps the planned count to the contract range", () => {
    const session = makeSession();
    expect(session.status).toBe("draft");
    expect(session.turns).toEqual([]);
    expect(session.report).toBeNull();
    expect(
      createMockInterviewSession(
        { jdId: nextId(), resumeId: nextId(), interviewType: "t", difficulty: "easy", plannedQuestionCount: 99 },
        NOW,
      ).plannedQuestionCount,
    ).toBe(30);
  });

  it("activates on the first turn, answers turns and attaches feedback", () => {
    let session = makeSession();
    session = appendSessionTurn(session, { question: "Q1", turnId: "t1" }, NOW);
    expect(session.status).toBe("active");
    session = appendSessionTurn(session, { question: "Q2", turnId: "t2" }, NOW);
    expect(session.turns).toHaveLength(2);
    session = answerSessionTurn(session, "t1", "A1", NOW);
    expect(session.turns[0]).toMatchObject({ answer: "A1", answeredAt: NOW });
    session = appendTurnFeedback(session, "t1", "结构清晰", NOW);
    expect(session.turns[0]?.feedback).toBe("结构清晰");
    expect(() => answerSessionTurn(session, "ghost", "A", NOW)).toThrow(/不存在/);
  });

  it("canFinishSession requires at least one turn; draft/active are resumable", () => {
    const draft = makeSession();
    expect(canFinishSession(draft)).toBe(false);
    expect(isSessionResumable(draft)).toBe(true);
    const active = appendSessionTurn(draft, { question: "Q1" }, NOW);
    expect(canFinishSession(active)).toBe(true);
    expect(isSessionResumable(active)).toBe(true);
    expect(isSessionResumable({ ...active, status: "completed" })).toBe(false);
  });

  it("buildNextTurnInput trims history to the last 6 turns", () => {
    let session = makeSession();
    for (let i = 1; i <= 8; i += 1) {
      session = appendSessionTurn(session, { question: `Q${i}`, turnId: `t${i}` }, NOW);
      session = answerSessionTurn(session, `t${i}`, `A${i}`, NOW);
    }
    session = appendSessionTurn(session, { question: "Q9", turnId: "t9" }, NOW);
    const input = buildNextTurnInput(session, ["plan-1"], null, {
      jdTitle: "后端工程师",
      jdCompany: "示例公司",
    });
    expect(input.recentTurns).toHaveLength(RECENT_TURNS_LIMIT);
    expect(input.recentTurns[0]?.question).toBe("Q4");
    expect(input.currentQuestion).toBe("Q9");
    expect(input.interviewPlan).toEqual(["plan-1"]);
    expect(input.sessionSummary).toContain("示例公司·后端工程师");
    expect(input.sessionSummary).toContain("9/8");
  });

  it("buildReportInput carries caller-supplied resume facts and the full turns", () => {
    let session = makeSession();
    session = appendSessionTurn(session, { question: "Q1" }, NOW);
    const input = buildReportInput(session, "简历事实摘要", true);
    expect(input).toMatchObject({
      sessionId: session.meta.id,
      partial: true,
      resumeFacts: "简历事实摘要",
    });
    expect(input.turns).toHaveLength(1);
    expect(input.turns).not.toBe(session.turns);
  });
});

describe("computePrepOverview", () => {
  it("counts mastery buckets and finds the weakest categories", () => {
    const questions = [
      createManualQuestion({ question: "t1", category: "technical" }, NOW),
      createManualQuestion({ question: "t2", category: "technical" }, NOW),
      setQuestionMastery(
        createManualQuestion({ question: "b1", category: "behavioral" }, NOW),
        "mastered",
        NOW,
      ),
      createManualQuestion({ question: "p1", category: "project" }, NOW),
      createManualQuestion({ question: "h1", category: "hr" }, NOW),
    ];
    const masteredProject = setQuestionMastery(
      createManualQuestion({ question: "p2", category: "project" }, NOW),
      "mastered",
      NOW,
    );
    const archived = {
      ...createManualQuestion({ question: "old", category: "hr" }, NOW),
      meta: {
        ...createManualQuestion({ question: "old", category: "hr" }, NOW).meta,
        archivedAt: NOW,
      },
    };
    const sessions = [
      { ...createMockInterviewSession({ jdId: nextId(), resumeId: nextId(), interviewType: "t", difficulty: "easy", plannedQuestionCount: 5 }, NOW), status: "completed" as const },
      createMockInterviewSession({ jdId: nextId(), resumeId: nextId(), interviewType: "t", difficulty: "easy", plannedQuestionCount: 5 }, NOW),
    ];
    const overview = computePrepOverview([...questions, masteredProject, archived], sessions);
    expect(overview.totalQuestions).toBe(6);
    expect(overview.byMastery).toEqual({ "not-started": 4, learning: 0, mastered: 2 });
    // 掌握率：technical 0%、hr 0%、behavioral 100%、project 50% → 前三弱。
    expect(overview.weakCategories.map((entry) => entry.category)).toEqual([
      "technical",
      "hr",
      "project",
    ]);
    expect(overview.weakCategories[0]).toMatchObject({ total: 2, mastered: 0 });
    expect(overview.completedSessions).toBe(1);
    expect(overview.activeSessions).toBe(0);
  });

  it("returns an empty overview for empty input", () => {
    expect(computePrepOverview([], [])).toEqual({
      totalQuestions: 0,
      byMastery: { "not-started": 0, learning: 0, mastered: 0 },
      weakCategories: [],
      completedSessions: 0,
      activeSessions: 0,
    });
  });
});

describe("recommendedQuestionsToBank", () => {
  it("turns report recommendations into mock_interview drafts for user confirmation", () => {
    const jdId = nextId();
    const sessionId = nextId();
    const drafts = recommendedQuestionsToBank(["估算系统 QPS", "讲一个冲突处理案例"], { jdId, sessionId }, NOW);
    expect(drafts).toHaveLength(2);
    for (const draft of drafts) {
      expect(draft.source).toBe("mock_interview");
      expect(draft.category).toBe("other");
      expect(draft.mastery).toBe("not-started");
      expect(draft.mockInterviewSessionId).toBe(sessionId);
      expect(draft.jdId).toBe(jdId);
    }
  });
});

describe("skipSessionTurn / isOpenTurn", () => {
  it("marks a turn skipped (answer null + answeredAt stamped) and excludes it from open turns", () => {
    let session = createMockInterviewSession(
      { jdId: nextId(), resumeId: nextId(), interviewType: "综合", difficulty: "medium", plannedQuestionCount: 3 },
      NOW,
    );
    session = appendSessionTurn(session, { question: "Q1" }, NOW);
    session = skipSessionTurn(session, session.turns[0]!.turnId, NOW);
    session = appendSessionTurn(session, { question: "Q2" }, NOW);
    const [skipped, current] = session.turns;
    expect(skipped!.answer).toBeNull();
    expect(skipped!.answeredAt).toBe(NOW);
    expect(isOpenTurn(skipped!)).toBe(false);
    expect(isOpenTurn(current!)).toBe(true);
    const input = buildNextTurnInput(session, ["p"], "回答", {});
    expect(input.currentQuestion).toBe("Q2");
  });
});
