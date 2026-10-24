// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { FileParseResult, ImportTask } from "@jdlens/contract-client/generated";
import type { TaskStateRow } from "@jdlens/local-data";
import { TaskStateConflictError } from "@jdlens/local-data";
import { emptyResumeContent } from "@jdlens/domain";
import { bindBrowserNetworkEvents, reportApiSuccess, reportApiTransportFailure } from "../../../_lib/network-status";

const state = vi.hoisted(() => ({
  rows: new Map<string, TaskStateRow>(), parse: vi.fn(), structure: vi.fn(),
  beforeSave: null as null | ((stage: string) => void), stamp: 0, unbind: () => {},
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("../../../_lib/runtime", () => {
  const gateway = {
    purgeExpiredTaskStates: async () => 0,
    getResumableTaskStates: async () => [...state.rows.values()],
    saveTaskStateCAS: async (row: Omit<TaskStateRow, "updatedAt">, expected: string | null) => {
      const current = state.rows.get(row.id)?.updatedAt ?? null;
      if (current !== expected) throw new TaskStateConflictError(row.id, expected, current);
      state.beforeSave?.(row.status);
      const saved = { ...row, updatedAt: new Date(Date.UTC(2026, 9, 16, 0, 0, 0, ++state.stamp)).toISOString() };
      state.rows.set(row.id, saved);
      return saved;
    },
    subscribeBroadcast: () => () => {},
  };
  return {
    getBusinessGateway: () => gateway,
    getSecretsGateway: () => ({ listMasked: async () => [{ id: "synthetic", providerId: "kimi", model: "synthetic", hasApiKey: true, isDefault: true }] }),
    setActiveAiConfigId: vi.fn(),
    getContractClient: () => ({ parseResumeFile: state.parse, structureResume: state.structure }),
  };
});
import { ImportClient } from "../_components/ImportClient";

const PARSE: FileParseResult = {
  mediaType: "application/pdf", sizeBytes: 100, pageCount: 1,
  blocks: [{ blockId: "33333333-3333-4333-8333-333333333333", blockIndex: 0, pageNumber: 1, text: "本机合成原文", confidence: 1, warnings: [] }], warnings: [],
};
const bridge = () => ({ version: 1, protect: vi.fn(), unprotect: vi.fn() });
function onlineHint(value: boolean) { Object.defineProperty(navigator, "onLine", { configurable: true, value }); }
function offline() { act(() => { onlineHint(false); window.dispatchEvent(new Event("offline")); }); }
function button(name: string) { return screen.getByRole("button", { name }) as HTMLButtonElement; }
function task(): ImportTask { return ([...state.rows.values()][0]!.payload as { task: ImportTask }).task; }
async function select() {
  await screen.findByRole("button", { name: "选择文件" });
  fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [new File(["%PDF-1.7 synthetic"], "synthetic.pdf", { type: "application/pdf" })] } });
  await screen.findByRole("button", { name: "开始解析" });
  await waitFor(() => expect(task().stage).toBe("selected"));
}
async function start() {
  await select();
  await waitFor(() => expect(button("开始解析").disabled).toBe(false));
  fireEvent.click(button("开始解析"));
}
beforeEach(() => {
  state.rows.clear(); state.stamp = 0; state.beforeSave = null;
  window.jdlensDesktop = bridge(); onlineHint(true);
  state.unbind = bindBrowserNetworkEvents(); act(() => reportApiSuccess());
  state.parse.mockReset().mockImplementation(async () => { reportApiSuccess(); return { data: PARSE }; });
  state.structure.mockReset().mockResolvedValue({ draft: emptyResumeContent(), fieldEvidence: [], confidence: 1, warnings: [], unclassifiedFragments: [] });
});
afterEach(() => { cleanup(); state.unbind(); delete window.jdlensDesktop; onlineHint(true); act(() => reportApiSuccess()); });

