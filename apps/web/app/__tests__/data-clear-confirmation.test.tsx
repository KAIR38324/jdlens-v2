// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const gateways = vi.hoisted(() => ({
  clearAll: vi.fn<() => Promise<void>>(),
  secrets: vi.fn(),
}));

vi.mock("../app/_lib/runtime", () => ({
  getBusinessGateway: () => ({ clearAll: gateways.clearAll, getMeta: async () => undefined, historyLibraryStatus: async () => ({ enabled: false, canActivate: false, oldEntries: 0 }), subscribeBroadcast: () => () => {} }),
  getSecretsGateway: gateways.secrets,
}));

import { BackupPanel } from "../app/data/_components/BackupPanel";
import { ToastProvider } from "../app/_components/Toast";

function openClearDialog() {
  fireEvent.click(screen.getByRole("button", { name: "清除全部业务数据…" }));
  return within(screen.getByRole("dialog"));
}

beforeEach(() => {
  gateways.clearAll.mockReset().mockResolvedValue(undefined);
  gateways.secrets.mockReset();
  render(<ToastProvider><BackupPanel /></ToastProvider>);
});

afterEach(cleanup);

describe("F13 irreversible business data clear confirmation", () => {
  it("requires the exact disclosed phrase; empty, wrong and near matches cannot clear", async () => {
    const dialog = openClearDialog();
    expect(screen.getByRole("dialog").textContent).toContain("不可撤销");
    expect(screen.getByRole("dialog").textContent).toContain("API Key 保存在独立密钥库，不受此操作影响");
    const field = dialog.getByRole("textbox", { name: "请输入“永久清除”以确认" });
    const clear = dialog.getByRole("button", { name: "永久清除" });
    expect((clear as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(clear);
    for (const value of ["清除", "永久清楚", " 永久清除", "永久清除 ", "永久清除！", ""]) {
      fireEvent.change(field, { target: { value } });
      expect((clear as HTMLButtonElement).disabled).toBe(true);
      fireEvent.click(clear);
    }
    expect(gateways.clearAll).not.toHaveBeenCalled();

    fireEvent.change(field, { target: { value: "永久清除" } });
    expect((clear as HTMLButtonElement).disabled).toBe(false);
    fireEvent.change(field, { target: { value: "" } });
    expect((clear as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(field, { target: { value: "永久清除" } });
    fireEvent.click(clear);
    await screen.findByText("本设备上的业务数据已清除");
    expect(gateways.clearAll).toHaveBeenCalledTimes(1);
    expect(gateways.secrets).not.toHaveBeenCalled();
  });

  it.each(["cancel", "escape", "backdrop"])("%s dismisses without clearing and reopening discards the phrase", (dismissal) => {
    const dialog = openClearDialog();
    fireEvent.change(dialog.getByRole("textbox"), { target: { value: "永久清除" } });
    if (dismissal === "cancel") fireEvent.click(dialog.getByRole("button", { name: "取消" }));
    else if (dismissal === "escape") fireEvent.keyDown(document, { key: "Escape" });
    else {
      const backdrop = screen.getByRole("dialog").parentElement!;
      for (const type of ["pointerdown", "pointerup"]) {
        fireEvent(backdrop, Object.assign(new MouseEvent(type, { bubbles: true }), { pointerId: 1, isPrimary: true }));
      }
      fireEvent.click(backdrop);
    }
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(gateways.clearAll).not.toHaveBeenCalled();
    const reopened = openClearDialog();
    expect((reopened.getByRole("textbox") as HTMLInputElement).value).toBe("");
    expect((reopened.getByRole("button", { name: "永久清除" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("blocks another clear while pending and requires a new phrase after a failed clear", async () => {
    let rejectClear!: (reason: Error) => void;
    gateways.clearAll.mockImplementationOnce(() => new Promise<void>((_resolve, reject) => { rejectClear = reject; }));
    const dialog = openClearDialog();
    fireEvent.change(dialog.getByRole("textbox"), { target: { value: "永久清除" } });
    fireEvent.click(dialog.getByRole("button", { name: "永久清除" }));
    const trigger = screen.getByRole("button", { name: "清除全部业务数据…" });
    expect((trigger as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(trigger);
    expect(gateways.clearAll).toHaveBeenCalledTimes(1);
    rejectClear(new Error("synthetic write failure"));
    await screen.findByText("清除失败");
    await waitFor(() => expect((trigger as HTMLButtonElement).disabled).toBe(false));
    const reopened = openClearDialog();
    expect((reopened.getByRole("textbox") as HTMLInputElement).value).toBe("");
    fireEvent.click(reopened.getByRole("button", { name: "永久清除" }));
    expect(gateways.clearAll).toHaveBeenCalledTimes(1);
  });
});
