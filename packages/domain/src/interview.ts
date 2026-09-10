/**
 * F11 面试准备领域规则（PRD §8 F11）。
 *
 * 纯函数模块：无 IO、无隐藏时钟（所有时间经 `now: string` 注入）。实体类型
 * 直接复用 @jdlens/contract-client 的冻结 v2 生成类型。
 *
 * - 题库三态掌握度（not-started/learning/mastered），unknown 严格拒绝显式
 *   设置（M0 冻结报告 §5）。
 * - 模拟面试会话的轮次追加/作答/反馈均为纯计算；历史裁剪（recentTurns ≤6）
 *   与报告输入构建在此统一，会话实体保持契约干净（不带 plan 字段）。
 * - AI/模拟面试回流的新题只是草稿，须用户显式确认后才由调用方落库。
 */

import type {
  MockInterviewSession,
  MockInterviewTurn,
  Question,
  QuestionGenerateResult,
  SelfIntroDraft,
  SelfIntroGenerateResult,
} from "@jdlens/contract-client/generated";

export type QuestionCategory = Question["category"];
export type QuestionDifficulty = Question["difficulty"];
export type QuestionMastery = Question["mastery"];
export type MockSessionStatus = MockInterviewSession["status"];

function freshMeta(now: string, id?: string): Question["meta"] {
  return {
    id: id ?? crypto.randomUUID(),
    schemaVersion: "2.0.0",
    revision: 1,
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
  };
}

// ---------------------------------------------------------------------------
// 题库标签与掌握度
// ---------------------------------------------------------------------------

export const QUESTION_CATEGORY_LABELS: Readonly<Record<QuestionCategory, string>> = {
  behavioral: "行为面",
  technical: "技术",
  project: "项目经历",
  business: "业务理解",
  "company-role": "公司与岗位",
  hr: "HR 综合",
  other: "其他",
  unknown: "未知",
};

export const QUESTION_DIFFICULTY_LABELS: Readonly<Record<QuestionDifficulty, string>> = {
  easy: "简单",
  medium: "中等",
  hard: "困难",
  unknown: "未知",
};

export const QUESTION_MASTERY_LABELS: Readonly<Record<QuestionMastery, string>> = {
  "not-started": "未开始",
  learning: "学习中",
  mastered: "已掌握",
  unknown: "未知",
};

/** 用户可设置的三态；unknown 仅是缺省占位，不可显式回设。 */
export const MASTERY_STATES = ["not-started", "learning", "mastered"] as const satisfies readonly QuestionMastery[];

export function setQuestionMastery(question: Question, mastery: QuestionMastery, now: string): Question {
  if ((MASTERY_STATES as readonly string[]).includes(mastery) === false) {
    throw new Error(`mastery 不能显式设置为 "${mastery}"`);
  }
  return {
    ...question,
    mastery,
    lastReviewedAt: now,
    meta: { ...question.meta, updatedAt: now },
  };
}

type QuestionCandidate = QuestionGenerateResult["candidates"][number];

/** AI 候选题转题库实体（source "ai"，未开始，答案留空待用户补写）。 */
export function questionCandidateToQuestion(
  candidate: QuestionCandidate,
  ctx: { jdId: string | null; id?: string },
  now: string,
): Question {
  return {
    meta: freshMeta(now, ctx.id),
    question: candidate.question.slice(0, 5000),
    answerOutline: "",
    fullAnswer: "",
    category: candidate.category,
    tags: [],
    difficulty: candidate.difficulty,
    mastery: "not-started",
    lastReviewedAt: null,
    source: "ai",
    jdId: ctx.jdId,
    mockInterviewSessionId: null,
  };
}

export interface CreateManualQuestionInput {
  id?: string;
  question: string;
  category: QuestionCategory;
  difficulty?: QuestionDifficulty;
  tags?: string[];
  jdId?: string | null;
  answerOutline?: string;
  fullAnswer?: string;
}

export function createManualQuestion(input: CreateManualQuestionInput, now: string): Question {
  return {
    meta: freshMeta(now, input.id),
    question: input.question,
    category: input.category,
    answerOutline: input.answerOutline ?? "",
    fullAnswer: input.fullAnswer ?? "",
    tags: (input.tags ?? []).slice(0, 100),
    difficulty: input.difficulty ?? "unknown",
    mastery: "not-started",
    lastReviewedAt: null,
    source: "manual",
    jdId: input.jdId ?? null,
    mockInterviewSessionId: null,
  };
}

// ---------------------------------------------------------------------------
// 自我介绍草稿
// ---------------------------------------------------------------------------

export const SELF_INTRO_DURATIONS = [30, 60, 90, 180] as const;
export type SelfIntroDuration = (typeof SELF_INTRO_DURATIONS)[number];

