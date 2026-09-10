/**
 * F14 SW 缓存策略测试：
 * 1. 纯函数（sw-strategy.ts）—— 请求分类、旧缓存清理、LRU 淘汰；
 * 2. 静态一致性 —— public/sw.js 无法 import 模块，只能内联等价实现；
 *    这里读取 sw.js 文本，断言关键常量与分支存在且与纯函数一致，
 *    防止两份实现漂移。
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  NAV_CACHE_MAX_ENTRIES,
  SW_CACHE_PREFIX,
  SW_CACHE_VERSION,
  SW_RUNTIME_CACHE,
  classifySwRequest,
  lruEvictionTargets,
  staleCacheNames,
  type SwRequestLike,
} from "../_lib/sw-strategy";

const ORIGIN = "https://jdlens.local";

function req(url: string, mode = "same-origin", method = "GET"): SwRequestLike {
  return { url, mode, method };
}

describe("classifySwRequest", () => {
  it("同源导航请求 → navigation（network-first）", () => {
    expect(classifySwRequest(req(`${ORIGIN}/app`, "navigate"), ORIGIN)).toBe("navigation");
    expect(classifySwRequest(req(`${ORIGIN}/app/jds/new?tab=url`, "navigate"), ORIGIN)).toBe(
      "navigation",
    );
  });

  it("同源 /_next/static/ 哈希资产 → immutable-asset（cache-first）", () => {
    expect(
      classifySwRequest(req(`${ORIGIN}/_next/static/chunks/app-9f8e7d.js`), ORIGIN),
    ).toBe("immutable-asset");
  });

  it("同源 /fonts/ 与字体扩展名 → immutable-asset", () => {
    expect(
      classifySwRequest(req(`${ORIGIN}/fonts/pdf/NotoSansSC-Regular.subset.ttf.z`), ORIGIN),
    ).toBe("immutable-asset");
    expect(classifySwRequest(req(`${ORIGIN}/assets/a.woff2`), ORIGIN)).toBe("immutable-asset");
  });

  it("非 GET 一律 passthrough（表单/变更请求不缓存）", () => {
    expect(classifySwRequest(req(`${ORIGIN}/app`, "navigate", "POST"), ORIGIN)).toBe(
      "passthrough",
    );
  });

  it("跨域请求 passthrough（SW 不接管第三方）", () => {
    expect(
      classifySwRequest(req("https://cdn.example.com/x.js", "no-cors"), ORIGIN),
    ).toBe("passthrough");
    expect(
      classifySwRequest(req("https://example.com/", "navigate"), ORIGIN),
    ).toBe("passthrough");
  });

  it("同源 API / 数据请求 passthrough（业务数据永不进 SW 缓存）", () => {
    expect(classifySwRequest(req(`${ORIGIN}/api/v2/health/live`), ORIGIN)).toBe("passthrough");
  });

  it("非法 URL 不抛异常，按 passthrough 处理", () => {
    expect(classifySwRequest(req("not-a-url"), ORIGIN)).toBe("passthrough");
  });
});

describe("staleCacheNames", () => {
  it("只清理同前缀旧版本缓存，保留当前版本与外部缓存", () => {
    expect(
      staleCacheNames(["jdlens-shell-v0", SW_RUNTIME_CACHE, "workbox-precache", "jdlens-shell-v9"]),
    ).toEqual(["jdlens-shell-v0", "jdlens-shell-v9"]);
  });

  it("当前版本命名符合冻结约定 jdlens-shell-v1", () => {
    expect(SW_CACHE_PREFIX).toBe("jdlens-shell-");
    expect(SW_CACHE_VERSION).toBe("v1");
    expect(SW_RUNTIME_CACHE).toBe("jdlens-shell-v1");
  });
});

describe("lruEvictionTargets", () => {
  it("未超上限不淘汰", () => {
    expect(lruEvictionTargets(["a", "b"], 2)).toEqual([]);
    expect(lruEvictionTargets(["a"], 50)).toEqual([]);
  });

  it("超出上限时按插入顺序淘汰最旧条目", () => {
    const keys = Array.from({ length: NAV_CACHE_MAX_ENTRIES + 2 }, (_, i) => `page-${i}`);
    expect(lruEvictionTargets(keys, NAV_CACHE_MAX_ENTRIES)).toEqual(["page-0", "page-1"]);
  });
});

describe("public/sw.js 静态一致性", () => {
  const swSource = readFileSync(new URL("../../../public/sw.js", import.meta.url), "utf8");

  it("缓存名与版本与纯函数一致", () => {
    expect(swSource).toContain(`"${SW_CACHE_PREFIX}"`);
    expect(swSource).toContain(`"${SW_CACHE_VERSION}"`);
    expect(swSource).toContain(`NAV_CACHE_MAX_ENTRIES = ${NAV_CACHE_MAX_ENTRIES}`);
  });

  it("包含三类请求的关键分支", () => {
    expect(swSource).toContain('"navigate"');
    expect(swSource).toContain('"/_next/static/"');
    expect(swSource).toContain('"/fonts/"');
    expect(swSource).toContain("networkFirstNavigation");
    expect(swSource).toContain("cacheFirstAsset");
  });

  it("activate 清理旧缓存并 clients.claim()，install 无预缓存清单", () => {
    expect(swSource).toContain("caches.delete");
    expect(swSource).toContain("clients.claim()");
    expect(swSource).toContain("skipWaiting");
    // 无预缓存：不应出现 install 期 addAll 清单。
    expect(swSource).not.toContain("cache.addAll");
  });

  it("无后台同步 / 重试队列（非 PWA）", () => {
    expect(swSource).not.toContain('addEventListener("sync"');
    expect(swSource).not.toContain("addEventListener('sync'");
    expect(swSource).not.toContain("BackgroundSync");
    expect(swSource).not.toContain("addEventListener(\"push\"");
  });
});
