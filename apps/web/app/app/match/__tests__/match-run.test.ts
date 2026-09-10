/**
 * F09 匹配工作区 glue 测试（API-07/08，全部合成数据）：
 * - 任务行创建与 CAS 持久化（kind "matchTask"，status 镜像 stage）；
 * - 报告流：成功落 report；partial 只是草稿；失败/取消保留草稿且 stage 诚实；
 * - 改写流：completed 校验通过才入审核队列；请求携带契约必填的
 *   immutableFieldPaths；部分失败保留草稿，显式动作才转入审核；
 * - LOCAL_PERSIST 独立错误边界，绝不伪装成 AI 成功；
 * - 提交经 createEntityAndCommitTask，任务行以 "completed" 终态落库。
 */
import { describe, expect, it, vi, afterEach } from "vitest";
import type {
  ChangeProposal,
  JD,
  MatchReport,
  MatchTask,
  ProviderInvocation,
  Resume,
  ResumeRewriteResult,
} from "@jdlens/contract-client/generated";

import type { TaskStateRow } from "@jdlens/local-data";
import { ContractError } from "@jdlens/contract-client";
import { createMatchTask, transitionMatchTask } from "@jdlens/domain";

// 离线前置检查的可控开关（默认在线；离线测试显式置 false）。
const networkFlags = vi.hoisted(() => ({ allowed: true }));
vi.mock("../../_lib/network-status", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../_lib/network-status")>();
  return {
    ...actual,
    isNetworkFeatureAllowed: () => networkFlags.allowed,
  };
});

import {
  applyMatchDecision,
  commitMatchVariant,
  createMatchTaskRow,
  isMatchTaskRowExpired,
  LOCAL_PERSIST_ERROR_CODE,
  MatchTaskPayloadError,
  OFFLINE_ERROR,
  promoteDraftsToReview,
  runMatchReport,
  runMatchRewrite,
  taskFromRow,
} from "../_lib/match-run";

const NOW = "2026-09-04T08:00:00.000Z";
const provider = { providerId: "kimi", model: "k2-test" } as ProviderInvocation;

function makeResume(): Resume {
  return {
    meta: {
      id: "11111111-1111-4111-8111-111111111111",
      schemaVersion: "2.0.0",
      revision: 3,
      createdAt: NOW,
      updatedAt: NOW,
      archivedAt: null,
    },
    name: "合成母版",
    content: {
      basics: {
        fullName: "合成姓名",
        headline: "后端工程师",
        email: "synthetic@example.invalid",
        phone: null,
        location: "上海",
        summary: "专注服务端工程。",
        links: [],
      },
      targetRoles: ["后端工程师"],
      work: [
        {
          itemId: "33333333-3333-4333-8333-333333333333",
          title: "合成科技有限公司",
          subtitle: "后端工程师",
          startDate: { year: 2023, month: 1 },
          endDate: null,
          current: true,
          bullets: ["将批处理耗时从 30 分钟降至 12 分钟"],
          keywords: [],
          details: {},
        },
      ],
      projects: [],
      education: [],
      skills: [],
      certifications: [],
      awards: [],
      languages: [],
      customSections: [],
    },
    presentation: { templateId: "classic", paper: "A4" },
  } as unknown as Resume;
}

