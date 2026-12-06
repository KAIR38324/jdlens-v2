// @vitest-environment jsdom
/**
 * Wizard behavior tests (F02). The runtime module is mocked with an
 * in-memory gateway stub so the tests assert real component behavior —
 * autosave, resume/discard, validation gating, AI review and the single
 * creation transaction — without IndexedDB.
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Resume, WizardDraft } from "@jdlens/contract-client/generated";
import { createWizardDraft } from "@jdlens/domain";
import type { TaskStateRow } from "@jdlens/local-data";
import { TaskStateConflictError } from "@jdlens/local-data";
import type { AssistCandidate } from "../app/resumes/new/_lib/assist";

const stubs = vi.hoisted(() => {
  const taskStates = new Map<string, TaskStateRow>();
  const resumes = new Map<string, Resume>();
  const pushCalls: string[] = [];
  const state = {
    taskStates,
    resumes,
    pushCalls,
    providers: [] as { providerId: string; model: string; baseUrl: string | null; hasApiKey: boolean; isDefault: boolean }[],
    assistResult: null as null | { candidates: AssistCandidate[]; missingQuestions?: string[] },
    assistError: null as null | Error,
    /** saveTaskStateCAS 调用计数（F-R4-B02：创建 pending 期间不得有晚到写入）。 */
    saveCASCalls: 0,
    /** 非空时 createEntityAndCommitTask 先等待该门闩（F-R4-B02：手工控制 pending）。 */
    createGate: null as null | (() => Promise<void>),
    reset() {
      taskStates.clear();
      resumes.clear();
      pushCalls.length = 0;
      state.providers = [];
      state.assistResult = null;
      state.assistError = null;
      state.saveCASCalls = 0;
      state.createGate = null;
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
  usePathname: () => "/app/resumes/new",
}));

vi.mock("../app/_lib/runtime", () => {
  const gateway = {
    purgeExpiredTaskStates: async () => 0,
    getResumableTaskStates: async (kind: string) =>
      [...stubs.taskStates.values()]
        .filter((row) => row.kind === kind && row.status === "in-progress")
        // 与真实 BusinessGateway 一致：按 updatedAt 倒序（最新在前）
        .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1)),
    saveTaskState: async (row: TaskStateRow) => {
      stubs.taskStates.set(row.id, { ...row, updatedAt: new Date().toISOString() });
      return row;
    },
    // CAS 语义与真实 BusinessGateway.saveTaskStateCAS 一致：expected 不匹配即拒绝
    saveTaskStateCAS: async (row: Omit<TaskStateRow, "updatedAt">, expected: string | null) => {
      stubs.saveCASCalls += 1;
      const existing = stubs.taskStates.get(row.id);
      const current = existing?.updatedAt ?? null;
      if (current !== expected) {
        throw new TaskStateConflictError(row.id, expected, current);
      }
      const stamped = { ...row, updatedAt: new Date().toISOString() };
      stubs.taskStates.set(row.id, stamped);
      return stamped;
    },
    subscribeBroadcast: () => () => {},
    getTaskState: async (id: string) => stubs.taskStates.get(id),
    deleteTaskState: async (id: string) => stubs.taskStates.delete(id),
    // CAS 语义与真实 BusinessGateway.deleteTaskStateCAS 一致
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
    // CAS 语义与真实 BusinessGateway.createEntityAndCommitTask 一致：
    // task 行 stamp 不匹配抛 TaskStateConflictError（零写入）；实体 id 已存在
    // 返回 exists（零写入）；否则写实体 + task 行置 committed（单事务语义）。
    createEntityAndCommitTask: async (
      _collection: string,
      entity: Resume,
      task: { id: string; kind: string; payload: Record<string, unknown>; expiresAt: string | null },
      expected: string | null,
    ) => {
      if (stubs.createGate) await stubs.createGate();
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
    getContractClient: () => ({
      assistResumeFields: async () => {
        if (stubs.assistError) throw stubs.assistError;
        return stubs.assistResult ?? { candidates: [] };
      },
    }),
  };
});

import { WizardClient } from "../app/resumes/new/_components/WizardClient";

