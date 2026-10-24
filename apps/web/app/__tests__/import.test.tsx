// @vitest-environment jsdom
/**
 * Import flow behavior tests (F03). The runtime module is mocked with an
 * in-memory gateway stub (CAS semantics mirroring the real BusinessGateway)
 * so tests assert real component behavior — preflight rejection, the
 * ImportTask stage machine, fragment decisions, cancellation with zero
 * entity writes, API-04 failure fallback, unresolvable evidence marking,
 * refresh recovery and the single-commit transaction — without IndexedDB.
 */
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  FileParseResult,
  ImportTask,
  Resume,
  ResumeContent,
  ResumeStructureResult,
} from "@jdlens/contract-client/generated";
import { ContractError } from "@jdlens/contract-client";
import { createImportTask, emptyResumeContent, transitionImportTask } from "@jdlens/domain";
import type { LocalDataBroadcastMessage, TaskStateRow } from "@jdlens/local-data";
import { TaskStateConflictError } from "@jdlens/local-data";
import { encodeImportTaskState } from "../app/resumes/import/_lib/import-task-state";

const BLOCK_ID_1 = "33333333-3333-4333-8333-333333333333";
const BLOCK_ID_2 = "33333333-3333-4333-8333-333333333334";
const FRAGMENT_ID_1 = "44444444-4444-4444-8444-444444444444";
const EVIDENCE_ENTITY_ID = "22222222-2222-4222-8222-222222222222";

const stubs = vi.hoisted(() => {
  const taskStates = new Map<string, TaskStateRow>();
  const resumes = new Map<string, Resume>();
  const state = {
    taskStates,
    resumes,
    pushCalls: [] as string[],
    parseCalls: 0,
    structureCalls: 0,
    structureInput: undefined as unknown,
    providers: [] as {
      id: string;
      providerId: string;
      model: string;
      baseUrl: string | null;
      hasApiKey: boolean;
      isDefault: boolean;
    }[],
    parseError: null as null | Error,
    structureError: null as null | Error,
    structureGate: null as null | Promise<ResumeStructureResult>,
    structureSignal: undefined as AbortSignal | undefined,
    listeners: new Set<(message: LocalDataBroadcastMessage) => void>(),
    structureResult: null as null | ResumeStructureResult,
    parseResultOverride: null as null | FileParseResult,
    /** CAS 写入时记录 stage 序列，用于断言阶段机转换。 */
    savedStages: [] as string[],
    reset() {
      taskStates.clear();
      resumes.clear();
      state.pushCalls = [];
      state.parseCalls = 0;
      state.structureCalls = 0;
      state.structureInput = undefined;
      state.providers = [];
      state.parseError = null;
      state.structureError = null;
      state.structureGate = null;
      state.structureSignal = undefined;
      state.listeners.clear();
      state.structureResult = null;
      state.parseResultOverride = null;
      state.savedStages = [];
    },
  };
  return state;
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: (href: string) => {
      stubs.pushCalls.push(href);
    },
  }),
  useParams: () => ({}),
  usePathname: () => "/app/resumes/import",
}));

