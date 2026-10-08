/**
 * F11 面试准备 client glue —— API-09 题库生成 / API-10 自我介绍（API-11/12 见
 * interview-mock.ts）。与 M3（match-run.ts）/ API-06（jds/_lib/analysis.ts）
 * 同一纪律：
 * - 每次运行落一条 kind "aiTask" 的 taskStates 行，AiTaskState 状态机
 *   全程镜像（draft -> queued -> running -> partial -> validating ->
 *   reviewable -> committed；cancelled/failed 为侧出口），全部写入走
 *   saveTaskStateCAS，并发标签页绝不互相静默覆盖。
 * - payload 是本地记录（非契约实体）：{ task: AiTaskState, jdId, draft }。
 *   draft 保存已校验的候选题/自我介绍结果快照，供刷新恢复（恢复 = 显式
 *   重新打开审核区，绝不自动重放流）。partial 前缀快照也进 draft，但
 *   incomplete=true 标记，展示时必须带「结果不完整」。
 * - 本地持久化失败是独立错误边界（LOCAL_PERSIST），如实展示，绝不伪装
 *   成 AI 成功。
 * - BYO Key fail-closed：provider 只来自 secrets vault 掩码列表；Key 只在
 *   请求时由 runtime.resolveRequestApiKey 取出，不进入本层任何状态。
 */
import type {
  AiTaskState,
  API12PartialData,
  EvidenceRef,
  JD,
  ProviderInvocation,
  Question,
  QuestionGenerateResult,
  Resume,
  SelfIntroGenerateResult,
} from "@jdlens/contract-client/generated";
import { ContractError, type ContractClient, type GenerateQuestionsRequest, type GenerateSelfIntroRequest } from "@jdlens/contract-client";
import {
  buildSelfIntroDraft,
  createAiTaskState,
  questionCandidateToQuestion,
  transitionAiTask,
  type BuildSelfIntroDraftParams,
  type QuestionCategory,
} from "@jdlens/domain";
import type { BusinessGateway, TaskStateRow } from "@jdlens/local-data";
import { getSecretsGateway } from "../../_lib/runtime";
import { isNetworkFeatureAllowed } from "../../_lib/network-status";

/** Stable code for local task-state persistence failures (WR-03 boundary). */
export const LOCAL_PERSIST_ERROR_CODE = "LOCAL_PERSIST";

/** Prompt version stamped on every API-09~12 request from this surface. */
export const INTERVIEW_PROMPT_VERSION = "2.0.0-prompt.1";

/** aiTask 行的存活期：过期任务展示为「已过期」，提供显式重新开始。 */
export const INTERVIEW_TASK_TTL_MS = 24 * 60 * 60 * 1000;

export type InterviewCapability = "API-09" | "API-10" | "API-11" | "API-12";
export const INTERVIEW_CAPABILITIES: readonly InterviewCapability[] = [
  "API-09",
  "API-10",
  "API-11",
  "API-12",
];

export interface InterviewRunError {
  code: string;
  message: string;
  retryable: boolean;
}

export type InterviewRunPhase =
  | "idle"
  | "streaming"
  | "partial"
  | "reviewable"
  | "error"
  | "cancelled";

export interface InterviewRunProgress {
  phase: InterviewRunPhase;
  eventCount: number;
  /** SSE progress.stage（API-09 plan|generate|validate；API-10 select-evidence|draft|validate）。 */
  stage: string | null;
  error: InterviewRunError | null;
}

export const idleInterviewProgress: InterviewRunProgress = {
  phase: "idle",
  eventCount: 0,
  stage: null,
  error: null,
};

/** 离线前置错误（F14）：不发起任何请求、不建任务行，如实进入 error 态。 */
export const OFFLINE_RUN_ERROR: InterviewRunError = {
  code: "OFFLINE",
  message: "离线期间无法运行 AI 任务",
  retryable: true,
};

function offlineSetupError(): InterviewRunSetupError {
  return new InterviewRunSetupError({ phase: "error", eventCount: 0, stage: null, error: OFFLINE_RUN_ERROR });
}

function now(): string {
  return new Date().toISOString();
}