function seedResumableDraft(overrides: Partial<WizardDraft> = {}): WizardDraft {
  const draft = createWizardDraft("2026-08-01T00:00:00.000Z", {
    masterResumeName: "未完成的母版",
    templateId: "template-ats",
  });
  draft.currentStep = 2;
  draft.content.basics.fullName = "张三";
  Object.assign(draft, overrides);
  // 注意：此处刻意写入**裸 payload**（非 envelope），顺带覆盖 B03 的旧版
  // 草稿迁移接受路径；新写入一律是 envelope（见 encodeWizardFormState）。
  stubs.taskStates.set(draft.taskId, {
    id: draft.taskId,
    kind: "wizardDraft",
    status: "in-progress",
    updatedAt: draft.updatedAt,
    expiresAt: draft.expiresAt,
    payload: draft as unknown as Record<string, unknown>,
  });
  return draft;
}

/** 读取 envelope 形态 payload 中的草稿（B03 起 saveDraftCAS 只写 envelope）。 */
function envelopeDraft(row: TaskStateRow): WizardDraft {
  return (row.payload as unknown as { draft: WizardDraft }).draft;
}

beforeEach(() => stubs.reset());
afterEach(() => cleanup());

describe("七步向导（F02）", () => {
  it("无草稿时直接进入第 1 步，编辑后自动保存到 taskStates", async () => {
    render(<WizardClient />);
    const nameInput = await screen.findByLabelText(/母版名称/);
    fireEvent.change(nameInput, { target: { value: "2026 校招母版" } });
    // 自动保存立即进入持久化队列（无去抖窗口）
    await waitFor(
      () => {
        const rows = [...stubs.taskStates.values()].filter((row) => row.kind === "wizardDraft");
        expect(rows.length).toBe(1);
        expect(envelopeDraft(rows[0]!).masterResumeName).toBe("2026 校招母版");
      },
      { timeout: 3000 },
    );
    expect(screen.getByText(/已保存|保存中/)).toBeTruthy();
  });

  it("跨标签冲突：其他标签页写入后本页只读，绝不静默覆盖（F-R2-B04）", async () => {
    render(<WizardClient />);
    const nameInput = await screen.findByLabelText(/母版名称/);
    fireEvent.change(nameInput, { target: { value: "本标签页的母版" } });
    await waitFor(() => {
      const rows = [...stubs.taskStates.values()].filter((row) => row.kind === "wizardDraft");
      expect(rows.length).toBe(1);
    });
    const rowId = [...stubs.taskStates.values()].find((row) => row.kind === "wizardDraft")!.id;

    // 模拟另一个标签页写入了同一草稿（updatedAt 已前进）
    const otherTab = createWizardDraft("2026-08-01T00:00:00.000Z", {
      masterResumeName: "另一标签页的母版",
      templateId: "template-ats",
    });
    stubs.taskStates.set(rowId, {
      id: rowId,
      kind: "wizardDraft",
      status: "in-progress",
      updatedAt: "2099-01-01T00:00:00.000Z",
      expiresAt: otherTab.expiresAt,
      payload: otherTab as unknown as Record<string, unknown>,
    });

    // 本页继续编辑 → CAS 冲突 → 只读提示，且存储行不被覆盖
    fireEvent.change(screen.getByLabelText(/姓名/), { target: { value: "张三" } });
    expect(await screen.findByText(/草稿已在其他标签页被修改/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "重新载入最新草稿" })).toBeTruthy();
    const stored = stubs.taskStates.get(rowId)!;
    expect(stored.updatedAt).toBe("2099-01-01T00:00:00.000Z");
    expect((stored.payload as unknown as WizardDraft).masterResumeName).toBe("另一标签页的母版");

    // 只读状态下后续编辑不再产生任何写入
    const callsBefore = stubs.taskStates.size;
    fireEvent.change(screen.getByLabelText(/姓名/), { target: { value: "李四" } });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(stubs.taskStates.size).toBe(callsBefore);
    expect((stubs.taskStates.get(rowId)!.payload as unknown as WizardDraft).content.basics.fullName).toBe(
      (otherTab.content.basics.fullName),
    );
  });

  it("输入后立即卸载组件（站内跳转），最后修改仍写入 taskStates", async () => {
    const view = render(<WizardClient />);
    const nameInput = await screen.findByLabelText(/母版名称/);
    fireEvent.change(nameInput, { target: { value: "复审-即时离开" } });
    // 不等待保存完成即卸载：unmount flush 必须把未落盘的快照写入
    view.unmount();
    await waitFor(() => {
      const rows = [...stubs.taskStates.values()].filter((row) => row.kind === "wizardDraft");
      expect(rows.length).toBe(1);
      expect(envelopeDraft(rows[0]!).masterResumeName).toBe("复审-即时离开");
    });
  });

  it("发现草稿时仅在主动点击后继续，并恢复字段与步骤", async () => {
    const draft = seedResumableDraft();
    render(<WizardClient />);
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("未完成的母版");
    fireEvent.click(screen.getByRole("button", { name: "继续上次草稿" }));
    // 恢复到第 3 步（currentStep=2），点击步骤 1 后字段值仍在
    expect(await screen.findByRole("button", { name: /3\. 项目经历/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /1\. 目标与基本信息/ }));
    expect((await screen.findByLabelText(/母版名称/)) as HTMLInputElement).toHaveProperty(
      "value",
      "未完成的母版",
    );
    expect(draft.content.basics.fullName).toBe("张三");
  });

  it("丢弃草稿后从 taskStates 删除并进入全新向导", async () => {
    const draft = seedResumableDraft();
    render(<WizardClient />);
    await screen.findByRole("dialog");
    fireEvent.click(screen.getByRole("button", { name: "丢弃草稿，重新开始" }));
    await screen.findByLabelText(/母版名称/);
    await waitFor(() => {
      expect(stubs.taskStates.has(draft.taskId)).toBe(false);
    });
  });

  it("选择器 TOCTOU：载入列表后他标签改写该行，继续后首次保存即冲突转只读", async () => {
    const draft = seedResumableDraft();
    render(<WizardClient />);
    await screen.findByRole("dialog");
    // 草稿列表载入后、用户点击前，其他标签页改写了同一行（stamp 前进）。
    // 注：stub 的 subscribeBroadcast 为 noop，天然覆盖「无 BroadcastChannel
    // 可用」的降级场景——本页只能靠下一次保存的 CAS 冲突发现他标签写入。
    const otherTab = createWizardDraft("2026-08-01T00:00:00.000Z", {
      masterResumeName: "他标签的版本",
      templateId: "template-ats",
    });
    stubs.taskStates.set(draft.taskId, {
      id: draft.taskId,
      kind: "wizardDraft",
      status: "in-progress",
      updatedAt: "2099-01-01T00:00:00.000Z",
      expiresAt: otherTab.expiresAt,
      payload: otherTab as unknown as Record<string, unknown>,
    });
    // 「继续」使用载入时的原子配对（draft + rowUpdatedAt），不再重新读库。
    // 恢复后停在第 3 步；切步骤即是一次编辑，触发首次保存 → CAS 冲突。
    fireEvent.click(screen.getByRole("button", { name: "继续上次草稿" }));
    fireEvent.click(await screen.findByRole("button", { name: /1\. 目标与基本信息/ }));
    expect(await screen.findByText(/草稿已在其他标签页被修改/)).toBeTruthy();
    const stored = stubs.taskStates.get(draft.taskId)!;
    expect(stored.updatedAt).toBe("2099-01-01T00:00:00.000Z");
    expect((stored.payload as unknown as WizardDraft).masterResumeName).toBe("他标签的版本");
  });

  it("丢弃竞态：他标签在点击前改写该行 → CAS 拒绝删除，刷新列表留在选择界面", async () => {
    const draft = seedResumableDraft();
    render(<WizardClient />);
    await screen.findByRole("dialog");
    const otherTab = createWizardDraft("2026-08-01T00:00:00.000Z", {
      masterResumeName: "他标签的新版本",
      templateId: "template-ats",
    });
    stubs.taskStates.set(draft.taskId, {
      id: draft.taskId,
      kind: "wizardDraft",
      status: "in-progress",
      updatedAt: "2099-01-01T00:00:00.000Z",
      expiresAt: otherTab.expiresAt,
      payload: otherTab as unknown as Record<string, unknown>,
    });
    fireEvent.click(screen.getByRole("button", { name: "丢弃草稿，重新开始" }));
    // CAS 冲突：行不被删除；重新加载后留在 choosing 界面并显示他标签的新版本。
    // （本测试未挂 ToastProvider，toast 是不可见 noop——以行未删除 + 列表
    // 刷新为行为断言。）
    await waitFor(() => {
      expect(screen.getByText(/他标签的新版本/)).toBeTruthy();
    });
    expect(stubs.taskStates.has(draft.taskId)).toBe(true);
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("恢复到尚未选择模板的旧草稿时，可以选择并保存默认模板", async () => {
    const draft = seedResumableDraft({ currentStep: 0, templateId: "" });
    render(<WizardClient />);
    fireEvent.click(await screen.findByRole("button", { name: "继续上次草稿" }));
    const template = (await screen.findByRole("radio", { name: /墨线 ATS/ })) as HTMLInputElement;
    expect(template.checked).toBe(false);
    fireEvent.click(template);
    await waitFor(() => {
      expect(envelopeDraft(stubs.taskStates.get(draft.taskId)!).templateId).toBe("inkline-ats");
    });
  });

  it("完成步列出阻塞问题：姓名、教育与技能缺失时禁止创建", async () => {
    render(<WizardClient />);
    await screen.findByLabelText(/母版名称/);
    fireEvent.click(screen.getByRole("button", { name: /7\. 完成/ }));
    expect(await screen.findByText(/必须先解决/)).toBeTruthy();
    const createButton = screen.getByRole("button", { name: /创建母版/ }) as HTMLButtonElement;
    expect(createButton.disabled).toBe(true);
  });

  it("可取消「暂无工作经历」并重新填写工作经历", async () => {
    render(<WizardClient />);
    await screen.findByLabelText(/母版名称/);
    fireEvent.click(screen.getByRole("button", { name: /2\. 工作经历/ }));
    const noWork = (await screen.findByRole("checkbox", { name: /我暂时没有工作经历/ })) as HTMLInputElement;
    fireEvent.click(noWork);
    expect(noWork.checked).toBe(false);
    fireEvent.change(await screen.findByRole("textbox", { name: /^公司 \/ 组织$/ }), {
      target: { value: "示例机构" },
    });
    await waitFor(() => {
      const row = [...stubs.taskStates.values()][0]!;
      expect(envelopeDraft(row).content.work[0]?.title).toBe("示例机构");
    });

    noWork.focus();
    fireEvent.click(noWork);
    expect(noWork.checked).toBe(false);
    expect(screen.getByRole("dialog", { name: "清除已填写的工作经历？" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    expect(noWork.checked).toBe(false);
    expect((screen.getByRole("textbox", { name: /^公司 \/ 组织$/ }) as HTMLInputElement).value).toBe("示例机构");
    expect(document.activeElement).toBe(noWork);
    fireEvent.click(noWork);
    fireEvent.click(screen.getByRole("button", { name: "清除工作经历" }));
    expect(noWork.checked).toBe(true);
    expect(await screen.findByText(/已声明暂无工作经历/)).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: /^公司 \/ 组织$/ })).toBeNull();
  });

  it("完整走完七步且只创建一份母版并跳转编辑器", async () => {
    render(<WizardClient />);
    fireEvent.change(await screen.findByLabelText(/母版名称/), { target: { value: "完整母版" } });
    fireEvent.change(screen.getByLabelText(/姓名/), { target: { value: "李四" } });
    fireEvent.click(screen.getByRole("button", { name: /4\. 教育经历/ }));
    fireEvent.click(await screen.findByRole("button", { name: "添加教育经历" }));
    fireEvent.change(await screen.findByLabelText(/学校/), { target: { value: "某大学" } });
    fireEvent.click(screen.getByRole("button", { name: /5\. 技能/ }));
    fireEvent.click(await screen.findByRole("button", { name: "添加技能" }));
    fireEvent.change(await screen.findByLabelText(/技能或技能组/), { target: { value: "TypeScript" } });
    fireEvent.click(screen.getByRole("button", { name: /7\. 完成/ }));
    const createButton = (await screen.findByRole("button", { name: /创建母版/ })) as HTMLButtonElement;
    await waitFor(() => expect(createButton.disabled).toBe(false));
    fireEvent.click(createButton);
    await waitFor(() => {
      expect(stubs.resumes.size).toBe(1);
      expect(stubs.pushCalls[0]).toMatch(/^\/app\/resumes\/.+\/edit$/);
    });
    const resume = [...stubs.resumes.values()][0]!;
    expect(resume.name).toBe("完整母版");
    expect(resume.presentation.templateId).toBe("inkline-ats");
  });

  it("损坏草稿清除：有效/损坏混合列表只删损坏行，有效草稿保留（F-R4-B01）", async () => {
    const draft = seedResumableDraft();
    stubs.taskStates.set("corrupt-row", {
      id: "corrupt-row",
      kind: "wizardDraft",
      status: "in-progress",
      updatedAt: "2026-08-01T03:00:00.000Z",
      expiresAt: null,
      payload: { garbage: true },
    });
    render(<WizardClient />);
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("未完成的母版");
    expect(dialog.textContent).toContain("1 份无法恢复的损坏草稿");
    fireEvent.click(screen.getByRole("button", { name: "清除无法恢复的损坏草稿" }));
    await waitFor(() => expect(stubs.taskStates.has("corrupt-row")).toBe(false));
    expect(stubs.taskStates.has(draft.taskId)).toBe(true);
    expect(screen.getByRole("dialog").textContent).toContain("未完成的母版");
  });

  it("清除竞态 TOCTOU：他标签把损坏行修复为有效草稿 → CAS 拒绝删除并刷新列表（F-R4-B01）", async () => {
    // 修复前失败模式：purgeCorrupt 用无条件 deleteTaskState，把他标签刚修复
    // 好的有效草稿一并删掉，刷新后该行彻底消失。
    seedResumableDraft();
    stubs.taskStates.set("corrupt-row", {
      id: "corrupt-row",
      kind: "wizardDraft",
      status: "in-progress",
      updatedAt: "2026-08-01T03:00:00.000Z",
      expiresAt: null,
      payload: { garbage: true },
    });
    render(<WizardClient />);
    await screen.findByRole("dialog");
    // 列表读取后、点击清除前，另一标签页用 CAS 把同一行改写为有效草稿
    // （stamp 前进；此处写裸 payload，覆盖旧版迁移接受路径）。
    const revived = createWizardDraft("2026-08-01T00:00:00.000Z", {
      masterResumeName: "他标签修复的草稿",
      templateId: "template-ats",
    });
    stubs.taskStates.set("corrupt-row", {
      id: "corrupt-row",
      kind: "wizardDraft",
      status: "in-progress",
      updatedAt: "2099-01-01T00:00:00.000Z",
      expiresAt: revived.expiresAt,
      payload: revived as unknown as Record<string, unknown>,
    });
    fireEvent.click(screen.getByRole("button", { name: "清除无法恢复的损坏草稿" }));
    // CAS 冲突：行不被删除；列表刷新后该行作为最新有效草稿显示在选择器里。
    await waitFor(() => {
      expect(screen.getByRole("dialog").textContent).toContain("他标签修复的草稿");
    });
    const row = stubs.taskStates.get("corrupt-row")!;
    expect(row.updatedAt).toBe("2099-01-01T00:00:00.000Z");
    expect((row.payload as unknown as WizardDraft).masterResumeName).toBe("他标签修复的草稿");
    // 损坏草稿警示已消失（刷新后没有损坏行）
    expect(screen.queryByText(/无法恢复的损坏草稿/)).toBeNull();
  });

  it("创建进行中冻结写入口：pending 期间导航与编辑全部 no-op（F-R4-B02）", async () => {
    // 修复前失败模式：pending 期间点「上一步」会真的退回第 6 步并触发新的
    // saveTaskStateCAS 写入（晚到的自动保存可能盖过完成事务读到的快照）。
    let release!: () => void;
    stubs.createGate = () =>
      new Promise<void>((resolve) => {
        release = resolve;
      });
    render(<WizardClient />);
    fireEvent.change(await screen.findByLabelText(/母版名称/), { target: { value: "冻结母版" } });
    fireEvent.change(screen.getByLabelText(/姓名/), { target: { value: "赵六" } });
    fireEvent.click(screen.getByRole("button", { name: /4\. 教育经历/ }));
    fireEvent.click(await screen.findByRole("button", { name: "添加教育经历" }));
    fireEvent.change(await screen.findByLabelText(/学校/), { target: { value: "某大学" } });
    fireEvent.click(screen.getByRole("button", { name: /5\. 技能/ }));
    fireEvent.click(await screen.findByRole("button", { name: "添加技能" }));
    fireEvent.change(await screen.findByLabelText(/技能或技能组/), { target: { value: "TypeScript" } });
    fireEvent.click(screen.getByRole("button", { name: /7\. 完成/ }));
    const createButton = (await screen.findByRole("button", { name: /创建母版/ })) as HTMLButtonElement;
    await waitFor(() => expect(createButton.disabled).toBe(false));
    // 等最后一次自动保存完成，记录写入计数基线
    await screen.findByText("草稿已保存");
    const savesBefore = stubs.saveCASCalls;

    fireEvent.click(createButton);
    await waitFor(() => expect(createButton.textContent).toBe("正在创建…"));

    // pending 期间：上一步/步骤跳转必须是 no-op（按钮已禁用；即使事件到达
    // 处理器也被 creatingRef 拦下），仍停留在第 7 步。
    fireEvent.click(screen.getByRole("button", { name: "上一步" }));
    fireEvent.click(screen.getByRole("button", { name: /1\. 目标与基本信息/ }));
    expect(screen.getByText("第 7 / 7 步")).toBeTruthy();
    // 第 7 步没有输入框可触达（导航已冻结）；等价断言：pending 期间及之后
    // 没有任何晚到的 saveDraftCAS 写入。
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(stubs.saveCASCalls).toBe(savesBefore);

    // 放行创建事务：创建的母版内容等于点击前最后成功保存的快照。
    release();
    await waitFor(() => expect(stubs.resumes.size).toBe(1));
    const resume = [...stubs.resumes.values()][0]!;
    expect(resume.name).toBe("冻结母版");
    expect(resume.content.basics.fullName).toBe("赵六");
    expect(stubs.pushCalls[0]).toMatch(/^\/app\/resumes\/.+\/edit$/);
    expect(stubs.saveCASCalls).toBe(savesBefore);
  });

  it("完成竞态：创建前他标签更新草稿行 → 原子完成事务 CAS 拒绝，零创建转只读", async () => {
    render(<WizardClient />);
    fireEvent.change(await screen.findByLabelText(/母版名称/), { target: { value: "竞态母版" } });
    fireEvent.change(screen.getByLabelText(/姓名/), { target: { value: "王五" } });
    fireEvent.click(screen.getByRole("button", { name: /4\. 教育经历/ }));
    fireEvent.click(await screen.findByRole("button", { name: "添加教育经历" }));
    fireEvent.change(await screen.findByLabelText(/学校/), { target: { value: "某大学" } });
    fireEvent.click(screen.getByRole("button", { name: /5\. 技能/ }));
    fireEvent.click(await screen.findByRole("button", { name: "添加技能" }));
    fireEvent.change(await screen.findByLabelText(/技能或技能组/), { target: { value: "TypeScript" } });
    fireEvent.click(screen.getByRole("button", { name: /7\. 完成/ }));
    const createButton = (await screen.findByRole("button", { name: /创建母版/ })) as HTMLButtonElement;
    await waitFor(() => expect(createButton.disabled).toBe(false));
    // 等最后一次自动保存真正完成（此时本页持有的 CAS stamp 已刷新）
    await screen.findByText("草稿已保存");

    // 完成前，其他标签页更新了同一草稿行（stamp 前进）
    const rowId = [...stubs.taskStates.values()].find((row) => row.kind === "wizardDraft")!.id;
    const otherTab = createWizardDraft("2026-08-01T00:00:00.000Z", {
      masterResumeName: "他标签的竞态版本",
      templateId: "template-ats",
    });
    stubs.taskStates.set(rowId, {
      id: rowId,
      kind: "wizardDraft",
      status: "in-progress",
      updatedAt: "2099-01-01T00:00:00.000Z",
      expiresAt: otherTab.expiresAt,
      payload: otherTab as unknown as Record<string, unknown>,
    });

    fireEvent.click(createButton);
    // createEntityAndCommitTask 的 CAS 在事务内拒绝 → 零创建、零提交、转只读
    expect(await screen.findByText(/草稿已在其他标签页被修改/)).toBeTruthy();
    expect(stubs.resumes.size).toBe(0);
    expect(stubs.pushCalls.length).toBe(0);
    const stored = stubs.taskStates.get(rowId)!;
    expect(stored.status).toBe("in-progress");
    expect(stored.updatedAt).toBe("2099-01-01T00:00:00.000Z");
  });
});

describe("AI 候选审核区（F02-AC05）", () => {
  const candidate: AssistCandidate = {
    candidateId: "cand-1",
    // 纯重组 context 已有事实的表达，不引入任何新事实（事实安全正例）
    text: "主导订单系统重构，并负责核心链路稳定性治理。",
    evidenceRefs: [{ entityType: "resume", entityId: "r1", fieldPath: "/work/0", quote: "订单系统" }],
    evidenceLevel: "E1",
    rationale: "基于你填写的工作事实提炼量化表达。",
    warnings: [],
  };

  // 可解析证据（F-R2-B02）：entityId 必须是本次向导的真实 taskId，
  // fieldPath/itemId 与 assistRequest 一致，quote 逐字出现在当前字段文本里。
  const summaryText = "我主导订单系统重构，负责核心链路稳定性治理。";

  function resolvableCandidate(taskId: string, overrides: Partial<AssistCandidate> = {}): AssistCandidate {
    return {
      ...candidate,
      evidenceRefs: [
        {
          entityType: "resume",
          entityId: taskId,
          itemId: null,
          fieldPath: "/basics/summary",
          quote: "订单系统",
          range: null,
        },
      ],
      ...overrides,
    };
  }

  function summaryInput(): HTMLTextAreaElement {
    return screen.getByRole("textbox", { name: "个人总结" }) as HTMLTextAreaElement;
  }

  // 先填写个人总结并等待自动保存，返回真实 taskId；此后注入 assistResult
  // 再打开面板，使 factualContext 非空且证据可解析。
  async function renderWithDraft(): Promise<string> {
    stubs.providers = [
      { providerId: "kimi", model: "k2", baseUrl: null, hasApiKey: true, isDefault: true },
    ];
    render(<WizardClient />);
    fireEvent.change(await screen.findByLabelText(/母版名称/), { target: { value: "2026 校招母版" } });
    fireEvent.change(summaryInput(), { target: { value: summaryText } });
    await waitFor(() => {
      const rows = [...stubs.taskStates.values()].filter((row) => row.kind === "wizardDraft");
      expect(rows.length).toBe(1);
    });
    const row = [...stubs.taskStates.values()].find((r) => r.kind === "wizardDraft")!;
    fireEvent.click(screen.getByRole("button", { name: "让 AI 给出候选" }));
    await screen.findByLabelText(/给 AI 的要求/);
    return row.id;
  }

  async function openAssistPanel(): Promise<void> {
    stubs.providers = [
      { providerId: "kimi", model: "k2", baseUrl: null, hasApiKey: true, isDefault: true },
    ];
    render(<WizardClient />);
    fireEvent.click(await screen.findByRole("button", { name: "让 AI 给出候选" }));
    await screen.findByLabelText(/给 AI 的要求/);
  }

  it("候选带证据与理由；采用前不写入草稿，采用后写入", async () => {
    const taskId = await renderWithDraft();
    stubs.assistResult = { candidates: [resolvableCandidate(taskId)] };
    fireEvent.click(screen.getByRole("button", { name: "生成候选" }));
    const card = await screen.findByText(candidate.text);
    expect(card).toBeTruthy();
    expect(screen.getByText(/AI 候选 · 证据等级 E1/)).toBeTruthy();
    expect(screen.getByText(candidate.rationale)).toBeTruthy();
    // 未采用前：summary 仍是用户原文
    const summary = summaryInput();
    expect(summary.value).toBe(summaryText);
    fireEvent.click(screen.getByRole("button", { name: "采用" }));
    await waitFor(() => {
      expect(summaryInput().value).toBe(candidate.text);
    });
  });

  it("拒绝候选后不再显示", async () => {
    const taskId = await renderWithDraft();
    stubs.assistResult = { candidates: [resolvableCandidate(taskId)] };
    fireEvent.click(screen.getByRole("button", { name: "生成候选" }));
    await screen.findByText(candidate.text);
    fireEvent.click(screen.getByRole("button", { name: "拒绝" }));
    await waitFor(() => {
      expect(screen.queryByText(candidate.text)).toBeNull();
    });
  });

  it("AI 调用失败时显示错误状态且不写草稿", async () => {
    stubs.assistError = new Error("connect failed");
    await openAssistPanel();
    fireEvent.click(screen.getByRole("button", { name: "生成候选" }));
    expect(await screen.findByText(/生成失败/)).toBeTruthy();
    expect(summaryInput().value).toBe("");
  });

  it("E3 推断候选转为追问：不提供采用入口，不写入草稿（B-02）", async () => {
    stubs.assistResult = {
      candidates: [
        { ...candidate, candidateId: "cand-e3", evidenceLevel: "E3", text: "主导百人团队并创造一亿元营收。" },
      ],
      missingQuestions: ["团队规模是多少？", "营收数据的出处是什么？"],
    };
    await openAssistPanel();
    fireEvent.click(screen.getByRole("button", { name: "生成候选" }));
    expect(await screen.findByText(/证据等级 E3/)).toBeTruthy();
    // missingQuestions 完整展示并保留
    expect(screen.getByText("AI 需要向你确认的问题")).toBeTruthy();
    expect(screen.getByText("团队规模是多少？")).toBeTruthy();
    expect(screen.getByText("营收数据的出处是什么？")).toBeTruthy();
    // 不提供任何写入口径
    expect(screen.queryByRole("button", { name: "采用" })).toBeNull();
    expect(screen.queryByRole("button", { name: "编辑后采用" })).toBeNull();
    expect(screen.getByText(/推断，仅作追问/)).toBeTruthy();
    expect(summaryInput().value).toBe("");
  });

  it("unknown 候选 fail-safe：禁止写入（B-02）", async () => {
    stubs.assistResult = {
      candidates: [{ ...candidate, candidateId: "cand-unknown", evidenceLevel: "unknown" }],
    };
    await openAssistPanel();
    fireEvent.click(screen.getByRole("button", { name: "生成候选" }));
    expect(await screen.findByText(/证据等级 unknown/)).toBeTruthy();
    expect(screen.getByText(/已按安全策略禁止写入/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "采用" })).toBeNull();
    expect(screen.queryByRole("button", { name: "编辑后采用" })).toBeNull();
    expect(summaryInput().value).toBe("");
  });

  it("E1 候选但完全无证据引用时同样禁止写入（B-02 无证据场景）", async () => {
    stubs.assistResult = {
      candidates: [{ ...candidate, candidateId: "cand-noevidence", evidenceRefs: [] }],
    };
    await openAssistPanel();
    fireEvent.click(screen.getByRole("button", { name: "生成候选" }));
    expect(await screen.findByText(/证据等级 E1/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "采用" })).toBeNull();
    expect(summaryInput().value).toBe("");
  });

  it("E2 候选带证据时可采用（B-02 边界正向）", async () => {
    const taskId = await renderWithDraft();
    stubs.assistResult = {
      candidates: [resolvableCandidate(taskId, { candidateId: "cand-e2", evidenceLevel: "E2" })],
    };
    fireEvent.click(screen.getByRole("button", { name: "生成候选" }));
    await screen.findByText(/证据等级 E2/);
    fireEvent.click(screen.getByRole("button", { name: "采用" }));
    await waitFor(() => {
      expect(summaryInput().value).toBe(candidate.text);
    });
  });

  it("E1/E2 候选证据为空壳引用（无 quote 无 range）时无采用入口（F-R2-B02）", async () => {
    const taskId = await renderWithDraft();
    stubs.assistResult = {
      candidates: [
        resolvableCandidate(taskId, {
          candidateId: "cand-shell-e1",
          evidenceRefs: [
            { entityType: "resume", entityId: taskId, itemId: null, fieldPath: "/basics/summary", quote: null, range: null },
          ],
        }),
        resolvableCandidate(taskId, {
          candidateId: "cand-shell-e2",
          evidenceLevel: "E2",
          evidenceRefs: [
            { entityType: "resume", entityId: taskId, itemId: null, fieldPath: "/basics/summary", quote: "", range: null },
          ],
        }),
      ],
    };
    fireEvent.click(screen.getByRole("button", { name: "生成候选" }));
    expect(await screen.findByText(/证据等级 E1/)).toBeTruthy();
    expect(await screen.findByText(/证据等级 E2/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "采用" })).toBeNull();
    expect(screen.queryByRole("button", { name: "编辑后采用" })).toBeNull();
    expect(summaryInput().value).toBe(summaryText);
  });

  it("未配置 AI 时给出说明而不阻塞手工流程", async () => {
    render(<WizardClient />);
    fireEvent.click(await screen.findByRole("button", { name: "让 AI 给出候选" }));
    expect(await screen.findByText(/未配置 AI/)).toBeTruthy();
    // 手工填写仍可用
    const nameInput = screen.getByLabelText(/母版名称/) as HTMLInputElement;
    fireEvent.change(nameInput, { target: { value: "手工母版" } });
    expect(nameInput.value).toBe("手工母版");
  });
});