vi.mock("../app/_lib/runtime", () => {
  const TERMINAL = new Set(["committed", "cancelled", "failed", "expired", "completed"]);
  const gateway = {
    purgeExpiredTaskStates: async () => 0,
    getResumableTaskStates: async (kind: string) =>
      [...stubs.taskStates.values()]
        .filter((row) => row.kind === kind && !TERMINAL.has(row.status))
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
    saveTaskState: async (row: TaskStateRow) => {
      stubs.taskStates.set(row.id, { ...row, updatedAt: new Date().toISOString() });
      return row;
    },
    saveTaskStateCAS: async (row: Omit<TaskStateRow, "updatedAt">, expected: string | null) => {
      const existing = stubs.taskStates.get(row.id);
      const current = existing?.updatedAt ?? null;
      if (current !== expected) {
        throw new TaskStateConflictError(row.id, expected, current);
      }
      stubs.savedStages.push(row.status);
      const stamped = { ...row, updatedAt: new Date().toISOString() };
      stubs.taskStates.set(row.id, stamped);
      return stamped;
    },
    subscribeBroadcast: (handler: (message: LocalDataBroadcastMessage) => void) => {
      stubs.listeners.add(handler);
      return () => stubs.listeners.delete(handler);
    },
    getTaskState: async (id: string) => stubs.taskStates.get(id),
    get: async (collection: string, id: string) =>
      collection === "resumes" ? stubs.resumes.get(id) : undefined,
    deleteTaskState: async (id: string) => stubs.taskStates.delete(id),
    deleteTaskStateCAS: async (id: string, expected: string | null) => {
      const existing = stubs.taskStates.get(id);
      const current = existing?.updatedAt ?? null;
      if (current !== expected) {
        throw new TaskStateConflictError(id, expected, current);
      }
      if (!existing) return false;
      stubs.taskStates.delete(id);
      return true;
    },
    listTaskStates: async (kind?: string) =>
      [...stubs.taskStates.values()].filter((row) => !kind || row.kind === kind),
    createEntityAndCommitTask: async (
      _collection: string,
      entity: Resume,
      task: { id: string; kind: string; payload: Record<string, unknown>; expiresAt: string | null },
      expected: string | null,
    ) => {
      const existingTask = stubs.taskStates.get(task.id);
      const current = existingTask?.updatedAt ?? null;
      if (current !== expected) {
        throw new TaskStateConflictError(task.id, expected, current);
      }
      if (stubs.resumes.has(entity.meta.id)) {
        return { status: "exists" as const, entityId: entity.meta.id };
      }
      stubs.resumes.set(entity.meta.id, entity);
      stubs.taskStates.set(task.id, {
        ...task,
        kind: task.kind as TaskStateRow["kind"],
        status: "committed",
        updatedAt: new Date().toISOString(),
      });
      return { status: "created" as const, entityId: entity.meta.id };
    },
  };
  return {
    getBusinessGateway: () => gateway,
    getSecretsGateway: () => ({ listMasked: async () => stubs.providers }),
    setActiveAiConfigId: () => {},
    getContractClient: () => ({
      parseResumeFile: async () => {
        stubs.parseCalls += 1;
        if (stubs.parseError) throw stubs.parseError;
        return { requestId: "req-1", data: stubs.parseResultOverride ?? PARSE_RESULT, warnings: [] };
      },
      structureResume: async (
        _body: unknown,
        options?: {
          signal?: AbortSignal;
          callbacks?: {
            onProgress?: (p: unknown, e: unknown) => void;
            onPartial?: (d: { fieldEvidence: unknown[] }, e: unknown) => void;
            onCompleted?: (d: ResumeStructureResult, e: unknown) => void;
          };
        },
      ) => {
        stubs.structureCalls += 1;
        stubs.structureInput = _body;
        stubs.structureSignal = options?.signal;
        if (stubs.structureGate) return await stubs.structureGate;
        if (stubs.structureError) throw stubs.structureError;
        options?.callbacks?.onProgress?.({ stage: "map", completed: 1, total: 1 }, {});
        options?.callbacks?.onPartial?.({ fieldEvidence: [{ fieldPath: "/work/0/bullets/0" }] }, {});
        const result = stubs.structureResult ?? STRUCTURE_RESULT;
        options?.callbacks?.onCompleted?.(result, {});
        return result;
      },
    }),
  };
});

import { ImportClient } from "../app/resumes/import/_components/ImportClient";

const PARSE_RESULT: FileParseResult = {
  mediaType: "application/pdf",
  sizeBytes: 596,
  pageCount: 1,
  blocks: [
    {
      blockId: BLOCK_ID_1,
      blockIndex: 0,
      pageNumber: 1,
      text: "林示例 后端工程师",
      confidence: 0.98,
      warnings: [],
    },
    {
      blockId: BLOCK_ID_2,
      blockIndex: 1,
      pageNumber: 1,
      text: "将批处理耗时从 30 分钟降至 12 分钟",
      confidence: 0.95,
      warnings: [],
    },
  ],
  warnings: [],
};

