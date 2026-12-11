// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BusinessGateway } from "@jdlens/local-data";
import { ToastProvider } from "../../_components/Toast";
import { MatchHomeClient } from "../_components/MatchHomeClient";

const navigation = vi.hoisted(() => ({ search: "", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => navigation,
  useSearchParams: () => new URLSearchParams(navigation.search),
}));

function setup(search: string, archiveAtRead = false) {
  navigation.search = search;
  navigation.push.mockReset();
  window.history.replaceState(null, "", `/app/match${search ? `?${search}` : ""}`);
  const active = { meta: { id: "active", archivedAt: null }, title: "活动岗位", company: "示例公司" };
  const archived = { meta: { id: "archived", archivedAt: "2026-01-01T00:00:00Z" }, title: "归档岗位", company: "示例公司" };
  const save = vi.fn();
  const gateway = {
    list: async (collection: string) => collection === "jds" ? [active, archived] : [{ meta: { id: "resume", archivedAt: null }, name: "示例简历" }],
    listTaskStates: async () => [],
    get: async (collection: string) => collection === "resumes" ? { meta: { id: "resume", archivedAt: null }, name: "示例简历" } : archiveAtRead ? archived : active,
    saveTaskState: save,
  } as unknown as BusinessGateway;
  render(<ToastProvider><MatchHomeClient gateway={gateway} /></ToastProvider>);
  return { save };
}
afterEach(cleanup);

describe("JD 上下文预选", () => {
  it("仅选择有效活动岗位，允许用户改选并更新可收藏地址", async () => {
    const { save } = setup("jd=active");
    const select = await screen.findByRole("combobox", { name: "目标 JD" }) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe("active"));
    expect(screen.queryByRole("option", { name: /归档岗位/ })).toBeNull();
    expect(save).not.toHaveBeenCalled();
    fireEvent.change(select, { target: { value: "" } });
    expect(select.value).toBe("");
    expect(new URL(window.location.href).searchParams.has("jd")).toBe(false);
  });
  it.each(["jd=missing", "jd=archived", "jd=active&jd=archived", ""]) ("拒绝无效或归档来源 %s", async query => {
    const { save } = setup(query);
    const select = await screen.findByRole("combobox", { name: "目标 JD" }) as HTMLSelectElement;
    expect(select.value).toBe("");
    expect(save).not.toHaveBeenCalled();
  });
  it("延迟读取期间锁定来源并防止重复创建，失败后恢复选择", async () => {
    navigation.search = "jd=active"; navigation.push.mockReset();
    let rejectRead!: (error: Error) => void;
    const pendingRead = new Promise<never>((_resolve, reject) => { rejectRead = reject; });
    const get = vi.fn(() => pendingRead);
    const save = vi.fn();
    const jd = { meta: { id: "active", archivedAt: null }, title: "活动岗位", company: "示例公司" };
    const gateway = { list: async (collection: string) => collection === "jds" ? [jd] : [{ meta: { id: "resume", archivedAt: null }, name: "示例简历" }], listTaskStates: async () => [], get, saveTaskState: save } as unknown as BusinessGateway;
    render(<ToastProvider><MatchHomeClient gateway={gateway} /></ToastProvider>);
    const jdSelect = await screen.findByRole("combobox", { name: "目标 JD" }) as HTMLSelectElement;
    await waitFor(() => expect(jdSelect.value).toBe("active"));
    const resumeSelect = screen.getByRole("combobox", { name: "母版简历" }) as HTMLSelectElement;
    fireEvent.change(resumeSelect, { target: { value: "resume" } });
    const createButton = screen.getByRole("button", { name: "创建并进入工作区" }) as HTMLButtonElement;
    fireEvent.click(createButton); fireEvent.submit(createButton.closest("form")!);
    expect(get).toHaveBeenCalledTimes(2);
    expect(jdSelect.disabled).toBe(true);
    expect(resumeSelect.disabled).toBe(true);
    expect(createButton.disabled).toBe(true);
    await act(async () => rejectRead(new Error("合成读取失败")));
    await screen.findByText(/创建匹配任务失败/);
    expect(jdSelect.disabled).toBe(false);
    expect(resumeSelect.disabled).toBe(false);
    expect(createButton.disabled).toBe(false);
    expect(save).not.toHaveBeenCalled();
  });

  it("选择后来源被归档时拒绝创建任务", async () => {
    const { save } = setup("jd=active", true);
    const select = await screen.findByRole("combobox", { name: "目标 JD" }) as HTMLSelectElement;
    await waitFor(() => expect(select.value).toBe("active"));
    fireEvent.change(screen.getByRole("combobox", { name: "母版简历" }), { target: { value: "resume" } });
    fireEvent.click(screen.getByRole("button", { name: "创建并进入工作区" }));
    await screen.findByText("该 JD 已删除或归档，请选择可用岗位");
    expect(save).not.toHaveBeenCalled();
    expect(navigation.push).not.toHaveBeenCalled();
  });
});