function localPersistFailure(error: unknown): InterviewRunError {
  return {
    code: LOCAL_PERSIST_ERROR_CODE,
    message: `AI 任务状态无法写入本地存储：${error instanceof Error ? error.message : "未知错误"}。本次进度不会被保存。`,
    retryable: false,
  };
}

function toRunError(error: unknown): InterviewRunError {
  if (error instanceof ContractError) {
    return { code: error.code, message: error.message, retryable: error.retryable };
  }
  return {
    code: "NETWORK",
    message: error instanceof Error ? error.message : "网络请求失败",
    retryable: true,
  };
}

// ---------------------------------------------------------------------------
// 任务行读写（payload 为本地记录，非契约实体）
// ---------------------------------------------------------------------------

export type QuestionCandidate = QuestionGenerateResult["candidates"][number];

export interface QuestionGenParams {
  count: number;
  categories: QuestionCategory[];
  difficulty: "easy" | "medium" | "hard" | "mixed" | "unknown";
  outputLanguage: "zh-CN" | "en-US";
}

export interface SelfIntroParams {
  resumeId: string;
  jdId: string | null;
  language: "zh-CN" | "en-US";
  targetDurationSec: 30 | 60 | 90 | 180;
  tone: string;
  focus: string[];
}

export interface InterviewTaskDraft {
  questions?: { candidates: QuestionCandidate[]; incomplete: boolean; params: QuestionGenParams };
  selfIntro?: { result: SelfIntroGenerateResult; params: SelfIntroParams };
  reportPartial?: { sessionId: string; data: API12PartialData; incomplete: true };
}

/** aiTask 行 payload（本地记录；契约只约束 AiTaskState 本体）。 */
export interface InterviewTaskPayload {
  task: AiTaskState;
  /** 关联上下文 JD，供恢复入口按上下文过滤。 */
  jdId: string | null;
  draft: InterviewTaskDraft | null;
}

export function taskPayloadFromRow(row: TaskStateRow): InterviewTaskPayload {
  return row.payload as unknown as InterviewTaskPayload;
}

export function isInterviewTaskRow(row: TaskStateRow): boolean {
  if (row.kind !== "aiTask") return false;
  const capability = (row.payload as { task?: { capability?: string } }).task?.capability;
  return (INTERVIEW_CAPABILITIES as readonly string[]).includes(capability ?? "");
}

/** CAS 持久化；返回盖章后的行（调用方必须改用返回值的 updatedAt）。 */
export async function persistInterviewTask(
  gateway: BusinessGateway,
  payload: InterviewTaskPayload,
  expectedUpdatedAt: string | null,
): Promise<TaskStateRow> {
  return gateway.saveTaskStateCAS(
    {
      id: payload.task.taskId,
      kind: "aiTask",
      status: payload.task.status,
      expiresAt: payload.task.expiresAt,
      payload: payload as unknown as Record<string, unknown>,
    },
    expectedUpdatedAt,
  );
}

export function isTaskExpired(payload: InterviewTaskPayload, at: string = now()): boolean {
  return payload.task.expiresAt !== null && payload.task.expiresAt <= at;
}

// ---------------------------------------------------------------------------
// AI 可用性（掩码列表；Key 只在请求时由 contract client 取出）
// ---------------------------------------------------------------------------

export interface InterviewAiAvailability {
  configId: string;
  invocation: ProviderInvocation;
}

export async function resolveInterviewAiAvailability(): Promise<InterviewAiAvailability | null> {
  const providers = await getSecretsGateway().listMasked();
  const chosen = providers.find((p) => p.isDefault && p.hasApiKey) ?? providers.find((p) => p.hasApiKey);
  if (!chosen) return null;
  return {
    configId: chosen.id,
    invocation: {
      providerId: chosen.providerId,
      model: chosen.model,
      ...(chosen.baseUrl ? { baseUrl: chosen.baseUrl } : {}),
    } as ProviderInvocation,
  };
}

/** 创建中止控制器（取消按钮）。 */
export function createInterviewAbort(): { signal: AbortSignal; cancel: () => void } {
  const controller = new AbortController();
  return { signal: controller.signal, cancel: () => controller.abort() };
}

// ---------------------------------------------------------------------------
// 请求装配共享件
// ---------------------------------------------------------------------------