const STRUCTURE_RESULT: ResumeStructureResult = {
  draft: {
    ...emptyResumeContent(),
    basics: { fullName: "林示例", summary: "专注服务端工程。" },
    work: [
      {
        itemId: BLOCK_ID_1,
        title: "示例科技有限公司",
        subtitle: "后端工程师",
        startDate: { year: 2023, month: 1 },
        endDate: null,
        current: true,
        bullets: ["将批处理耗时从 30 分钟降至 12 分钟"],
        keywords: [],
        details: {},
      },
    ],
  } as ResumeContent,
  fieldEvidence: [],
  confidence: 0.9,
  warnings: [],
  unclassifiedFragments: [],
};

function makeFile(name: string, type: string, size?: number): File {
  const file = new File(["%PDF-1.4 fake"], name, { type });
  if (size !== undefined) {
    Object.defineProperty(file, "size", { value: size });
  }
  return file;
}

function pickFile(name = "resume.pdf", type = "application/pdf", size?: number) {
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  fireEvent.change(input, { target: { files: [makeFile(name, type, size)] } });
}

/** 读取 envelope 形态 payload 中的 ImportTask。 */
function storedImportTask(): ImportTask {
  const row = [...stubs.taskStates.values()].find((r) => r.kind === "importTask");
  expect(row).toBeTruthy();
  return (row!.payload as unknown as { task: ImportTask }).task;
}

/** 等待「开始解析」可用（AI 可用性检测完成）并点击。 */
async function clickStartParse(): Promise<void> {
  const btn = (await screen.findByRole("button", { name: "开始解析" })) as HTMLButtonElement;
  await waitFor(() => expect(btn.disabled).toBe(false));
  fireEvent.click(btn);
}

/** 走通 选择文件 → 开始解析；默认无 AI（直接进入人工校对）。 */
async function reachReviewing(): Promise<void> {
  render(<ImportClient />);
  await screen.findByRole("button", { name: "选择文件" });
  pickFile();
  await clickStartParse();
  await screen.findByRole("heading", { name: "完善母版" });
}

beforeEach(() => stubs.reset());
afterEach(() => cleanup());

describe("客户端预检（F03-AC06，非法输入不发请求）", () => {
  it("非法扩展名：结构化错误且不发送解析请求", async () => {
    render(<ImportClient />);
    await screen.findByRole("button", { name: "选择文件" });
    pickFile("notes.txt", "text/plain");
    expect(await screen.findByText(/不支持的文件格式/)).toBeTruthy();
    expect(screen.getByText(/PARSE_FILE_UNSUPPORTED/)).toBeTruthy();
    expect(stubs.parseCalls).toBe(0);
    expect(stubs.taskStates.size).toBe(0);
  });

  it("伪装 MIME：提示类型不符且不发请求", async () => {
    render(<ImportClient />);
    await screen.findByRole("button", { name: "选择文件" });
    pickFile("evil.pdf", "application/x-msdownload");
    expect(await screen.findByText(/VALIDATION_UNSUPPORTED_MEDIA_TYPE/)).toBeTruthy();
    expect(stubs.parseCalls).toBe(0);
  });

  it("超过 10MB：提示超限且不发请求", async () => {
    render(<ImportClient />);
    await screen.findByRole("button", { name: "选择文件" });
    pickFile("big.pdf", "application/pdf", 11 * 1024 * 1024);
    expect(await screen.findByText(/VALIDATION_PAYLOAD_TOO_LARGE/)).toBeTruthy();
    expect(stubs.parseCalls).toBe(0);
  });

  it("恰好 10MB 与空 MIME 合法（服务端魔数兜底）", async () => {
    render(<ImportClient />);
    await screen.findByRole("button", { name: "选择文件" });
    pickFile("boundary.pdf", "", 10 * 1024 * 1024);
    expect(await screen.findByRole("button", { name: "开始解析" })).toBeTruthy();
  });
});

