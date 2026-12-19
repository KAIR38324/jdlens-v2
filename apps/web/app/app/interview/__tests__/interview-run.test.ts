/**
 * F11 题库/自我介绍 glue 测试（API-09/10，全部合成数据）：
 * - aiTask 状态机全程镜像（kind "aiTask"，CAS 持久化）；
 * - 成功 -> reviewable，候选/结果落入 payload draft 供刷新恢复；
 * - 部分失败/取消：保留已收到候选且 incomplete 诚实标记，绝不伪装成功；
 * - 入库必须显式勾选：逐题 create，失败候选保留并如实 X/Y；
 * - 入库必须显式勾选：M4-C3 单事务批量入库（任一失败全有或全无）；
 * - LOCAL_PERSIST 独立错误边界；F14 离线前置不建任务行。
 */
import { describe, expect, it, vi } from "vitest";

// 离线前置检查的可控开关（默认在线；离线测试显式置 false）。
const networkFlags = vi.hoisted(() => ({ allowed: true }));
vi.mock("../../_lib/network-status", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../_lib/network-status")>();
  return {
    ...actual,
    isNetworkFeatureAllowed: () => networkFlags.allowed,
  };
});
import type {
  JD,
  ProviderInvocation,
  QuestionGenerateResult,
  Resume,
  SelfIntroGenerateResult,
} from "@jdlens/contract-client/generated";
import { ContractError } from "@jdlens/contract-client";
import type { BusinessGateway, TaskStateRow } from "@jdlens/local-data";
import {
  commitQuestionCandidates,
  commitSelfIntroDraft,
  InterviewRunSetupError,
  LOCAL_PERSIST_ERROR_CODE,
  runQuestionGeneration,
  runSelfIntroGeneration,
  taskPayloadFromRow,
  type QuestionGenParams,
  type SelfIntroParams,
} from "../_lib/interview-run";

const NOW = "2026-09-04T08:00:00.000Z";
const provider = { providerId: "kimi", model: "k2-test" } as ProviderInvocation;

function makeJd(): JD {
  return {
    meta: {
      id: "44444444-4444-4444-8444-444444444444",
      schemaVersion: "2.0.0",
      revision: 1,
      createdAt: NOW,
      updatedAt: NOW,
      archivedAt: null,
    },
    title: "后端工程师",
    company: "合成招聘方",
    location: null,
    sourceUrl: null,
    sourceType: "paste",
    employmentType: null,
    seniority: null,
    department: null,
    salaryRange: null,
    rawText: "负责服务端开发，要求性能优化经验。",
    responsibilities: ["服务端开发"],
    requirements: [],
    preferredQualifications: [],
    hardSkills: ["性能优化"],
    softSkills: [],
    education: [],
    experienceYears: null,
    languageRequirements: [],
    keywords: [],
    evidence: [],
    parseStatus: "analyzed",
    confidence: 1,
    warnings: [],
  } as unknown as JD;
}

function makeResume(): Resume {
  return {
    meta: {
      id: "11111111-1111-4111-8111-111111111111",
      schemaVersion: "2.0.0",
      revision: 1,
      createdAt: NOW,
      updatedAt: NOW,
      archivedAt: null,
    },
    name: "合成母版",
    language: "zh-CN",
    targetRoles: [],
    content: {
      basics: { fullName: "合成姓名", headline: "后端工程师", summary: "专注服务端工程。", links: [] },
      work: [],
      projects: [],
      education: [],
      skills: [],
    },
    presentation: { templateId: "classic", paper: "A4" },
  } as unknown as Resume;
}

function makeCandidates(count: number): QuestionGenerateResult["candidates"] {
  const list = Array.from({ length: count }, (_, i) => ({
    candidateId: `cand-${i}`,
    question: `合成候选题 ${i}`,
    rationale: `合成理由 ${i}`,
    category: "behavioral" as const,
    difficulty: "medium" as const,
    evidenceRefs: [],
  }));
  return list as unknown as QuestionGenerateResult["candidates"];
}

