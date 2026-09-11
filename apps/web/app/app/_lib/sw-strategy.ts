/**
 * Service Worker 缓存策略的纯函数核心（F14）。
 *
 * `public/sw.js` 无法 import 模块，因此其中内联了与本文件等价的实现；
 * 本文件是策略的唯一可测来源，`__tests__/sw-strategy.test.ts` 既测这里的
 * 纯函数，也做 sw.js 文本的静态一致性断言，防止两份实现漂移。
 *
 * 策略摘要：
 * - 同源导航请求（mode === "navigate"）：network-first，成功写入运行时
 *   缓存（LRU 上限 NAV_CACHE_MAX_ENTRIES），失败回退缓存。
 * - 同源 `/_next/static/`（哈希不可变）与 `/fonts/`、字体扩展名资产：
 *   cache-first。
 * - 其余请求（API、POST、跨域）：不拦截。
 * 不做 install 预缓存清单、不做后台同步 / 重试队列 —— 这不是 PWA。
 */

export const SW_CACHE_PREFIX = "jdlens-shell-";
export const SW_CACHE_VERSION = "v1";
export const SW_RUNTIME_CACHE = `${SW_CACHE_PREFIX}${SW_CACHE_VERSION}`;

/** 导航缓存条目数上限（LRU，按 cache.keys() 插入顺序淘汰最旧）。 */
export const NAV_CACHE_MAX_ENTRIES = 50;

export type SwRequestClass = "navigation" | "immutable-asset" | "passthrough";

/** Request 的最小结构子集，便于在 Node 测试中构造。 */
export interface SwRequestLike {
  url: string;
  mode: string;
  method: string;
}

const FONT_EXTENSIONS = [".woff2", ".woff", ".ttf", ".otf"] as const;

/**
 * 请求分类：只有同源 GET 才可能被 SW 接管；
 * API 调用、表单提交、跨域请求一律 passthrough（浏览器默认网络行为）。
 */
export function classifySwRequest(request: SwRequestLike, origin: string): SwRequestClass {
  if (request.method !== "GET") return "passthrough";
  let url: URL;
  try {
    url = new URL(request.url);
  } catch {
    return "passthrough";
  }
  if (url.origin !== origin) return "passthrough";
  if (request.mode === "navigate") return "navigation";
  if (url.pathname.startsWith("/_next/static/")) return "immutable-asset";
  if (url.pathname.startsWith("/fonts/")) return "immutable-asset";
  if (FONT_EXTENSIONS.some((ext) => url.pathname.endsWith(ext))) return "immutable-asset";
  return "passthrough";
}

/**
 * activate 时要删除的旧版本缓存：带本项目前缀但不是当前版本。
 * 不带前缀的缓存（其他工具/域名共享 storage 时）一律不动。
 */
export function staleCacheNames(cacheNames: readonly string[]): string[] {
  return cacheNames.filter(
    (name) => name.startsWith(SW_CACHE_PREFIX) && name !== SW_RUNTIME_CACHE,
  );
}

/**
 * LRU 淘汰目标：`keys` 按插入顺序（cache.keys() 语义）排列，
 * 返回需要删除的最旧 key，使剩余数量不超过 `max`。
 */
export function lruEvictionTargets(keys: readonly string[], max: number): string[] {
  if (keys.length <= max) return [];
  return keys.slice(0, keys.length - max);
}