describe("ImportTask 阶段机与持久化（F03-AC01）", () => {
  it("阶段转换序列落 taskStates（kind importTask）且刷新可恢复", async () => {
    await reachReviewing();
    await waitFor(() => {
      expect(storedImportTask().stage).toBe("reviewing");
    });
    // selected → uploading → extracting → reviewing（无 AI 路径）
    expect(stubs.savedStages).toContain("selected");
    expect(stubs.savedStages).toContain("uploading");
    expect(stubs.savedStages).toContain("extracting");
    expect(stubs.savedStages).toContain("reviewing");
    const task = storedImportTask();
    expect(task.parseResult?.blocks).toHaveLength(2);
    expect(task.reviewDraft).toBeTruthy();
    // 原文块与页码展示
    fireEvent.click(screen.getByText("查看原文", { exact: true }));
    expect(await screen.findByText("第 1 页")).toBeTruthy();
    expect(screen.getAllByText("将批处理耗时从 30 分钟降至 12 分钟")[0]!).toBeTruthy();
    // 无 AI 配置：明确说明并直接进人工归类，全部块进入待归类片段
    expect(screen.getByText(/未配置 AI/)).toBeTruthy();
    expect(screen.getByText(/待补充内容（2，待处理 2）/)).toBeTruthy();
  });

  it("刷新恢复：reviewing 阶段的任务从持久化数据恢复（无需原始文件）", async () => {
    // 预置一份 reviewing 阶段的任务行（模拟刷新前的持久化状态）
    const now = new Date().toISOString();
    let task = createImportTask(now);
    task = transitionImportTask(task, "uploading", { now, progress: 0.1 });
    task = transitionImportTask(task, "extracting", { now, progress: 0.4, parseResult: PARSE_RESULT });
    const model = {
      draft: { ...emptyResumeContent(), basics: { fullName: "林示例", summary: "" } },
    };
    task = transitionImportTask(task, "reviewing", {
      now,
      progress: 0.8,
      reviewDraft: model.draft,
      unclassifiedFragmentDecisions: [],
    });
    stubs.taskStates.set(task.taskId, {
      id: task.taskId,
      kind: "importTask",
      status: task.stage,
      updatedAt: now,
      expiresAt: task.expiresAt,
      payload: encodeImportTaskState(task, {
        fileName: "resume.pdf",
        resumeId: null,
        resumeName: "我的简历",
      }) as Record<string, unknown>,
    });

    render(<ImportClient />);
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("resume.pdf");
    expect(dialog.textContent).toContain("人工校对");
    fireEvent.click(screen.getByRole("button", { name: "继续上次导入" }));
    // 直接从持久化的 parseResult/reviewDraft 恢复，不再请求解析
    await screen.findByRole("heading", { name: "完善母版" });
    expect(stubs.parseCalls).toBe(0);
    expect(((await screen.findByLabelText(/母版名称/)) as HTMLInputElement).value).toBe("我的简历");
  });
});