/** 四个面试 API 共用的 JD 输入形状。 */
export function jdRequestInput(jd: JD) {
  return {
    id: jd.meta.id,
    title: jd.title,
    company: jd.company,
    rawText: jd.rawText,
    responsibilities: jd.responsibilities,
    requirements: jd.requirements,
    preferredQualifications: jd.preferredQualifications,
    hardSkills: jd.hardSkills,
    softSkills: jd.softSkills,
    education: jd.education,
    experienceYears: jd.experienceYears,
    languageRequirements: jd.languageRequirements,
    keywords: jd.keywords,
  };
}

/**
 * 简历事实摘要（API-09 resumeSummary / API-11/12 resumeFacts）。只搬运简历
 * 既有字段，绝不补写不存在的事实。
 */
export function buildResumeFacts(resume: Resume): string {
  const parts: string[] = [];
  const { basics } = resume.content;
  parts.push(`姓名：${basics.fullName}`);
  if (basics.headline) parts.push(`定位：${basics.headline}`);
  if (basics.summary) parts.push(`概述：${basics.summary}`);
  if (resume.targetRoles.length > 0) parts.push(`目标岗位：${resume.targetRoles.join("、")}`);
  for (const item of resume.content.work.slice(0, 5)) {
    parts.push(
      `工作经历：${item.title}${item.subtitle ? `（${item.subtitle}）` : ""}${
        item.bullets.length > 0 ? ` — ${item.bullets.slice(0, 3).join("；")}` : ""
      }`,
    );
  }
  for (const item of resume.content.projects.slice(0, 3)) {
    parts.push(
      `项目：${item.title}${item.bullets.length > 0 ? ` — ${item.bullets.slice(0, 3).join("；")}` : ""}`,
    );
  }
  if (resume.content.skills.length > 0) {
    parts.push(`技能：${resume.content.skills.map((s) => s.title).join("、")}`);
  }
  for (const item of resume.content.education.slice(0, 3)) {
    parts.push(`教育：${item.title}${item.subtitle ? `（${item.subtitle}）` : ""}`);
  }
  return parts.join("\n").slice(0, 4000);
}

// ---------------------------------------------------------------------------
// API-09：题库生成
// ---------------------------------------------------------------------------

export interface RunQuestionGenerationOptions {
  client: ContractClient;
  gateway: BusinessGateway;
  provider: ProviderInvocation;
  jd: JD;
  resumeSummary: string | null;
  params: QuestionGenParams;
  signal: AbortSignal;
  onUpdate: (row: TaskStateRow, progress: InterviewRunProgress) => void;
}

export interface QuestionRunOutcome {
  row: TaskStateRow;
  progress: InterviewRunProgress;
  /** 校验通过（completed）或中断时保留的候选；null 表示没有任何候选。 */
  candidates: QuestionCandidate[] | null;
  /** true = 流未完整结束（部分失败/取消），候选只是已收到的前缀。 */
  incomplete: boolean;
}

/**
 * 跑一次 API-09 题库生成流。每次运行创建新的 aiTask 行（重试 = 新一轮，
 * 旧行保留为历史）。completed 校验通过后进 reviewable，候选落入 payload
 * draft 等待用户勾选入库；任何中断都保留已收到候选并如实标记不完整。
 */
