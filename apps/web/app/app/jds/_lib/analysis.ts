/**
 * API-06 JD-analysis client glue (F07, mirrors the API-02 assist pattern).
 *
 * The AI lifecycle is mirrored into an AiTaskState row (kind "aiTask") so
 * interrupted runs keep honest terminal statuses. Partial snapshots only live
 * in the task draft / in-memory state — they are NEVER written into the JD
 * entity; a completed result enters the diff review first, and only explicit
 * user adoption (applyJdAnalysis + CAS update) mutates the JD (F07-AC05).
 */
import type {
  API06StreamEvent,
  AiTaskState,
  JD,
  JdAnalysisFieldEvidence,
  JdAnalysisResult,
} from "@jdlens/contract-client/generated";
import { ContractError, type ContractClient } from "@jdlens/contract-client";
import type { ProviderInvocation } from "@jdlens/contract-client/generated";
import {
  buildConfirmedFields,
  createAiTaskState,
  transitionAiTask,
} from "@jdlens/domain";
import type { BusinessGateway } from "@jdlens/local-data";
import { isNetworkFeatureAllowed } from "../../_lib/network-status";

/** Stable code for local task-state persistence failures (WR-03 boundary). */
export const LOCAL_PERSIST_ERROR_CODE = "LOCAL_PERSIST";

export type JdAnalysisPhase =
  | "idle"
  | "streaming"
  | "partial"
  | "reviewable"
  | "error"
  | "cancelled";

export interface JdAnalysisState {
  phase: JdAnalysisPhase;
  /** Validated final result; null until the run completes successfully. */
  result: JdAnalysisResult | null;
  /** Latest partial field snapshot (draft only — never persisted to the JD). */
  partialFields: JdAnalysisFieldEvidence[];
  /** Stream stage of API06StreamProgress: extract | infer | validate. */
  stage: "extract" | "infer" | "validate" | null;
  progressNote: string | null;
  error: { code: string; message: string; retryable: boolean } | null;
}

export const idleJdAnalysisState: JdAnalysisState = {
  phase: "idle",
  result: null,
  partialFields: [],
  stage: null,
  progressNote: null,
  error: null,
};

export const ANALYSIS_STAGE_LABEL: Record<"extract" | "infer" | "validate", string> = {
  extract: "提取字段",
  infer: "推断补全",
  validate: "校验结果",
};

function now(): string {
  return new Date().toISOString();
}

function localPersistFailure(error: unknown): { code: string; message: string; retryable: boolean } {
  return {
    code: LOCAL_PERSIST_ERROR_CODE,
    message: `AI 任务状态无法写入本地存储：${error instanceof Error ? error.message : "未知错误"}。本次结果不会被保存到任务历史。`,
    retryable: false,
  };
}

async function persistTask(gateway: BusinessGateway, state: AiTaskState): Promise<void> {
  await gateway.saveTaskState({
    id: state.taskId,
    kind: "aiTask",
    status: state.status,
    expiresAt: state.expiresAt,
    payload: state as unknown as Record<string, unknown>,
  });
}

/** Rough output-language heuristic: CJK bodies analyze in zh-CN. */
export function jdOutputLanguage(rawText: string): "zh-CN" | "en-US" {
  return /[㐀-䶿一-鿿豈-﫿]/.test(rawText) ? "zh-CN" : "en-US";
}

export interface RunJdAnalysisOptions {
  client: ContractClient;
  gateway: BusinessGateway;
  provider: ProviderInvocation;
  jd: JD;
  /** Caller-owned abort signal (取消 button). */
  signal: AbortSignal;
  onUpdate: (state: JdAnalysisState) => void;
}

export interface JdAnalysisRunResult {
  taskId: string;
  state: JdAnalysisState;
}

/**
 * Runs one API-06 analysis stream to completion. The request carries the
 * current JD plus `confirmedFields` (source=user fields, so the model is told
 * what the user already fixed). Errors and cancellations are reported through
 * onUpdate, never thrown past the boundary; failures never masquerade as
 * success.
 */