export interface BuildSelfIntroDraftParams {
  id?: string;
  resumeId: string;
  jdId: string | null;
  language: SelfIntroDraft["language"];
  targetDurationSec: SelfIntroDuration;
  tone: string;
  focus: string[];
}

/** AI 生成结果转 SelfIntroDraft（evidenceRefs 原样透传，按契约上限截断）。 */
export function buildSelfIntroDraft(
  result: SelfIntroGenerateResult,
  params: BuildSelfIntroDraftParams,
  now: string,
): SelfIntroDraft {
  return {
    meta: freshMeta(now, params.id),
    resumeId: params.resumeId,
    jdId: params.jdId,
    language: params.language,
    targetDurationSec: params.targetDurationSec,
    tone: params.tone.slice(0, 100),
    focus: params.focus.slice(0, 20).map((item) => item.slice(0, 200)) as SelfIntroDraft["focus"],
    content: result.draft.slice(0, 30000),
    evidenceRefs: result.evidenceRefs.slice(0, 100),
  };
}

// ---------------------------------------------------------------------------
// 模拟面试会话
// ---------------------------------------------------------------------------

const MAX_TURNS = 100;
/** 下一轮提问只携带最近 6 轮，控制上下文体积。 */
export const RECENT_TURNS_LIMIT = 6;

export interface CreateMockInterviewSessionInput {
  id?: string;
  jdId: string;
  resumeId: string;
  applicationId?: string | null;
  interviewType: string;
  difficulty: MockInterviewSession["difficulty"];
  plannedQuestionCount: number;
}

export function createMockInterviewSession(
  input: CreateMockInterviewSessionInput,
  now: string,
): MockInterviewSession {
  return {
    meta: freshMeta(now, input.id),
    jdId: input.jdId,
    resumeId: input.resumeId,
    applicationId: input.applicationId ?? null,
    interviewType: input.interviewType.slice(0, 100),
    difficulty: input.difficulty,
    plannedQuestionCount: Math.min(30, Math.max(1, Math.round(input.plannedQuestionCount))),
    status: "draft",
    turns: [],
    report: null,
    providerId: null,
    model: null,
    promptVersion: null,
  };
}

function touchSession(session: MockInterviewSession, now: string): MockInterviewSession {
  return { ...session, meta: { ...session.meta, updatedAt: now } };
}

/** 追加一轮提问；首轮提问把会话从 draft 推进到 active。 */
export function appendSessionTurn(
  session: MockInterviewSession,
  input: { question: string; feedback?: string; turnId?: string },
  now: string,
): MockInterviewSession {
  if (session.turns.length >= MAX_TURNS) {
    throw new Error(`模拟面试会话轮次已达上限 ${MAX_TURNS}`);
  }
  const turn: MockInterviewTurn = {
    turnId: input.turnId ?? crypto.randomUUID(),
    question: input.question,
    answer: null,
    feedback: input.feedback ?? null,
    askedAt: now,
    answeredAt: null,
  };
  return {
    ...touchSession(session, now),
    status: session.status === "draft" ? "active" : session.status,
    turns: [...session.turns, turn],
  };
}

function updateTurn(
  session: MockInterviewSession,
  turnId: string,
  patch: Partial<Pick<MockInterviewTurn, "answer" | "answeredAt" | "feedback">>,
  now: string,
): MockInterviewSession {
  const index = session.turns.findIndex((turn) => turn.turnId === turnId);
  if (index < 0) {
    throw new Error(`会话 ${session.meta.id} 中不存在轮次 ${turnId}`);
  }
  const turns = session.turns.map((turn, i) => (i === index ? { ...turn, ...patch } : turn));
  return { ...touchSession(session, now), turns };
}

export function answerSessionTurn(
  session: MockInterviewSession,
  turnId: string,
  answer: string,
  now: string,
): MockInterviewSession {
  return updateTurn(session, turnId, { answer, answeredAt: now }, now);
}

/**
 * 跳过一轮：answer 保持 null 但 answeredAt 落时间戳作为「已跳过」标记，
 * 使该轮不再被 openTurn 谓词选中（否则跳过轮会被后续作答串写）。
 */
export function skipSessionTurn(
  session: MockInterviewSession,
  turnId: string,
  now: string,
): MockInterviewSession {
  return updateTurn(session, turnId, { answeredAt: now }, now);
}

/** 打开中的轮次 = 未作答且未跳过。 */
export function isOpenTurn(turn: MockInterviewTurn): boolean {
  return turn.answer === null && turn.answeredAt === null;
}

export function appendTurnFeedback(
  session: MockInterviewSession,
  turnId: string,
  feedback: string,
  now: string,
): MockInterviewSession {
  return updateTurn(session, turnId, { feedback }, now);
}

