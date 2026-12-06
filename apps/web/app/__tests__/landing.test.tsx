// @vitest-environment jsdom
/**
 * F01 tests: returning-user "continue" panel (explicit click only, never
 * auto-redirect) and the no-JavaScript SSR smoke for the landing page.
 */
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Resume, WizardDraft } from "@jdlens/contract-client/generated";
import { computeCompleteness, createWizardDraft, emptyResumeContent } from "@jdlens/domain";

const stubs = vi.hoisted(() => {
  const resumes = new Map<string, Resume>();
  const taskStates = new Map<string, Record<string, unknown>>();
  return {
    resumes,
    taskStates,
    reset() {
      resumes.clear();
      taskStates.clear();
    },
  };
});

vi.mock("../app/_lib/runtime", () => ({
  getBusinessGateway: () => ({
    getResumableTaskStates: async (kind: string) =>
      [...stubs.taskStates.values()].filter((row) => row.kind === kind),
    deleteTaskState: async (id: string) => stubs.taskStates.delete(id),
    // CAS 语义与真实 BusinessGateway.deleteTaskStateCAS 一致
    deleteTaskStateCAS: async (id: string, expected: string | null) => {
      const existing = stubs.taskStates.get(id) as { updatedAt?: string } | undefined;
      if ((existing?.updatedAt ?? null) !== expected) {
        const { TaskStateConflictError } = await import("@jdlens/local-data");
        throw new TaskStateConflictError(id, expected, existing?.updatedAt ?? null);
      }
      if (!existing) return false;
      stubs.taskStates.delete(id);
      return true;
    },
    list: async () => [...stubs.resumes.values()],
  }),
  getSecretsGateway: () => ({ listMasked: async () => [] }),
  getContractClient: () => ({}),
}));

import { ContinuePanel } from "../_components/ContinuePanel";
import LandingPage from "../page";

function makeResume(name: string, updatedAt: string): Resume {
  const content = emptyResumeContent();
  content.basics.fullName = "张三";
  return {
    meta: {
      id: crypto.randomUUID(),
      schemaVersion: "2.0.0",
      revision: 1,
      createdAt: updatedAt,
      updatedAt,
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

function seedDraft(): WizardDraft {
  const draft = createWizardDraft("2026-08-01T00:00:00.000Z", {
    masterResumeName: "未完成的母版",
    templateId: "template-ats",
  });
  draft.currentStep = 2;
  draft.content.basics.fullName = "张三";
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

beforeEach(() => stubs.reset());
afterEach(() => cleanup());

describe("首次使用与返回用户（F01）", () => {
  it("首次访问者不看到继续面板", async () => {
    render(<ContinuePanel />);
    await waitFor(() => {
      // effect resolves with empty data; panel stays unmounted
      expect(screen.queryByText("欢迎回来")).toBeNull();
    });
  });

  it("返回用户看到草稿与最近简历，只有点击才继续", async () => {
    seedDraft();
    stubs.resumes.set("r1", makeResume("我的母版", "2026-08-10T00:00:00.000Z"));
    render(<ContinuePanel />);
    expect(await screen.findByText("欢迎回来")).toBeTruthy();
    const continueWizard = screen.getByRole("link", { name: "继续向导" });
    expect(continueWizard.getAttribute("href")).toBe("/app/resumes/new");
    const continueEdit = screen.getByRole("link", { name: "继续编辑" });
    expect(continueEdit.getAttribute("href")).toMatch(/^\/app\/resumes\/.+\/edit$/);
    // 页面未自动跳转：链接只是渲染出来，等待用户主动点击
  });

  it("用户可明确丢弃草稿", async () => {
    const draft = seedDraft();
    render(<ContinuePanel />);
    fireEvent.click(await screen.findByRole("button", { name: "丢弃草稿" }));
    const dialog = await screen.findByRole("dialog", { name: "丢弃向导草稿" });
    expect(stubs.taskStates.has(draft.taskId)).toBe(true);
    fireEvent.click(within(dialog).getByRole("button", { name: "确认丢弃" }));
    await waitFor(() => expect(stubs.taskStates.has(draft.taskId)).toBe(false));
    await waitFor(() => expect(screen.queryByText(/未完成的母版向导/)).toBeNull());
  });

  it("取消或另一窗口更新草稿时保留原草稿", async () => {
    const draft = seedDraft();
    render(<ContinuePanel />);
    fireEvent.click(await screen.findByRole("button", { name: "丢弃草稿" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "取消" }));
    expect(stubs.taskStates.has(draft.taskId)).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "丢弃草稿" }));
    stubs.taskStates.set(draft.taskId, { ...stubs.taskStates.get(draft.taskId), updatedAt: "2026-08-02T00:00:00.000Z" });
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "确认丢弃" }));
    expect(await screen.findByRole("alert")).toHaveProperty("textContent", expect.stringContaining("其他页面更新"));
    expect(stubs.taskStates.has(draft.taskId)).toBe(true);
    expect(screen.getByRole("button", { name: "丢弃草稿" })).toBeTruthy();
  });
});

describe("Landing SSR（JavaScript 禁用冒烟）", () => {
  it("服务端直出包含 noscript 说明、产品预览与隐私/部署链接", () => {
    const html = renderToString(<LandingPage />);
    expect(html).toContain("noscript");
    expect(html).toContain("禁用 JavaScript");
    expect(html).toContain("真实产品预览");
    expect(html).toContain("开源部署");
    expect(html).toContain("/privacy");
    expect(html).toContain("/docs");
    // 四步闭环与 FAQ 在无 JS 时仍可读
    expect(html).toContain("四步闭环");
    expect(html).toContain("常见问题");
  });
});
