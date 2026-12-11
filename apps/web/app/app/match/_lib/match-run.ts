/**
 * F09 匹配工作区 client glue（API-07 报告 + API-08 改写建议）。
 *
 * 与 API-06（jds/_lib/analysis.ts）同一纪律：
 * - MatchTask 行（kind "matchTask"）按冻结契约持久化，status 镜像 stage；
 *   全部写入走 saveTaskStateCAS —— 并发标签页绝不互相静默覆盖（F-R2-B04）。
 * - SSE partial 只是草稿：落在 reportPartial/rewritePartial 并持久化以便
 *   刷新恢复，但绝不自动进入审核队列（proposals）。completed 经客户端
 *   Schema 校验通过才入队；取消/部分失败后，草稿只能由用户显式动作
 *   （promotePartialProposals）转入审核。
 * - 本地持久化失败是独立错误边界（LOCAL_PERSIST），如实展示，绝不伪装
 *   成 AI 成功。
 * - BYO Key：provider 只来自 secrets vault 的掩码列表 + 请求时取钥
 *   （runtime.resolveRequestApiKey），Key 不进入本层任何状态。
 */
import type {
  API07StreamEvent,
  API08StreamEvent,
  JD,
  MatchTask,
  ProviderInvocation,
  Resume,
  ResumeVariant,
  Warning,
} from "@jdlens/contract-client/generated";
import { ContractError, validateSchema, type ContractClient } from "@jdlens/contract-client";
import {
  buildResumeVariant,
  buildVariantContent,
  createMatchTask,
  immutableFieldPathsForContent,
  promotePartialProposals,
  recordMatchDecision,
  transitionMatchTask,
  type MatchDecisionValue,
  type SkippedProposalEntry,
} from "@jdlens/domain";
import type { BusinessGateway, TaskStateRow } from "@jdlens/local-data";
import { isNetworkFeatureAllowed } from "../../_lib/network-status";
import { getSecretsGateway } from "../../_lib/runtime";
import { jdOutputLanguage } from "../../jds/_lib/analysis";

/** Stable code for local task-state persistence failures (WR-03 boundary). */
export const LOCAL_PERSIST_ERROR_CODE = "LOCAL_PERSIST";

/** Prompt version stamped on every API-07/08 request from this surface. */
export const MATCH_PROMPT_VERSION = "2.0.0-prompt.1";

export interface MatchRunError {
  code: string;
  message: string;
  retryable: boolean;
}

export type MatchRunPhase =
  | "idle"
  | "streaming"
  | "partial"
  | "done"
  | "error"
  | "cancelled";

export interface MatchRunProgress {
  phase: MatchRunPhase;
  eventCount: number;
  error: MatchRunError | null;
}

export const idleMatchProgress: MatchRunProgress = {
  phase: "idle",
  eventCount: 0,
  error: null,
};

function now(): string {
  return new Date().toISOString();
}

function localPersistFailure(error: unknown): MatchRunError {
  return {
    code: LOCAL_PERSIST_ERROR_CODE,
    message: `匹配任务状态无法写入本地存储：${error instanceof Error ? error.message : "未知错误"}。本次进度不会被保存。`,
    retryable: false,
  };
}

function toRunError(error: unknown): MatchRunError {
  if (error instanceof ContractError) {
    return { code: error.code, message: error.message, retryable: error.retryable };
  }
  return {
    code: "NETWORK",
    message: error instanceof Error ? error.message : "网络请求失败",
    retryable: true,
  };
}

/** 离线前置检查（F14 三态网络）：离线/不可达时 AI 任务不发起请求。 */
export const OFFLINE_ERROR: MatchRunError = {
  code: "OFFLINE",
  message: "离线期间无法运行 AI 任务",
  retryable: true,
};

