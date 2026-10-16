/**
 * F11 模拟面试 client glue —— API-11 逐轮提问 / API-12 面试报告。
 * 与 interview-run.ts 同一纪律：每次 API 调用一条 kind "aiTask" 行，
 * AiTaskState 状态机全程镜像 + saveTaskStateCAS；会话实体在每次轮次
 * 落库后由调用方 gateway.update CAS 持久化（刷新恢复只靠 IndexedDB，
 * 无任何服务端会话）。错误绝不抛出边界之外。
 */
import type {
  AiTaskState,
  API12PartialData,
  InterviewNextTurnResult,
  InterviewReportResult,
  JD,
  MockInterviewSession,
  MockInterviewTurn,
  ProviderInvocation,
} from "@jdlens/contract-client/generated";
import { ContractError, type ContractClient } from "@jdlens/contract-client";
import {
  answerSessionTurn,
  appendSessionTurn,
  appendTurnFeedback,
  buildNextTurnInput,
  buildReportInput,
  createAiTaskState,
  isOpenTurn,
  interviewReportSupported,
  skipSessionTurn,
  transitionAiTask,
} from "@jdlens/domain";
import type { BusinessGateway, TaskStateRow } from "@jdlens/local-data";
import {
  INTERVIEW_PROMPT_VERSION,
  INTERVIEW_TASK_TTL_MS,
  jdRequestInput,
  persistInterviewTask,
  type InterviewRunError,
  type InterviewRunProgress,
  type InterviewTaskPayload,
} from "./interview-run";
import { jdOutputLanguage } from "../../jds/_lib/analysis";