function makeIntroResult(): SelfIntroGenerateResult {
  return {
    draft: "合成自我介绍草稿。",
    estimatedDurationSec: 55,
    evidenceRefs: [
      {
        entityType: "resume",
        entityId: "11111111-1111-4111-8111-111111111111",
        fieldPath: "/basics/summary",
        quote: "专注服务端工程。",
        itemId: null,
        range: null,
      },
    ],
    pendingConfirmations: ["合成待确认项"],
  } as unknown as SelfIntroGenerateResult;
}

function makeGatewayStub(options: { failCreateFor?: string[]; failSave?: boolean } = {}) {
  const tasks = new Map<string, TaskStateRow>();
  const entities = new Map<string, Map<string, { meta: { id: string } }>>();
  let stamp = 0;
  const nextStamp = () => `2026-09-04T08:00:${String((stamp += 1)).padStart(2, "0")}.000Z`;
  const created: { meta: { id: string } }[] = [];
  const gateway = {
    saveTaskStateCAS: async (row: Omit<TaskStateRow, "updatedAt">, expected: string | null) => {
      if (options.failSave) throw new Error("disk full");
      const current = tasks.get(row.id)?.updatedAt ?? null;
      if (current !== expected) throw new Error("CAS conflict");
      const stamped = { ...row, updatedAt: nextStamp() };
      tasks.set(row.id, stamped);
      return stamped;
    },
    getTaskState: async (id: string) => tasks.get(id),
    deleteTaskStateCAS: async (id: string, expected: string | null) => {
      const current = tasks.get(id)?.updatedAt ?? null;
      if (current !== expected) throw new Error("CAS conflict");
      return tasks.delete(id);
    },
    listTaskStates: async (kind?: string) =>
      [...tasks.values()].filter((row) => !kind || row.kind === kind),
    create: async (collection: string, entity: { meta: { id: string }; question?: string }) => {
      if (options.failCreateFor?.some((needle) => entity.question?.includes(needle))) {
        throw new Error("synthetic create failure");
      }
      created.push(entity);
      const store = entities.get(collection) ?? new Map();
      store.set(entity.meta.id, entity);
      entities.set(collection, store);
      return { status: "created", entity };
    },
    createEntityAndCommitTask: async (
      collection: string,
      entity: { meta: { id: string } },
      task: { id: string },
      expected: string | null,
      status = "committed",
    ) => {
      const current = tasks.get(task.id)?.updatedAt ?? null;
      if (current !== expected) throw new Error("CAS conflict");
      const store = entities.get(collection) ?? new Map();
      store.set(entity.meta.id, entity);
      entities.set(collection, store);
      tasks.set(task.id, {
        ...(tasks.get(task.id) as TaskStateRow),
        status,
        updatedAt: nextStamp(),
      });
      return { status: "created", entityId: entity.meta.id };
    },
    // M4-C3 单事务批量入库的 stub：镜像真实契约 —— CAS 检查、任一实体
    // 「校验失败」即整体抛错（零写入）、任务行携带调用方给的新 payload。
    createEntitiesAndCommitTask: async (
      collection: string,
      inputs: { meta: { id: string }; question?: string }[],
      task: { id: string; kind: TaskStateRow["kind"]; payload: Record<string, unknown>; expiresAt: string | null },
      expected: string | null,
      status: TaskStateRow["status"] = "committed",
    ) => {
      const current = tasks.get(task.id)?.updatedAt ?? null;
      if (current !== expected) throw new Error("CAS conflict");
      for (const entity of inputs) {
        if (options.failCreateFor?.some((needle) => entity.question?.includes(needle))) {
          throw new Error("synthetic create failure");
        }
      }
      const store = entities.get(collection) ?? new Map();
      for (const entity of inputs) {
        created.push(entity);
        store.set(entity.meta.id, entity);
      }
      entities.set(collection, store);
      tasks.set(task.id, {
        ...(tasks.get(task.id) as TaskStateRow),
        ...task,
        status,
        updatedAt: nextStamp(),
      });
      return { status: "created", entityIds: inputs.map((entity) => entity.meta.id) };
    },
  } as unknown as BusinessGateway;
  return { gateway, tasks, entities, created };
}