function offlineOutcome(
  row: TaskStateRow,
  onUpdate: MatchRunOptions["onUpdate"],
): MatchRunOutcome {
  const progress: MatchRunProgress = { phase: "error", eventCount: 0, error: OFFLINE_ERROR };
  onUpdate(row, progress);
  return { row, progress, completedMeta: null, missingScopes: null, warnings: null };
}

// ---------------------------------------------------------------------------
// 任务行读写（payload 严格为契约 MatchTask；status 镜像 stage）
// ---------------------------------------------------------------------------

/**
 * 任务行 payload 不符合契约 MatchTask（本地数据损坏/版本漂移）时抛出。
 * 显式失败，绝不静默强转后继续运行。
 */
export class MatchTaskPayloadError extends Error {
  constructor(
    readonly taskId: string,
    readonly issueCount: number,
  ) {
    super(`匹配任务数据损坏（${taskId}）：payload 有 ${issueCount} 处不符合契约 MatchTask`);
    this.name = "MatchTaskPayloadError";
  }
}

export function taskFromRow(row: TaskStateRow): MatchTask {
  const result = validateSchema("MatchTask", row.payload);
  if (!result.valid) {
    throw new MatchTaskPayloadError(row.id, result.errors.length);
  }
  return row.payload as unknown as MatchTask;
}

/** matchTask 行过期判定（与 interview 的 isTaskExpired 同口径：expiresAt <= at）。 */
export function isMatchTaskRowExpired(row: TaskStateRow, at: string = now()): boolean {
  return row.expiresAt !== null && row.expiresAt <= at;
}

/** CAS 持久化；返回盖章后的行（调用方必须改用返回值的 updatedAt）。 */
export async function persistMatchTask(
  gateway: BusinessGateway,
  task: MatchTask,
  expectedUpdatedAt: string | null,
): Promise<TaskStateRow> {
  return gateway.saveTaskStateCAS(
    {
      id: task.taskId,
      kind: "matchTask",
      status: task.stage,
      expiresAt: task.expiresAt,
      payload: task as unknown as Record<string, unknown>,
    },
    expectedUpdatedAt,
  );
}

/** 创建新匹配任务（report 阶段，输入 revision 固定于创建时刻）。 */
export async function createMatchTaskRow(
  gateway: BusinessGateway,
  resume: Resume,
  jd: JD,
): Promise<TaskStateRow> {
  const task = createMatchTask(now(), {
    resumeId: resume.meta.id,
    jdId: jd.meta.id,
    inputRevisions: { resumeRevision: resume.meta.revision, jdRevision: jd.meta.revision },
  });
  return persistMatchTask(gateway, task, null);
}

// ---------------------------------------------------------------------------
// AI 可用性（掩码列表；Key 只在请求时由 contract client 取出）
// ---------------------------------------------------------------------------

export interface MatchAiAvailability {
  configId: string;
  invocation: ProviderInvocation;
}

