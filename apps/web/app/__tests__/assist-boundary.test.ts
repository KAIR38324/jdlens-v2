/**
 * Regression tests for integration review B-02 (fact-safety boundary),
 * B-03 (AI task ownership) and rework F-R2-B02 (verifiable evidence
 * semantics). These fail against the pre-rework implementation: E3/unknown
 * candidates exposed write actions, missingQuestions was dropped, commit
 * used the globally latest aiTask, and any non-empty evidenceRefs array —
 * including contract-valid empty shells — made a candidate adoptable.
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
  evidenceRefResolves,
  LOCAL_PERSIST_ERROR_CODE,
  runFieldAssist,
  type AssistCandidate,
  type AssistEvidenceRef,
  type AssistState,
  type FactualContextEntry,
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

const CONTEXT: FactualContextEntry[] = [
  {
    entityType: "resume",
    entityId: "r1",
    itemId: null,
    fieldPath: "/work/0",
    text: "原文出自这里：主导订单系统重构，P99 延迟降低。",
  },
];

/** A reference that verifiably resolves to CONTEXT (quote hits verbatim). */
const EVIDENCE: AssistEvidenceRef[] = [
  { entityType: "resume", entityId: "r1", itemId: null, fieldPath: "/work/0", quote: "原文", range: null },
];

function ref(overrides: Partial<AssistEvidenceRef>): AssistEvidenceRef[] {
  return [{ entityType: "resume", entityId: "r1", itemId: null, fieldPath: "/work/0", quote: "原文", range: null, ...overrides }];
}

describe("B-02 事实安全边界：candidateAdoptability", () => {
  it("E1/E2 且证据可解析到本次 factualContext → 可采用", () => {
    expect(candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: EVIDENCE }), CONTEXT)).toBe("adoptable");
    expect(candidateAdoptability(candidate({ evidenceLevel: "E2", evidenceRefs: EVIDENCE }), CONTEXT)).toBe("adoptable");
  });

  it("E3 → 只能转为追问，不可采用", () => {
    expect(candidateAdoptability(candidate({ evidenceLevel: "E3", evidenceRefs: EVIDENCE }), CONTEXT)).toBe("question");
    expect(candidateAdoptability(candidate({ evidenceLevel: "E3" }), CONTEXT)).toBe("question");
  });

  it("unknown → fail-safe 禁止写入", () => {
    expect(candidateAdoptability(candidate({ evidenceLevel: "unknown", evidenceRefs: EVIDENCE }), CONTEXT)).toBe("blocked");
    expect(candidateAdoptability(candidate({ evidenceLevel: "unknown" }), CONTEXT)).toBe("blocked");
  });

  it("E1/E2 但完全没有证据引用 → fail-safe 禁止写入", () => {
    expect(candidateAdoptability(candidate({ evidenceLevel: "E1" }), CONTEXT)).toBe("blocked");
    expect(candidateAdoptability(candidate({ evidenceLevel: "E2" }), CONTEXT)).toBe("blocked");
  });

  it("E1/E2 且证据可解析，但请求的 factualContext 为空 → 禁止写入", () => {
    expect(candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: EVIDENCE }), [])).toBe("blocked");
  });
});

