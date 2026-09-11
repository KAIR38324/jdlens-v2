/**
 * 提取器：无注册条目（unlisted entrypoint），由 BG/popup 通过
 * chrome.scripting.executeScript 在用户手势内注入当前活动标签页（activeTab
 * 临时授权，ADR §2.1：无后台常驻采集、无轮询、无历史扫描）。
 *
 * 提取结果经 chrome.runtime.sendMessage 广播给 popup；popup 打开期间才会
 * 触发注入，BG 不消费该消息（无监听者时静默忽略响应错误）。
 */
import { defineUnlistedScript } from "wxt/utils/define-unlisted-script";
import { browser } from "wxt/browser";
import { extractFromDocument } from "../src/adapters/registry";
import type { ExtractBroadcast } from "../src/protocol/messages";

function broadcast(result: ExtractBroadcast): void {
  browser.runtime
    .sendMessage({ type: "jdlens-ext/extract-result", tabUrl: window.location.href, result })
    .catch(() => {
      // 没有接收方（popup 已关闭）时丢弃结果；不产生任何存储写入。
    });
}

export default defineUnlistedScript(() => {
  const selectionText = window.getSelection()?.toString() ?? "";
  try {
    const result = extractFromDocument({ doc: document, url: window.location.href, selectionText });
    broadcast(
      result
        ? { ok: true, draft: result.draft, via: result.via, error: null }
        : { ok: false, draft: null, via: null, error: "未提取到内容，请在预览中手工补录。" },
    );
  } catch (error) {
    broadcast({
      ok: false,
      draft: null,
      via: null,
      error: error instanceof Error ? error.message : "提取器异常",
    });
  }
});