function makeQuestionClient(behavior: "success" | "partial-fail" | "incomplete") {
  return {
    generateQuestions: async (
      _body: unknown,
      opts: {
        signal?: AbortSignal;
        callbacks?: {
          onStarted?: (e: unknown) => void;
          onPartial?: (d: unknown, e: unknown) => void;
          onCompleted?: (d: unknown, e: unknown) => void;
        };
      },
    ) => {
      const candidates = makeCandidates(3);
      opts.callbacks?.onStarted?.({ sequence: 0 });
      if (behavior !== "success") {
        opts.callbacks?.onPartial?.({ candidates: candidates.slice(0, 2) }, { sequence: 1 });
      }
      if (behavior === "partial-fail") {
        throw new ContractError({ code: "UPSTREAM_5XX", message: "合成上游失败", retryable: true });
      }
      if (behavior === "incomplete") {
        return undefined as unknown as QuestionGenerateResult;
      }
      opts.callbacks?.onCompleted?.(
        { candidates },
        { sequence: 2, provider: "kimi", model: "k2-test" },
      );
      return { candidates } as unknown as QuestionGenerateResult;
    },
  };
}

const genParams: QuestionGenParams = {
  count: 3,
  categories: ["behavioral"],
  difficulty: "mixed",
  outputLanguage: "zh-CN",
};

describe("runQuestionGeneration（API-09）", () => {
  it("成功：状态机推进到 reviewable，候选落入 payload draft", async () => {
    const { gateway, tasks } = makeGatewayStub();
    const outcome = await runQuestionGeneration({
      client: makeQuestionClient("success") as never,
      gateway,
      provider,
      jd: makeJd(),
      resumeSummary: null,
      params: genParams,
      signal: new AbortController().signal,
      onUpdate: () => undefined,
    });
    expect(outcome.progress.phase).toBe("reviewable");
    expect(outcome.incomplete).toBe(false);
    expect(outcome.candidates).toHaveLength(3);
    const payload = taskPayloadFromRow(outcome.row);
    expect(payload.task.status).toBe("reviewable");
    expect(payload.task.capability).toBe("API-09");
    expect(payload.draft?.questions?.candidates).toHaveLength(3);
    expect(payload.draft?.questions?.incomplete).toBe(false);
    expect(outcome.row.kind).toBe("aiTask");
    expect(tasks.get(outcome.row.id)?.expiresAt).not.toBeNull();
  });

  it("部分失败：保留已收到候选，incomplete=true，任务 failed", async () => {
    const { gateway } = makeGatewayStub();
    const outcome = await runQuestionGeneration({
      client: makeQuestionClient("partial-fail") as never,
      gateway,
      provider,
      jd: makeJd(),
      resumeSummary: null,
      params: genParams,
      signal: new AbortController().signal,
      onUpdate: () => undefined,
    });
    expect(outcome.progress.phase).toBe("error");
    expect(outcome.progress.error?.code).toBe("UPSTREAM_5XX");
    expect(outcome.candidates).toHaveLength(2);
    expect(outcome.incomplete).toBe(true);
    expect(taskPayloadFromRow(outcome.row).task.status).toBe("failed");
    expect(taskPayloadFromRow(outcome.row).draft?.questions?.incomplete).toBe(true);
  });

  it("无 completed 的静默结束按失败处理", async () => {
    const { gateway } = makeGatewayStub();
    const outcome = await runQuestionGeneration({
      client: makeQuestionClient("incomplete") as never,
      gateway,
      provider,
      jd: makeJd(),
      resumeSummary: null,
      params: genParams,
      signal: new AbortController().signal,
      onUpdate: () => undefined,
    });
    expect(outcome.progress.phase).toBe("error");
    expect(outcome.progress.error?.code).toBe("STREAM_INCOMPLETE");
    expect(outcome.incomplete).toBe(true);
  });

  it("取消：任务 cancelled，已收到候选保留", async () => {
    const controller = new AbortController();
    const client = {
      generateQuestions: async (
        _body: unknown,
        opts: { callbacks?: { onPartial?: (d: unknown, e: unknown) => void } },
      ) => {
        opts.callbacks?.onPartial?.({ candidates: makeCandidates(2) }, { sequence: 1 });
        controller.abort();
        throw new DOMException("aborted", "AbortError");
      },
    };
    const { gateway } = makeGatewayStub();
    const outcome = await runQuestionGeneration({
      client: client as never,
      gateway,
      provider,
      jd: makeJd(),
      resumeSummary: null,
      params: genParams,
      signal: controller.signal,
      onUpdate: () => undefined,
    });
    expect(outcome.progress.phase).toBe("cancelled");
    expect(outcome.candidates).toHaveLength(2);
    expect(taskPayloadFromRow(outcome.row).task.status).toBe("cancelled");
  });

  it("本地持久化失败是独立边界（LOCAL_PERSIST）", async () => {
    const { gateway } = makeGatewayStub({ failSave: true });
    await expect(
      runQuestionGeneration({
        client: makeQuestionClient("success") as never,
        gateway,
        provider,
        jd: makeJd(),
        resumeSummary: null,
        params: genParams,
        signal: new AbortController().signal,
        onUpdate: () => undefined,
      }),
    ).rejects.toSatisfy(
      (error) =>
        error instanceof InterviewRunSetupError &&
        error.progress.error?.code === LOCAL_PERSIST_ERROR_CODE,
    );
  });

  it("F14 离线前置：OFFLINE 错误、不建任务行、不发请求", async () => {
    networkFlags.allowed = false;
    try {
      const { gateway, tasks } = makeGatewayStub();
      await expect(
        runQuestionGeneration({
          client: makeQuestionClient("success") as never,
          gateway,
          provider,
          jd: makeJd(),
          resumeSummary: null,
          params: genParams,
          signal: new AbortController().signal,
          onUpdate: () => undefined,
        }),
      ).rejects.toSatisfy(
        (error) =>
          error instanceof InterviewRunSetupError && error.progress.error?.code === "OFFLINE",
      );
      expect(tasks.size).toBe(0);
    } finally {
      networkFlags.allowed = true;
    }
  });
});