describe("F-R2-B02 空证据矩阵：契约合法但不可用的引用一律无采用入口", () => {
  it("quote: null 且 range: null（评审复现样本）→ 无证据", () => {
    const refs = ref({ quote: null, range: null });
    expect(candidateAdoptability(candidate({ evidenceLevel: "E2", evidenceRefs: refs }), CONTEXT)).toBe("blocked");
  });

  it("空 quote → 无证据", () => {
    const refs = ref({ quote: "", range: null });
    expect(candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: refs }), CONTEXT)).toBe("blocked");
  });

  it("quote 未逐字命中上下文 → 无证据", () => {
    const refs = ref({ quote: "上下文里不存在的话", range: null });
    expect(candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: refs }), CONTEXT)).toBe("blocked");
  });

  it("零长度 range（end === start）→ 无证据", () => {
    const refs = ref({ quote: null, range: { start: 2, end: 2, unit: "unicodeCodePoint" } });
    expect(candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: refs }), CONTEXT)).toBe("blocked");
  });

  it("越界 range（end 超出文本码点长度）→ 无证据", () => {
    const refs = ref({ quote: null, range: { start: 0, end: 9999, unit: "unicodeCodePoint" } });
    expect(candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: refs }), CONTEXT)).toBe("blocked");
  });

  it("合法 range（end > start、不越界、切片非空）→ 有证据", () => {
    const refs = ref({ quote: null, range: { start: 0, end: 2, unit: "unicodeCodePoint" } });
    expect(candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: refs }), CONTEXT)).toBe("adoptable");
  });

  it("错误 entityId / itemId / fieldPath → 无证据", () => {
    expect(
      candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: ref({ entityId: "r2" }) }), CONTEXT),
    ).toBe("blocked");
    expect(
      candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: ref({ itemId: "item-9" }) }), CONTEXT),
    ).toBe("blocked");
    expect(
      candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: ref({ fieldPath: "/work/1" }) }), CONTEXT),
    ).toBe("blocked");
  });

  // F-R3-B04: entityType 必须匹配本次 factualContext 条目的 entityType；
  // 其余字段与 quote 完全一致也不足以让证据可解析。
  it.each([
    ["jd"],
    ["sourceText"],
    ["unknown"],
    ["resumeVariant"],
    ["application"],
    ["question"],
    ["selfIntro"],
    ["interviewTurn"],
  ] as const)("entityType 不匹配（%s）时 quote 完全命中也禁止写入", (entityType) => {
    const refs = ref({ entityType, quote: "原文出自这里：主导订单系统重构，P99 延迟降低。" });
    expect(candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: refs }), CONTEXT)).toBe("blocked");
    expect(candidateAdoptability(candidate({ evidenceLevel: "E2", evidenceRefs: refs }), CONTEXT)).toBe("blocked");
  });

  it("entityType 匹配（resume）且 quote 命中 → 可采用（正例）", () => {
    const refs = ref({ entityType: "resume", quote: "原文出自这里：主导订单系统重构，P99 延迟降低。" });
    expect(candidateAdoptability(candidate({ evidenceLevel: "E1", evidenceRefs: refs }), CONTEXT)).toBe("adoptable");
  });

  it("多个引用中只要有一个可解析 → 可采用；全部不可解析 → 禁止", () => {
    const mixed = [...ref({ entityId: "r2", quote: null, range: null }), ...EVIDENCE];
    expect(candidateAdoptability(candidate({ evidenceLevel: "E2", evidenceRefs: mixed }), CONTEXT)).toBe("adoptable");
    const allBad = [...ref({ entityId: "r2" }), ...ref({ quote: null, range: null })];
    expect(candidateAdoptability(candidate({ evidenceLevel: "E2", evidenceRefs: allBad }), CONTEXT)).toBe("blocked");
  });

  it("quote 优先：quote 为空时回退到 range 判定", () => {
    const refs = ref({ quote: "", range: { start: 0, end: 3, unit: "unicodeCodePoint" } });
    expect(evidenceRefResolves(refs[0]!, CONTEXT)).toBe(true);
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

describe("WR-03 持久化错误边界：saveTaskState 各阶段注入失败", () => {
  function makeFailingGateway(failOnCalls: ReadonlySet<number>) {
    const rows = new Map<string, TaskStateRow>();
    let call = 0;
    return {
      rows,
      gateway: {
        saveTaskState: async (row: TaskStateRow) => {
          call += 1;
          if (failOnCalls.has(call)) throw new Error("IndexedDB quota exceeded");
          rows.set(row.id, { ...row, updatedAt: new Date().toISOString() });
          return row;
        },
        getTaskState: async (id: string) => rows.get(id),
        listTaskStates: async (kind?: string) =>
          [...rows.values()].filter((row) => !kind || row.kind === kind),
      },
    };
  }

  it("created 阶段持久化失败：fail-closed 不调用 provider，落到 LOCAL_PERSIST 错误态", async () => {
    const { gateway, rows } = makeFailingGateway(new Set([1]));
    let providerCalled = false;
    const updates: AssistState[] = [];
    const run = await runFieldAssist({
      ...BASE_OPTIONS,
      client: fakeClient(async () => {
        providerCalled = true;
        return { candidates: [], missingQuestions: [] } as ResumeFieldAssistResult;
      }),
      gateway: gateway as never,
      onUpdate: (state) => updates.push(state),
    });
    expect(providerCalled).toBe(false);
    expect(run.state.phase).toBe("error");
    expect(run.state.error?.code).toBe(LOCAL_PERSIST_ERROR_CODE);
    expect(run.state.error?.retryable).toBe(false);
    expect(updates.at(-1)?.phase).toBe("error");
    expect(rows.size).toBe(0);
  });

  it("running 阶段持久化失败：中断运行，错误与 provider 失败可区分", async () => {
    const { gateway } = makeFailingGateway(new Set([3]));
    let providerCalled = false;
    const run = await runFieldAssist({
      ...BASE_OPTIONS,
      client: fakeClient(async () => {
        providerCalled = true;
        return { candidates: [], missingQuestions: [] } as ResumeFieldAssistResult;
      }),
      gateway: gateway as never,
    });
    expect(providerCalled).toBe(false);
    expect(run.state.phase).toBe("error");
    expect(run.state.error?.code).toBe(LOCAL_PERSIST_ERROR_CODE);
    expect(run.state.error?.message).toContain("本地存储");
  });

  it("reviewable 终态持久化失败：保留最后合法内存状态与候选，报 LOCAL_PERSIST", async () => {
    const { gateway, rows } = makeFailingGateway(new Set([4]));
    const run = await runFieldAssist({
      ...BASE_OPTIONS,
      client: fakeClient(async () => ({
        candidates: [candidate({ evidenceLevel: "E1", evidenceRefs: EVIDENCE, text: "保留下来的候选。" })],
        missingQuestions: [],
      } as ResumeFieldAssistResult)),
      gateway: gateway as never,
    });
    expect(run.state.phase).toBe("error");
    expect(run.state.error?.code).toBe(LOCAL_PERSIST_ERROR_CODE);
    // 候选不随持久化失败静默丢弃
    expect(run.state.candidates.map((c) => c.text)).toContain("保留下来的候选。");
    // 最后一次成功持久化的是 running 状态（合法迁移序列未被破坏）
    expect((rows.get(run.taskId)!.payload as unknown as AiTaskState).status).toBe("running");
  });

  it("commit 阶段持久化失败：错误显式传播，任务保持 reviewable 不被伪提交", async () => {
    const { gateway, rows } = makeGateway();
    const run = await runFieldAssist({
      ...BASE_OPTIONS,
      client: fakeClient(async () => ({
        candidates: [candidate({ evidenceLevel: "E1", evidenceRefs: EVIDENCE })],
        missingQuestions: [],
      } as ResumeFieldAssistResult)),
      gateway: gateway as never,
    });
    expect((rows.get(run.taskId)!.payload as unknown as AiTaskState).status).toBe("reviewable");

    const failingGateway = {
      ...gateway,
      saveTaskState: async () => {
        throw new Error("IndexedDB quota exceeded");
      },
    };
    await expect(commitAssistTask(failingGateway as never, run.taskId)).rejects.toThrow(
      "IndexedDB quota exceeded",
    );
    // 失败不是伪提交：行保持 reviewable
    expect((rows.get(run.taskId)!.payload as unknown as AiTaskState).status).toBe("reviewable");
  });
});