export async function runJdAnalysis(options: RunJdAnalysisOptions): Promise<JdAnalysisRunResult> {
  const { client, gateway, onUpdate } = options;
  let task = createAiTaskState(now(), { capability: "API-06" });
  const taskId = task.taskId;

  // F14 离线前置：不建任务行、不发请求，如实进入 error 态。
  if (!isNetworkFeatureAllowed()) {
    const failed: JdAnalysisState = {
      ...idleJdAnalysisState,
      phase: "error",
      error: { code: "OFFLINE", message: "离线期间无法运行 AI 任务", retryable: true },
    };
    onUpdate(failed);
    return { taskId, state: failed };
  }

  const signal = options.signal;
  let latestResult: JdAnalysisResult | null = null;
  let eventCount = 0;
  let state: JdAnalysisState = { ...idleJdAnalysisState, phase: "streaming" };

  const failLocal = (error: unknown): JdAnalysisRunResult => {
    const failed: JdAnalysisState = {
      ...state,
      phase: "error",
      progressNote: null,
      error: localPersistFailure(error),
    };
    onUpdate(failed);
    return { taskId, state: failed };
  };

  try {
    await persistTask(gateway, task);
  } catch (error) {
    return failLocal(error);
  }
  onUpdate(state);

  task = transitionAiTask(task, "queued", { now: now() });
  try {
    await persistTask(gateway, task);
  } catch (error) {
    return failLocal(error);
  }
  task = transitionAiTask(task, "running", { now: now() });
  try {
    await persistTask(gateway, task);
  } catch (error) {
    return failLocal(error);
  }

  const finish = async (next: JdAnalysisState, status: "reviewable" | "failed" | "cancelled") => {
    if (status === "reviewable") {
      if (task.status !== "validating") {
        task = transitionAiTask(task, "validating", { now: now() });
      }
      task = transitionAiTask(task, "reviewable", { now: now() });
    } else {
      task = transitionAiTask(task, status, { now: now() });
    }
    try {
      await persistTask(gateway, task);
    } catch (error) {
      const failed: JdAnalysisState = {
        ...next,
        phase: "error",
        progressNote: null,
        error: localPersistFailure(error),
      };
      onUpdate(failed);
      return { taskId, state: failed };
    }
    onUpdate(next);
    return { taskId, state: next };
  };

  const noteEvent = (event: API06StreamEvent): void => {
    eventCount += 1;
    const sequence = (event as { sequence?: number }).sequence;
    if (typeof sequence === "number" && sequence > task.lastSequence) {
      task = { ...task, lastSequence: sequence };
    }
    state = { ...state, progressNote: `已收到第 ${eventCount} 个事件` };
    onUpdate(state);
  };

  const { jd } = options;
  try {
    // Result validation happens inside the contract client against the frozen
    // JdAnalysisResult schema; a structure error lands in catch below.
    const result = await client.analyzeJd(
      {
        provider: options.provider,
        outputLanguage: jdOutputLanguage(jd.rawText),
        promptVersion: "2.0.0-prompt.1",
        input: {
          jd: {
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
          },
          // F07-AC05: tell the model which fields the user already confirmed.
          confirmedFields: buildConfirmedFields(jd),
        },
      },
      {
        signal,
        callbacks: {
          onStarted: noteEvent,
          onProgress: (progress, event) => {
            noteEvent(event);
            const stage = (progress as { stage?: "extract" | "infer" | "validate" } | null)?.stage;
            state = { ...state, stage: stage ?? state.stage };
            onUpdate(state);
          },
          onPartial: (partial, event) => {
            noteEvent(event);
            // Partial snapshots stay in the task draft; the JD entity is
            // untouched until the user adopts reviewed fields.
            state = {
              ...state,
              phase: "partial",
              partialFields: [...(partial?.fields ?? [])],
            };
            onUpdate(state);
            if (task.status === "running") {
              task = transitionAiTask(task, "partial", { now: now() });
            }
          },
          onCompleted: (data) => {
            latestResult = data;
          },
        },
      },
    );
    const finalResult = result ?? latestResult;
    state = {
      phase: finalResult ? "reviewable" : "partial",
      result: finalResult,
      partialFields: state.partialFields,
      stage: state.stage,
      progressNote: null,
      error: null,
    };
    return await finish(state, "reviewable");
  } catch (error) {
    if (signal.aborted || (error instanceof DOMException && error.name === "AbortError")) {
      state = { ...state, phase: "cancelled", progressNote: null };
      return await finish(state, "cancelled");
    }
    const contractError =
      error instanceof ContractError
        ? { code: error.code, message: error.message, retryable: error.retryable }
        : {
            code: "NETWORK",
            message: error instanceof Error ? error.message : "网络请求失败",
            retryable: true,
          };
    state = { ...state, phase: "error", progressNote: null, error: contractError };
    return await finish(state, "failed");
  }
}

/** Marks the reviewable aiTask committed once the user adopts analysis fields. */
export async function commitJdAnalysisTask(
  gateway: BusinessGateway,
  taskId: string,
): Promise<void> {
  const row = await gateway.getTaskState(taskId);
  if (!row || row.kind !== "aiTask") return;
  const state = row.payload as unknown as AiTaskState;
  if (state.status !== "reviewable") return;
  const committed = transitionAiTask(state, "committed", { now: now() });
  await gateway.saveTaskState({
    ...row,
    status: committed.status,
    payload: committed as unknown as Record<string, unknown>,
  });
}

/** Creates the abort handle used by the 取消 button. */
export function createAnalysisAbort(): { signal: AbortSignal; cancel: () => void } {
  const controller = new AbortController();
  return { signal: controller.signal, cancel: () => controller.abort() };
}
