import { defineBackground } from "wxt/utils/define-background";
import { browser } from "wxt/browser";
import { HandoffStore, type StoredConfig } from "../src/lib/handoff-store";
import { HandoffService } from "../src/lib/handoff-service";
import { checkWebOrigin, isTrustedWebOrigin } from "../src/lib/web-origin";
import { isExtMessage, type ExtResponse } from "../src/protocol/messages";
import type { HandoffRequestResult } from "../src/lib/csw-handler";

const CSW_SCRIPT_ID = "jdlens-web-handoff";
/** WXT 构建产物路径（相对扩展根）；audit 脚本会断言该文件存在。 */
const CSW_SCRIPT_PATH = "content-scripts/web-handoff.js";
const SWEEP_ALARM = "jdlens-handoff-sweep";
const HANDOFF_PAGE = "/app/jds/handoff";

const store = new HandoffStore(browser.storage.local);
const service = new HandoffService({ store });

async function syncCswRegistration(config: StoredConfig): Promise<void> {
  const existing = await browser.scripting.getRegisteredContentScripts({ ids: [CSW_SCRIPT_ID] });
  const trust = isTrustedWebOrigin(config.webOrigin, config.devLoopbackAcknowledged);
  if (!trust.trusted || trust.origin === null) {
    if (existing.length > 0) {
      await browser.scripting.unregisterContentScripts({ ids: [CSW_SCRIPT_ID] });
    }
    return;
  }
  const script = {
    id: CSW_SCRIPT_ID,
    matches: [`${trust.origin}/*`],
    js: [CSW_SCRIPT_PATH],
    runAt: "document_idle" as const,
    persistAcrossSessions: true,
  };
  if (existing.length > 0) {
    await browser.scripting.updateContentScripts([script]);
  } else {
    await browser.scripting.registerContentScripts([script]);
  }
}

function handoffPageUrl(origin: string, handoffId: string): string {
  return `${origin}${HANDOFF_PAGE}?handoffId=${encodeURIComponent(handoffId)}`;
}

async function handleMessage(message: unknown): Promise<ExtResponse | HandoffRequestResult | void> {
  if (!isExtMessage(message)) return undefined;

  switch (message.type) {
    case "jdlens-ext/extract-result":
      // popup 自己监听该广播；BG 不消费。
      return undefined;

    case "jdlens-ext/get-config": {
      const config = await store.loadConfig();
      return { ok: true, config };
    }

    case "jdlens-ext/save-config": {
      const check = checkWebOrigin(message.webOrigin);
      if (!check.ok || check.origin === null) {
        return { ok: false, error: check.reason ?? "webOrigin 不合法" };
      }
      if (check.isDevLoopback && !message.devLoopbackAcknowledged) {
        return { ok: false, error: "http 开发模式需要显式勾选确认。" };
      }
      const config: StoredConfig = {
        webOrigin: check.origin,
        devLoopbackAcknowledged: check.isDevLoopback ? message.devLoopbackAcknowledged : false,
      };
      await store.saveConfig(config);
      await syncCswRegistration(config);
      return { ok: true };
    }

    case "jdlens-ext/list-handoffs": {
      await service.sweepExpired();
      return { ok: true, handoffs: await service.listPending() };
    }

    case "jdlens-ext/create-handoff": {
      const config = await store.loadConfig();
      const created = await service.createHandoff({
        payload: message.payload,
        webOrigin: config.webOrigin,
        devLoopbackAcknowledged: config.devLoopbackAcknowledged,
      });
      if (!created.ok) return { ok: false, error: created.error };
      await syncCswRegistration(config);
      const trust = isTrustedWebOrigin(config.webOrigin, config.devLoopbackAcknowledged);
      // ADR §3.5：URL 只携带 handoffId。
      await browser.tabs.create({ url: handoffPageUrl(trust.origin as string, created.handoffId) });
      return { ok: true, handoffId: created.handoffId };
    }

    case "jdlens-ext/discard-handoff": {
      await service.discardHandoff(message.handoffId);
      return { ok: true };
    }

    case "jdlens-ext/reopen-handoff": {
      const record = await store.getHandoff(message.handoffId);
      if (!record || Date.parse(record.expiresAt) <= Date.now()) {
        return { ok: false, error: "交接不存在或已过期" };
      }
      await browser.tabs.create({ url: handoffPageUrl(record.targetOrigin, record.handoffId) });
      return { ok: true };
    }

    case "jdlens-ext/handoff-request": {
      return service.resolveHandoffRequest({
        handoffId: message.handoffId,
        pageOrigin: message.pageOrigin,
      });
    }

    case "jdlens-ext/handoff-final": {
      const result = await service.finalizeHandoff({
        handoffId: message.handoffId,
        nonce: message.nonce,
        outcome: message.outcome,
      });
      return result.ok ? { ok: true } : { ok: false, error: result.error ?? "finalize 失败" };
    }

    default:
      return undefined;
  }
}

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: unknown) => handleMessage(message));

  browser.runtime.onInstalled.addListener(() => {
    void (async () => {
      await syncCswRegistration(await store.loadConfig());
      await browser.alarms.create(SWEEP_ALARM, { periodInMinutes: 1 });
    })();
  });
  browser.runtime.onStartup.addListener(() => {
    void (async () => {
      await syncCswRegistration(await store.loadConfig());
    })();
  });
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === SWEEP_ALARM) void service.sweepExpired();
  });
});