describe("片段决策（F03-AC04 不静默丢失；M2-FE-A01 决策只记录意图）", () => {
  /** 填满必填项并提交，返回创建的母版。 */
  async function fillRequiredAndCommit(): Promise<Resume> {
    fireEvent.change(screen.getByLabelText(/姓名/), { target: { value: "林示例" } });
    fireEvent.click(screen.getByRole("button", { name: "添加教育经历" }));
    fireEvent.change(await screen.findByLabelText("教育经历 1 学校"), {
      target: { value: "示例大学" },
    });
    fireEvent.click(screen.getByRole("button", { name: "添加技能" }));
    fireEvent.change(await screen.findByLabelText("技能 1 技能或技能组"), {
      target: { value: "TypeScript" },
    });
    const commitButton = (await screen.findByRole("button", {
      name: "确认并创建母版",
    })) as HTMLButtonElement;
    await waitFor(() => expect(commitButton.disabled).toBe(false));
    fireEvent.click(commitButton);
    await waitFor(() => expect(stubs.resumes.size).toBe(1));
    return [...stubs.resumes.values()][0]!;
  }

  it("mapped：决策只记录意图、不改写草稿；提交时恰好归并一次", async () => {
    await reachReviewing();
    fireEvent.change(screen.getByLabelText("片段 2 归类到字段"), {
      target: { value: "/basics/summary" },
    });
    await waitFor(() => {
      const task = storedImportTask();
      const decision = task.unclassifiedFragmentDecisions.find(
        (d) => d.fragmentId === BLOCK_ID_2,
      );
      expect(decision).toMatchObject({ disposition: "mapped", targetField: "/basics/summary" });
      // M2-FE-A01：决策不落入草稿，归并只发生在提交时的 finalizeImportReview。
      expect(task.reviewDraft?.basics.summary ?? "").not.toContain("将批处理耗时");
    });
    expect(await screen.findByText("已归类")).toBeTruthy();

    const resume = await fillRequiredAndCommit();
    // 恰好归并一次（修复前此处为重复两遍）。
    expect(resume.content.basics.summary ?? "").toBe("将批处理耗时从 30 分钟降至 12 分钟");
    // 未决策片段并入附加信息（不静默丢失）
    const extra = resume.content.customSections?.find((s) => s.title === "导入附加信息");
    expect(extra?.items.map((item) => item.bullets[0])).toEqual(["林示例 后端工程师"]);
  });

  it("改选与排除：先包含后排除最终不存在；先排除后包含恰好一份", async () => {
    await reachReviewing();
    // 片段 1：先包含、再改为排除 → 最终不得出现在母版中（无幽灵保留）。
    fireEvent.click(screen.getAllByRole("button", { name: "并入附加信息" })[0]!);
    await waitFor(() => {
      expect(
        storedImportTask().unclassifiedFragmentDecisions.find((d) => d.fragmentId === BLOCK_ID_1)
          ?.disposition,
      ).toBe("included");
    });
    fireEvent.click(screen.getAllByRole("button", { name: "排除" })[0]!);
    await waitFor(() => {
      expect(
        storedImportTask().unclassifiedFragmentDecisions.find((d) => d.fragmentId === BLOCK_ID_1)
          ?.disposition,
      ).toBe("excluded");
    });
    // 片段 2：先排除、再改为并入附加信息 → 最终恰好一份。
    fireEvent.click(screen.getAllByRole("button", { name: "排除" })[1]!);
    await waitFor(() => {
      expect(
        storedImportTask().unclassifiedFragmentDecisions.find((d) => d.fragmentId === BLOCK_ID_2)
          ?.disposition,
      ).toBe("excluded");
    });
    fireEvent.click(screen.getAllByRole("button", { name: "并入附加信息" })[1]!);
    await waitFor(() => {
      const task = storedImportTask();
      expect(
        task.unclassifiedFragmentDecisions.find((d) => d.fragmentId === BLOCK_ID_2)?.disposition,
      ).toBe("included");
      // 决策期间草稿不产生附加信息小节（不归并）。
      expect(
        task.reviewDraft?.customSections?.some((s) => s.title === "导入附加信息") ?? false,
      ).toBe(false);
    });

    const resume = await fillRequiredAndCommit();
    const extra = resume.content.customSections?.find((s) => s.title === "导入附加信息");
    expect(extra?.items.map((item) => item.bullets[0])).toEqual([
      "将批处理耗时从 30 分钟降至 12 分钟",
    ]);
    // 被排除的片段文本不出现在任何归并结果中。
    expect(resume.content.basics.summary ?? "").not.toContain("林示例 后端工程师");
    expect(resume.content.basics.headline ?? "").not.toContain("林示例 后端工程师");
  });
});

describe("取消（F03-AC05）", () => {
  it("校对阶段取消：不创建实体、任务行置 cancelled、回到选择界面", async () => {
    await reachReviewing();
    fireEvent.click(screen.getByRole("button", { name: "取消导入" }));
    fireEvent.click(await screen.findByRole("button", { name: "确认取消导入" }));
    await screen.findByRole("button", { name: "选择文件" });
    expect(stubs.resumes.size).toBe(0);
    await waitFor(() => {
      const row = [...stubs.taskStates.values()].find((r) => r.kind === "importTask");
      expect(row?.status).toBe("cancelled");
    });
    expect(stubs.pushCalls.length).toBe(0);
  });
});