function makeJd(): JD {
  return {
    meta: {
      id: "44444444-4444-4444-8444-444444444444",
      schemaVersion: "2.0.0",
      revision: 2,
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
    responsibilities: [],
    requirements: [],
    preferredQualifications: [],
    hardSkills: [],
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

function makeReport(): MatchReport {
  return {
    reportVersion: "2.0.0",
    score: 82,
    scoring: { weights: {}, explanation: "合成评分说明", noHiringProbability: true },
    basicFit: [],
    keywordCoverage: { covered: ["TypeScript"], weak: [], missing: [] },
    capabilities: [{ capability: "性能优化", status: "demonstrated", evidenceRefs: [] }],
    risks: [],
    strategies: [],
    questions: [],
  } as MatchReport;
}

function makeProposal(overrides: Partial<ChangeProposal> = {}): ChangeProposal {
  return {
    proposalId: "77777777-7777-4777-8777-777777777777",
    targetField: "/work/0/bullets/0",
    originalText: "将批处理耗时从 30 分钟降至 12 分钟",
    suggestedText: "优化批处理流程，将耗时从 30 分钟降至 12 分钟。",
    question: null,
    reason: "突出可量化结果",
    jdRequirement: "性能优化经验",
    evidenceRefs: [
      {
        entityType: "resume",
        entityId: "11111111-1111-4111-8111-111111111111",
        itemId: "33333333-3333-4333-8333-333333333333",
        fieldPath: "/work/0/bullets/0",
        quote: "将批处理耗时从 30 分钟降至 12 分钟",
        range: null,
      },
    ],
    evidenceLevel: "E2",
    riskFlags: [],
    normalizedOnly: false,
    ...overrides,
  } as ChangeProposal;
}

function makeRewriteResult(): ResumeRewriteResult {
  return {
    proposals: [makeProposal()],
    missingScopes: [],
    rejectedE4Count: 0,
    warnings: [],
  } as unknown as ResumeRewriteResult;
}

/** 内存 CAS 网关：与 saveTaskStateCAS 同语义（stamped updatedAt 严格递增）。 */
function makeGatewayStub(options: { failPersist?: boolean } = {}) {
  const rows = new Map<string, TaskStateRow>();
  let tick = 0;
  const stamp = () => `2026-09-04T08:00:${String(tick++).padStart(2, "0")}.000Z`;
  const commits: { collection: string; taskStatus?: string; expected: string | null }[] = [];
  const gateway = {
    commits,
    saveTaskStateCAS: async (
      row: Omit<TaskStateRow, "updatedAt">,
      expectedUpdatedAt: string | null,
    ): Promise<TaskStateRow> => {
      if (options.failPersist) throw new Error("disk full");
      const existing = rows.get(row.id);
      const current = existing?.updatedAt ?? null;
      if (current !== expectedUpdatedAt) throw new Error("TaskState conflict");
      const next: TaskStateRow = { ...row, updatedAt: stamp() };
      rows.set(row.id, next);
      return next;
    },
    getTaskState: async (id: string) => rows.get(id),
    createEntityAndCommitTask: async (
      collection: string,
      entity: { meta: { id: string } },
      task: Pick<TaskStateRow, "id" | "kind" | "payload" | "expiresAt">,
      expectedUpdatedAt: string | null,
      taskStatus?: string,
    ) => {
      commits.push({ collection, taskStatus, expected: expectedUpdatedAt });
      const existing = rows.get(task.id);
      const next: TaskStateRow = {
        ...task,
        status: taskStatus ?? "committed",
        updatedAt: stamp(),
      };
      rows.set(task.id, { ...(existing ?? next), ...next });
      return { status: "created" as const, entityId: entity.meta.id };
    },
  };
  return gateway;
}

type StreamScript = "success" | "partial-then-success" | "partial-then-fail" | "abort";

function makeClientStub(script: StreamScript) {
  const requests: unknown[] = [];
  interface StubCallbacks {
    onStarted?: (event: unknown) => void;
    onPartial?: (partial: unknown, event: unknown) => void;
    onCompleted?: (data: unknown, event: unknown) => void;
  }
  const drive = <T>(script: StreamScript, callbacks: StubCallbacks, partial: unknown, result: T) => {
    callbacks.onStarted?.({ type: "started", sequence: 0 });
    if (script === "abort") {
      throw new DOMException("aborted", "AbortError");
    }
    if (script !== "success") {
      callbacks.onPartial?.(partial, { type: "partial", sequence: 1 });
    }
    if (script === "partial-then-fail") {
      throw new ContractError({
        code: "PROVIDER_UNAVAILABLE",
        message: "供应商暂时不可用",
        retryable: true,
        partial,
      });
    }
    callbacks.onCompleted?.(result, {
      type: "completed",
      sequence: 2,
      // 真实 SSE completed 事件：provider 是 providerId 字符串 + 独立 model 字段。
      provider: "kimi",
      model: "k2-test",
      promptVersion: "2.0.0-prompt.1",
    });
    return result;
  };
  const client = {
    requests,
    reportMatch: async (body: unknown, options: { callbacks: StubCallbacks }) => {
      requests.push(body);
      return drive(script, options.callbacks, { capabilities: [{ capability: "性能优化", status: "partial", evidenceRefs: [] }] }, makeReport());
    },
    rewriteResume: async (body: unknown, options: { callbacks: StubCallbacks }) => {
      requests.push(body);
      return drive(script, options.callbacks, { proposals: [makeProposal()] }, makeRewriteResult());
    },
  };
  return client;
}

const signal = new AbortController().signal;

describe("createMatchTaskRow", () => {
  it("以 kind matchTask / status report 持久化，输入 revision 固定", async () => {
    const gateway = makeGatewayStub();
    const row = await createMatchTaskRow(gateway as unknown as Parameters<typeof createMatchTaskRow>[0], makeResume(), makeJd());
    expect(row.kind).toBe("matchTask");
    expect(row.status).toBe("report");
    const task = taskFromRow(row);
    expect(task.inputRevisions).toEqual({ resumeRevision: 3, jdRevision: 2 });
    expect(task.report).toBeNull();
  });
});

describe("runMatchReport（API-07）", () => {
  it("成功：report 落库，stage 保持 report，partial 轨迹不冒充结果", async () => {
    const gateway = makeGatewayStub();
    const row0 = await createMatchTaskRow(gateway as unknown as Parameters<typeof createMatchTaskRow>[0], makeResume(), makeJd());
    const client = makeClientStub("partial-then-success");
    const outcome = await runMatchReport({
      client: client as unknown as Parameters<typeof runMatchReport>[0]["client"],
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      provider,
      resume: makeResume(),
      jd: makeJd(),
      row: row0,
      signal,
      onUpdate: () => {},
    });
    expect(outcome.progress.phase).toBe("done");
    const task = taskFromRow(outcome.row);
    expect(task.stage).toBe("report");
    expect(task.report?.score).toBe(82);
    expect(outcome.completedMeta?.promptVersion).toBe("2.0.0-prompt.1");
    // completed 事件的 provider/model 落入 generationMeta 素材（契约必填）。
    expect(outcome.completedMeta?.provider.providerId).toBe("kimi");
    expect(outcome.completedMeta?.provider.model).toBe("k2-test");
  });

  it("终态失败：stage failed，已收到的草稿保留，错误如实上报", async () => {
    const gateway = makeGatewayStub();
    const row0 = await createMatchTaskRow(gateway as unknown as Parameters<typeof createMatchTaskRow>[0], makeResume(), makeJd());
    const client = makeClientStub("partial-then-fail");
    const outcome = await runMatchReport({
      client: client as unknown as Parameters<typeof runMatchReport>[0]["client"],
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      provider,
      resume: makeResume(),
      jd: makeJd(),
      row: row0,
      signal,
      onUpdate: () => {},
    });
    expect(outcome.progress.phase).toBe("error");
    expect(outcome.progress.error?.code).toBe("PROVIDER_UNAVAILABLE");
    const task = taskFromRow(outcome.row);
    expect(task.stage).toBe("failed");
    expect(task.reportPartial?.capabilities.length).toBe(1);
    expect(task.report).toBeNull();
  });

  it("本地持久化失败是 LOCAL_PERSIST 边界，不伪装成 AI 结果", async () => {
    const gateway = makeGatewayStub({ failPersist: true });
    const row0: TaskStateRow = {
      id: "task-x",
      kind: "matchTask",
      status: "report",
      updatedAt: NOW,
      expiresAt: null,
      payload: taskFromRow(
        await createMatchTaskRow(makeGatewayStub() as unknown as Parameters<typeof createMatchTaskRow>[0], makeResume(), makeJd()),
      ) as unknown as Record<string, unknown>,
    };
    const client = makeClientStub("success");
    const outcome = await runMatchReport({
      client: client as unknown as Parameters<typeof runMatchReport>[0]["client"],
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      provider,
      resume: makeResume(),
      jd: makeJd(),
      row: row0,
      signal,
      onUpdate: () => {},
    });
    expect(outcome.progress.phase).toBe("error");
    expect(outcome.progress.error?.code).toBe(LOCAL_PERSIST_ERROR_CODE);
  });
});

describe("runMatchRewrite（API-08）", () => {
  async function reportReadyRow(gateway: ReturnType<typeof makeGatewayStub>) {
    const row0 = await createMatchTaskRow(gateway as unknown as Parameters<typeof createMatchTaskRow>[0], makeResume(), makeJd());
    const client = makeClientStub("success");
    const outcome = await runMatchReport({
      client: client as unknown as Parameters<typeof runMatchReport>[0]["client"],
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      provider,
      resume: makeResume(),
      jd: makeJd(),
      row: row0,
      signal,
      onUpdate: () => {},
    });
    return outcome.row;
  }

  it("成功：completed 入审核队列并转 review；请求携带 immutableFieldPaths", async () => {
    const gateway = makeGatewayStub();
    const row = await reportReadyRow(gateway);
    const client = makeClientStub("success");
    const outcome = await runMatchRewrite({
      client: client as unknown as Parameters<typeof runMatchReport>[0]["client"],
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      provider,
      resume: makeResume(),
      jd: makeJd(),
      row,
      signal,
      onUpdate: () => {},
    });
    expect(outcome.progress.phase).toBe("done");
    const task = taskFromRow(outcome.row);
    expect(task.stage).toBe("review");
    expect(task.proposals.length).toBe(1);
    expect(task.rewritePartial).toBeNull();
    const request = client.requests[0] as { input: { strategy: { immutableFieldPaths: string[] } } };
    expect(request.input.strategy.immutableFieldPaths).toContain("/basics/fullName");
    expect(request.input.strategy.immutableFieldPaths).toContain("/work/0/title");
  });

  it("部分失败：stage failed 且草稿保留；显式动作转入审核并可继续决定", async () => {
    const gateway = makeGatewayStub();
    const row = await reportReadyRow(gateway);
    const client = makeClientStub("partial-then-fail");
    const outcome = await runMatchRewrite({
      client: client as unknown as Parameters<typeof runMatchReport>[0]["client"],
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      provider,
      resume: makeResume(),
      jd: makeJd(),
      row,
      signal,
      onUpdate: () => {},
    });
    expect(outcome.progress.phase).toBe("error");
    let task = taskFromRow(outcome.row);
    expect(task.stage).toBe("failed");
    expect(task.rewritePartial?.proposals.length).toBe(1);
    expect(task.proposals.length).toBe(0); // partial 绝不自动入队

    const promotedRow = await promoteDraftsToReview(gateway as unknown as Parameters<typeof createMatchTaskRow>[0], outcome.row);
    task = taskFromRow(promotedRow);
    expect(task.stage).toBe("review");
    expect(task.proposals.length).toBe(1);

    const decidedRow = await applyMatchDecision(
      gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      promotedRow,
      task.proposals[0]!.proposalId,
      "accepted",
    );
    expect(taskFromRow(decidedRow).decisions[0]?.decision).toBe("accepted");
  });
});

describe("commitMatchVariant", () => {
  it("单事务落库：变体创建 + 任务行以 completed 终态提交，母版不动", async () => {
    const gateway = makeGatewayStub();
    const resume = makeResume();
    const jd = makeJd();
    const row0 = await createMatchTaskRow(gateway as unknown as Parameters<typeof createMatchTaskRow>[0], resume, jd);
    const reportOutcome = await runMatchReport({
      client: makeClientStub("success") as unknown as Parameters<typeof runMatchReport>[0]["client"],
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      provider,
      resume,
      jd,
      row: row0,
      signal,
      onUpdate: () => {},
    });
    const rewriteOutcome = await runMatchRewrite({
      client: makeClientStub("success") as unknown as Parameters<typeof runMatchReport>[0]["client"],
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      provider,
      resume,
      jd,
      row: reportOutcome.row,
      signal,
      onUpdate: () => {},
    });
    const task = taskFromRow(rewriteOutcome.row);
    const decided = await applyMatchDecision(
      gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      rewriteOutcome.row,
      task.proposals[0]!.proposalId,
      "accepted",
    );
    const before = JSON.stringify(resume.content);
    const result = await commitMatchVariant({
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      row: decided,
      resume,
      jd,
      provider,
      promptVersion: "2.0.0-prompt.1",
      strategySummary: "合成策略",
    });
    expect(result.status).toBe("created");
    expect(gateway.commits[0]?.collection).toBe("resumeVariants");
    expect(gateway.commits[0]?.taskStatus).toBe("completed");
    expect(gateway.commits[0]?.expected).toBe(decided.updatedAt);
    expect(result.variant.parentResumeId).toBe(resume.meta.id);
    expect(result.variant.targetJdId).toBe(jd.meta.id);
    expect(result.variant.generationMeta.sourceResumeVersion).toBe("3");
    expect(result.variant.acceptedChangeIds).toEqual([task.proposals[0]!.proposalId]);
    expect(result.skippedIds).toEqual([]);
    expect(result.skipped).toEqual([]);
    // 母版零写入
    expect(JSON.stringify(resume.content)).toBe(before);
  });

  it("非 review 阶段拒绝提交", async () => {
    const gateway = makeGatewayStub();
    const row = await createMatchTaskRow(gateway as unknown as Parameters<typeof createMatchTaskRow>[0], makeResume(), makeJd());
    await expect(
      commitMatchVariant({
        gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
        row,
        resume: makeResume(),
        jd: makeJd(),
        provider,
        promptVersion: "2.0.0-prompt.1",
        strategySummary: "x",
      }),
    ).rejects.toThrow();
  });

  it("被事实防线拦截的已采纳提案：skippedIds 与逐条原因透传，变体不落被拦文本", async () => {
    const gateway = makeGatewayStub();
    const resume = makeResume();
    const jd = makeJd();
    const adoptable = makeProposal();
    const blocked = makeProposal({
      proposalId: "99999999-9999-4999-8999-999999999999",
      suggestedText: "将批处理耗时从 30 分钟降至 5 分钟",
    });
    let task = createMatchTask(NOW, {
      taskId: "55555555-5555-4555-8555-555555555555",
      resumeId: resume.meta.id,
      jdId: jd.meta.id,
      inputRevisions: { resumeRevision: 3, jdRevision: 2 },
    });
    task = transitionMatchTask(task, "rewrite", NOW);
    task = transitionMatchTask(task, "review", NOW, { proposals: [adoptable, blocked] });
    task = {
      ...task,
      decisions: [adoptable, blocked].map((p) => ({
        proposalId: p.proposalId,
        decision: "accepted" as const,
        editedText: null,
        decidedAt: NOW,
      })),
    };
    const row: TaskStateRow = {
      id: task.taskId,
      kind: "matchTask",
      status: task.stage,
      updatedAt: NOW,
      expiresAt: task.expiresAt,
      payload: task as unknown as Record<string, unknown>,
    };
    const result = await commitMatchVariant({
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      row,
      resume,
      jd,
      provider,
      promptVersion: "2.0.0-prompt.1",
      strategySummary: "合成策略",
    });
    expect(result.status).toBe("created");
    expect(result.skippedIds).toEqual([blocked.proposalId]);
    expect(result.skipped).toEqual([{ proposalId: blocked.proposalId, reason: "fact-change" }]);
    // 只有通过防线的提案落入变体
    expect(result.variant.acceptedChangeIds).toEqual([adoptable.proposalId]);
    expect(result.variant.content.work[0]?.bullets[0]).toBe("优化批处理流程，将耗时从 30 分钟降至 12 分钟。");
  });
});

describe("taskFromRow：payload 契约校验", () => {
  it("损坏的 payload 显式报错，绝不静默强转", () => {
    const row: TaskStateRow = {
      id: "task-broken",
      kind: "matchTask",
      status: "review",
      updatedAt: NOW,
      expiresAt: null,
      payload: { stage: "review", proposals: "not-an-array" },
    };
    expect(() => taskFromRow(row)).toThrow(MatchTaskPayloadError);
    expect(() => taskFromRow(row)).toThrow(/数据损坏/);
  });

  it("isMatchTaskRowExpired：expiresAt <= at 为过期，null 永不过期", () => {
    const base: TaskStateRow = {
      id: "task-x",
      kind: "matchTask",
      status: "report",
      updatedAt: NOW,
      expiresAt: "2026-09-01T00:00:00.000Z",
      payload: {},
    };
    expect(isMatchTaskRowExpired(base, NOW)).toBe(true);
    expect(isMatchTaskRowExpired({ ...base, expiresAt: "2026-09-05T00:00:00.000Z" }, NOW)).toBe(false);
    expect(isMatchTaskRowExpired({ ...base, expiresAt: null }, NOW)).toBe(false);
  });
});

describe("runMatchRewrite 守卫（M3-C4）", () => {
  function failedRowWithoutReport(): TaskStateRow {
    let task = createMatchTask(NOW, {
      resumeId: makeResume().meta.id,
      jdId: makeJd().meta.id,
      inputRevisions: { resumeRevision: 3, jdRevision: 2 },
    });
    task = transitionMatchTask(task, "failed", NOW);
    return {
      id: task.taskId,
      kind: "matchTask",
      status: task.stage,
      updatedAt: NOW,
      expiresAt: task.expiresAt,
      payload: task as unknown as Record<string, unknown>,
    };
  }

  it("failed/cancelled 重试但无已生成报告：显式抛错，与 report 分支同口径", async () => {
    const gateway = makeGatewayStub();
    const client = makeClientStub("success");
    await expect(
      runMatchRewrite({
        client: client as unknown as Parameters<typeof runMatchReport>[0]["client"],
        gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
        provider,
        resume: makeResume(),
        jd: makeJd(),
        row: failedRowWithoutReport(),
        signal,
        onUpdate: () => {},
      }),
    ).rejects.toThrow("runMatchRewrite 要求已生成的匹配报告");
    expect(client.requests).toHaveLength(0);
  });

  it("failed 重试且有报告：允许进入 rewrite 并成功入审核队列", async () => {
    const gateway = makeGatewayStub();
    const resume = makeResume();
    const jd = makeJd();
    let task = createMatchTask(NOW, {
      resumeId: resume.meta.id,
      jdId: jd.meta.id,
      inputRevisions: { resumeRevision: 3, jdRevision: 2 },
    });
    task = transitionMatchTask(task, "failed", NOW, { report: makeReport() });
    const row = await gateway.saveTaskStateCAS(
      {
        id: task.taskId,
        kind: "matchTask",
        status: task.stage,
        expiresAt: task.expiresAt,
        payload: task as unknown as Record<string, unknown>,
      },
      null,
    );
    const client = makeClientStub("success");
    const outcome = await runMatchRewrite({
      client: client as unknown as Parameters<typeof runMatchReport>[0]["client"],
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      provider,
      resume,
      jd,
      row,
      signal,
      onUpdate: () => {},
    });
    expect(outcome.progress.phase).toBe("done");
    expect(taskFromRow(outcome.row).stage).toBe("review");
  });
});

describe("离线前置检查（F14 三态网络）", () => {
  afterEach(() => {
    networkFlags.allowed = true;
  });

  it("离线时 runMatchReport 不发起请求、不写库，进入 error 态", async () => {
    networkFlags.allowed = false;
    const gateway = makeGatewayStub();
    const row0 = await createMatchTaskRow(gateway as unknown as Parameters<typeof createMatchTaskRow>[0], makeResume(), makeJd());
    const client = makeClientStub("success");
    let persistCalls = 0;
    const originalSave = gateway.saveTaskStateCAS;
    gateway.saveTaskStateCAS = async (...args: Parameters<typeof originalSave>) => {
      persistCalls += 1;
      return originalSave(...args);
    };
    const updates: string[] = [];
    const outcome = await runMatchReport({
      client: client as unknown as Parameters<typeof runMatchReport>[0]["client"],
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      provider,
      resume: makeResume(),
      jd: makeJd(),
      row: row0,
      signal,
      onUpdate: (_row, progress) => updates.push(progress.phase),
    });
    expect(outcome.progress.phase).toBe("error");
    expect(outcome.progress.error).toEqual(OFFLINE_ERROR);
    expect(outcome.progress.error?.message).toBe("离线期间无法运行 AI 任务");
    expect(client.requests).toHaveLength(0);
    expect(persistCalls).toBe(0);
    // 任务行未被改动
    expect(taskFromRow(outcome.row).stage).toBe("report");
    expect(updates).toEqual(["error"]);
  });

  it("离线时 runMatchRewrite 不发起请求、不改阶段", async () => {
    networkFlags.allowed = false;
    const gateway = makeGatewayStub();
    const row0 = await createMatchTaskRow(gateway as unknown as Parameters<typeof createMatchTaskRow>[0], makeResume(), makeJd());
    // 先在线跑出报告
    const reportOutcome = await runMatchReport({
      client: makeClientStub("success") as unknown as Parameters<typeof runMatchReport>[0]["client"],
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      provider,
      resume: makeResume(),
      jd: makeJd(),
      row: row0,
      signal,
      onUpdate: () => {},
    });
    const client = makeClientStub("success");
    const outcome = await runMatchRewrite({
      client: client as unknown as Parameters<typeof runMatchReport>[0]["client"],
      gateway: gateway as unknown as Parameters<typeof createMatchTaskRow>[0],
      provider,
      resume: makeResume(),
      jd: makeJd(),
      row: reportOutcome.row,
      signal,
      onUpdate: () => {},
    });
    expect(outcome.progress.phase).toBe("error");
    expect(outcome.progress.error?.code).toBe("OFFLINE");
    expect(client.requests).toHaveLength(0);
    expect(taskFromRow(outcome.row).stage).toBe("report");
  });
});