function now(): string {
  return new Date().toISOString();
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
// 面试计划（本地纯计算；会话实体保持契约干净，不带 plan 字段。
// 构建是确定性的：刷新后由 interviewType + plannedQuestionCount 原样重建，
// 无需额外存储即可恢复到同一份计划。）
// ---------------------------------------------------------------------------

export function buildInterviewPlan(interviewType: string, plannedQuestionCount: number): string[] {
  const type = interviewType.trim() || "综合";
  const plan: string[] = ["开场与自我介绍"];
  const middle: string[] =
    type.includes("行为") || type.includes("HR")
      ? ["行为经历深挖", "团队协作与冲突", "动机与职业规划"]
      : type.includes("技术")
        ? ["技术基础", "项目技术选型与权衡", "系统设计或编码思路", "排障与质量保障"]
        : ["岗位匹配与项目经历", "行为与协作", "业务理解", "技术能力核实"];
  // 计划长度对齐题量：开场 + 中段 + 收尾 = plannedQuestionCount。
  const middleCount = Math.max(1, plannedQuestionCount - 2);
  for (let i = 0; i < middleCount; i += 1) {
    plan.push(middle[i % middle.length]!);
  }
  plan.push("收尾：反问与确认");
  return plan.slice(0, Math.max(1, plannedQuestionCount));
}

// ---------------------------------------------------------------------------
// API-11：逐轮提问
// ---------------------------------------------------------------------------

export interface NextTurnOptions {
  client: ContractClient;
  gateway: BusinessGateway;
  provider: ProviderInvocation;
  session: MockInterviewSession;
  interviewPlan: string[];
  /**
   * 当前轮作答：null = 跳过/请求澄清无文本；首轮开场传 "" 且
   * currentQuestion 传 "面试开始"。
   */
  currentAnswer: string | null;
  /**
   * 本轮意图：answer 消耗当前打开轮（写入作答）；skip 标记当前轮已跳过
   * （answeredAt 落戳、answer 保持 null）；clarify 不消耗当前轮，澄清文本
   * 仅随请求发送，当前问题保持打开。缺省按 currentAnswer 是否为 null 推断。
   */
  intent?: "answer" | "skip" | "clarify";
  /** 首轮开场覆盖（会话尚无轮次时 buildNextTurnInput 无 open turn）。 */
  opening?: boolean;
  jd: JD;
  resumeFacts: string;
  /**
   * M4-C4：输出语言 UI 选择优先；缺省用 jdOutputLanguage(jd.rawText)
   * 启发式（与 JD 分析/简历匹配的口径一致），不再硬编码 zh-CN。
   */
  outputLanguage?: "zh-CN" | "en-US";
  signal: AbortSignal;
  onUpdate?: (progress: InterviewRunProgress) => void;
}

export interface NextTurnOutcome {
  taskRow: TaskStateRow | null;
  progress: InterviewRunProgress;
  /** 应用结果后的新会话（纯计算；持久化由调用方 CAS）。 */
  session: MockInterviewSession | null;
  result: InterviewNextTurnResult | null;
  /** completed 事件携带的生成来源（写入会话 providerId/model/promptVersion）。 */
  provenance: { providerId: string; model: string; promptVersion: string } | null;
}

/** 当前打开中的轮次（未作答且未跳过）。 */
export function openTurnOf(session: MockInterviewSession): MockInterviewTurn | null {
  return [...session.turns].reverse().find(isOpenTurn) ?? null;
}

/**
 * 把 API-11 结果应用到会话（纯计算，返回新会话）：
 * - clarification：不推进题号 —— 澄清内容记到当前打开轮的 feedback，
 *   当前问题保持打开，等用户作答；
 * - followUp/nextQuestion：feedback 记到当前轮，随后追加新提问；
 * - finishSuggested：只记 feedback，不追加提问。
 * 跳过（answer null）的轮次保持未作答，如实保留为「已跳过」。
 */
export function applyNextTurnResult(
  session: MockInterviewSession,
  result: InterviewNextTurnResult,
  at: string,
): MockInterviewSession {
  let next = session;
  // feedback 落在「当前轮」：打开中的提问，否则是刚作答的最后一轮。
  const current = openTurnOf(session) ?? session.turns.at(-1) ?? null;
  if (result.action === "clarification") {
    const note = result.feedback || result.question;
    if (current && note) {
      next = appendTurnFeedback(next, current.turnId, note, at);
    }
    return next;
  }
  if (current && result.feedback) {
    next = appendTurnFeedback(next, current.turnId, result.feedback, at);
  }
  if (result.action !== "finishSuggested" && result.question) {
    next = appendSessionTurn(next, { question: result.question }, at);
  }
  return next;
}

/**
 * 请求下一轮提问。作答先落会话（answerSessionTurn），再携带最小历史
 * （buildNextTurnInput，recentTurns ≤ 6）调用 API-11。
 */
export async function requestNextTurn(options: NextTurnOptions): Promise<NextTurnOutcome> {
  const { client, gateway, provider, jd, resumeFacts, signal, onUpdate } = options;
  let working = options.session;
  const open = openTurnOf(working);
  const intent =
    options.intent ?? (options.currentAnswer === null ? "skip" : "answer");

  // 作答/跳过先落会话实体（纯计算；持久化由调用方在本函数返回前统一 CAS）。
  // 澄清不消耗当前轮；跳过用 answeredAt 落戳标记，answer 保持 null。
  let answeredQuestion: string | null = null;
  if (!options.opening && open) {
    if (intent === "answer" && options.currentAnswer !== null) {
      answeredQuestion = open.question;
      working = answerSessionTurn(working, open.turnId, options.currentAnswer, now());
    } else if (intent === "skip") {
      answeredQuestion = open.question;
      working = skipSessionTurn(working, open.turnId, now());
    }
  }

  const baseInput = buildNextTurnInput(working, options.interviewPlan, options.currentAnswer, {
    jdTitle: jd.title,
    jdCompany: jd.company,
  });
  if (!options.opening && !open) {
    // 无打开中的轮次却请求下一轮（如 finishSuggested 后继续作答）：
    // 诚实拒绝，绝不发空 currentQuestion 的非法请求。
    const progress: InterviewRunProgress = {
      phase: "error",
      eventCount: 0,
      stage: null,
      error: {
        code: "NO_OPEN_TURN",
        message: "当前没有待回答的问题，无法继续作答；可以结束并生成报告。",
        retryable: false,
      },
    };
    onUpdate?.(progress);
    return { taskRow: null, progress, session: working, result: null, provenance: null };
  }
  const requestInput = {
    sessionSummary: baseInput.sessionSummary,
    interviewPlan: baseInput.interviewPlan as [string, ...string[]],
    recentTurns: baseInput.recentTurns,
    // 契约必填 string(minLength 1)：刚作答/跳过的轮次回传其问题；
    // 首轮开场为 "面试开始"。
    currentQuestion:
      baseInput.currentQuestion ?? answeredQuestion ?? (options.opening ? "面试开始" : ""),
    currentAnswer: baseInput.currentAnswer ?? "",
    jd: jdRequestInput(jd),
    resumeFacts,
  };

  let payload: InterviewTaskPayload = {
    task: createAiTaskState(now(), {
      capability: "API-11",
      expiresAt: new Date(Date.now() + INTERVIEW_TASK_TTL_MS).toISOString(),
    }),
    jdId: jd.meta.id,
    draft: null,
  };
  let progress: InterviewRunProgress = { phase: "streaming", eventCount: 0, stage: null, error: null };
  let latestResult: InterviewNextTurnResult | null = null;
  let provenance: NextTurnOutcome["provenance"] = null;
  let row: TaskStateRow | null = null;

  try {
    row = await persistInterviewTask(gateway, payload, null);
  } catch (error) {
    progress = {
      phase: "error",
      eventCount: 0,
      stage: null,
      error: {
        code: "LOCAL_PERSIST",
        message: `AI 任务状态无法写入本地存储：${error instanceof Error ? error.message : "未知错误"}`,
        retryable: false,
      },
    };
    onUpdate?.(progress);
    return { taskRow: null, progress, session: working, result: null, provenance: null };
  }

  const noteEvent = (event: { sequence?: number; progress?: { stage?: string } | null }): void => {
    const sequence = event.sequence;
    if (typeof sequence === "number" && sequence > payload.task.lastSequence) {
      payload = { ...payload, task: { ...payload.task, lastSequence: sequence } };
    }
    progress = { ...progress, eventCount: progress.eventCount + 1 };
    const stage = event.progress?.stage;
    if (typeof stage === "string") progress = { ...progress, stage };
    onUpdate?.(progress);
  };

  try {
    payload = { ...payload, task: transitionAiTask(payload.task, "queued", { now: now() }) };
    row = await persistInterviewTask(gateway, payload, row.updatedAt);
    payload = { ...payload, task: transitionAiTask(payload.task, "running", { now: now() }) };
    row = await persistInterviewTask(gateway, payload, row.updatedAt);
    onUpdate?.(progress);

    const result = await client.nextInterviewTurn(
      {
        provider,
        outputLanguage: options.outputLanguage ?? jdOutputLanguage(jd.rawText),
        promptVersion: INTERVIEW_PROMPT_VERSION,
        input: requestInput,
      },
      {
        signal,
        callbacks: {
          onStarted: (event) => noteEvent(event),
          onProgress: (_p, event) => noteEvent(event),
          onPartial: (_partial, event) => {
            noteEvent(event);
            if (payload.task.status === "running") {
              payload = { ...payload, task: transitionAiTask(payload.task, "partial", { now: now() }) };
            }
          },
          onCompleted: (data, event) => {
            noteEvent(event);
            latestResult = data;
            const meta = event as { provider?: string; model?: string; promptVersion?: string };
            provenance = {
              providerId: meta.provider ?? provider.providerId,
              model: meta.model ?? provider.model,
              promptVersion: meta.promptVersion ?? INTERVIEW_PROMPT_VERSION,
            };
          },
        },
      },
    );
    const finalResult = result ?? latestResult;
    if (finalResult === null) {
      payload = { ...payload, task: transitionAiTask(payload.task, "failed", { now: now() }) };
      progress = {
        phase: "error",
        eventCount: progress.eventCount,
        stage: null,
        error: { code: "STREAM_INCOMPLETE", message: "流在未返回下一轮提问的情况下结束", retryable: true },
      };
      row = await persistInterviewTask(gateway, payload, row.updatedAt);
      onUpdate?.(progress);
      return { taskRow: row, progress, session: working, result: null, provenance };
    }
    const applied = applyNextTurnResult(working, finalResult, now());
    payload = { ...payload, task: transitionAiTask(payload.task, "validating", { now: now() }) };
    payload = { ...payload, task: transitionAiTask(payload.task, "reviewable", { now: now() }) };
    // 轮次应用的提交 = 调用方随后 CAS 会话；任务行标记 committed。
    payload = { ...payload, task: transitionAiTask(payload.task, "committed", { now: now() }) };
    progress = { phase: "reviewable", eventCount: progress.eventCount, stage: null, error: null };
    row = await persistInterviewTask(gateway, payload, row.updatedAt);
    onUpdate?.(progress);
    return { taskRow: row, progress, session: applied, result: finalResult, provenance };
  } catch (error) {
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
    } catch {
      /* 任务行写入失败不掩盖 AI 错误本身 */
    }
    onUpdate?.(progress);
    return { taskRow: row, progress, session: working, result: null, provenance: null };
  }
}

