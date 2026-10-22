/**
 * Popup 状态机（ADR §2）：未配置 / 提取中 / 预览（可编辑公司/岗位/地点、
 * 摘要 500 字、来源 URL、适配器状态）/ 发送中 / 已发送 / 错误态，以及
 * 常驻的待交接列表（ADR §4.9）。
 *
 * 确认路径：编辑 → checkConfirmable → 组装 CapturePayload → 冻结校验 →
 * 用户手势内 chrome.permissions.request host 权限 → BG 建 handoff 并打开
 * 工作台。取消不写入任何存储。
 */
import { browser } from "wxt/browser";
import { validateCapturePayload, describeErrors } from "../../src/generated/validators";
import { buildCapturePayload, checkConfirmable, summarizeRawText, type CaptureDraft } from "../../src/lib/capture";
import type { ExtConfig, ExtractBroadcast, PendingHandoffView } from "../../src/protocol/messages";

type ViewId =
  | "view-loading"
  | "view-unconfigured"
  | "view-extracting"
  | "view-preview"
  | "view-sending"
  | "view-sent"
  | "view-error";

const VIEWS: ViewId[] = [
  "view-loading",
  "view-unconfigured",
  "view-extracting",
  "view-preview",
  "view-sending",
  "view-sent",
  "view-error",
];

function $(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing element #${id}`);
  return el;
}

function show(view: ViewId): void {
  for (const id of VIEWS) ($(id) as HTMLElement).hidden = id !== view;
}

function showError(text: string): void {
  $("err-text").textContent = text;
  show("view-error");
}

async function send<T>(message: unknown): Promise<T> {
  return (await browser.runtime.sendMessage(message)) as T;
}

let config: ExtConfig = { webOrigin: "", devLoopbackAcknowledged: false };
let activeTab: { id: number; url: string } | null = null;
let currentDraft: CaptureDraft | null = null;
let currentVia: string | null = null;
let rawTextDirty = false;
let desktop = { enabled: false, paired: false };

function originPattern(origin: string): string {
  return `${origin}/*`;
}

async function getActiveTab(): Promise<{ id: number; url: string } | null> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab || tab.id === undefined || !tab.url) return null;
  return { id: tab.id, url: tab.url };
}

/** 触发注入并等待提取结果广播；超时按失败处理（ADR §6 fail closed）。 */
async function extractFromActiveTab(): Promise<{ draft: CaptureDraft | null; via: string | null; error: string | null }> {
  if (!activeTab) return { draft: null, via: null, error: "没有可提取的活动标签页。" };
  if (/^(?:chrome|edge|about|chrome-extension|moz-extension):/.test(activeTab.url)) {
    return { draft: null, via: null, error: "浏览器内部页面不支持提取，请切换到招聘网站职位页。" };
  }
  const waitResult = new Promise<ExtractBroadcast>((resolve, reject) => {
    const timer = setTimeout(() => {
      browser.runtime.onMessage.removeListener(listener);
      reject(new Error("提取超时，请重试或选择手工补录。"));
    }, 5000);
    const listener = (message: unknown) => {
      const msg = message as { type?: string; result?: ExtractBroadcast };
      if (msg?.type === "jdlens-ext/extract-result" && msg.result) {
        clearTimeout(timer);
        browser.runtime.onMessage.removeListener(listener);
        resolve(msg.result);
      }
    };
    browser.runtime.onMessage.addListener(listener);
  });
  await browser.scripting.executeScript({ target: { tabId: activeTab.id }, files: ["/extractor.js"] });
  const result = await waitResult;
  return { draft: result.draft, via: result.via, error: result.ok ? null : result.error };
}

function viaLabel(via: string | null): string {
  if (!via) return "手工补录";
  if (via === "generic") return "通用兜底（选中文本 / 阅读模式）";
  return `站点适配器 ${via}`;
}

function renderPreview(): void {
  const draft = currentDraft;
  if (!draft) return;
  ($("pv-source-url") as HTMLElement).textContent = activeTab?.url ?? "";
  ($("pv-via") as HTMLElement).textContent = viaLabel(currentVia);
  ($("pv-title") as HTMLInputElement).value = draft.title;
  ($("pv-company") as HTMLInputElement).value = draft.company;
  ($("pv-location") as HTMLInputElement).value = draft.location ?? "";

  const rawWrap = $("pv-raw-wrap") as HTMLElement;
  const summaryWrap = $("pv-summary-wrap") as HTMLElement;
  const editableRaw = draft.sourceType !== "site-adapter" || rawTextDirty;
  rawWrap.hidden = !editableRaw;
  summaryWrap.hidden = editableRaw;
  if (editableRaw) {
    ($("pv-raw") as HTMLTextAreaElement).value = draft.rawText;
  } else {
    const { summary, totalLength } = summarizeRawText(draft.rawText);
    ($("pv-summary") as HTMLElement).textContent = summary;
    ($("pv-total") as HTMLElement).textContent = String(totalLength);
  }
  refreshConfirmState();
  show("view-preview");
}

function collectDraft(): CaptureDraft {
  const base = currentDraft as CaptureDraft;
  const rawWrap = $("pv-raw-wrap") as HTMLElement;
  return {
    ...base,
    title: ($("pv-title") as HTMLInputElement).value.trim(),
    company: ($("pv-company") as HTMLInputElement).value.trim(),
    location: ($("pv-location") as HTMLInputElement).value.trim() || null,
    rawText: rawWrap.hidden ? base.rawText : ($("pv-raw") as HTMLTextAreaElement).value,
  };
}

