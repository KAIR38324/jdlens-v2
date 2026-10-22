import { defineBackground } from "wxt/utils/define-background";
import { browser } from "wxt/browser";
import { HandoffStore, type StoredConfig } from "../src/lib/handoff-store";
import { HandoffService } from "../src/lib/handoff-service";
import { checkWebOrigin, isTrustedWebOrigin } from "../src/lib/web-origin";
import { isExtMessage, type ExtResponse } from "../src/protocol/messages";
import { runStartupMaintenance, SWEEP_ALARM_NAME } from "../src/lib/sweep-maintenance";
import type { HandoffRequestResult } from "../src/lib/csw-handler";
import { DesktopDelivery } from '../src/lib/desktop-delivery';

const CSW_SCRIPT_ID = "jdlens-web-handoff";
/** WXT 构建产物路径（相对扩展根）；audit 脚本会断言该文件存在。 */
const CSW_SCRIPT_PATH = "content-scripts/web-handoff.js";
const HANDOFF_PAGE = "/app/jds/handoff";

const store = new HandoffStore(browser.storage.local);
const service = new HandoffService({ store });
const desktop = new DesktopDelivery(browser.storage.local, browser.runtime.getURL('/').replace(/\/$/u, ''));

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

async function handleMessage(
  message: unknown,
  sender?: { tab?: { id?: number }; id?: string; url?: string },
): Promise<ExtResponse | HandoffRequestResult | void> {
  if (!isExtMessage(message)) return undefined;
  const ownUi = sender?.id === browser.runtime.id && [browser.runtime.getURL('/popup.html'), browser.runtime.getURL('/options.html')].includes(sender.url ?? '');

  switch (message.type) {
    case "jdlens-ext/extract-result":
      // popup 自己监听该广播；BG 不消费。
      return undefined;

    case "jdlens-ext/get-config": {
      const config = await store.loadConfig();
      return { ok: true, config, desktop: await desktop.status() };
    }

    case 'jdlens-ext/pair-desktop':
    case 'jdlens-ext/select-desktop':
    case 'jdlens-ext/forget-desktop': {
      if (!ownUi) return { ok: false, error: '只能在扩展设置中操作桌面连接。' };
      try {
        if (message.type === 'jdlens-ext/pair-desktop') await desktop.pair(message.code);
        else if (message.type === 'jdlens-ext/select-desktop') await desktop.select(message.enabled);
        else await desktop.forget();
        return { ok: true };
      } catch (error) { return { ok: false, error: error instanceof Error ? error.message : '桌面未连接，请先打开 JDLens 并检查配对。' }; }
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
      await desktop.select(false);
      return { ok: true };
    }

    case "jdlens-ext/list-handoffs": {
      await service.sweepExpired();
      return { ok: true, handoffs: [...await service.listPending(), ...await desktop.list()] };
    }

    case "jdlens-ext/create-handoff": {
      if ((await desktop.status()).enabled) {
        if (!ownUi) return { ok: false, error: '请在扩展预览页主动确认发送。' };
        try { return { ok: true, handoffId: await desktop.create(message.payload) }; }
        catch (error) { return { ok: false, error: `${error instanceof Error ? error.message : '桌面暂不可达，请先打开 JDLens。'} 发送结果尚未确认；内容最多保留 10 分钟，请先查看桌面，再从待交接列表重试。` }; }
      }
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
      if (message.handoffId.startsWith('desktop-')) {
        if (!ownUi) return { ok: false, error: '请在扩展中取消。' };
        try { await desktop.discard(message.handoffId); return { ok: true }; }
        catch (e) { return { ok: false, error: e instanceof Error ? e.message : '取消尚未确认' }; }
      }
      await service.discardHandoff(message.handoffId);
      return { ok: true };
    }

    case "jdlens-ext/reopen-handoff": {
      if (message.handoffId.startsWith('desktop-')) {
        if (!ownUi) return { ok: false, error: '请在扩展中重试。' };
        try { await desktop.retry(message.handoffId); return { ok: true }; }
        catch (error) { return { ok: false, error: error instanceof Error ? error.message : '请先打开 JDLens 桌面版后重试。' }; }
      }
      // M5-FE-A02：过期记录在串行生命周期内物理清除 + expired 墓碑。
      const reopened = await service.reopenHandoff(message.handoffId);
      if (!reopened.ok) {
        return { ok: false, error: "交接不存在或已过期" };
      }
      await browser.tabs.create({
        url: handoffPageUrl(reopened.targetOrigin, message.handoffId),
      });
      return { ok: true };
    }

    case "jdlens-ext/handoff-request": {
      // M5-FE-A01：owner 由发送者 tabId 确定（CSW 运行在页面 tab 内）；
      // 无 tabId 时退化为 challenge，仍保持单次消费。
      const ownerTabId =
        sender?.tab?.id != null ? `tab:${sender.tab.id}` : `challenge:${message.challenge}`;
      return service.resolveHandoffRequest({
        handoffId: message.handoffId,
        pageOrigin: message.pageOrigin,
        challenge: message.challenge,
        ownerTabId,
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
  void browser.storage.local.setAccessLevel({ accessLevel: 'TRUSTED_CONTEXTS' });
  // Chrome versions do not uniformly support a Promise-returning onMessage
  // listener. Keep the channel open explicitly; never resolve to undefined
  // before an async storage/network operation has produced its response.
  browser.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    if (!isExtMessage(message) || message.type === 'jdlens-ext/extract-result') return false;
    void handleMessage(message, sender).then(
      response => sendResponse(response),
      () => sendResponse({ ok: false, error: '扩展操作暂时失败，请重新打开扩展后重试。' }),
    );
    return true;
  });

  // M5-FE-A02：SW 冷启动、onInstalled、onStartup 三处幂等执行同一维护：
  // 缺失则重建 sweep alarm（不会创建第二个），并立即 sweep 过期正文。
  const maintenance = () =>
    runStartupMaintenance({
      alarms: browser.alarms,
      sweep: async () => { await service.sweepExpired(); await desktop.sweep(); },
      syncContentScript: async () => syncCswRegistration(await store.loadConfig()),
    });
  void maintenance();
  browser.runtime.onInstalled.addListener(() => void maintenance());
  browser.runtime.onStartup.addListener(() => void maintenance());
  browser.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === SWEEP_ALARM_NAME) void Promise.all([service.sweepExpired(), desktop.sweep()]);
  });
});
