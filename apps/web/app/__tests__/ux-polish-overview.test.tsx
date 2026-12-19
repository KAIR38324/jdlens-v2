// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const stubs = vi.hoisted(() => ({
  fail: false,
  empty: false,
  backup: Promise.resolve<unknown>(null),
  drafts: Promise.resolve({ items: [] }),
  applications: [] as unknown[],
}));

vi.mock("../app/_lib/runtime", () => ({ getBusinessGateway: () => ({
  list: async (collection: string) => {
    if (stubs.fail) throw new Error("unavailable");
    if (collection === "applications") return stubs.applications;
    return collection === "resumes" && !stubs.empty ? [{ name: "Synthetic resume", status: "active", meta: { id: "synthetic", archivedAt: null, updatedAt: "2026-10-01T00:00:00Z" } }] : [];
  },
  getMeta: () => stubs.backup,
}) }));
vi.mock("../app/resumes/new/_lib/draft-storage", () => ({ loadResumableDrafts: () => stubs.drafts, discardDraft: vi.fn() }));

import { OverviewPanel } from "../app/_components/OverviewPanel";

beforeEach(() => { stubs.fail = false; stubs.empty = false; stubs.applications = []; stubs.backup = Promise.resolve(null); stubs.drafts = Promise.resolve({ items: [] }); });
afterEach(cleanup);

describe("overview loading truthfulness", () => {
  it("offers the existing reminder panel only for actual reminders, counting mixed kinds", async () => {
    const base = { company: "虚构公司", position: "工程师", status: "applied", events: [], nextStepType: "interview", nextStepAt: null, meta: { id: "one", archivedAt: null, updatedAt: "2000-01-01T00:00:00Z" } };
    stubs.applications = [
      { ...base, nextStepAt: "2000-01-02T00:00:00Z" },
      { ...base, meta: { ...base.meta, id: "two" } },
      { ...base, meta: { ...base.meta, id: "archived", archivedAt: "2000-01-01T00:00:00Z" } },
    ];
    render(<OverviewPanel />);
    const reminder = await screen.findByRole("link", { name: "查看 3 条投递提醒" });
    expect(reminder.getAttribute("href")).toBe("/app/applications?reminders=1");
    const recent = screen.getByRole("link", { name: "继续编辑" });
    expect(recent.className).toContain("jd-btn--primary");
    expect(recent.compareDocumentPosition(reminder) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it("offers one primary first-resume action for an empty library", async () => {
    stubs.empty = true;
    render(<OverviewPanel />);
    const action = await screen.findByRole("link", { name: "新建母版简历" });
    expect(action.getAttribute("href")).toBe("/app/resumes/new");
    expect(screen.getByRole("link", { name: "导入文件" }).getAttribute("href")).toBe("/app/resumes/import");
    expect(screen.getAllByRole("link", { name: "新建母版简历" })).toHaveLength(1);
    expect(screen.getByRole("link", { name: "JD 库" }).getAttribute("href")).toBe("/app/jds");
    expect(screen.queryByRole("link", { name: /投递提醒/ })).toBeNull();
  });

  it("puts the unfinished wizard before the recent resume and preserves its edit route", async () => {
    stubs.drafts = Promise.resolve({ items: [{ draft: { taskId: "draft-1", currentStep: 2, updatedAt: "2026-10-01T00:00:00Z" }, rowUpdatedAt: "stamp" }] } as never);
    render(<OverviewPanel />);
    const wizard = await screen.findByRole("link", { name: "继续向导" });
    const recent = screen.getByRole("link", { name: "继续编辑" });
    expect(wizard.compareDocumentPosition(recent) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(recent.getAttribute("href")).toBe("/app/resumes/synthetic/edit");
  });
  it("waits for both summary and continuation before revealing the final layout", async () => {
    let resolveDrafts!: (value: { items: [] }) => void;
    stubs.drafts = new Promise((resolve) => { resolveDrafts = resolve; });
    stubs.backup = Promise.resolve("2026-10-01T00:00:00Z");
    render(<OverviewPanel />);
    await act(async () => { await Promise.resolve(); });
    expect(screen.queryByRole("heading", { name: "总览" })).toBeNull();
    expect(screen.queryByRole("region", { name: "继续上次任务" })).toBeNull();
    expect(screen.queryByText(/还没有本地备份/)).toBeNull();
    await act(async () => { resolveDrafts({ items: [] }); });
    await screen.findByRole("heading", { name: "总览" });
    expect(screen.getByRole("region", { name: "继续上次任务" })).toBeTruthy();
    expect(screen.getByText(/上次本地备份/)).toBeTruthy();
  });

  it("keeps a read error visible and retries without inventing an empty overview", async () => {
    stubs.fail = true;
    render(<OverviewPanel />);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("读取失败");
    expect(screen.queryByText(/还没有本地备份/)).toBeNull();
    stubs.fail = false;
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
    expect(await screen.findByRole("region", { name: "继续上次任务" })).toBeTruthy();
    expect(screen.queryByText(/后续里程碑/)).toBeNull();
  });
});