describe("desktop local parsing stays separate from external AI connectivity", () => {
  it("parses offline only after a click, keeps manual edits, and does not auto-run AI on local success or reconnection", async () => {
    offline(); render(<ImportClient />); await select();
    expect(button("开始解析").disabled).toBe(false);
    expect(state.parse).not.toHaveBeenCalled();
    expect(screen.queryByText(/文件解析和 AI 结构化需要联网/)).toBeNull();
    fireEvent.click(button("开始解析"));
    await screen.findByRole("heading", { name: "完善母版" });
    expect(state.parse).toHaveBeenCalledTimes(1); expect(state.structure).not.toHaveBeenCalled();
    expect(button("使用 AI 重新结构化").disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(/姓名/), { target: { value: "离线本机姓名" } });
    await waitFor(() => expect(task().reviewDraft?.basics.fullName).toBe("离线本机姓名"));
    expect(task().parseResult).toEqual(PARSE);
    act(() => { onlineHint(true); window.dispatchEvent(new Event("online")); });
    expect(state.parse).toHaveBeenCalledTimes(1); expect(state.structure).not.toHaveBeenCalled();
    fireEvent.click(button("使用 AI 重新结构化"));
    await waitFor(() => expect(state.structure).toHaveBeenCalledTimes(1));
  });

  it.each([undefined, { version: 1 }, { version: 2, protect: vi.fn(), unprotect: vi.fn() }])("does not bypass the Web offline gate for an absent or invalid bridge (%j)", async (value) => {
    if (value === undefined) delete window.jdlensDesktop; else window.jdlensDesktop = value;
    offline(); render(<ImportClient />); await select();
    expect(button("开始解析").disabled).toBe(true);
    fireEvent.click(button("开始解析")); expect(state.parse).not.toHaveBeenCalled();
  });

  it("retries a failed local parse offline with the same selected File and no AI request", async () => {
    state.parse.mockRejectedValueOnce(new Error("synthetic local parse failure"));
    offline(); render(<ImportClient />); await start();
    await screen.findByRole("region", { name: "导入失败" });
    expect(button("重试解析").disabled).toBe(false);
    fireEvent.click(button("重试解析")); await screen.findByRole("heading", { name: "完善母版" });
    expect(state.parse).toHaveBeenCalledTimes(2);
    expect(state.parse.mock.calls[1]![0].file).toBe(state.parse.mock.calls[0]![0].file);
    expect(state.structure).not.toHaveBeenCalled();
  });

  it("rechecks bridge validity immediately before uploading", async () => {
    offline(); state.beforeSave = stage => { if (stage === "uploading") window.jdlensDesktop = { version: 1 }; };
    render(<ImportClient />); await start();
    await screen.findByRole("region", { name: "导入失败" });
    expect(state.parse).not.toHaveBeenCalled(); expect(state.structure).not.toHaveBeenCalled();
    expect(task().stage).toBe("failed");
  });

  it("does not treat local API success as permission for automatic AI after an unreachable start", async () => {
    act(() => reportApiTransportFailure()); render(<ImportClient />); await start();
    await screen.findByRole("heading", { name: "完善母版" });
    expect(state.parse).toHaveBeenCalledTimes(1); expect(state.structure).not.toHaveBeenCalled();
  });

  it("rechecks the browser hint after parsing even when local success overwrites the monitor status", async () => {
    state.parse.mockImplementationOnce(async () => { offline(); reportApiSuccess(); return { data: PARSE }; });
    render(<ImportClient />); await start(); await screen.findByRole("heading", { name: "完善母版" });
    expect(state.structure).not.toHaveBeenCalled();
    expect(button("使用 AI 重新结构化").disabled).toBe(true);
  });

  it.each([false, true])("requires explicit AI after an offline/online cycle during a pending local parse (batched=%s)", async (batched) => {
    let release!: () => void;
    state.parse.mockImplementationOnce(async () => {
      await new Promise<void>(resolve => { release = resolve; });
      reportApiSuccess(); return { data: PARSE };
    });
    render(<ImportClient />); await start();
    await waitFor(() => expect(state.parse).toHaveBeenCalledTimes(1));
    const reconnect = () => { onlineHint(true); window.dispatchEvent(new Event("online")); };
    if (batched) {
      act(() => { onlineHint(false); window.dispatchEvent(new Event("offline")); reconnect(); });
    } else {
      offline(); act(reconnect);
    }
    expect(state.structure).not.toHaveBeenCalled();
    await act(async () => { release(); });
    await screen.findByRole("heading", { name: "完善母版" });
    expect(task().parseResult).toEqual(PARSE);
    expect(navigator.onLine).toBe(true);
    expect(state.structure).not.toHaveBeenCalled();
    expect(button("使用 AI 重新结构化").disabled).toBe(false);
    fireEvent.click(button("使用 AI 重新结构化"));
    await waitFor(() => expect(state.structure).toHaveBeenCalledTimes(1));
    expect(state.parse).toHaveBeenCalledTimes(1);
  });

  it("also stops automatic AI when offline/online occurs while the structuring stage is being saved", async () => {
    state.beforeSave = stage => {
      if (stage === "structuring") {
        onlineHint(false); window.dispatchEvent(new Event("offline"));
        onlineHint(true); window.dispatchEvent(new Event("online"));
      }
    };
    render(<ImportClient />); await start();
    await screen.findByText("AI 结构化被中断");
    expect(task().parseResult).toEqual(PARSE); expect(state.structure).not.toHaveBeenCalled();
    state.beforeSave = null;
    fireEvent.click(button("重试 AI 结构化"));
    await waitFor(() => expect(state.structure).toHaveBeenCalledTimes(1));
  });

  it("preserves the Web import behavior when a request finishes after an offline/online cycle", async () => {
    delete window.jdlensDesktop;
    let release!: () => void;
    state.parse.mockImplementationOnce(async () => {
      await new Promise<void>(resolve => { release = resolve; });
      reportApiSuccess(); return { data: PARSE };
    });
    render(<ImportClient />); await start();
    await waitFor(() => expect(state.parse).toHaveBeenCalledTimes(1));
    offline(); act(() => { onlineHint(true); window.dispatchEvent(new Event("online")); });
    await act(async () => { release(); });
    await waitFor(() => expect(state.structure).toHaveBeenCalledTimes(1));
    expect(state.parse).toHaveBeenCalledTimes(1);
  });
});