describe("commitQuestionCandidates（勾选入库）", () => {
  async function reviewableRow(gateway: BusinessGateway) {
    const outcome = await runQuestionGeneration({
      client: makeQuestionClient("success") as never,
      gateway,
      provider,
      jd: makeJd(),
      resumeSummary: null,
      params: genParams,
      signal: new AbortController().signal,
      onUpdate: () => undefined,
    });
    return outcome.row;
  }

  it("分批入库后可从持久任务恢复余题，最后一题才提交任务", async () => {
    const { gateway, created } = makeGatewayStub();
    const row = await reviewableRow(gateway);
    await commitQuestionCandidates(gateway, row, ["cand-0"]);
    const restored = (await gateway.getTaskState(row.id))!;
    expect(restored.status).toBe("reviewable");
    expect(taskPayloadFromRow(restored).task.status).toBe("reviewable");
    expect(taskPayloadFromRow(restored).draft?.questions?.candidates.map(c => c.candidateId))
      .toEqual(["cand-1", "cand-2"]);
    const second = await commitQuestionCandidates(gateway, restored, ["cand-1"]);
    expect(second.row.status).toBe("reviewable");
    const last = await commitQuestionCandidates(gateway, second.row, ["cand-2"]);
    expect(last.row.status).toBe("committed");
    expect(taskPayloadFromRow(last.row).task.status).toBe("committed");
    expect(created).toHaveLength(3);
  });

  it("全部成功：任务 committed，候选全部入库", async () => {
    const { gateway, created } = makeGatewayStub();
    const row = await reviewableRow(gateway);
    const result = await commitQuestionCandidates(gateway, row, ["cand-0", "cand-1", "cand-2"]);
    expect(result.createdIds).toEqual(["cand-0", "cand-1", "cand-2"]);
    expect(result.failedCandidates).toHaveLength(0);
    expect(created).toHaveLength(3);
    expect(taskPayloadFromRow(result.row).task.status).toBe("committed");
  });

  it("任一候选写入失败：整体回滚（零入库、零任务推进），错误如实抛出", async () => {
    const { gateway, created } = makeGatewayStub({ failCreateFor: ["候选题 1"] });
    const row = await reviewableRow(gateway);
    const before = taskPayloadFromRow(row);
    await expect(
      commitQuestionCandidates(gateway, row, ["cand-0", "cand-1", "cand-2"]),
    ).rejects.toThrow("synthetic create failure");
    // 全有或全无：没有部分入库，draft 与任务状态保持原样。
    expect(created).toHaveLength(0);
    const after = taskPayloadFromRow((await gateway.getTaskState(row.id))!);
    expect(after.task.status).toBe(before.task.status);
    expect(after.draft?.questions?.candidates.map((c) => c.candidateId)).toEqual(
      before.draft?.questions?.candidates.map((c) => c.candidateId),
    );
  });

  it("partial-failed 打捞：failed 任务的已收到候选可勾选入库，任务保持 failed", async () => {
    const { gateway, created } = makeGatewayStub();
    const outcome = await runQuestionGeneration({
      client: makeQuestionClient("partial-fail") as never,
      gateway,
      provider,
      jd: makeJd(),
      resumeSummary: null,
      params: genParams,
      signal: new AbortController().signal,
      onUpdate: () => undefined,
    });
    expect(taskPayloadFromRow(outcome.row).task.status).toBe("failed");
    const result = await commitQuestionCandidates(gateway, outcome.row, ["cand-0", "cand-1"]);
    expect(result.createdIds).toEqual(["cand-0", "cand-1"]);
    expect(result.failedCandidates).toHaveLength(0);
    expect(created).toHaveLength(2);
    const payload = taskPayloadFromRow(result.row);
    expect(payload.task.status).toBe("failed");
    expect(payload.draft?.questions?.candidates).toHaveLength(0);
  });
});

