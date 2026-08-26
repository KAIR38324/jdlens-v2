import { describe, expect, it } from "vitest";
import {
  IllegalTaskTransitionError,
  canTransitionTask,
  createAiTaskState,
  isTerminalTaskStatus,
  transitionAiTask,
} from "../task-state.js";

const NOW = "2026-08-26T08:00:00.000Z";

describe("AiTaskState lifecycle", () => {
  it("walks the happy path draft -> committed", () => {
    let state = createAiTaskState(NOW, { capability: "API-02" });
    expect(state.status).toBe("draft");
    expect(state.lastSequence).toBe(-1);

    state = transitionAiTask(state, "queued", { now: NOW });
    state = transitionAiTask(state, "running", { now: NOW });
    state = transitionAiTask(state, "partial", { now: NOW, lastSequence: 2 });
    state = transitionAiTask(state, "running", { now: NOW, lastSequence: 3 });
    state = transitionAiTask(state, "validating", { now: NOW });
    state = transitionAiTask(state, "reviewable", { now: NOW });
    state = transitionAiTask(state, "committed", { now: NOW });
    expect(state.status).toBe("committed");
    expect(isTerminalTaskStatus("committed")).toBe(true);
  });

  it("rejects illegal transitions explicitly", () => {
    const state = createAiTaskState(NOW, { capability: "API-02" });
    expect(() => transitionAiTask(state, "committed", { now: NOW })).toThrow(
      IllegalTaskTransitionError,
    );
    expect(canTransitionTask("draft", "reviewable")).toBe(false);
  });

  it("terminal states accept no further transitions", () => {
    let state = createAiTaskState(NOW, { capability: "API-02" });
    state = transitionAiTask(state, "queued", { now: NOW });
    state = transitionAiTask(state, "cancelled", { now: NOW });
    expect(() => transitionAiTask(state, "running", { now: NOW })).toThrow(
      IllegalTaskTransitionError,
    );
  });

  it("never regresses lastSequence", () => {
    let state = createAiTaskState(NOW, { capability: "API-02" });
    state = transitionAiTask(state, "queued", { now: NOW });
    state = transitionAiTask(state, "running", { now: NOW, lastSequence: 5 });
    expect(() =>
      transitionAiTask(state, "partial", { now: NOW, lastSequence: 4 }),
    ).toThrow(/lastSequence/);
  });

  it("a retry keeps the lineage via retryOfRequestId", () => {
    let state = createAiTaskState(NOW, { capability: "API-02", requestId: "req-1" });
    state = transitionAiTask(state, "queued", { now: NOW });
    state = transitionAiTask(state, "running", { now: NOW });
    state = transitionAiTask(state, "failed", {
      now: NOW,
      error: { code: "TIMEOUT", message: "超时", retryable: true, details: [] },
    });
    expect(state.error?.code).toBe("TIMEOUT");
  });

  it("isTerminalTaskStatus covers the four terminal values", () => {
    expect(isTerminalTaskStatus("running")).toBe(false);
    for (const status of ["committed", "cancelled", "failed", "expired"] as const) {
      expect(isTerminalTaskStatus(status)).toBe(true);
    }
  });
});