// ---------------------------------------------------------------------------
// API-12：面试报告
// ---------------------------------------------------------------------------

export interface RunReportOptions {
  client: ContractClient;
  gateway: BusinessGateway;
  provider: ProviderInvocation;
  session: MockInterviewSession;
  jd: JD;
  resumeFacts: string;
  /** M4-C4：输出语言 UI 选择优先；缺省 jdOutputLanguage(jd.rawText) 启发式。 */
  outputLanguage?: "zh-CN" | "en-US";
  signal: AbortSignal;
  onUpdate?: (progress: InterviewRunProgress) => void;
}

export interface ReportRunOutcome {
  taskRow: TaskStateRow | null;
  progress: InterviewRunProgress;
  report: InterviewReportResult | null;
  /** true = 部分报告（已作答轮次少于计划题量）。 */
  partial: boolean;
  provenance: { providerId: string; model: string; promptVersion: string } | null;
}

/** 部分报告判定：已作答轮次（answer 非 null）少于计划题量。 */
export function isPartialReport(session: MockInterviewSession): boolean {
  const answered = session.turns.filter((turn) => turn.answer !== null).length;
  return answered < session.plannedQuestionCount;
}

/**
 * 报告展示守卫（契约漂移防线）：hiringProbabilityIncluded 冻结为 const false；
 * 一旦服务端返回其他值，展示错误提示而不是渲染报告，绝不展示通过率预测。
 */
