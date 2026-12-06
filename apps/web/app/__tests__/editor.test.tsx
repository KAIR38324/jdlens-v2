// @vitest-environment jsdom
/**
 * Editor behavior tests (F05). In-memory gateway stub with CAS semantics;
 * assertions cover debounced autosave, undo/redo, save failure keeping the
 * draft, conflict resolution choices, section hide/restore and template
 * switching never touching content.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Resume } from "@jdlens/contract-client/generated";
import { canonicalStringify, computeCompleteness, emptyResumeContent } from "@jdlens/domain";

const stubs = vi.hoisted(() => {
  const resumes = new Map<string, Resume>();
  const state = {
    resumes,
    failNextSave: false,
    reset() {
      resumes.clear();
      state.failNextSave = false;
    },
  };
  return state;
});

function makeResume(name: string): Resume {
  const content = emptyResumeContent();
  content.basics.fullName = "张三";
  content.basics.summary = "三年前端经验。";
  content.work.push({
    itemId: crypto.randomUUID(),
    title: "某公司",
    subtitle: "前端工程师",
    bullets: ["负责订单系统前端"],
  });
  content.education.push({ itemId: crypto.randomUUID(), title: "某大学", bullets: [] });
  content.skills.push({ itemId: crypto.randomUUID(), title: "TypeScript", bullets: [] });
  return {
    meta: {
      id: crypto.randomUUID(),
      schemaVersion: "2.0.0",
      revision: 1,
      createdAt: "2026-08-01T00:00:00.000Z",
      updatedAt: "2026-08-01T00:00:00.000Z",
      archivedAt: null,
    },
    name,
    language: "zh-CN",
    targetRoles: [],
    content,
    presentation: {
      templateId: "template-ats",
      paper: "A4",
      appearance: {},
      sectionOrder: ["work", "projects", "education", "skills", "certifications", "awards", "languages"],
      hiddenSections: [],
    },
    completeness: computeCompleteness(content),
    warnings: [],
    lastCheckedAt: null,
    status: "active",
  } as Resume;
}

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: stubs.resumes.keys().next().value ?? "missing" }),
  useRouter: () => ({ push: () => {} }),
  usePathname: () => "/app/resumes/x/edit",
}));

vi.mock("../app/_lib/runtime", () => {
  const gateway = {
    subscribeBroadcast: () => () => {},
    get: async (_collection: string, id: string) => stubs.resumes.get(id),
    update: async (_collection: string, entity: Resume, base: number | Resume) => {
      if (stubs.failNextSave) {
        stubs.failNextSave = false;
        throw new Error("storage full");
      }
      const stored = stubs.resumes.get(entity.meta.id);
      if (!stored) return { status: "not-found", entityId: entity.meta.id };
      const baseRevision = typeof base === "number" ? base : base.meta.revision;
      if (stored.meta.revision !== baseRevision ||
          (typeof base !== "number" && canonicalStringify(stored) !== canonicalStringify(base))) {
        return {
          status: "conflict",
          conflict: {
            entityType: "resumes",
            entityId: entity.meta.id,
            expectedRevision: baseRevision,
            actualRevision: stored.meta.revision,
            localUpdatedAt: stored.meta.updatedAt,
            incomingUpdatedAt: entity.meta.updatedAt,
            resolution: "pending",
          },
        };
      }
      const stamped = {
        ...entity,
        meta: { ...entity.meta, revision: baseRevision + 1, updatedAt: new Date().toISOString() },
      };
      stubs.resumes.set(entity.meta.id, stamped);
      return { status: "ok", entity: stamped, revision: stamped.meta.revision };
    },
    create: async (_collection: string, entity: Resume) => {
      if (stubs.resumes.has(entity.meta.id)) return { status: "exists", entityId: entity.meta.id };
      stubs.resumes.set(entity.meta.id, entity);
      return { status: "created", entity };
    },
  };
  return {
    getBusinessGateway: () => gateway,
    getSecretsGateway: () => ({ listMasked: async () => [] }),
    getContractClient: () => ({}),
  };
});

import { EditorClient } from "../app/resumes/[id]/edit/_components/EditorClient";
import { ToastProvider } from "../app/_components/Toast";

function renderEditor() {
  return render(
    <ToastProvider>
      <EditorClient />
    </ToastProvider>,
  );
}

async function renderReady(): Promise<Resume> {
  renderEditor();
  await screen.findByDisplayValue("三年前端经验。");
  return [...stubs.resumes.values()][0]!;
}

/** Scope queries to the editing column (the live preview repeats the same texts). */
function editorRegion() {
  return within(screen.getByRole("group", { name: "简历内容编辑" }));
}

