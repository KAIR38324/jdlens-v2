/**
 * API-02 field-assist client glue for the wizard (F02-AC05).
 *
 * All wire types come from the generated contract client; the AI lifecycle is
 * mirrored into an AiTaskState row (kind "aiTask") via the domain state
 * machine, so interrupted tasks keep honest terminal statuses. Candidates
 * returned here stay in the review area until the user explicitly accepts —
 * nothing in this module writes to drafts or resumes.
 */
import type {
  API02StreamEvent,
  AiTaskState,
  EvidenceRef,
  ResumeFieldAssistResult,
} from "@jdlens/contract-client/generated";
import { ContractError, type ContractClient } from "@jdlens/contract-client";
import type { ProviderInvocation } from "@jdlens/contract-client/generated";
import {
  createAiTaskState,
  transitionAiTask,
} from "@jdlens/domain";
import type { BusinessGateway } from "@jdlens/local-data";

/** Ergonomic view of a candidate (generated tuples are unwieldy at call sites). */
export interface AssistCandidate {
  candidateId: string;
  text: string;
  evidenceRefs: AssistEvidenceRef[];
  evidenceLevel: "E1" | "E2" | "E3" | "unknown";
  rationale: string;
  warnings: { code: string; message: string }[];
}

/**
 * Evidence reference view projected from the FROZEN generated EvidenceRef
 * (F-R3-B04): no hand-written entityType enum — the frozen union is the only
 * source of truth, so a fabricated entityType can never type-check at the
 * consumer boundary.
 */
export type AssistEvidenceRef = Pick<
  EvidenceRef,
  "entityType" | "entityId" | "itemId" | "fieldPath" | "quote" | "range"
>;

/**
 * One entry of the request's factual context (what evidence must resolve to).
 * `entityType` is consumer-side only: evidence must match it to resolve
 * (F-R3-B04), and it is stripped before the request hits the wire — the
 * frozen ResumeFieldAssistRequest allows only entityId/itemId/fieldPath/text.
 */
export interface FactualContextEntry {
  entityType: AssistEvidenceRef["entityType"];
  entityId: string;
  itemId: string | null;
  fieldPath: string;
  text: string;
}

export type AssistPhase =
  | "idle"
  | "streaming"
  | "partial"
  | "reviewable"
  | "error"
  | "cancelled";

export interface AssistState {
  phase: AssistPhase;
  candidates: AssistCandidate[];
  /**
   * Follow-up questions returned by API-02 (frozen `missingQuestions`).
   * Never dropped: they are the only lawful destination of E3 inferences
   * (PRD §12.2) and must stay visible/answerable to the user.
   */
  missingQuestions: string[];
  /** Progress note from stream events (e.g. stage labels). */
  progressNote: string | null;
  error: { code: string; message: string; retryable: boolean } | null;
}

export const idleAssistState: AssistState = {
  phase: "idle",
  candidates: [],
  missingQuestions: [],
  progressNote: null,
  error: null,
};

/**
 * Fact-safety boundary for candidates (PRD §12.2):
 * - "adoptable": E1/E2 with at least one evidence reference that VERIFIABLY
 *   resolves to this run's factual context — the only candidates that may be
 *   written into a draft, and only via explicit 采用 / 编辑后采用;
 * - "question": E3 inference — never writable; it must be turned into a
 *   follow-up question for the user;
 * - "blocked": unknown level, or E1/E2 without any resolvable evidence —
 *   fail-safe, no write action is offered at all.
 */
export type CandidateAdoptability = "adoptable" | "question" | "blocked";

/**
 * Verifiable evidence semantics (F-R2-B02, consumer-side — the frozen schema
 * is untouched). A reference is usable only when ALL of the following hold:
 *
 * 1. it resolves to an entry of THIS request's factual context: entityType,
 *    entityId, itemId (null-safe) and fieldPath must all match — a wrong
 *    entity type/entity/item/path is treated as absent evidence (F-R3-B04);
 * 2. it carries either a non-empty `quote` that hits the context text
 *    verbatim, or a unicode code-point `range` with end > start, in bounds,
 *    whose slice is non-empty.
 *
 * null/empty quotes, null/zero-length/out-of-bounds ranges and unresolvable
 * targets are all treated as "no evidence".
 */
