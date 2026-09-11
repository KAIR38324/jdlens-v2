// @vitest-environment jsdom
/**
 * NetworkIndicator 三态渲染测试（F14）：
 * online 静默 / offline 文案 / unreachable 文案 + 重试（pending 防连点）。
 */
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  bindBrowserNetworkEvents,
  configureNetworkProbe,
  reportApiSuccess,
  reportApiTransportFailure,
} from "../_lib/network-status";
import { NetworkIndicator } from "../_components/NetworkIndicator";

afterEach(() => {
  cleanup();
  act(() => reportApiSuccess());
});

describe("NetworkIndicator", () => {
  it("online：常驻 aria-live 容器但不渲染提示文案", () => {
    const { container } = render(<NetworkIndicator />);
    // 容器不带 role="status"（避免与真实 status 消息地标冲突），按 aria-live 查询。
    const region = container.querySelector('[aria-live="polite"]');
    expect(region).not.toBeNull();
    expect(region!.textContent).toBe("");
    expect(screen.queryByText(/离线/)).toBeNull();
  });

  it("offline：展示「离线：本地功能可用，AI/抓取已暂停」", () => {
    const unbind = bindBrowserNetworkEvents();
    try {
      render(<NetworkIndicator />);
      act(() => {
        window.dispatchEvent(new Event("offline"));
      });
      expect(screen.getByText(/离线：本地功能可用，AI\/抓取已暂停/)).toBeTruthy();
      expect(screen.queryByRole("button", { name: "重试" })).toBeNull();
    } finally {
      unbind();
    }
  });

  it("unreachable：展示「无法连接 API」与重试按钮；探测成功恢复静默", async () => {
    act(() => reportApiTransportFailure());
    // 在 unreachable 状态下配置探测；状态在同一 monitor 上原样保留。
    configureNetworkProbe(vi.fn().mockResolvedValue(true));
    render(<NetworkIndicator />);

    expect(screen.getByText(/无法连接 API/)).toBeTruthy();
    const retryButton = screen.getByRole("button", { name: "重试" });
    fireEvent.click(retryButton);

    await waitFor(() => {
      expect(screen.queryByText(/无法连接 API/)).toBeNull();
    });
    expect(document.querySelector('[aria-live="polite"]')!.textContent).toBe("");
  });

  it("重试 pending 期间按钮禁用防连点，失败保持 unreachable", async () => {
    let release!: (ok: boolean) => void;
    const probe = vi.fn().mockImplementation(
      () => new Promise<boolean>((resolve) => (release = resolve)),
    );
    act(() => reportApiTransportFailure());
    configureNetworkProbe(probe);
    render(<NetworkIndicator />);

    const retryButton = screen.getByRole("button", { name: "重试" }) as HTMLButtonElement;
    fireEvent.click(retryButton);
    await waitFor(() => expect(retryButton.disabled).toBe(true));
    expect(probe).toHaveBeenCalledTimes(1);

    // 探测失败：保持 unreachable，按钮恢复可用。
    await act(async () => {
      release(false);
    });
    await waitFor(() => expect(retryButton.disabled).toBe(false));
    expect(screen.getByText(/无法连接 API/)).toBeTruthy();
  });
});