describe("API-04 结构化（可选 AI）", () => {
  const withProvider = () => {
    stubs.providers = [
      {
        id: "cfg-1",
        providerId: "kimi",
        model: "k2",
        baseUrl: null,
        hasApiKey: true,
        isDefault: true,
      },
    ];
  };

  it('Markdown reads one intact local source, bypasses API03 and fills the mother form once', async () => {
    withProvider();
    const raw = '# 林示例\r\n\r\n## 工作\r\n- 将批处理耗时从 30 分钟降至 12 分钟\r\n';
    render(<ImportClient />);
    await screen.findByRole('button', { name: '选择文件' });
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [new File([raw], '完整母版.md', { type: 'text/plain' })] } });
    await clickStartParse();
    await screen.findByRole('heading', { name: '完善母版' });
    expect(stubs.parseCalls).toBe(0);
    expect(stubs.structureCalls).toBe(1);
    expect(stubs.structureInput).toMatchObject({ input: { blocks: [{ text: raw, pageNumber: null, styleHints: ['source:markdown'] }] } });
    expect((stubs.structureInput as { input: { blocks: unknown[] } }).input.blocks).toHaveLength(1);
    expect(screen.getByLabelText(/母版名称/)).toHaveProperty('value', '完整母版');
    expect(screen.getByLabelText(/姓名/)).toHaveProperty('value', '林示例');
    expect(stubs.resumes.size).toBe(0);
    const row = [...stubs.taskStates.values()][0]!;
    const { decodeImportTaskState } = await import('../app/resumes/import/_lib/import-task-state');
    const decoded = decodeImportTaskState(row.payload);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) expect(decoded.task.parseResult?.blocks[0]?.text).toBe(raw);
  });

  it("成功流：completed 校验后进入 reviewing，草稿来自 AI 且片段为空", async () => {
    withProvider();
    render(<ImportClient />);
    await screen.findByRole("button", { name: "选择文件" });
    pickFile();
    await clickStartParse();
    await screen.findByRole("heading", { name: "完善母版" });
    await waitFor(() => {
      const task = storedImportTask();
      expect(task.stage).toBe("reviewing");
      expect(task.structureResult).toBeTruthy();
      expect(task.reviewDraft?.basics.fullName).toBe("林示例");
    });
    expect(stubs.structureCalls).toBe(1);
    expect((screen.getByLabelText(/姓名/) as HTMLInputElement).value).toBe("林示例");
    // AI 路径无未归类片段
    expect(screen.queryByText(/待补充内容（/)).toBeNull();
  });

  it("失败保留原文：PROVIDER_UNAVAILABLE → failed 展示错误，人工归类路径完整", async () => {
    withProvider();
    stubs.structureError = new ContractError({
      code: "PROVIDER_UNAVAILABLE",
      message: "供应商暂时不可用",
      retryable: true,
    });
    render(<ImportClient />);
    await screen.findByRole("button", { name: "选择文件" });
    pickFile();
    await clickStartParse();
    expect(await screen.findByText(/AI 提供方暂时不可用/)).toBeTruthy();
    expect(screen.getByText(/PROVIDER_UNAVAILABLE/)).toBeTruthy();
    // 原文保留：进入人工归类后文本块与待归类片段完整
    fireEvent.click(screen.getByRole("button", { name: "进入人工归类（保留原文）" }));
    await screen.findByRole("heading", { name: "完善母版" });
    expect(screen.getAllByText("将批处理耗时从 30 分钟降至 12 分钟")[0]!).toBeTruthy();
    expect(screen.getByText(/待补充内容（2，待处理 2）/)).toBeTruthy();
    await waitFor(() => {
      expect(storedImportTask().stage).toBe("reviewing");
    });
  });


  it.each(['timeout', 'completed'] as const)('unmounted AI attempt cannot persist a late %s over a resumed import', async (outcome) => {
    withProvider();
    let resolve!: (value: ResumeStructureResult) => void;
    let reject!: (reason: Error) => void;
    stubs.structureGate = new Promise<ResumeStructureResult>((yes, no) => { resolve = yes; reject = no; });
    const first = render(<ImportClient />);
    await screen.findByRole('button', { name: '选择文件' });
    pickFile();
    await clickStartParse();
    await waitFor(() => expect(stubs.structureCalls).toBe(1));
    first.unmount();
    expect(stubs.structureSignal?.aborted).toBe(true);
    render(<ImportClient />);
    await screen.findByRole('button', { name: '继续上次导入' });
    fireEvent.click(screen.getByRole('button', { name: '继续上次导入' }));
    await act(async () => {
      if (outcome === 'timeout') reject(new ContractError({ code: 'TIMEOUT', message: '请求超时', retryable: true }));
      else resolve(STRUCTURE_RESULT);
    });
    expect(storedImportTask().stage).toBe('structuring');
    expect(stubs.resumes.size).toBe(0);
  });


  it('an active timeout preserves parsed text and allows retry without a false conflict', async () => {
    withProvider();
    stubs.structureError = new ContractError({ code: 'TIMEOUT', message: '请求超时', retryable: true });
    render(<ImportClient />);
    await screen.findByRole('button', { name: '选择文件' });
    pickFile();
    await clickStartParse();
    await screen.findByText(/处理超时/);
    expect(screen.queryByText(/本页已转为只读/)).toBeNull();
    expect(storedImportTask().parseResult?.blocks).toHaveLength(2);
    const retry = screen.getByRole('button', { name: '重试 AI 结构化' });
    expect((retry as HTMLButtonElement).disabled).toBe(false);
    stubs.structureError = null;
    fireEvent.click(retry);
    await screen.findByRole("heading", { name: "完善母版" });
    expect(storedImportTask().stage).toBe('reviewing');
    expect(stubs.structureCalls).toBe(2);
    expect(stubs.resumes.size).toBe(0);
  });

  it('a real other-writer notification aborts AI and preserves that writer against a late result', async () => {
    withProvider();
    let resolve!: (value: ResumeStructureResult) => void;
    stubs.structureGate = new Promise<ResumeStructureResult>(yes => { resolve = yes; });
    render(<ImportClient />);
    await screen.findByRole('button', { name: '选择文件' });
    pickFile();
    await clickStartParse();
    await waitFor(() => expect(stubs.structureCalls).toBe(1));
    const row = [...stubs.taskStates.values()][0]!;
    const external = { ...row, status: 'cancelled', updatedAt: '2099-01-01T00:00:00.000Z' };
    stubs.taskStates.set(row.id, external);
    await act(async () => {
      for (const listener of stubs.listeners) listener({ kind: 'taskstate-revision', taskKind: 'importTask', taskId: row.id, updatedAt: external.updatedAt });
    });
    expect(stubs.structureSignal?.aborted).toBe(true);
    expect(screen.getByText(/本页已转为只读/)).toBeTruthy();
    await act(async () => { resolve(STRUCTURE_RESULT); });
    expect(stubs.taskStates.get(row.id)).toBe(external);
    expect(stubs.resumes.size).toBe(0);
  });

  it("不可解析的证据引用被如实标记", async () => {
    withProvider();
    stubs.structureResult = {
      ...STRUCTURE_RESULT,
      fieldEvidence: [
        {
          entityType: "sourceText",
          entityId: EVIDENCE_ENTITY_ID,
          itemId: null,
          fieldPath: "/work/0/bullets/0",
          quote: "原文中不存在的引文内容",
          range: null,
        },
      ],
      unclassifiedFragments: [
        { fragmentId: FRAGMENT_ID_1, text: "未识别的一行", sourceBlockIds: [BLOCK_ID_1] },
      ],
    };
    render(<ImportClient />);
    await screen.findByRole("button", { name: "选择文件" });
    pickFile();
    await clickStartParse();
    await screen.findByRole("heading", { name: "完善母版" });
    fireEvent.click(screen.getByText("查看原文", { exact: true }));
    expect(await screen.findByText(/暂时无法定位这条信息的原文/)).toBeTruthy();
    expect(screen.getByText("工作经历 1 · 要点")).toBeTruthy();
    expect(screen.queryByText("/work/0/bullets/0")).toBeNull();
    fireEvent.click(screen.getByText(/待补充内容（/));
    // AI 产生的未归类片段也进入待归类面板
    expect(screen.getByText("未识别的一行")).toBeTruthy();
  });
});