export async function resolveMatchAiAvailability(): Promise<MatchAiAvailability | null> {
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

// ---------------------------------------------------------------------------
// 请求装配
// ---------------------------------------------------------------------------

function jdInput(jd: JD) {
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

// ---------------------------------------------------------------------------
// API-07：匹配报告（stage 保持 "report"；report != null 表示报告已生成）
// ---------------------------------------------------------------------------

export interface MatchRunOptions {
  client: ContractClient;
  gateway: BusinessGateway;
  provider: ProviderInvocation;
  resume: Resume;
  jd: JD;
  signal: AbortSignal;
  onUpdate: (row: TaskStateRow, progress: MatchRunProgress) => void;
}

export interface MatchRunOutcome {
  row: TaskStateRow;
  progress: MatchRunProgress;
  /** completed 事件携带的 generationMeta 素材（提交变体时用）。 */
  completedMeta: { provider: ProviderInvocation; promptVersion: string } | null;
  /** API-08 completed 的缺失范围/告警（会话级展示；MatchTask 契约无此字段）。 */
  missingScopes: string[] | null;
  warnings: Warning[] | null;
}

async function finishRun(
  gateway: BusinessGateway,
  row: TaskStateRow,
  task: MatchTask,
  progress: MatchRunProgress,
  onUpdate: MatchRunOptions["onUpdate"],
  extras: Pick<MatchRunOutcome, "completedMeta" | "missingScopes" | "warnings">,
): Promise<MatchRunOutcome> {
  try {
    const nextRow = await persistMatchTask(gateway, task, row.updatedAt);
    onUpdate(nextRow, progress);
    return { row: nextRow, progress, ...extras };
  } catch (error) {
    const failed: MatchRunProgress = { ...progress, phase: "error", error: localPersistFailure(error) };
    onUpdate(row, failed);
    return { row, progress: failed, ...extras };
  }
}

/**
 * 跑一次 API-07 报告流。只允许从 report 阶段（report 尚为空）或
 * failed/cancelled 重试进入；幂等靠阶段机 + CAS 保证，绝不重放已完成结果。
 */
export async function runMatchReport(
  options: MatchRunOptions & { row: TaskStateRow },
): Promise<MatchRunOutcome> {
  const { client, gateway, provider, resume, jd, signal, onUpdate } = options;
  let row = options.row;
  let task = taskFromRow(row);

  // 离线前置：不发起任何请求、不改阶段，如实进入 error 态。
  if (!isNetworkFeatureAllowed()) {
    return offlineOutcome(row, onUpdate);
  }

  // 重试：failed/cancelled -> report（清掉旧报告与草稿，从头来）。
  if (task.stage === "failed" || task.stage === "cancelled") {
    task = transitionMatchTask(task, "report", now(), { report: null, reportPartial: null });
    try {
      row = await persistMatchTask(gateway, task, row.updatedAt);
    } catch (error) {
      const progress: MatchRunProgress = { phase: "error", eventCount: 0, error: localPersistFailure(error) };
      onUpdate(row, progress);
      return { row, progress, completedMeta: null, missingScopes: null, warnings: null };
    }
  }
  if (task.stage !== "report" || task.report !== null) {
    throw new Error(`runMatchReport 要求 report 阶段且无已完成报告，当前 stage=${task.stage}`);
  }

  let progress: MatchRunProgress = { phase: "streaming", eventCount: 0, error: null };
  let latestReport: MatchTask["report"] = null;
  let completedMeta: MatchRunOutcome["completedMeta"] = null;
  // 草稿落库串行化：partial 持久化与终态写入共用同一条 CAS 链，
  // 绝不并发写同一行（updatedAt 期望值只在链内推进）。
  let persistChain: Promise<void> = Promise.resolve();
  onUpdate(row, progress);

  const noteEvent = (_event: API07StreamEvent): void => {
    progress = { ...progress, eventCount: progress.eventCount + 1 };
    onUpdate(row, progress);
  };

  try {
    const result = await client.reportMatch(
      {
        provider,
        outputLanguage: jdOutputLanguage(jd.rawText),
        promptVersion: MATCH_PROMPT_VERSION,
        input: {
          resume: { id: resume.meta.id, content: resume.content },
          jd: jdInput(jd),
          strategy: { targetLanguage: jdOutputLanguage(jd.rawText) },
        },
      },
      {
        signal,
        callbacks: {
          onStarted: noteEvent,
          onProgress: (_p, event) => noteEvent(event),
          onPartial: (partial, event) => {
            noteEvent(event);
            progress = { ...progress, phase: "partial" };
            // partial = 前缀快照草稿：持久化到 reportPartial 供刷新恢复，
            // 但绝不是报告本体。
            task = { ...task, reportPartial: partial ?? null, updatedAt: now() };
            persistChain = persistChain.then(async () => {
              try {
                row = await persistMatchTask(gateway, task, row.updatedAt);
                onUpdate(row, progress);
              } catch {
                /* 草稿落库失败不阻断流；终态写入仍有独立边界 */
              }
            });
            onUpdate(row, progress);
          },
          onCompleted: (data, event) => {
            latestReport = data;
            // SSE completed 事件携带 providerId 字符串 + model（非 ProviderInvocation 对象）。
            const meta = event as { provider?: string; model?: string; promptVersion?: string };
            completedMeta = {
              provider: {
                ...provider,
                providerId: (meta.provider ?? provider.providerId) as ProviderInvocation["providerId"],
                model: meta.model ?? provider.model,
              },
              promptVersion: meta.promptVersion ?? MATCH_PROMPT_VERSION,
            };
          },
        },
      },
    );
    const finalReport = result ?? latestReport;
    await persistChain;
    task = { ...task, report: finalReport, updatedAt: now() };
    progress = { phase: "done", eventCount: progress.eventCount, error: null };
    return await finishRun(gateway, row, task, progress, onUpdate, {
      completedMeta,
      missingScopes: null,
      warnings: null,
    });
  } catch (error) {
    await persistChain;
    if (signal.aborted || (error instanceof DOMException && error.name === "AbortError")) {
      task = transitionMatchTask(task, "cancelled", now());
      progress = { phase: "cancelled", eventCount: progress.eventCount, error: null };
      return await finishRun(gateway, row, task, progress, onUpdate, {
        completedMeta: null,
        missingScopes: null,
        warnings: null,
      });
    }
    // 终态失败：保留已收到的草稿（reportPartial），stage -> failed。
    task = transitionMatchTask(task, "failed", now());
    progress = { phase: "error", eventCount: progress.eventCount, error: toRunError(error) };
    return await finishRun(gateway, row, task, progress, onUpdate, {
      completedMeta: null,
      missingScopes: null,
      warnings: null,
    });
  }
}

// ---------------------------------------------------------------------------
// API-08：定向改写建议（report -> rewrite -> review）
// ---------------------------------------------------------------------------

/**
 * 跑一次 API-08 改写建议流。进入条件：report 阶段且报告已生成，或
 * failed/cancelled 重试。completed 校验通过后 proposals 入审核队列并
 * 转 review；partial 只落 rewritePartial 草稿。
 */
export async function runMatchRewrite(
  options: MatchRunOptions & { row: TaskStateRow },
): Promise<MatchRunOutcome> {
  const { client, gateway, provider, resume, jd, signal, onUpdate } = options;
  let row = options.row;
  let task = taskFromRow(row);

  // 离线前置：不发起任何请求、不改阶段，如实进入 error 态。
  if (!isNetworkFeatureAllowed()) {
    return offlineOutcome(row, onUpdate);
  }

  if (task.stage === "report") {
    if (task.report === null) {
      throw new Error("runMatchRewrite 要求已生成的匹配报告");
    }
    task = transitionMatchTask(task, "rewrite", now());
  } else if (task.stage === "failed" || task.stage === "cancelled") {
    // 与 report 分支同口径：无已生成报告时直进 rewrite 是无效运行，显式拒绝。
    if (task.report === null) {
      throw new Error("runMatchRewrite 要求已生成的匹配报告");
    }
    // 重试：保留既有 proposals/decisions（去重靠 promote/completed 覆盖），
    // 清空旧草稿以承接新流。
    task = transitionMatchTask(task, "rewrite", now(), { rewritePartial: null });
  } else if (task.stage !== "rewrite") {
    throw new Error(`runMatchRewrite 不允许从 ${task.stage} 阶段进入`);
  }

  try {
    row = await persistMatchTask(gateway, task, row.updatedAt);
  } catch (error) {
    const progress: MatchRunProgress = { phase: "error", eventCount: 0, error: localPersistFailure(error) };
    onUpdate(row, progress);
    return { row, progress, completedMeta: null, missingScopes: null, warnings: null };
  }

  let progress: MatchRunProgress = { phase: "streaming", eventCount: 0, error: null };
  let latestResult: { proposals: MatchTask["proposals"]; missingScopes: string[]; warnings: Warning[] } | null = null;
  let completedMeta: MatchRunOutcome["completedMeta"] = null;
  // 草稿落库串行化（同 runMatchReport 的 CAS 链纪律）。
  let persistChain: Promise<void> = Promise.resolve();
  onUpdate(row, progress);

  const noteEvent = (_event: API08StreamEvent): void => {
    progress = { ...progress, eventCount: progress.eventCount + 1 };
    onUpdate(row, progress);
  };

  try {
    const result = await client.rewriteResume(
      {
        provider,
        outputLanguage: jdOutputLanguage(jd.rawText),
        promptVersion: MATCH_PROMPT_VERSION,
        input: {
          resume: { id: resume.meta.id, content: resume.content },
          jd: jdInput(jd),
          strategy: {
            targetLength: null,
            emphasis: [],
            // 契约必填：向 provider 声明默认事实保护；前端防线独立再校验。
            immutableFieldPaths: immutableFieldPathsForContent(resume.content),
          },
        },
      },
      {
        signal,
        callbacks: {
          onStarted: noteEvent,
          onProgress: (_p, event) => noteEvent(event),
          onPartial: (partial, event) => {
            noteEvent(event);
            progress = { ...progress, phase: "partial" };
            task = { ...task, rewritePartial: partial ?? null, updatedAt: now() };
            persistChain = persistChain.then(async () => {
              try {
                row = await persistMatchTask(gateway, task, row.updatedAt);
                onUpdate(row, progress);
              } catch {
                /* 草稿落库失败不阻断流；终态写入仍有独立边界 */
              }
            });
            onUpdate(row, progress);
          },
          onCompleted: (data, event) => {
            latestResult = {
              proposals: [...data.proposals],
              missingScopes: [...data.missingScopes],
              warnings: [...data.warnings],
            };
            const meta = event as { provider?: string; model?: string; promptVersion?: string };
            completedMeta = {
              provider: {
                ...provider,
                providerId: (meta.provider ?? provider.providerId) as ProviderInvocation["providerId"],
                model: meta.model ?? provider.model,
              },
              promptVersion: meta.promptVersion ?? MATCH_PROMPT_VERSION,
            };
          },
        },
      },
    );
    // partial 的 CAS 事务必须先完成并推进 row.updatedAt，再写审核/失败终态。
    // 否则快速 completed 会拿旧 stamp 与尚在排队的草稿写入竞争。
    await persistChain;
    if (signal.aborted) throw new DOMException("改写已取消", "AbortError");
    const finalResult =
      result !== undefined && result !== null
        ? { proposals: [...result.proposals], missingScopes: [...result.missingScopes], warnings: [...result.warnings] }
        : latestResult;
    if (finalResult === null) {
      // 无 completed 的静默结束 = 流不完整，按失败处理，绝不伪装成功。
      task = transitionMatchTask(task, "failed", now());
      progress = {
        phase: "error",
        eventCount: progress.eventCount,
        error: { code: "STREAM_INCOMPLETE", message: "流在未返回最终结果的情况下结束", retryable: true },
      };
      return await finishRun(gateway, row, task, progress, onUpdate, {
        completedMeta: null,
        missingScopes: null,
        warnings: null,
      });
    }
    // completed 校验通过 -> 入审核队列（rewrite -> review），草稿清空。
    task = transitionMatchTask(task, "review", now(), {
      proposals: finalResult.proposals,
      rewritePartial: null,
    });
    progress = { phase: "done", eventCount: progress.eventCount, error: null };
    return await finishRun(gateway, row, task, progress, onUpdate, {
      completedMeta,
      missingScopes: finalResult.missingScopes,
      warnings: finalResult.warnings,
    });
  } catch (error) {
    await persistChain;
    if (signal.aborted || (error instanceof DOMException && error.name === "AbortError")) {
      task = transitionMatchTask(task, "cancelled", now());
      progress = { phase: "cancelled", eventCount: progress.eventCount, error: null };
      return await finishRun(gateway, row, task, progress, onUpdate, {
        completedMeta: null,
        missingScopes: null,
        warnings: null,
      });
    }
    // 部分失败：rewritePartial 中已校验的草稿建议保留，stage -> failed。
    task = transitionMatchTask(task, "failed", now());
    progress = { phase: "error", eventCount: progress.eventCount, error: toRunError(error) };
    return await finishRun(gateway, row, task, progress, onUpdate, {
      completedMeta: null,
      missingScopes: null,
      warnings: null,
    });
  }
}

// ---------------------------------------------------------------------------
// 审核决定 / 草稿转入 / 重试 / 提交
// ---------------------------------------------------------------------------

/** 记录一条审核决定并 CAS 持久化（review 阶段）。 */
export async function applyMatchDecision(
  gateway: BusinessGateway,
  row: TaskStateRow,
  proposalId: string,
  decision: MatchDecisionValue,
  editedText?: string,
): Promise<TaskStateRow> {
  const task = taskFromRow(row);
  const next = recordMatchDecision(task, proposalId, { decision, editedText, now: now() });
  return persistMatchTask(gateway, next, row.updatedAt);
}

/** 取消/部分失败后：用户显式把保留的草稿建议转入审核队列。 */
export async function promoteDraftsToReview(
  gateway: BusinessGateway,
  row: TaskStateRow,
): Promise<TaskStateRow> {
  const task = taskFromRow(row);
  const next = promotePartialProposals(task, now());
  return persistMatchTask(gateway, next, row.updatedAt);
}

/**
 * 提交：buildVariantContent + buildResumeVariant 纯计算，然后
 * createEntityAndCommitTask 单事务落库（变体插入 + 任务 completed，
 * CAS 于任务 updatedAt）。冲突/校验失败整体回滚，绝不半提交。
 * 被事实防线拦截的已采纳提案（skippedIds/skipped，含逐条原因）随返回值
 * 如实透出，调用方必须如实展示，绝不伪装全部应用成功。
 */
export async function commitMatchVariant(options: {
  gateway: BusinessGateway;
  row: TaskStateRow;
  resume: Resume;
  jd: JD;
  provider: ProviderInvocation;
  promptVersion: string;
  strategySummary: string;
}): Promise<{
  status: "created" | "exists";
  entityId: string;
  variant: ResumeVariant;
  skippedIds: string[];
  skipped: SkippedProposalEntry[];
}> {
  const { gateway, row, resume, jd } = options;
  const task = taskFromRow(row);
  if (task.stage !== "review") {
    throw new Error(`只有 review 阶段可提交变体，当前 stage=${task.stage}`);
  }
  const { variant, skippedIds, skipped } = buildResumeVariant({
    now: now(),
    resume,
    jd,
    task,
    provider: options.provider,
    promptVersion: options.promptVersion,
    strategySummary: options.strategySummary,
  });
  const completedTask = transitionMatchTask(task, "completed", now());
  const result = await gateway.createEntityAndCommitTask(
    "resumeVariants",
    variant,
    {
      id: task.taskId,
      kind: "matchTask",
      expiresAt: task.expiresAt,
      payload: completedTask as unknown as Record<string, unknown>,
    },
    row.updatedAt,
    "completed",
    [
      { collection: "resumes", id: task.resumeId, revision: task.inputRevisions.resumeRevision },
      { collection: "jds", id: task.jdId, revision: task.inputRevisions.jdRevision },
    ],
  );
  return { ...result, variant, skippedIds, skipped };
}

/** 预览用：当前决定下的变体内容（纯计算，不落库）。 */
export function previewVariantContent(resume: Resume, row: TaskStateRow) {
  return buildVariantContent(resume.content, taskFromRow(row));
}

/** 创建中止控制器（取消按钮）。 */
export function createMatchAbort(): { signal: AbortSignal; cancel: () => void } {
  const controller = new AbortController();
  return { signal: controller.signal, cancel: () => controller.abort() };
}
