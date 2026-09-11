import { defineContentScript } from "wxt/utils/define-content-script";
import { browser } from "wxt/browser";
import { createCswMessageHandler } from "../src/lib/csw-handler";
import type { HandoffRequestResult } from "../src/lib/csw-handler";

/**
 * CSW：由 BG 按已配置 webOrigin 动态注册（chrome.scripting.registerContentScripts，
 * registration: "runtime"），只运行在 JDLens Web 工作台页面上（ADR §1/§3.3）。
 */
export default defineContentScript({
  registration: "runtime",
  main() {
    const handler = createCswMessageHandler({
      locationOrigin: window.location.origin,
      pageUrl: window.location.href,
      postToPage: (envelope) => window.postMessage(envelope, window.location.origin),
      requestHandoff: (handoffId, pageOrigin, challenge) =>
        browser.runtime.sendMessage({
          type: "jdlens-ext/handoff-request",
          handoffId,
          pageOrigin,
          challenge,
        }) as Promise<HandoffRequestResult>,
      forwardFinal: (msg) =>
        browser.runtime.sendMessage({ type: "jdlens-ext/handoff-final", ...msg }) as Promise<unknown>,
    });

    window.addEventListener("message", (event) => {
      void handler({
        origin: event.origin,
        isOwnWindow: event.source === window,
        data: event.data,
      });
    });
  },
});