export async function runQuestionGeneration(
  options: RunQuestionGenerationOptions,
): Promise<QuestionRunOutcome> {
  const { client, gateway, provider, jd, resumeSummary, params, signal, onUpdate } = options;
  // F14 离线前置：不建任务行、不发请求，调用方 toast 如实提示。
  if (!isNetworkFeatureAllowed()) throw offlineSetupError();
  let payload: InterviewTaskPayload = {
    task: createAiTaskState(now(), {
      capability: "API-09",
      expiresAt: new Date(Date.now() + INTERVIEW_TASK_TTL_MS).toISOString(),
    }),
    jdId: jd.meta.id,
    draft: null,
  };
  let row: TaskStateRow;
  let progress: InterviewRunProgress = { phase: "streaming", eventCount: 0, stage: null, error: null };
  let latestResult: QuestionGenerateResult | null = null;
  let persistChain: Promise<void> = Promise.resolve();

  try {
    row = await persistInterviewTask(gateway, payload, null);
  } catch (error) {
    const failed: InterviewRunProgress = { ...progress, phase: "error", error: localPersistFailure(error) };
    throw new InterviewRunSetupError(failed);
  }

  const persistNow = (): void => {
    persistChain = persistChain.then(async () => {
      row = await persistInterviewTask(gateway, payload, row.updatedAt);
      onUpdate(row, progress);
    });
  };

  const queueTransition = (to: "queued" | "running", patch: Partial<InterviewTaskDraft> = {}): void => {
    payload = {
      ...payload,
      task: transitionAiTask(payload.task, to, { now: now() }),
      draft: payload.draft ? { ...payload.draft, ...patch } : payload.draft,
    };
  };

  try {
    queueTransition("queued");
    persistNow();
    queueTransition("running");
    persistNow();
    onUpdate(row, progress);

    const noteEvent = (event: { sequence?: number; progress?: { stage?: string } | null }): void => {
      const sequence = event.sequence;
      if (typeof sequence === "number" && sequence > payload.task.lastSequence) {
        payload = { ...payload, task: { ...payload.task, lastSequence: sequence } };
      }
      progress = { ...progress, eventCount: progress.eventCount + 1 };
      const stage = event.progress?.stage;
      if (typeof stage === "string") progress = { ...progress, stage };
      onUpdate(row, progress);
    };

    const result = await client.generateQuestions(
      {
        provider,
        outputLanguage: params.outputLanguage,
        promptVersion: INTERVIEW_PROMPT_VERSION,
        input: {
          jd: jdRequestInput(jd),
          resumeSummary,
          count: params.count,
          categories: params.categories as GenerateQuestionsRequest["input"]["categories"],
          difficulty: params.difficulty,
        },
      },
      {
        signal,
        callbacks: {
          onStarted: (event) => noteEvent(event),
          onProgress: (_p, event) => noteEvent(event),
          onPartial: (partial, event) => {
            noteEvent(event);
            progress = { ...progress, phase: "partial" };
            if (payload.task.status === "running") {
              payload = { ...payload, task: transitionAiTask(payload.task, "partial", { now: now() }) };
            }
            // partial = 前缀快照：入库 draft 供刷新恢复，但标记不完整。
            payload = {
              ...payload,
              draft: {
                ...payload.draft,
                questions: {
                  candidates: [...(partial?.candidates ?? [])],
                  incomplete: true,
                  params,
                },
              },
            };
            persistNow();
            onUpdate(row, progress);
          },
          onCompleted: (data, event) => {
            noteEvent(event);
            latestResult = data;
          },
        },
      },
    );
    await persistChain;
    const finalResult = result ?? latestResult;
    if (finalResult === null) {
      payload = { ...payload, task: transitionAiTask(payload.task, "failed", { now: now() }) };
      progress = {
        phase: "error",
        eventCount: progress.eventCount,
        stage: null,
        error: { code: "STREAM_INCOMPLETE", message: "流在未返回最终结果的情况下结束", retryable: true },
      };
      row = await persistInterviewTask(gateway, payload, row.updatedAt);
      onUpdate(row, progress);
      const draftCandidates = payload.draft?.questions?.candidates ?? null;
      return { row, progress, candidates: draftCandidates, incomplete: true };
    }
    payload = {
      ...payload,
      task: transitionAiTask(payload.task, "validating", { now: now() }),
      draft: {
        ...payload.draft,
        questions: { candidates: [...finalResult.candidates], incomplete: false, params },
      },
    };
    payload = { ...payload, task: transitionAiTask(payload.task, "reviewable", { now: now() }) };
    progress = { phase: "reviewable", eventCount: progress.eventCount, stage: null, error: null };
    row = await persistInterviewTask(gateway, payload, row.updatedAt);
    onUpdate(row, progress);
    return { row, progress, candidates: [...finalResult.candidates], incomplete: false };
  } catch (error) {
    await persistChain.catch(() => undefined);
    if (signal.aborted || (error instanceof DOMException && error.name === "AbortError")) {
      if (payload.task.status !== "cancelled") {
        payload = { ...payload, task: transitionAiTask(payload.task, "cancelled", { now: now() }) };
      }
      progress = { ...progress, phase: "cancelled", stage: null, error: null };
    } else {
      const runError = toRunError(error);
      payload = {
        ...payload,
        task: transitionAiTask(payload.task, "failed", {
          now: now(),
          error: { code: runError.code, message: runError.message, retryable: runError.retryable, details: [] },
        }),
      };
      progress = { ...progress, phase: "error", stage: null, error: runError };
    }
    try {
      row = await persistInterviewTask(gateway, payload, row.updatedAt);
    } catch (persistError) {
      progress = { ...progress, phase: "error", error: localPersistFailure(persistError) };
    }
    onUpdate(row, progress);
    const draftCandidates = payload.draft?.questions?.candidates ?? null;
    return { row, progress, candidates: draftCandidates, incomplete: draftCandidates !== null };
  }
}

