/**
 * Regression tests for integration review B-02 (fact-safety boundary) and
 * B-03 (AI task ownership). These fail against the pre-rework
 * implementation: E3/unknown candidates exposed write actions,
 * missingQuestions was dropped, and commit used the globally latest aiTask.
 */
import { describe, expect, it } from "vitest";
import type {
  AiTaskState,
  ProviderInvocation,
  ResumeFieldAssistResult,
} from "@jdlens/contract-client/generated";
import type { ContractClient } from "@jdlens/contract-client";
import type { TaskStateRow } from "@jdlens/local-data";
import {
  candidateAdoptability,
  commitAssistTask,
  runFieldAssist,
  type AssistCandidate,
  type AssistState,
} from "../app/resumes/new/_lib/assist";

function makeGateway() {
  const rows = new Map<string, TaskStateRow>();
  return {
    rows,
    gateway: {
      saveTaskState: async (row: TaskStateRow) => {
        rows.set(row.id, { ...row, updatedAt: new Date().toISOString() });
        return row;
      },
      getTaskState: async (id: string) => rows.get(id),
      listTaskStates: async (kind?: string) =>
        [...rows.values()].filter((row) => !kind || row.kind === kind),
    },
  };
}

function candidate(overrides: Partial<AssistCandidate>): AssistCandidate {
  return {
    candidateId: overrides.candidateId ?? "00000000-0000-4000-8000-000000000001",
    text: overrides.text ?? "候选文本。",
    evidenceRefs: overrides.evidenceRefs ?? [],
    evidenceLevel: overrides.evidenceLevel ?? "unknown",
    rationale: overrides.rationale ?? "理由。",
    warnings: overrides.warnings ?? [],
  };
}

const EVIDENCE = [{ entityType: "resume", entityId: "r1", fieldPath: "/work/0", quote: "原文" }];

describe("B-02 事实安全边界：candidateAdoptability", () => {
  it("E1/E2 且有证据引用 → 可采用", () => {
    expect(candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: EVIDENCE }))).toBe("adoptable");
    expect(candidateAdoptability(candidate({ evidenceLevel: "E2", evidenceRefs: EVIDENCE }))).toBe("adoptable");
  });

  it("E3 → 只能转为追问，不可采用", () => {
    expect(candidateAdoptability(candidate({ evidenceLevel: "E3", evidenceRefs: EVIDENCE }))).toBe("question");
    expect(candidateAdoptability(candidate({ evidenceLevel: "E3" }))).toBe("question");
  });

  it("unknown → fail-safe 禁止写入", () => {
    expect(candidateAdoptability(candidate({ evidenceLevel: "unknown", evidenceRefs: EVIDENCE }))).toBe("blocked");
    expect(candidateAdoptability(candidate({ evidenceLevel: "unknown" }))).toBe("blocked");
  });

  it("E1/E2 但完全没有证据引用 → fail-safe 禁止写入", () => {
    expect(candidateAdoptability(candidate({ evidenceLevel: "E1" }))).toBe("blocked");
    expect(candidateAdoptability(candidate({ evidenceLevel: "E2" }))).toBe("blocked");
  });
});

function fakeClient(
  impl: () => Promise<ResumeFieldAssistResult>,
): ContractClient {
  return {
    assistResumeFields: () => impl(),
  } as unknown as ContractClient;
}

const BASE_OPTIONS = {
  provider: { providerId: "kimi", model: "k2" } as unknown as ProviderInvocation,
  outputLanguage: "zh-CN" as const,
  fieldPath: "/basics/summary",
  currentValue: "",
  instruction: "提炼",
  factualContext: [],
  signal: new AbortController().signal,
  onUpdate: () => {},
};

describe("B-02 missingQuestions 必须保留", () => {
  it("结果中的 missingQuestions 完整进入 AssistState", async () => {
    const { gateway } = makeGateway();
    const result: ResumeFieldAssistResult = {
      candidates: [
        candidate({ evidenceLevel: "E3", text: "主导百人团队并创造一亿元营收。" }),
      ],
      missingQuestions: ["团队规模是多少？", "营收数据出处？"],
    } as ResumeFieldAssistResult;
    const run = await runFieldAssist({
      ...BASE_OPTIONS,
      client: fakeClient(async () => result),
      gateway: gateway as never,
    });
    expect(run.state.missingQuestions).toEqual(["团队规模是多少？", "营收数据出处？"]);
    expect(run.state.candidates[0]!.evidenceLevel).toBe("E3");
  });

  it("结果缺失 missingQuestions 时回退为空数组而不是丢弃字段", async () => {
    const { gateway } = makeGateway();
    const run = await runFieldAssist({
      ...BASE_OPTIONS,
      client: fakeClient(async () => ({ candidates: [] } as ResumeFieldAssistResult)),
      gateway: gateway as never,
    });
    expect(run.state.missingQuestions).toEqual([]);
  });
});

describe("B-03 任务归属：runFieldAssist 显式返回 taskId", () => {
  it("两个交错任务：采用 A 只提交 A，B 保持 reviewable", async () => {
    const { gateway, rows } = makeGateway();
    const updatesA: AssistState[] = [];
    const updatesB: AssistState[] = [];

    // A starts first but resolves only after B has fully completed —
    // the exact interleaving that made "latest aiTask row" inference wrong.
    let releaseA!: () => void;
    const gateA = new Promise<void>((resolve) => {
      releaseA = resolve;
    });

    const runA = runFieldAssist({
      ...BASE_OPTIONS,
      client: fakeClient(async () => {
        await gateA;
        return {
          candidates: [candidate({ candidateId: "00000000-0000-4000-8000-00000000000a", evidenceLevel: "E1", evidenceRefs: EVIDENCE })],
          missingQuestions: [],
        } as ResumeFieldAssistResult;
      }),
      gateway: gateway as never,
      onUpdate: (state) => updatesA.push(state),
    });

    const runB = await runFieldAssist({
      ...BASE_OPTIONS,
      client: fakeClient(async () => ({
        candidates: [candidate({ candidateId: "00000000-0000-4000-8000-00000000000b", evidenceLevel: "E2", evidenceRefs: EVIDENCE })],
        missingQuestions: [],
      } as ResumeFieldAssistResult)),
      gateway: gateway as never,
      onUpdate: (state) => updatesB.push(state),
    });

    releaseA();
    const resultA = await runA;

    expect(resultA.taskId).not.toBe(runB.taskId);
    // Both tasks end reviewable before any user action.
    expect((rows.get(resultA.taskId)!.payload as unknown as AiTaskState).status).toBe("reviewable");
    expect((rows.get(runB.taskId)!.payload as unknown as AiTaskState).status).toBe("reviewable");

    // Accepting a candidate from A commits ONLY A.
    await commitAssistTask(gateway as never, resultA.taskId);
    expect((rows.get(resultA.taskId)!.payload as unknown as AiTaskState).status).toBe("committed");
    expect((rows.get(runB.taskId)!.payload as unknown as AiTaskState).status).toBe("reviewable");
  });
});
