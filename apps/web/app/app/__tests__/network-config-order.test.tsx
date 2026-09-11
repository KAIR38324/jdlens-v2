// @vitest-environment jsdom
/**
 * M5-FE-A04 回归：真实 React 顺序 —— 组件先渲染/订阅，NetworkBootstrap
 * 之后才配置 probe。配置不得切断既有订阅：后续传输失败/成功与浏览器
 * online/offline 事件必须同步反映到已挂载组件的文案与按钮上，并可恢复。
 */
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  bindBrowserNetworkEvents,
  configureNetworkProbe,
  getNetworkStatus,
  reportApiSuccess,
  reportApiTransportFailure,
  subscribeNetworkStatus,
} from "../_lib/network-status";
import { NetworkIndicator } from "../_components/NetworkIndicator";

afterEach(() => {
  cleanup();
  act(() => reportApiSuccess());
});

describe("网络状态配置不切断订阅（M5-FE-A04）", () => {
  it("先订阅后配置：transport 失败与恢复都送达既有订阅者", async () => {
    // 1. 订阅者先就位（模拟 NetworkIndicator 先挂载）。
    const seen: string[] = [];
    const unsubscribe = subscribeNetworkStatus((status) => seen.push(status));
    render(<NetworkIndicator />);

    // 2. NetworkBootstrap 的 effect 随后才配置 probe。
    const probeResult = true;
    configureNetworkProbe(vi.fn().mockImplementation(() => Promise.resolve(probeResult)));

    // 3. fetch reject → 同一 monitor 上报，既有订阅者与组件同步变化。
    act(() => reportApiTransportFailure());
    expect(getNetworkStatus()).toBe("unreachable");
    expect(seen).toEqual(["unreachable"]);
    expect(screen.getByText(/无法连接 API/)).toBeTruthy();

    // 4. fetch success → 恢复，订阅者与组件同步回静默。
    act(() => reportApiSuccess());
    expect(seen).toEqual(["unreachable", "online"]);
    expect(screen.queryByText(/无法连接 API/)).toBeNull();
    unsubscribe();
  });

  it("先订阅后配置：browser offline/online 事件驱动文案与恢复", async () => {
    const seen: string[] = [];
    const unsubscribe = subscribeNetworkStatus((status) => seen.push(status));
    render(<NetworkIndicator />);
    const probe = vi.fn().mockResolvedValue(true);
    configureNetworkProbe(probe);
    const unbind = bindBrowserNetworkEvents();
    try {
      act(() => {
        window.dispatchEvent(new Event("offline"));
      });
      expect(seen).toEqual(["offline"]);
      expect(screen.getByText(/离线：本地功能可用，AI\/抓取已暂停/)).toBeTruthy();

      await act(async () => {
        window.dispatchEvent(new Event("online"));
      });
      await waitFor(() => expect(screen.queryByText(/离线/)).toBeNull());
      expect(probe).toHaveBeenCalled();
      expect(seen).toEqual(["offline", "online"]);
    } finally {
      unbind();
      unsubscribe();
    }
  });

  it("配置后重试使用新 probe：unreachable 经用户重试恢复", async () => {
    render(<NetworkIndicator />);
    const probe = vi.fn().mockResolvedValue(true);
    configureNetworkProbe(probe);

    act(() => reportApiTransportFailure());
    expect(screen.getByText(/无法连接 API/)).toBeTruthy();

    await act(async () => {
      screen.getByRole("button", { name: "重试" }).click();
    });
    await waitFor(() => expect(screen.queryByText(/无法连接 API/)).toBeNull());
    expect(probe).toHaveBeenCalledTimes(1);
    expect(getNetworkStatus()).toBe("online");
  });
});