/** 内部：任务行创建失败时携带 progress 抛出（调用方转成展示态）。 */
export class InterviewRunSetupError extends Error {
  constructor(readonly progress: InterviewRunProgress) {
    super(progress.error?.message ?? "任务初始化失败");
    this.name = "InterviewRunSetupError";
  }
}

export interface CommitQuestionsResult {
  row: TaskStateRow;
  createdIds: string[];
  /** 入库失败的候选（保留在审核区，如实展示）。 */
  failedCandidates: QuestionCandidate[];
}

/**
 * 用户勾选确认后批量入库（F11-AC：AI 候选必须显式确认才进题库）。
 * 接受 reviewable，以及 partial-failed 后停留在 failed 但保有草稿快照的
 * 任务（审核区文案承诺「可以只入库认可的部分」，必须兑现）。
 *
 * M4-C3：所有勾选实体 + 任务推进（草稿剔除已入库候选 + 状态流转）在同一
 * Dexie 事务提交，全有或全无 —— 任一候选校验失败或 CAS 冲突都不写入任何
 * 内容，候选完整保留在审核区，调用方如实提示。reviewable 全部成功 ->
 * 任务 committed；failed 任务打捞后保持 failed（终态不可逆）。
 */
export async function commitQuestionCandidates(
  gateway: BusinessGateway,
  row: TaskStateRow,
  selectedCandidateIds: readonly string[],
): Promise<CommitQuestionsResult> {
  const payload = taskPayloadFromRow(row);
  const draft = payload.draft?.questions;
  const salvageable = payload.task.status === "reviewable" || payload.task.status === "failed";
  if (!salvageable || !draft || draft.candidates.length === 0) {
    throw new Error("只有 reviewable 状态或部分失败但保留候选的题库生成任务可以入库");
  }
  const selected = draft.candidates.filter((c) => selectedCandidateIds.includes(c.candidateId));
  if (selected.length === 0) {
    return { row, createdIds: [], failedCandidates: [] };
  }
  const entities = selected.map((candidate) =>
    questionCandidateToQuestion(candidate, { jdId: payload.jdId }, now()),
  );
  const remaining = draft.candidates.filter((c) => !selectedCandidateIds.includes(c.candidateId));
  const nextPayload = {
    ...payload,
    // reviewable 全量入库 → 状态机流转 committed；failed 打捞保持 failed（终态不可逆）。
    task:
      payload.task.status === "reviewable"
        ? transitionAiTask(payload.task, "committed", { now: now() })
        : payload.task,
    draft: {
      ...payload.draft,
      questions: { ...draft, candidates: remaining },
    },
  };
  const result = await gateway.createEntitiesAndCommitTask(
    "questions",
    entities,
    { id: row.id, kind: row.kind, payload: nextPayload, expiresAt: row.expiresAt },
    row.updatedAt,
    payload.task.status === "reviewable" ? "committed" : payload.task.status,
  );
  if (result.status === "exists") {
    throw new Error("候选题目与题库已有条目冲突（疑似重复入库），本次未写入任何内容");
  }
  const nextRow = (await gateway.getTaskState(row.id)) ?? row;
  return { row: nextRow, createdIds: selected.map((c) => c.candidateId), failedCandidates: [] };
}

// ---------------------------------------------------------------------------
// API-10：自我介绍生成
// ---------------------------------------------------------------------------

export interface RunSelfIntroOptions {
  client: ContractClient;
  gateway: BusinessGateway;
  provider: ProviderInvocation;
  resume: Resume;
  jd: JD | null;
  params: SelfIntroParams;
  signal: AbortSignal;
  onUpdate: (row: TaskStateRow, progress: InterviewRunProgress) => void;
}