export function evidenceRefResolves(
  ref: AssistEvidenceRef,
  factualContext: readonly FactualContextEntry[],
): boolean {
  const entry = factualContext.find(
    (candidate) =>
      candidate.entityType === ref.entityType &&
      candidate.entityId === ref.entityId &&
      (candidate.itemId ?? null) === (ref.itemId ?? null) &&
      candidate.fieldPath === ref.fieldPath,
  );
  if (!entry) return false;

  const quote = typeof ref.quote === "string" ? ref.quote : null;
  if (quote !== null && quote.length > 0) {
    return entry.text.includes(quote);
  }

  const range = ref.range;
  if (
    range &&
    range.unit === "unicodeCodePoint" &&
    Number.isInteger(range.start) &&
    Number.isInteger(range.end) &&
    range.end > range.start
  ) {
    const points = [...entry.text]; // iterate by unicode code point
    if (range.end > points.length) return false;
    return points.slice(range.start, range.end).length > 0;
  }

  return false;
}

export function candidateAdoptability(
  candidate: Pick<AssistCandidate, "evidenceLevel" | "evidenceRefs">,
  factualContext: readonly FactualContextEntry[],
): CandidateAdoptability {
  if (candidate.evidenceLevel === "E3") return "question";
  if (candidate.evidenceLevel === "E1" || candidate.evidenceLevel === "E2") {
    return candidate.evidenceRefs.some((ref) => evidenceRefResolves(ref, factualContext))
      ? "adoptable"
      : "blocked";
  }
  return "blocked";
}

function toCandidates(result: ResumeFieldAssistResult | null): AssistCandidate[] {
  if (!result) return [];
  return (result.candidates as readonly unknown[]).map((raw) => {
    const candidate = raw as AssistCandidate;
    return {
      candidateId: candidate.candidateId,
      text: candidate.text,
      // Preserve the FULL evidence refs (itemId + range included) — the
      // adoptability boundary needs them to verify resolvability (F-R2-B02).
      evidenceRefs: (candidate.evidenceRefs ?? []).map((ref) => ({
        entityType: ref.entityType,
        entityId: ref.entityId,
        itemId: ref.itemId ?? null,
        fieldPath: ref.fieldPath,
        quote: ref.quote ?? null,
        range: ref.range ?? null,
      })),
      evidenceLevel: candidate.evidenceLevel ?? "unknown",
      rationale: candidate.rationale ?? "",
      warnings: (candidate.warnings ?? []) as { code: string; message: string }[],
    };
  });
}

function now(): string {
  return new Date().toISOString();
}

/** Stable code for local task-state persistence failures (WR-03). */
export const LOCAL_PERSIST_ERROR_CODE = "LOCAL_PERSIST";

/**
 * Local persistence failure — deliberately distinct from provider/contract
 * errors: non-retryable against the AI provider, and the message tells the
 * user the failure is in LOCAL storage, not the network.
 */
function localPersistFailure(error: unknown): { code: string; message: string; retryable: boolean } {
  return {
    code: LOCAL_PERSIST_ERROR_CODE,
    message: `AI 任务状态无法写入本地存储：${error instanceof Error ? error.message : "未知错误"}。本次结果不会被保存到任务历史。`,
    retryable: false,
  };
}

async function persistTask(
  gateway: BusinessGateway,
  state: AiTaskState,
): Promise<void> {
  await gateway.saveTaskState({
    id: state.taskId,
    kind: "aiTask",
    status: state.status,
    expiresAt: state.expiresAt,
    payload: state as unknown as Record<string, unknown>,
  });
}

export interface RunAssistOptions {
  client: ContractClient;
  gateway: BusinessGateway;
  provider: ProviderInvocation;
  outputLanguage: "zh-CN" | "en-US";
  /** Field being assisted, e.g. "/basics/summary" or "/work/0/bullets". */
  fieldPath: string;
  currentValue: string;
  instruction: string;
  factualContext: FactualContextEntry[];
  /** Caller-owned abort signal (取消 button). */
  signal: AbortSignal;
  onUpdate: (state: AssistState) => void;
}

