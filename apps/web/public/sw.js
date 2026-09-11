/**
 * JDLens 工作台离线兜底 Service Worker（F14，TRD §6.14）。
 *
 * 只做运行时缓存：
 * - 同源导航请求（mode === "navigate"）：network-first，成功写入运行时
 *   缓存（LRU 上限 NAV_CACHE_MAX_ENTRIES），失败回退缓存，保证离线时
 *   app shell 与已访问页面仍可打开；
 * - 同源 /_next/static/（哈希不可变）与 /fonts/、字体资产：cache-first；
 * - 其余请求（API、POST、跨域）：不拦截，直接走网络。
 *
 * 刻意不做：install 预缓存清单（避免版本漂移）、manifest/install prompt
 * （这不是 PWA）、网络重试队列与后台同步。
 *
 * 本文件无法 import 模块；以下常量与函数是
 * app/app/_lib/sw-strategy.ts 的等价内联实现，单元测试以该文件为准，
 * 另有静态一致性测试断言本文件包含关键分支，防止两份实现漂移。
 */
"use strict";

const SW_CACHE_PREFIX = "jdlens-shell-";
const SW_CACHE_VERSION = "v1";
const SW_RUNTIME_CACHE = SW_CACHE_PREFIX + SW_CACHE_VERSION;
const NAV_CACHE_MAX_ENTRIES = 50;
const FONT_EXTENSIONS = [".woff2", ".woff", ".ttf", ".otf"];

function classifySwRequest(request, origin) {
  if (request.method !== "GET") return "passthrough";
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return "passthrough";
  }
  if (url.origin !== origin) return "passthrough";
  if (request.mode === "navigate") return "navigation";
  if (url.pathname.startsWith("/_next/static/")) return "immutable-asset";
  if (url.pathname.startsWith("/fonts/")) return "immutable-asset";
  for (const ext of FONT_EXTENSIONS) {
    if (url.pathname.endsWith(ext)) return "immutable-asset";
  }
  return "passthrough";
}

function staleCacheNames(cacheNames) {
  return cacheNames.filter(
    (name) => name.startsWith(SW_CACHE_PREFIX) && name !== SW_RUNTIME_CACHE,
  );
}

function lruEvictionTargets(keys, max) {
  if (keys.length <= max) return [];
  return keys.slice(0, keys.length - max);
}

self.addEventListener("install", (event) => {
  // 无预缓存清单；立即接管，让 activate 清理旧版本缓存。
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(staleCacheNames(names).map((name) => caches.delete(name)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const requestClass = classifySwRequest(event.request, self.location.origin);
  if (requestClass === "navigation") {
    event.respondWith(networkFirstNavigation(event.request));
  } else if (requestClass === "immutable-asset") {
    event.respondWith(cacheFirstAsset(event.request));
  }
  // passthrough：不调用 respondWith，浏览器默认网络行为。
});

async function networkFirstNavigation(request) {
  const cache = await caches.open(SW_RUNTIME_CACHE);
  try {
    const response = await fetch(request);
    if (response.ok) {
      await cache.put(request, response.clone());
      await evictNavigationOverflow(cache);
    }
    return response;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    throw error;
  }
}

async function evictNavigationOverflow(cache) {
  const keys = await cache.keys();
  const navigationKeys = keys.filter((key) => key.mode === "navigate");
  for (const key of lruEvictionTargets(navigationKeys, NAV_CACHE_MAX_ENTRIES)) {
    await cache.delete(key);
  }
}

async function cacheFirstAsset(request) {
  const cache = await caches.open(SW_RUNTIME_CACHE);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
  }
  return response;
}