export interface SelfIntroRunOutcome {
  row: TaskStateRow;
  progress: InterviewRunProgress;
  result: SelfIntroGenerateResult | null;
  /** 中断时已收到的草稿前缀（仅展示，未校验）。 */
  partialDraft: string | null;
  incomplete: boolean;
}

/** 跑一次 API-10 自我介绍生成流（生命周期同 API-09）。 */
export async function runSelfIntroGeneration(
  options: RunSelfIntroOptions,
): Promise<SelfIntroRunOutcome> {
  const { client, gateway, provider, resume, jd, params, signal, onUpdate } = options;
  // F14 离线前置：不建任务行、不发请求，调用方 toast 如实提示。
  if (!isNetworkFeatureAllowed()) throw offlineSetupError();
  let payload: InterviewTaskPayload = {
    task: createAiTaskState(now(), {
      capability: "API-10",
      expiresAt: new Date(Date.now() + INTERVIEW_TASK_TTL_MS).toISOString(),
    }),
    jdId: jd?.meta.id ?? null,
    draft: null,
  };
  let row: TaskStateRow;
  let progress: InterviewRunProgress = { phase: "streaming", eventCount: 0, stage: null, error: null };
  let latestResult: SelfIntroGenerateResult | null = null;
  let partialDraft: string | null = null;
  let persistChain: Promise<void> = Promise.resolve();

  try {
    row = await persistInterviewTask(gateway, payload, null);
  } catch (error) {
    const failed: InterviewRunProgress = { ...progress, phase: "error", error: localPersistFailure(error) };
    throw new InterviewRunSetupError(failed);
  }

  const persistNow = (): void => {
    persistChain = persistChain.then(async () => {
      row = await persistInterviewTask(gateway, payload, row.updatedAt);
      onUpdate(row, progress);
    });
  };

  try {
    payload = { ...payload, task: transitionAiTask(payload.task, "queued", { now: now() }) };
    persistNow();
    payload = { ...payload, task: transitionAiTask(payload.task, "running", { now: now() }) };
    persistNow();
    onUpdate(row, progress);

    const noteEvent = (event: { sequence?: number; progress?: { stage?: string } | null }): void => {
      const sequence = event.sequence;
      if (typeof sequence === "number" && sequence > payload.task.lastSequence) {
        payload = { ...payload, task: { ...payload.task, lastSequence: sequence } };
      }
      progress = { ...progress, eventCount: progress.eventCount + 1 };
      const stage = event.progress?.stage;
      if (typeof stage === "string") progress = { ...progress, stage };
      onUpdate(row, progress);
    };

    const result = await client.generateSelfIntro(
      {
        provider,
        outputLanguage: params.language,
        promptVersion: INTERVIEW_PROMPT_VERSION,
        input: {
          resume: { id: resume.meta.id, content: resume.content },
          jd: jd ? jdRequestInput(jd) : null,
          targetDurationSec: params.targetDurationSec,
          tone: params.tone,
          focus: params.focus as GenerateSelfIntroRequest["input"]["focus"],
        },
      },
      {
        signal,
        callbacks: {
          onStarted: (event) => noteEvent(event),
          onProgress: (_p, event) => noteEvent(event),
          onPartial: (partial, event) => {
            noteEvent(event);
            progress = { ...progress, phase: "partial" };
            partialDraft = partial?.draft ?? partialDraft;
            if (payload.task.status === "running") {
              payload = { ...payload, task: transitionAiTask(payload.task, "partial", { now: now() }) };
            }
            persistNow();
            onUpdate(row, progress);
          },
          onCompleted: (data, event) => {
            noteEvent(event);
            latestResult = data;
          },
        },
      },
    );
    await persistChain;
    const finalResult = result ?? latestResult;
    if (finalResult === null) {
      payload = { ...payload, task: transitionAiTask(payload.task, "failed", { now: now() }) };
      progress = {
        phase: "error",
        eventCount: progress.eventCount,
        stage: null,
        error: { code: "STREAM_INCOMPLETE", message: "流在未返回最终结果的情况下结束", retryable: true },
      };
      row = await persistInterviewTask(gateway, payload, row.updatedAt);
      onUpdate(row, progress);
      return { row, progress, result: null, partialDraft, incomplete: true };
    }
    payload = {
      ...payload,
      task: transitionAiTask(payload.task, "validating", { now: now() }),
      draft: { ...payload.draft, selfIntro: { result: finalResult, params } },
    };
    payload = { ...payload, task: transitionAiTask(payload.task, "reviewable", { now: now() }) };
    progress = { phase: "reviewable", eventCount: progress.eventCount, stage: null, error: null };
    row = await persistInterviewTask(gateway, payload, row.updatedAt);
    onUpdate(row, progress);
    return { row, progress, result: finalResult, partialDraft, incomplete: false };
  } catch (error) {
    await persistChain.catch(() => undefined);
    if (signal.aborted || (error instanceof DOMException && error.name === "AbortError")) {
      if (payload.task.status !== "cancelled") {
        payload = { ...payload, task: transitionAiTask(payload.task, "cancelled", { now: now() }) };
      }
      progress = { ...progress, phase: "cancelled", stage: null, error: null };
    } else {
      const runError = toRunError(error);
      payload = {
        ...payload,
        task: transitionAiTask(payload.task, "failed", {
          now: now(),
          error: { code: runError.code, message: runError.message, retryable: runError.retryable, details: [] },
        }),
      };
      progress = { ...progress, phase: "error", stage: null, error: runError };
    }
    try {
      row = await persistInterviewTask(gateway, payload, row.updatedAt);
    } catch (persistError) {
      progress = { ...progress, phase: "error", error: localPersistFailure(persistError) };
    }
    onUpdate(row, progress);
    return { row, progress, result: null, partialDraft, incomplete: partialDraft !== null };
  }
}