describe("确认提交（F03-AC01，单事务单实体）", () => {
  it("校验通过 → createEntityAndCommitTask 创建唯一母版并跳转编辑器", async () => {
    await reachReviewing();
    // 填满必填：姓名 + 一条教育 + 一条技能（片段默认并入附加信息，不阻塞）
    fireEvent.change(screen.getByLabelText(/姓名/), { target: { value: "林示例" } });
    fireEvent.click(screen.getByRole("button", { name: "添加教育经历" }));
    fireEvent.change(await screen.findByLabelText("教育经历 1 学校"), {
      target: { value: "示例大学" },
    });
    fireEvent.click(screen.getByRole("button", { name: "添加技能" }));
    fireEvent.change(await screen.findByLabelText("技能 1 技能或技能组"), {
      target: { value: "TypeScript" },
    });
    const commitButton = (await screen.findByRole("button", {
      name: "确认并创建母版",
    })) as HTMLButtonElement;
    await waitFor(() => expect(commitButton.disabled).toBe(false));
    fireEvent.click(commitButton);
    await waitFor(() => {
      expect(stubs.resumes.size).toBe(1);
      expect(stubs.pushCalls[0]).toMatch(/^\/app\/resumes\/.+\/edit$/);
    });
    const resume = [...stubs.resumes.values()][0]!;
    expect(resume.name).toBe("resume"); // 默认取文件名
    expect(resume.content.basics.fullName).toBe("林示例");
    // 未决策片段并入附加信息（不静默丢失）
    expect(
      resume.content.customSections?.some((s) => s.title === "导入附加信息"),
    ).toBe(true);
    // 任务行已提交（终态，不再可恢复）
    const row = [...stubs.taskStates.values()].find((r) => r.kind === "importTask");
    expect(row?.status).toBe("committed");
  });

  it("必填缺失时提交被阻塞且不创建实体", async () => {
    await reachReviewing();
    const commitButton = screen.getByRole("button", { name: "确认并创建母版" }) as HTMLButtonElement;
    expect(commitButton.disabled).toBe(true);
    expect(screen.getByText(/必须先解决/)).toBeTruthy();
    expect(stubs.resumes.size).toBe(0);
  });
});