export function reportHasHiringProbabilityDrift(report: InterviewReportResult): boolean {
  return (report as { hiringProbabilityIncluded?: unknown }).hiringProbabilityIncluded !== false;
}

/** 跑一次 API-12 报告流；返回报告本体，会话落库由调用方 CAS。 */
export async function runInterviewReport(options: RunReportOptions): Promise<ReportRunOutcome> {
  const { client, gateway, provider, session, jd, resumeFacts, signal, onUpdate } = options;
  const partial = isPartialReport(session);
  const reportInput = buildReportInput(session, resumeFacts, partial);

  let payload: InterviewTaskPayload = {
    task: createAiTaskState(now(), {
      capability: "API-12",
      expiresAt: new Date(Date.now() + INTERVIEW_TASK_TTL_MS).toISOString(),
    }),
    jdId: jd.meta.id,
    draft: null,
  };
  let progress: InterviewRunProgress = { phase: "streaming", eventCount: 0, stage: null, error: null };
  let latestReport: InterviewReportResult | null = null;
  let provenance: ReportRunOutcome["provenance"] = null;
  let row: TaskStateRow | null = null;
  let persistChain: Promise<void> = Promise.resolve();

  try {
    row = await persistInterviewTask(gateway, payload, null);
  } catch (error) {
    progress = {
      phase: "error",
      eventCount: 0,
      stage: null,
      error: {
        code: "LOCAL_PERSIST",
        message: `AI 任务状态无法写入本地存储：${error instanceof Error ? error.message : "未知错误"}`,
        retryable: false,
      },
    };
    onUpdate?.(progress);
    return { taskRow: null, progress, report: null, partial, provenance: null };
  }

  const noteEvent = (event: { sequence?: number; progress?: { stage?: string } | null }): void => {
    const sequence = event.sequence;
    if (typeof sequence === "number" && sequence > payload.task.lastSequence) {
      payload = { ...payload, task: { ...payload.task, lastSequence: sequence } };
    }
    progress = { ...progress, eventCount: progress.eventCount + 1 };
    const stage = event.progress?.stage;
    if (typeof stage === "string") progress = { ...progress, stage };
    onUpdate?.(progress);
  };

  try {
    payload = { ...payload, task: transitionAiTask(payload.task, "queued", { now: now() }) };
    row = await persistInterviewTask(gateway, payload, row.updatedAt);
    payload = { ...payload, task: transitionAiTask(payload.task, "running", { now: now() }) };
    row = await persistInterviewTask(gateway, payload, row.updatedAt);
    onUpdate?.(progress);

    const result = await client.generateInterviewReport(
      {
        provider,
        outputLanguage: options.outputLanguage ?? jdOutputLanguage(jd.rawText),
        promptVersion: INTERVIEW_PROMPT_VERSION,
        input: {
          sessionId: reportInput.sessionId,
          partial: reportInput.partial,
          jd: jdRequestInput(jd),
          resumeFacts: reportInput.resumeFacts,
          turns: reportInput.turns as [MockInterviewTurn, ...MockInterviewTurn[]],
        },
      },
      {
        signal,
        callbacks: {
          onStarted: (event) => noteEvent(event),
          onProgress: (_p, event) => noteEvent(event),
          onPartial: (partialData, event) => {
            noteEvent(event);
            if (payload.task.status === "running") {
              payload = { ...payload, task: transitionAiTask(payload.task, "partial", { now: now() }) };
            }
            // API-12 partial 是已校验的前缀快照；每次替换旧快照，绝不写入会话最终报告。
            payload = {
              ...payload,
              draft: {
                ...payload.draft,
                reportPartial: {
                  sessionId: session.meta.id,
                  data: partialData as API12PartialData,
                  incomplete: true,
                },
              },
            };
            const snapshot = payload;
            persistChain = persistChain.then(async () => {
              row = await persistInterviewTask(gateway, snapshot, row!.updatedAt);
            });
          },
          onCompleted: (data, event) => {
            noteEvent(event);
            latestReport = data;
            const meta = event as { provider?: string; model?: string; promptVersion?: string };
            provenance = {
              providerId: meta.provider ?? provider.providerId,
              model: meta.model ?? provider.model,
              promptVersion: meta.promptVersion ?? INTERVIEW_PROMPT_VERSION,
            };
          },
        },
      },
    );
    await persistChain;
    const finalReport = result ?? latestReport;
    if (finalReport === null) {
      payload = { ...payload, task: transitionAiTask(payload.task, "failed", { now: now() }) };
      progress = {
        phase: "error",
        eventCount: progress.eventCount,
        stage: null,
        error: { code: "STREAM_INCOMPLETE", message: "流在未返回报告的情况下结束", retryable: true },
      };
      row = await persistInterviewTask(gateway, payload, row.updatedAt);
      onUpdate?.(progress);
      return { taskRow: row, progress, report: null, partial, provenance };
    }
    payload = { ...payload, task: transitionAiTask(payload.task, "validating", { now: now() }) };
    if (!interviewReportSupported(finalReport, reportInput)) {
      throw new ContractError({ code: "PARSE_AI_OUTPUT_INVALID", message: "AI 解析结果结构无效", retryable: true });
    }
    payload = { ...payload, task: transitionAiTask(payload.task, "reviewable", { now: now() }) };
    payload = { ...payload, task: transitionAiTask(payload.task, "committed", { now: now() }) };
    progress = { phase: "reviewable", eventCount: progress.eventCount, stage: null, error: null };
    row = await persistInterviewTask(gateway, payload, row.updatedAt);
    onUpdate?.(progress);
    return { taskRow: row, progress, report: finalReport, partial, provenance };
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
    } catch {
      /* 任务行写入失败不掩盖 AI 错误本身 */
    }
    onUpdate?.(progress);
    return { taskRow: row, progress, report: null, partial, provenance: null };
  }
}

/** 供恢复入口使用：从行里读 AiTaskState（不存在视为无效行）。 */
export function taskStateFromRow(row: TaskStateRow): AiTaskState | null {
  const payload = row.payload as { task?: AiTaskState };
  return payload.task ?? null;
}