/**
 * 保存为草稿：buildSelfIntroDraft 纯计算 + createEntityAndCommitTask 单事务
 * （草稿插入 + 任务 committed，CAS 于任务 updatedAt）。editedContent 是用户
 * 在候选区编辑后的文本 —— 保存的必须是编辑后内容。
 */
export async function commitSelfIntroDraft(
  gateway: BusinessGateway,
  row: TaskStateRow,
  editedContent: string,
): Promise<{ status: "created" | "exists"; entityId: string; row: TaskStateRow | null }> {
  const payload = taskPayloadFromRow(row);
  const draft = payload.draft?.selfIntro;
  if (payload.task.status !== "reviewable" || !draft) {
    throw new Error("只有 reviewable 状态的自我介绍任务可以保存草稿");
  }
  const params: BuildSelfIntroDraftParams = {
    resumeId: draft.params.resumeId,
    jdId: draft.params.jdId,
    language: draft.params.language,
    targetDurationSec: draft.params.targetDurationSec,
    tone: draft.params.tone,
    focus: draft.params.focus,
  };
  const entity = buildSelfIntroDraft({ ...draft.result, draft: editedContent }, params, now());
  const committedPayload: InterviewTaskPayload = {
    ...payload,
    task: transitionAiTask(payload.task, "committed", { now: now() }),
  };
  const result = await gateway.createEntityAndCommitTask(
    "selfIntroDrafts",
    entity,
    {
      id: payload.task.taskId,
      kind: "aiTask",
      expiresAt: payload.task.expiresAt,
      payload: committedPayload as unknown as Record<string, unknown>,
    },
    row.updatedAt,
    "committed",
  );
  const nextRow = await gateway.getTaskState(payload.task.taskId);
  return { ...result, row: nextRow ?? null };
}

// ---------------------------------------------------------------------------
// 题库编辑共享件
// ---------------------------------------------------------------------------

const MASTERY_CYCLE = ["not-started", "learning", "mastered"] as const;

/** 掌握度三态循环的下一态（unknown 视为未开始）。 */
export function nextMastery(mastery: Question["mastery"]): (typeof MASTERY_CYCLE)[number] {
  const index = MASTERY_CYCLE.indexOf(mastery as (typeof MASTERY_CYCLE)[number]);
  return MASTERY_CYCLE[(index + 1) % MASTERY_CYCLE.length]!;
}

/** 证据引用展示助手：可定位返回 quote，否则调用方负责「⚠ 无法定位」。 */
export function evidenceQuote(ref: EvidenceRef): string | null {
  return typeof ref.quote === "string" && ref.quote.length > 0 ? ref.quote : null;
}
