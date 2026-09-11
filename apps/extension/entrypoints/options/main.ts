/**
 * 设置页：webOrigin 配置（ADR §3.1）。保存时：格式校验 → 开发模式确认 →
 * 可达性检查（no-cors GET 交接页）→ 用户手势内请求 host 权限 → BG 保存并
 * 同步 CSW 动态注册。任何一步失败都不写入配置（fail closed）。
 */
import { browser } from "wxt/browser";
import { checkWebOrigin } from "../../src/lib/web-origin";
import type { ExtConfig } from "../../src/protocol/messages";

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing element #${id}`);
  return el;
}

const originInput = $("opt-origin") as HTMLInputElement;
const devWrap = $("opt-dev-wrap") as HTMLElement;
const devAck = $("opt-dev-ack") as HTMLInputElement;
const statusBox = $("opt-status") as HTMLElement;

function setStatus(text: string, ok: boolean): void {
  statusBox.textContent = text;
  statusBox.className = ok ? "status ok" : "status err";
}

function refreshDevWrap(): void {
  const check = checkWebOrigin(originInput.value);
  devWrap.hidden = !(check.ok && check.isDevLoopback);
}

/** no-cors GET：网络可达即 resolve（opaque），不可达 reject。 */
async function checkReachable(origin: string): Promise<boolean> {
  try {
    await fetch(`${origin}/app/jds/handoff`, { mode: "no-cors", credentials: "omit" });
    return true;
  } catch {
    return false;
  }
}

async function save(): Promise<void> {
  const check = checkWebOrigin(originInput.value);
  if (!check.ok || check.origin === null) {
    setStatus(check.reason ?? "origin 不合法", false);
    return;
  }
  if (check.isDevLoopback && !devAck.checked) {
    setStatus("http 开发模式需要勾选确认框后才能保存。", false);
    return;
  }
  setStatus("正在检查可达性…", true);
  if (!(await checkReachable(check.origin))) {
    setStatus(`无法访问 ${check.origin}/app/jds/handoff，请确认 JDLens Web 已启动且地址正确。`, false);
    return;
  }
  // 用户手势（点击保存）内请求 host 权限；拒绝即终止，不写配置。
  const granted = await browser.permissions.request({ origins: [`${check.origin}/*`] });
  if (!granted) {
    setStatus("未授予该站点权限，配置未保存。", false);
    return;
  }
  const response = (await browser.runtime.sendMessage({
    type: "jdlens-ext/save-config",
    webOrigin: check.origin,
    devLoopbackAcknowledged: check.isDevLoopback ? devAck.checked : false,
  })) as { ok: boolean; error?: string };
  if (!response.ok) {
    setStatus(response.error ?? "保存失败", false);
    return;
  }
  setStatus(`已保存：${check.origin}`, true);
}

async function checkOnly(): Promise<void> {
  const check = checkWebOrigin(originInput.value);
  if (!check.ok || check.origin === null) {
    setStatus(check.reason ?? "origin 不合法", false);
    return;
  }
  setStatus("正在检查可达性…", true);
  const ok = await checkReachable(check.origin);
  setStatus(ok ? `${check.origin} 可达。` : `${check.origin} 不可达。`, ok);
}

async function init(): Promise<void> {
  const response = (await browser.runtime.sendMessage({ type: "jdlens-ext/get-config" })) as {
    ok: boolean;
    config?: ExtConfig;
  };
  const config = response.config;
  if (config?.webOrigin) {
    originInput.value = config.webOrigin;
    devAck.checked = config.devLoopbackAcknowledged;
    refreshDevWrap();
    setStatus(`当前配置：${config.webOrigin}`, true);
  }
}

originInput.addEventListener("input", refreshDevWrap);
$("opt-save").addEventListener("click", () => void save());
$("opt-check").addEventListener("click", () => void checkOnly());

void init();
