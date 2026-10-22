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
    desktop?: { enabled: boolean; paired: boolean };
  };
  const config = response.config;
  $("desktop-status").textContent = response.desktop?.paired ? (response.desktop.enabled ? '当前发送到：已配对桌面版' : '已有桌面配对，当前发送到 Web 工作台') : '尚未连接桌面版';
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

void init().catch(() => { $('desktop-status').textContent = '无法读取扩展配置，请在扩展管理页重新加载 JDLens 后重试。'; });

async function desktopAction(type: 'pair-desktop' | 'select-desktop' | 'forget-desktop') {
  const status = $('desktop-status');
  const button = $(`desktop-${type === 'pair-desktop' ? 'pair' : type === 'select-desktop' ? 'select' : 'forget'}`) as HTMLButtonElement;
  button.disabled = true;
  status.textContent = '正在请求连接权限并检查桌面，请稍候…';
  try {
    if (type !== 'forget-desktop' && !await browser.permissions.request({ origins: ['http://127.0.0.1/*'] })) throw Error('未授予本机连接权限，配置未修改。');
    const response = await browser.runtime.sendMessage({ type: `jdlens-ext/${type}`, code: ($('desktop-code') as HTMLInputElement).value.trim(), enabled: true }) as { ok: boolean; error?: string };
    if (!response.ok) throw Error(response.error ?? '连接失败');
    ($('desktop-code') as HTMLInputElement).value = '';
    await init();
    status.className = 'status ok';
  } catch (error) { status.textContent = error instanceof Error ? error.message : '请先打开 JDLens 桌面版，并重新生成配对码。'; status.className = 'status err'; }
  finally { button.disabled = false; }
}
$('desktop-pair').addEventListener('click', () => void desktopAction('pair-desktop'));
$('desktop-select').addEventListener('click', () => void desktopAction('select-desktop'));
$('desktop-forget').addEventListener('click', () => void desktopAction('forget-desktop'));
