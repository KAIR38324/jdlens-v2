/**
 * jsdom 测试环境补齐：ResizeObserver 在 Node/jsdom 中不存在，
 * 纸张预览的适宽观察与缩放占位依赖它。stub 为静默实现（不触发回调），
 * 预览保持默认缩放；真实行为由 Playwright E2E 覆盖。
 */
if (typeof globalThis.ResizeObserver === "undefined") {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
}