describe("解析失败态（F03-AC06，错误互不相同的可恢复路径）", () => {
  it("加密文件：PARSE_FILE_ENCRYPTED 专属文案 + 重新选择文件", async () => {
    stubs.parseError = new ContractError({
      code: "PARSE_FILE_ENCRYPTED",
      message: "文件已加密",
      retryable: false,
    });
    render(<ImportClient />);
    await screen.findByRole("button", { name: "选择文件" });
    pickFile();
    await clickStartParse();
    expect(await screen.findByText(/文件已加密，无法读取/)).toBeTruthy();
    expect(screen.getByText(/PARSE_FILE_ENCRYPTED/)).toBeTruthy();
    await waitFor(() => {
      expect(storedImportTask().stage).toBe("failed");
    });
    // 不可重试的错误不提供重试按钮，但可以重新选择文件（失败任务的取消不再二次确认）
    expect(screen.queryByRole("button", { name: "重试解析" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "重新选择文件" }));
    await screen.findByRole("button", { name: "选择文件" });
    expect(stubs.resumes.size).toBe(0);
    await waitFor(() => {
      const row = [...stubs.taskStates.values()].find((r) => r.kind === "importTask");
      expect(row?.status).toBe("cancelled");
    });
  });

  it("扫描件与伪装签名给出不同错误（NO_TEXT vs SIGNATURE_MISMATCH）", async () => {
    stubs.parseError = new ContractError({
      code: "PARSE_FILE_NO_TEXT",
      message: "文件没有可提取文本",
      retryable: false,
    });
    const view = render(<ImportClient />);
    await screen.findByRole("button", { name: "选择文件" });
    pickFile();
    await clickStartParse();
    expect(await screen.findByText(/未检测到可提取文本/)).toBeTruthy();
    expect(screen.getByText(/不支持图片 OCR/)).toBeTruthy();
    view.unmount();

    stubs.reset();
    stubs.parseError = new ContractError({
      code: "SECURITY_FILE_SIGNATURE_MISMATCH",
      message: "文件类型与签名不一致",
      retryable: false,
    });
    render(<ImportClient />);
    await screen.findByRole("button", { name: "选择文件" });
    pickFile();
    await clickStartParse();
    expect(await screen.findByText(/文件内容与声明的类型不一致/)).toBeTruthy();
    expect(screen.getByText(/SECURITY_FILE_SIGNATURE_MISMATCH/)).toBeTruthy();
  });
});
