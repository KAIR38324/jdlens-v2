// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ContractClient } from "@jdlens/contract-client";
import type { JD } from "@jdlens/contract-client/generated";
import type { BusinessGateway } from "@jdlens/local-data";
import fixture from "../../../../packages/contracts/fixtures/v2/common/jd-complete.json";
import { bindBrowserNetworkEvents, getNetworkStatus, reportApiSuccess, reportApiTransportFailure } from "../app/_lib/network-status";
import { ToastProvider } from "../app/_components/Toast";
import { JdDetailClient } from "../app/jds/[id]/_components/JdDetailClient";

const state = vi.hoisted(() => ({ staleSnapshot: false, activate: vi.fn() }));
vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "22222222-2222-4222-8222-222222222222" }),
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams("tab=profile"),
}));
vi.mock("../app/_lib/runtime", () => ({ setActiveAiConfigId: state.activate }));
vi.mock("../app/_lib/use-network-status", async (importOriginal) => {
  const real = await importOriginal<typeof import("../app/_lib/use-network-status")>();
  return { useNetworkStatus: () => {
    const status = real.useNetworkStatus();
    // Model a rendered online snapshot lagging behind the actual singleton.
    return state.staleSnapshot ? "online" : status;
  } };
});

let unbind: () => void;
beforeEach(() => { state.staleSnapshot = false; state.activate.mockClear(); unbind = bindBrowserNetworkEvents(); act(() => reportApiSuccess()); });
afterEach(() => { cleanup(); unbind(); act(() => reportApiSuccess()); });
function offline() { act(() => window.dispatchEvent(new Event("offline"))); }
function online() { act(() => reportApiSuccess()); }
function button(name: string | RegExp) { return screen.getByRole("button", { name }) as HTMLButtonElement; }
async function setup(raw = false) {
  let jd = structuredClone(fixture) as JD;
  if (raw) jd.parseStatus = "raw";
  const saveTask = vi.fn().mockResolvedValue(undefined);
  const update = vi.fn(async (_collection: string, next: JD, revision: number) => {
    expect(revision).toBe(jd.meta.revision);
    jd = { ...next, meta: { ...next.meta, revision: revision + 1 } };
    return { status: "ok", entity: jd };
  });
  const gateway = { get: async () => jd, update, saveTaskState: saveTask } as unknown as BusinessGateway;
  const analyze = vi.fn().mockRejectedValue(new Error("合成可重试失败"));
  render(<ToastProvider><JdDetailClient gateway={gateway} client={{ analyzeJd: analyze } as unknown as ContractClient}
    checkAiProvider={async () => ({ configId: "synthetic", invocation: { providerId: "kimi", model: "synthetic" } })} /></ToastProvider>);
  await waitFor(() => expect(button(/^(开始分析|重新分析)$/).disabled).toBe(false));
  return { read: () => structuredClone(jd), saveTask, update, analyze };
}

describe("QA1-B02 JD analysis connectivity boundary", () => {
  it.each(["offline", "unreachable"])("%s disables analysis, retains local editing and needs explicit retry after reconnect", async (status) => {
    const api = await setup(status === "offline"); const before = api.read();
    if (status === "offline") offline(); else act(() => reportApiTransportFailure());
    expect(button(/^(开始分析|重新分析)$/).disabled).toBe(true);
    expect(screen.getByText(/分析需要联网/)).toBeTruthy();
    fireEvent.click(button(/^(开始分析|重新分析)$/));
    expect(api.analyze).not.toHaveBeenCalled(); expect(api.saveTask).not.toHaveBeenCalled();
    const card = screen.getByText("公司", { selector: "span" }).closest("div")!.parentElement!;
    fireEvent.click(within(card).getByRole("button", { name: "编辑" }));
    fireEvent.change(screen.getByRole("dialog").querySelector("input")!, { target: { value: "离线本地修改" } });
    fireEvent.click(button("保存")); await waitFor(() => expect(api.update).toHaveBeenCalledTimes(1));
    expect(api.read().rawText).toBe(before.rawText); expect(api.read().hardSkills).toEqual(before.hardSkills);
    expect(api.read().company).toBe("离线本地修改");
    online(); expect(button(/^(开始分析|重新分析)$/).disabled).toBe(false);
    expect(api.analyze).not.toHaveBeenCalled(); expect(api.saveTask).not.toHaveBeenCalled();
    fireEvent.click(button(/^(开始分析|重新分析)$/)); await screen.findByText("分析失败（NETWORK）");
    expect(api.analyze).toHaveBeenCalledTimes(1); expect(api.saveTask).toHaveBeenCalled();
  });

  it("disables failed-analysis retry while offline and preserves the failure until explicit online retry", async () => {
    const api = await setup(); fireEvent.click(button("重新分析"));
    await screen.findByText("分析失败（NETWORK）"); const writes = api.saveTask.mock.calls.length;
    offline(); expect(button("重试分析").disabled).toBe(true);
    fireEvent.click(button("重试分析")); expect(api.analyze).toHaveBeenCalledTimes(1); expect(api.saveTask).toHaveBeenCalledTimes(writes);
    online(); expect(button("重试分析").disabled).toBe(false); expect(api.analyze).toHaveBeenCalledTimes(1);
    expect(screen.getByText("分析失败（NETWORK）")).toBeTruthy();
    fireEvent.click(button("重试分析")); await waitFor(() => expect(api.analyze).toHaveBeenCalledTimes(2));
  });

  it("checks the live singleton at click time even when the rendered snapshot is still online", async () => {
    const api = await setup(); state.staleSnapshot = true; offline();
    expect(getNetworkStatus()).toBe("offline"); expect(button("重新分析").disabled).toBe(false);
    fireEvent.click(button("重新分析"));
    expect(state.activate).not.toHaveBeenCalled(); expect(api.analyze).not.toHaveBeenCalled(); expect(api.saveTask).not.toHaveBeenCalled();
    expect(api.read()).toEqual(fixture);
  });
});