function refreshConfirmState(): void {
  const draft = collectDraft();
  const check = checkConfirmable(draft);
  const problems = [...check.problems];
  if (!draft.title) problems.push("岗位名称为空");
  if (!draft.company) problems.push("公司为空");
  const box = $("pv-problems") as HTMLElement;
  box.hidden = problems.length === 0;
  box.textContent = problems.join("；");
  ($("pv-confirm") as HTMLButtonElement).disabled = problems.length > 0;
}

async function confirmAndSend(): Promise<void> {
  const draft = collectDraft();
  currentDraft = draft;
  const payload = buildCapturePayload({
    draft,
    sourceUrl: activeTab?.url ?? "",
    captureId: crypto.randomUUID(),
    capturedAt: new Date().toISOString(),
  });
  if (!validateCapturePayload(payload)) {
    showError(`内容未通过冻结 CapturePayload 校验：${describeErrors(validateCapturePayload).join("；")}`);
    return;
  }
  show("view-sending");
  try {
    // ADR §3.2：用户手势内请求目标 origin host 权限；拒绝即终止。
    const granted = await browser.permissions.request({ origins: [originPattern(desktop.enabled ? 'http://127.0.0.1' : config.webOrigin)] });
    if (!granted) {
      showError("未获得 JDLens 工作台站点权限，交接已取消。请重试并允许权限请求。");
      return;
    }
    const response = await send<{ ok: boolean; error?: string; handoffId?: string }>({
      type: "jdlens-ext/create-handoff",
      payload,
    });
    if (!response.ok) {
      await refreshPending();
      showError(response.error ?? "创建交接失败");
      return;
    }
    show("view-sent");
    await refreshPending();
  } catch (error) {
    showError(error instanceof Error ? error.message : "发送失败");
  }
}

async function refreshPending(): Promise<void> {
  const response = await send<{ ok: boolean; handoffs?: PendingHandoffView[] }>({
    type: "jdlens-ext/list-handoffs",
  });
  const list = response.handoffs ?? [];
  const section = $("view-pending") as HTMLElement;
  section.hidden = list.length === 0;
  ($("pd-count") as HTMLElement).textContent = String(list.length);
  const ul = $("pd-list") as HTMLUListElement;
  ul.textContent = "";
  for (const item of list) {
    const li = document.createElement("li");
    const title = document.createElement("span");
    title.className = "pd-title";
    title.textContent = `${item.title || "（未命名岗位）"} · ${item.company || "（未知公司）"}`;
    const expire = document.createElement("span");
    expire.className = "pd-expire";
    const remainMin = Math.max(0, Math.round((Date.parse(item.expiresAt) - Date.now()) / 60000));
    expire.textContent = `${remainMin} 分钟后过期`;
    const reopen = document.createElement("button");
    reopen.type = "button";
    reopen.className = "secondary";
    reopen.textContent = item.handoffId.startsWith('desktop-') ? '重试发送' : '重开';
    reopen.addEventListener("click", () => {
      reopen.disabled = true;
      void send<{ ok: boolean; error?: string }>({ type: "jdlens-ext/reopen-handoff", handoffId: item.handoffId }).then(async r => { if (!r.ok) showError(r.error ?? '重试失败，请先打开桌面版。'); await refreshPending(); }).finally(() => { reopen.disabled = false; });
    });
    const discard = document.createElement("button");
    discard.type = "button";
    discard.className = "secondary";
    discard.textContent = "放弃";
    discard.addEventListener("click", () => {
      discard.disabled = true;
      void send<{ ok: boolean; error?: string }>({ type: "jdlens-ext/discard-handoff", handoffId: item.handoffId }).then(async r => { if (!r.ok) showError(r.error ?? '取消尚未确认'); await refreshPending(); }).finally(() => { discard.disabled = false; });
    });
    li.append(title, expire, reopen, discard);
    ul.append(li);
  }
}

async function startExtraction(): Promise<void> {
  show("view-extracting");
  try {
    const result = await extractFromActiveTab();
    if (result.draft) {
      currentDraft = result.draft;
      currentVia = result.via;
      rawTextDirty = false;
      renderPreview();
      return;
    }
    // 提取失败：进入手工补录（ADR §2.2 manual/unknown 兜底）。
    startManual(result.error);
  } catch (error) {
    showError(error instanceof Error ? error.message : "提取失败");
  }
}

function startManual(notice: string | null): void {
  currentDraft = {
    title: "",
    company: "",
    location: null,
    rawText: "",
    adapterId: null,
    sourceType: "manual",
  };
  currentVia = null;
  rawTextDirty = true;
  renderPreview();
  if (notice) {
    const box = $("pv-problems") as HTMLElement;
    box.hidden = false;
    box.textContent = `${notice}（请手工填写后确认）`;
  }
}

async function init(): Promise<void> {
  const configResponse = await send<{ ok: boolean; config?: ExtConfig; desktop?: typeof desktop }>({ type: "jdlens-ext/get-config" });
  config = configResponse.config ?? config;
  desktop = configResponse.desktop ?? desktop;
  await refreshPending();
  if (desktop.enabled ? !desktop.paired : !config.webOrigin) {
    show("view-unconfigured");
    return;
  }
  activeTab = await getActiveTab();
  await startExtraction();
}

$("open-options").addEventListener("click", () => void browser.runtime.openOptionsPage());
$("goto-options").addEventListener("click", () => void browser.runtime.openOptionsPage());
$("pv-cancel").addEventListener("click", () => window.close());
$("pv-confirm").addEventListener("click", () => void confirmAndSend());
$("err-retry").addEventListener("click", () => void startExtraction());
$("err-manual").addEventListener("click", () => startManual(null));
for (const id of ["pv-title", "pv-company", "pv-location", "pv-raw"]) {
  $(id).addEventListener("input", refreshConfirmState);
}

void init();
