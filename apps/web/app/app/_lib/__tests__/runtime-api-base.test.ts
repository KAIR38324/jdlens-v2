// @vitest-environment jsdom
/**
 * M5-C 真实 API 切换的 runtime 单测：
 * - validateApiBaseOverride：https / 本机回环 http 放行，其余拒绝；HTTPS 页面
 *   绝不接受 http（不静默降级）；路径前缀保留（子路径反代部署）；
 * - resolveApiBase：localStorage 覆盖 > 构建 env > 同源空串；损坏的覆盖值
 *   回落而不是卡住；
 * - mockScenarioHeaders：dev/test 注入、无场景不注入（生产门由跨栈 smoke
 *   在 NODE_ENV=production 下断言，见 scripts/real-api-smoke.mts）；
 * - reportingFetch：传输成功/失败如实驱动 F14 网络状态机。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getNetworkStatus } from "../network-status";
import {
  API_BASE_OVERRIDE_STORAGE_KEY,
  MOCK_SCENARIO_STORAGE_KEY,
  mockScenarioHeaders,
  reportingFetch,
  resolveApiBase,
  validateApiBaseOverride,
} from "../runtime";

// Node ≥22 的全局 localStorage 占位符会遮蔽 jsdom 的 Storage（无方法），
// 测试统一 stub 一个内存实现；runtime.ts 读的是 globalThis.localStorage。
const memoryStorage = vi.hoisted(() => {
  const store = new Map<string, string>();
  return {
    store,
    fake: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, String(value)),
      removeItem: (key: string) => void store.delete(key),
      clear: () => store.clear(),
    },
  };
});

beforeEach(() => {
  memoryStorage.store.clear();
  vi.stubGlobal("localStorage", memoryStorage.fake);
  vi.unstubAllEnvs();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("validateApiBaseOverride", () => {
  it("https 地址放行并归一化（去尾斜杠、保留路径前缀）", () => {
    expect(validateApiBaseOverride("https://api.example.com/")).toEqual({
      ok: true,
      url: "https://api.example.com",
    });
    expect(validateApiBaseOverride("https://example.com/jdlens-api/")).toEqual({
      ok: true,
      url: "https://example.com/jdlens-api",
    });
  });

  it("http 仅放行本机回环", () => {
    expect(validateApiBaseOverride("http://127.0.0.1:4010").ok).toBe(true);
    expect(validateApiBaseOverride("http://localhost:4010").ok).toBe(true);
    const remote = validateApiBaseOverride("http://192.168.1.10:4010");
    expect(remote.ok).toBe(false);
    expect(remote.error).toContain("回环");
  });

  it("HTTPS 页面拒绝一切 http 地址（含回环）", () => {
    const result = validateApiBaseOverride("http://127.0.0.1:4010", "https:");
    expect(result.ok).toBe(false);
    expect(result.error).toContain("HTTPS");
  });

  it("非 http(s) 协议与非法输入拒绝", () => {
    expect(validateApiBaseOverride("ftp://example.com").ok).toBe(false);
    expect(validateApiBaseOverride("not a url").ok).toBe(false);
    expect(validateApiBaseOverride("   ").ok).toBe(false);
  });
});

describe("resolveApiBase", () => {
  it("无覆盖且无 env：同源反代空串", () => {
    const resolved = resolveApiBase();
    expect(resolved).toEqual({ baseUrl: "", source: "same-origin" });
  });

  it("合法覆盖优先于 env", () => {
    vi.stubEnv("NEXT_PUBLIC_JDLENS_API_BASE", "https://env.example.com");
    localStorage.setItem(API_BASE_OVERRIDE_STORAGE_KEY, "https://override.example.com");
    expect(resolveApiBase()).toEqual({ baseUrl: "https://override.example.com", source: "override" });
  });

  it("损坏的覆盖值回落到 env / 同源，绝不卡住请求路径", () => {
    vi.stubEnv("NEXT_PUBLIC_JDLENS_API_BASE", "https://env.example.com");
    localStorage.setItem(API_BASE_OVERRIDE_STORAGE_KEY, "javascript:alert(1)");
    expect(resolveApiBase()).toEqual({ baseUrl: "https://env.example.com", source: "env" });
  });

  it("env 未配置时回落同源", () => {
    vi.stubEnv("NEXT_PUBLIC_JDLENS_API_BASE", "");
    expect(resolveApiBase().source).toBe("same-origin");
  });
});

describe("mockScenarioHeaders（dev/test 构建）", () => {
  it("有场景时注入 X-Mock-Scenario，无场景不注入", () => {
    expect(mockScenarioHeaders()).toEqual({});
    localStorage.setItem(MOCK_SCENARIO_STORAGE_KEY, "timeout");
    expect(mockScenarioHeaders()).toEqual({ "X-Mock-Scenario": "timeout" });
  });
});

describe("reportingFetch（F14 网络状态机接线）", () => {
  it("传输失败上报 unreachable，随后成功恢复 online", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    await expect(reportingFetch("/health/live")).rejects.toThrow("Failed to fetch");
    expect(getNetworkStatus()).toBe("unreachable");

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 200 })),
    );
    await reportingFetch("/health/live");
    expect(getNetworkStatus()).toBe("online");
  });

  it("HTTP 错误状态码仍算传输成功（服务应答 ≠ 断网）", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 500 })));
    const response = await reportingFetch("/health/live");
    expect(response.status).toBe(500);
    expect(getNetworkStatus()).toBe("online");
  });
});