/**
 * Result of one assist run. `taskId` is the aiTask row THIS call created and
 * owns — callers must use it for commit-on-accept and must never infer
 * ownership from the globally latest aiTask row (concurrent panels / tabs).
 */
export interface AssistRunResult {
  taskId: string;
  state: AssistState;
}

/**
 * Runs one API-02 assist stream to completion, updating the caller through
 * onUpdate and mirroring the lifecycle into an aiTask row. Resolves to the
 * task id plus final AssistState; errors and cancellations are reported,
 * never thrown past the boundary (the panel must always settle into a
 * renderable state).
 */
export async function runFieldAssist(options: RunAssistOptions): Promise<AssistRunResult> {
  const { client, gateway, onUpdate } = options;
  let task = createAiTaskState(now(), { capability: "API-02" });
  const taskId = task.taskId;

  const signal = options.signal;
  let latestResult: ResumeFieldAssistResult | null = null;
  let eventCount = 0;
  let state: AssistState = { ...idleAssistState, phase: "streaming" };

  // WR-03 error boundary: EVERY lifecycle persist is guarded. A local
  // persistence failure lands the panel in a stable, visible error state
  // (LOCAL_PERSIST, non-retryable) and keeps the in-memory task at its last
  // LEGAL status — the failure is never masked as a provider error, and the
  // run never continues with an unmirrorable lifecycle (fail-closed).
  const failLocal = (error: unknown): AssistRunResult => {
    const failed: AssistState = {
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

  const finish = async (next: AssistState, status: "reviewable" | "failed" | "cancelled") => {
    // The frozen state machine requires running/partial -> validating ->
    // reviewable; candidates stay in the panel until the user accepts one
    // (commit happens via commitAssistTask with THIS run's taskId).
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
      // Terminal persist failed: the task keeps its last legal in-memory
      // status, the panel shows a local-storage error (not a provider error),
      // and the computed candidates stay attached to the returned state.
      const failed: AssistState = {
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

  const noteSequence = (event: API02StreamEvent): void => {
    eventCount += 1;
    const sequence = (event as { sequence?: number }).sequence;
    if (typeof sequence === "number" && sequence > task.lastSequence) {
      task = { ...task, lastSequence: sequence };
    }
    state = { ...state, progressNote: `已收到第 ${eventCount} 个事件` };
    onUpdate(state);
  };

  try {
    // Result validation happens inside the contract client against the
    // frozen ResumeFieldAssistResult schema.
    const result = await client.assistResumeFields(
      {
        provider: options.provider,
        outputLanguage: options.outputLanguage,
        input: {
          fieldPath: options.fieldPath,
          currentValue: options.currentValue,
          // entityType is a consumer-side matching key (F-R3-B04); the frozen
          // ResumeFieldAssistRequest is additionalProperties:false with only
          // entityId/itemId/fieldPath/text, so strip it before the wire.
          factualContext: options.factualContext.map(({ entityType: _drop, ...rest }) => rest),
          // Frozen schema requires instruction minLength 1 — a blank input in
          // the panel means "use your judgement", mapped to a neutral default.
          instruction: options.instruction.trim() || "基于给定事实生成候选，不要虚构经历或数据。",
        },
      },
      {
        signal,
        callbacks: {
          onStarted: noteSequence,
          onProgress: (_progress, event) => noteSequence(event),
          onPartial: (_partial, event) => {
            noteSequence(event);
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
    const candidates = toCandidates(finalResult);
    state = {
      phase: candidates.length > 0 ? "reviewable" : "partial",
      candidates,
      missingQuestions: [...(finalResult?.missingQuestions ?? [])],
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

/** Marks the reviewable aiTask committed once the user accepts a candidate. */
export async function commitAssistTask(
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

/** Creates the abort handle used by the panel's 取消 button. */
export function createAssistAbort(): { signal: AbortSignal; cancel: () => void } {
  const controller = new AbortController();
  return { signal: controller.signal, cancel: () => controller.abort() };
}
