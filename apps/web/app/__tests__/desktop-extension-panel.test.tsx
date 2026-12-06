// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DesktopExtensionPanel } from "../app/help/_components/DesktopExtensionPanel";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete window.jdlensDesktop;
});

describe("desktop extension connection", () => {
  it("distinguishes unavailable status and requires confirmation before revoke", async () => {
    window.jdlensDesktop = {};
    const fetcher = vi.fn().mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce({ ok: true, json: async () => ({ paired: 0 }) });
    vi.stubGlobal("fetch", fetcher);
    render(<DesktopExtensionPanel />);
    await screen.findByText("扩展连接状态不可用");
    fireEvent.click(screen.getByRole("button", { name: "断开所有扩展" }));
    let dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "取消" }));
    expect(fetcher).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "断开所有扩展" }));
    dialog = within(screen.getByRole("dialog"));
    fireEvent.click(dialog.getByRole("button", { name: "断开所有扩展" }));
    await screen.findByText("所有扩展连接和未确认草稿已清除。已有 JD 不受影响。");
    expect(JSON.parse(fetcher.mock.calls[1]![1].body)).toEqual({ action: "revoke" });
  });

  it("never copies an expired code even if the expiry timer is delayed", async () => {
    window.jdlensDesktop = {};
    const now = Date.now();
    const clock = vi.spyOn(Date, "now").mockReturnValue(now);
    const fetcher = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ paired: 0 }) }).mockResolvedValueOnce({ ok: true, json: async () => ({ paired: 0, code: "synthetic-code", expiresAt: new Date(now + 60000).toISOString() }) });
    const copy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: copy } });
    vi.stubGlobal("fetch", fetcher);
    render(<DesktopExtensionPanel />);
    await screen.findByText("已配对扩展：0 个");
    fireEvent.click(screen.getByRole("button", { name: "生成配对码" }));
    await screen.findByDisplayValue("synthetic-code");
    clock.mockReturnValue(now + 60001);
    fireEvent.click(screen.getByRole("button", { name: "复制配对码" }));
    expect(copy).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByDisplayValue("synthetic-code")).toBeNull());
    expect(screen.getByText("配对码已过期，请重新生成。")).toBeTruthy();
  });
});
