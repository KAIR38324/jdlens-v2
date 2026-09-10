// @vitest-environment jsdom
/**
 * useNetworkStatus hook 测试（F14）：基于 network-status 单例的
 * subscribeNetworkStatus + useSyncExternalStore 绑定。
 */
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  bindBrowserNetworkEvents,
  reportApiSuccess,
  reportApiTransportFailure,
} from "../_lib/network-status";
import { useNetworkStatus } from "../_lib/use-network-status";

afterEach(() => {
  cleanup();
  // 单例状态跨用例泄漏防护：每个用例结束回到 online。
  act(() => reportApiSuccess());
});

describe("useNetworkStatus", () => {
  it("初始跟随监控单例（jsdom 默认 online）", () => {
    const { result } = renderHook(() => useNetworkStatus());
    expect(result.current).toBe("online");
  });

  it("传输失败 → unreachable；API 成功 → 恢复 online", () => {
    const { result } = renderHook(() => useNetworkStatus());
    act(() => reportApiTransportFailure());
    expect(result.current).toBe("unreachable");
    act(() => reportApiSuccess());
    expect(result.current).toBe("online");
  });

  it("浏览器 offline 事件经 bindBrowserNetworkEvents 驱动为 offline", () => {
    const unbind = bindBrowserNetworkEvents();
    try {
      const { result } = renderHook(() => useNetworkStatus());
      act(() => {
        window.dispatchEvent(new Event("offline"));
      });
      expect(result.current).toBe("offline");
      // 无探测配置时 online 事件信任浏览器提示（jsdom navigator.onLine 恒 true）。
      act(() => {
        window.dispatchEvent(new Event("online"));
      });
      expect(result.current).toBe("online");
    } finally {
      unbind();
    }
  });

  it("卸载后不再接收更新（订阅已清理）", () => {
    const { result, unmount } = renderHook(() => useNetworkStatus());
    unmount();
    act(() => reportApiTransportFailure());
    // 卸载后 result.current 不再更新，也不应抛错。
    expect(result.current).toBe("online");
  });
});