export interface NextTurnInput {
  sessionSummary: string;
  interviewPlan: string[];
  recentTurns: MockInterviewTurn[];
  currentQuestion: string | null;
  currentAnswer: string | null;
}

/**
 * 构建下一轮提问的输入：只带最近 RECENT_TURNS_LIMIT 轮历史。interviewPlan
 * 由调用方状态提供（会话实体不含 plan 字段，保持契约干净）。
 */
export function buildNextTurnInput(
  session: MockInterviewSession,
  interviewPlan: string[],
  currentAnswer: string | null,
  ctx: { jdTitle?: string; jdCompany?: string } = {},
): NextTurnInput {
  const jdLabel =
    ctx.jdTitle && ctx.jdCompany
      ? `${ctx.jdCompany}·${ctx.jdTitle}`
      : (ctx.jdTitle ?? session.jdId);
  const openTurn = [...session.turns].reverse().find(isOpenTurn);
  return {
    sessionSummary: `${jdLabel} 模拟面试：已进行 ${session.turns.length}/${session.plannedQuestionCount} 题`,
    interviewPlan: [...interviewPlan],
    recentTurns: session.turns.slice(-RECENT_TURNS_LIMIT),
    currentQuestion: openTurn?.question ?? null,
    currentAnswer,
  };
}

export interface ReportInput {
  sessionId: string;
  partial: boolean;
  /** 调用方提供的简历事实摘要（domain 不读简历实体）。 */
  resumeFacts: string;
  turns: MockInterviewTurn[];
}

export function buildReportInput(
  session: MockInterviewSession,
  resumeFacts: string,
  partial: boolean,
): ReportInput {
  return {
    sessionId: session.meta.id,
    partial,
    resumeFacts,
    turns: [...session.turns],
  };
}

/** 至少完成一轮提问才可出报告。 */
export function canFinishSession(session: MockInterviewSession): boolean {
  return session.turns.length >= 1;
}

export function isSessionResumable(session: MockInterviewSession): boolean {
  return session.status === "draft" || session.status === "active";
}

// ---------------------------------------------------------------------------
// 备考总览与新题回流
// ---------------------------------------------------------------------------

export interface WeakCategory {
  category: QuestionCategory;
  label: string;
  total: number;
  mastered: number;
}

export interface PrepOverview {
  totalQuestions: number;
  byMastery: { "not-started": number; learning: number; mastered: number };
  /** 掌握率最低的前 3 个分类（仅含 ≥1 题的分类）。 */
  weakCategories: WeakCategory[];
  completedSessions: number;
  activeSessions: number;
}

/** 备考总览；已归档题目不计入。 */
export function computePrepOverview(
  questions: readonly Question[],
  sessions: readonly MockInterviewSession[],
): PrepOverview {
  const active = questions.filter((question) => question.meta.archivedAt === null);
  const byMastery = { "not-started": 0, learning: 0, mastered: 0 };
  const categoryBuckets = new Map<QuestionCategory, { total: number; mastered: number }>();
  for (const question of active) {
    if (question.mastery === "not-started" || question.mastery === "learning" || question.mastery === "mastered") {
      byMastery[question.mastery] += 1;
    }
    if (question.category === "unknown") continue;
    const bucket = categoryBuckets.get(question.category) ?? { total: 0, mastered: 0 };
    bucket.total += 1;
    if (question.mastery === "mastered") bucket.mastered += 1;
    categoryBuckets.set(question.category, bucket);
  }
  const weakCategories: WeakCategory[] = [...categoryBuckets.entries()]
    .map(([category, bucket]) => ({
      category,
      label: QUESTION_CATEGORY_LABELS[category],
      total: bucket.total,
      mastered: bucket.mastered,
    }))
    .sort((a, b) => a.mastered / a.total - b.mastered / b.total || b.total - a.total)
    .slice(0, 3);
  return {
    totalQuestions: active.length,
    byMastery,
    weakCategories,
    completedSessions: sessions.filter((session) => session.status === "completed").length,
    activeSessions: sessions.filter((session) => session.status === "active").length,
  };
}

/**
 * 报告推荐题转题库草稿（source "mock_interview"，category "other"）。F11 规则：
 * 新题回流必须先经用户显式确认，调用方只负责展示，确认后才落库。
 */
export function recommendedQuestionsToBank(
  recommendedQuestions: readonly string[],
  ctx: { jdId: string | null; sessionId: string | null },
  now: string,
): Question[] {
  return recommendedQuestions.map((question) => ({
    meta: freshMeta(now),
    question: question.slice(0, 5000),
    answerOutline: "",
    fullAnswer: "",
    category: "other",
    tags: [],
    difficulty: "unknown",
    mastery: "not-started",
    lastReviewedAt: null,
    source: "mock_interview",
    jdId: ctx.jdId,
    mockInterviewSessionId: ctx.sessionId,
  }));
}
