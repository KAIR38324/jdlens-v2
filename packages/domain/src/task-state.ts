/**
 * AiTaskState lifecycle (TRD §7.2).
 *
 * draft -> queued -> running -> partial -> validating -> reviewable -> committed
 * with cancelled | failed | expired as side exits. Unknown transitions throw —
 * the frozen state machine is intentionally strict (M0 freeze report §5:
 * unknown states must fail explicitly, never silently coerce).
 */

import type { AiTaskState, ErrorObject, Warning } from "@jdlens/contract-client/generated";

export type AiTaskStatus = AiTaskState["status"];

const LEGAL_TRANSITIONS: Readonly<Record<AiTaskStatus, readonly AiTaskStatus[]>> = {
  draft: ["queued", "cancelled", "expired"],
  queued: ["running", "cancelled", "failed", "expired"],
  running: ["partial", "validating", "cancelled", "failed", "expired"],
  partial: ["running", "validating", "cancelled", "failed", "expired"],
  validating: ["reviewable", "failed", "cancelled", "expired"],
  reviewable: ["committed", "cancelled", "failed", "expired"],
  committed: [],
  cancelled: [],
  failed: [],
  expired: [],
};

const TERMINAL_STATUSES: readonly AiTaskStatus[] = ["committed", "cancelled", "failed", "expired"];

export function isTerminalTaskStatus(status: AiTaskStatus): boolean {
  return TERMINAL_STATUSES.includes(status);
}

export function canTransitionTask(from: AiTaskStatus, to: AiTaskStatus): boolean {
  return LEGAL_TRANSITIONS[from].includes(to);
}

export class IllegalTaskTransitionError extends Error {
  constructor(
    readonly from: AiTaskStatus,
    readonly to: AiTaskStatus,
  ) {
    super(`Illegal AiTaskState transition: ${from} -> ${to}`);
    this.name = "IllegalTaskTransitionError";
  }
}

export interface CreateAiTaskStateInput {
  capability: AiTaskState["capability"];
  requestId?: string;
  taskId?: string;
  expiresAt?: string | null;
}

/** Fresh task in `draft`; lastSequence starts at -1 (no event consumed yet). */
export function createAiTaskState(now: string, input: CreateAiTaskStateInput): AiTaskState {
  return {
    taskId: input.taskId ?? crypto.randomUUID(),
    requestId: input.requestId ?? crypto.randomUUID(),
    retryOfRequestId: null,
    capability: input.capability,
    status: "draft",
    expiresAt: input.expiresAt ?? null,
    updatedAt: now,
    lastSequence: -1,
    warnings: [],
    error: null,
  };
}

export interface TransitionPatch {
  now: string;
  /** Monotonic stream sequence observed so far (must not regress). */
  lastSequence?: number;
  warnings?: Warning[];
  error?: ErrorObject | null;
  /** A retry starts a new requestId linked by retryOfRequestId (TRD §7.2). */
  retryRequestId?: string;
}

/** Pure transition; throws IllegalTaskTransitionError on illegal moves. */
export function transitionAiTask(
  state: AiTaskState,
  to: AiTaskStatus,
  patch: TransitionPatch,
): AiTaskState {
  if (!canTransitionTask(state.status, to)) {
    throw new IllegalTaskTransitionError(state.status, to);
  }
  const lastSequence = patch.lastSequence ?? state.lastSequence;
  if (lastSequence < state.lastSequence) {
    throw new Error(`lastSequence must not regress (${state.lastSequence} -> ${lastSequence})`);
  }
  return {
    ...state,
    status: to,
    updatedAt: patch.now,
    lastSequence,
    warnings: patch.warnings ?? state.warnings,
    error: to === "failed" ? (patch.error ?? state.error) : patch.error === undefined ? state.error : patch.error,
    requestId: patch.retryRequestId ?? state.requestId,
    retryOfRequestId: patch.retryRequestId ? state.requestId : state.retryOfRequestId,
  };
}