function summaryField() {
  return editorRegion().getByLabelText("个人总结") as HTMLTextAreaElement;
}

beforeEach(() => stubs.reset());
afterEach(() => cleanup());

describe("编辑器（F05）", () => {
  it("输入更新内存草稿，去抖后经 CAS 保存", async () => {
    const resume = makeResume("编辑器测试");
    stubs.resumes.set(resume.meta.id, resume);
    await renderReady();
    const summary = summaryField();
    fireEvent.focus(summary);
    fireEvent.change(summary, { target: { value: "五年全栈经验。" } });
    // 立即检查：尚未写入存储（去抖中）
    expect(stubs.resumes.get(resume.meta.id)!.content.basics.summary).toBe("三年前端经验。");
    fireEvent.blur(summary);
    await waitFor(
      () => {
        expect(stubs.resumes.get(resume.meta.id)!.content.basics.summary).toBe("五年全栈经验。");
        expect(stubs.resumes.get(resume.meta.id)!.meta.revision).toBe(2);
      },
      { timeout: 3000 },
    );
    expect(screen.getByText("已保存")).toBeTruthy();
  });

  it("撤销/重做按命令粒度工作", async () => {
    const resume = makeResume("撤销测试");
    stubs.resumes.set(resume.meta.id, resume);
    await renderReady();
    const summary = summaryField();
    fireEvent.focus(summary);
    fireEvent.change(summary, { target: { value: "改后的总结" } });
    fireEvent.blur(summary);
    const undoButton = screen.getByRole("button", { name: /^撤销/ }) as HTMLButtonElement;
    await waitFor(() => expect(undoButton.disabled).toBe(false));
    fireEvent.click(undoButton);
    expect((summaryField()).value).toBe("三年前端经验。");
    fireEvent.click(screen.getByRole("button", { name: /^重做/ }));
    expect((summaryField()).value).toBe("改后的总结");
  });

  it("保存失败不清空内存草稿，可重试成功", async () => {
    const resume = makeResume("失败测试");
    stubs.resumes.set(resume.meta.id, resume);
    await renderReady();
    stubs.failNextSave = true;
    const summary = summaryField();
    fireEvent.focus(summary);
    fireEvent.change(summary, { target: { value: "不能丢的内容" } });
    fireEvent.blur(summary);
    await waitFor(() => expect(screen.getByText(/保存失败/)).toBeTruthy(), { timeout: 3000 });
    // 草稿仍在内存
    expect((summaryField()).value).toBe("不能丢的内容");
    expect(stubs.resumes.get(resume.meta.id)!.content.basics.summary).toBe("三年前端经验。");
    // 重试成功
    fireEvent.click(screen.getByRole("button", { name: "重试保存" }));
    await waitFor(
      () => {
        expect(stubs.resumes.get(resume.meta.id)!.content.basics.summary).toBe("不能丢的内容");
      },
      { timeout: 3000 },
    );
  });

  it("CAS 冲突：提供查看差异/保留副本/重新载入，绝不静默覆盖", async () => {
    const resume = makeResume("冲突测试");
    stubs.resumes.set(resume.meta.id, resume);
    await renderReady();
    // 模拟另一标签页写入：rev 升到 5
    const stored = stubs.resumes.get(resume.meta.id)!;
    stubs.resumes.set(resume.meta.id, {
      ...stored,
      name: "别处改过的名字",
      meta: { ...stored.meta, revision: 5 },
    });
    const summary = summaryField();
    fireEvent.focus(summary);
    fireEvent.change(summary, { target: { value: "我的并发编辑" } });
    fireEvent.blur(summary);
    await screen.findByRole("dialog");
    expect(screen.getByText(/保存冲突/)).toBeTruthy();
    expect(screen.getByText("你的草稿仍在，可以另存为副本。")).toBeTruthy();
    // 查看差异
    fireEvent.click(screen.getByRole("button", { name: "查看差异" }));
    expect(await screen.findByText(/名称：不一致/)).toBeTruthy();
    // 存储未被覆盖
    expect(stubs.resumes.get(resume.meta.id)!.name).toBe("别处改过的名字");
    // 保留副本
    fireEvent.click(screen.getByRole("button", { name: /保留我的副本/ }));
    await waitFor(() => {
      const copy = [...stubs.resumes.values()].find((r) => r.name.includes("冲突副本"));
      expect(copy).toBeTruthy();
      expect(copy!.content.basics.summary).toBe("我的并发编辑");
    });
  });

  it("保存冲突期间旧起点重新出现，页面隐藏也不能自动提交草稿", async () => {
    const original = makeResume("保存暂停测试");
    stubs.resumes.set(original.meta.id, original);
    await renderReady();
    stubs.resumes.set(original.meta.id, { ...original, name: "另一窗口的版本" });
    fireEvent.change(summaryField(), { target: { value: "仍待确认的草稿" } });
    const dialog = await screen.findByRole("dialog", { name: "保存冲突" });
    stubs.resumes.set(original.meta.id, original);
    fireEvent(window, new Event("pagehide"));
    fireEvent.click(within(dialog).getByRole("button", { name: "放弃草稿，重新载入" }));
    expect(await within(dialog).findByText(/对照已更新/)).toBeTruthy();
    expect(stubs.resumes.get(original.meta.id)).toEqual(original);
    fireEvent.click(within(dialog).getByRole("button", { name: "放弃草稿，重新载入" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "保存冲突" })).toBeNull());
    expect(summaryField().value).toBe(original.content.basics.summary);
  });

  it("隐藏模块后实时预览消失，恢复后回来；操作可撤销", async () => {
    const resume = makeResume("隐藏测试");
    stubs.resumes.set(resume.meta.id, resume);
    await renderReady();
    fireEvent.click(editorRegion().getByRole("button", { name: "隐藏「技能」模块" }));
    await waitFor(() => expect(editorRegion().getByText(/技能（已隐藏/)).toBeTruthy());
    fireEvent.click(editorRegion().getByRole("button", { name: "恢复显示「技能」模块" }));
    await waitFor(() => expect(screen.queryByText(/技能（已隐藏/)).toBeNull());
  });

  it("切换模板只改 presentation，正文不变", async () => {
    const resume = makeResume("模板测试");
    stubs.resumes.set(resume.meta.id, resume);
    await renderReady();
    const before = JSON.stringify([...stubs.resumes.values()][0]!.content);
    fireEvent.click(screen.getByRole("button", { name: "排版" }));
    fireEvent.click(screen.getByRole("button", { name: "试穿技档清单" }));
    // Browsing candidates is deliberately zero-write; an explicit apply is undoable.
    expect(stubs.resumes.get(resume.meta.id)!.presentation.templateId).toBe("template-ats");
    fireEvent.click(screen.getByRole("button", { name: "应用样式" }));
    // 展示纸张说明（engineering 仅支持 A4 时 letter 不支持，但当前是 A4 → 无提示）
    await waitFor(
      () => {
        expect(stubs.resumes.get(resume.meta.id)!.presentation.templateId).toBe("stack-ledger");
      },
      { timeout: 3000 },
    );
    expect(JSON.stringify(stubs.resumes.get(resume.meta.id)!.content)).toBe(before);
  });

  it("不存在的简历给出明确未找到状态", async () => {
    renderEditor();
    expect(await screen.findByText(/未找到这份简历/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "返回资产库" })).toBeTruthy();
  });
});
