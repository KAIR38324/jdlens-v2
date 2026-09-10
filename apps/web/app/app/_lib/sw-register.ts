"use client";

/**
 * Service Worker 注册（F14）。
 *
 * 仅生产环境注册 —— 开发环境的 SW 缓存会让热更新与调试失真。
 * 注册失败静默降级：离线缓存只是增强，应用功能不依赖它；
 * warn 内容不含任何用户数据。
 */
export function registerServiceWorker(): void {
  if (process.env.NODE_ENV !== "production") return;
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("/sw.js").catch((error: unknown) => {
    console.warn(
      "[jdlens] Service Worker 注册失败，离线缓存不可用：",
      error instanceof Error ? error.message : String(error),
    );
  });
}