describe("runSelfIntroGeneration + commitSelfIntroDraft（API-10）", () => {
  const introParams: SelfIntroParams = {
    resumeId: "11111111-1111-4111-8111-111111111111",
    jdId: "44444444-4444-4444-8444-444444444444",
    language: "zh-CN",
    targetDurationSec: 60,
    tone: "专业稳重",
    focus: ["性能优化"],
  };

  function makeIntroClient() {
    return {
      generateSelfIntro: async (
        _body: unknown,
        opts: { callbacks?: { onCompleted?: (d: unknown, e: unknown) => void } },
      ) => {
        const result = makeIntroResult();
        opts.callbacks?.onCompleted?.(result, { sequence: 1, provider: "kimi", model: "k2-test" });
        return result;
      },
    };
  }

  it("成功 -> reviewable；保存草稿写入编辑后内容并提交任务", async () => {
    const { gateway, entities, tasks } = makeGatewayStub();
    const outcome = await runSelfIntroGeneration({
      client: makeIntroClient() as never,
      gateway,
      provider,
      resume: makeResume(),
      jd: makeJd(),
      params: introParams,
      signal: new AbortController().signal,
      onUpdate: () => undefined,
    });
    expect(outcome.progress.phase).toBe("reviewable");
    expect(outcome.result?.pendingConfirmations).toEqual(["合成待确认项"]);

    const edited = "用户编辑后的自我介绍。";
    const commit = await commitSelfIntroDraft(gateway, outcome.row, edited);
    expect(commit.status).toBe("created");
    const stored = entities.get("selfIntroDrafts")?.get(commit.entityId) as unknown as {
      content: string;
      tone: string;
      targetDurationSec: number;
    };
    expect(stored.content).toBe(edited);
    expect(stored.tone).toBe("专业稳重");
    expect(stored.targetDurationSec).toBe(60);
    expect(tasks.get(outcome.row.id)?.status).toBe("committed");
  });
});
