import type { CapturePayload } from '@jdlens/contract-client/generated';
import { validateCapturePayload } from '../generated/validators';
import type { StorageAreaLike } from './handoff-store';

export const DESKTOP_ORIGIN = 'http://127.0.0.1:31873';
const CONFIG = 'jdlens.desktop.config', OUTBOX = 'jdlens.desktop.outbox';
type Draft = { payload: CapturePayload; expiresAt: number };
type Config = { enabled: boolean; key: string };
const keyPattern = /^[a-f0-9]{64}$/u;

/** Storage contains only a narrow send capability, never a desktop session or Provider Key. */
export class DesktopDelivery {
  private queue: Promise<void> = Promise.resolve();
  constructor(private readonly area: StorageAreaLike, private readonly extensionOrigin: string, private readonly transport: typeof fetch = (input, init) => globalThis.fetch(input, init), private readonly now = () => Date.now()) {}
  private serial<T>(action: () => Promise<T>): Promise<T> {
    const run = this.queue.then(action); this.queue = run.then(() => {}, () => {}); return run;
  }
  private async config(): Promise<Config> {
    const data = await this.area.get([CONFIG, 'jdlens.config']);
    const config = data[CONFIG] as Partial<Config> | undefined;
    const legacy = data['jdlens.config'] as { webOrigin?: unknown } | undefined;
    return { enabled: typeof config?.enabled === 'boolean' ? config.enabled : !legacy?.webOrigin, key: typeof config?.key === 'string' && keyPattern.test(config.key) ? config.key : '' };
  }
  async status() { const c = await this.config(); return { enabled: c.enabled, paired: !!c.key }; }
  private async call(path: 'pair' | 'capture' | 'cancel', body: unknown, key = '') {
    const response = await this.transport(`${DESKTOP_ORIGIN}/desktop-extension/${path}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-jdlens-extension-origin': this.extensionOrigin, ...(key ? { 'x-jdlens-extension-key': key } : {}) }, body: JSON.stringify(body), cache: 'no-store', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw Error(response.status === 403 ? '桌面连接已失效，请在 JDLens 帮助页重新生成配对码。' : response.status === 429 ? '待接收职位较多，请先在桌面处理后重试。' : '桌面拒绝了本次操作，请检查配对码是否过期。');
    const data = await response.json() as { ok?: boolean; handoffId?: string };
    if (data.ok !== true) throw Error('桌面应答无效，请更新 JDLens 后重试。');
    return data;
  }
  async pair(code: string) {
    if (!/^[a-f0-9]{32}$/u.test(code.trim())) throw Error('请粘贴桌面帮助页生成的完整配对码。');
    const key = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
    return this.serial(async () => { await this.call('pair', { code: code.trim(), key }); await this.area.set({ [CONFIG]: { enabled: true, key } }); });
  }
  async select(enabled: boolean) {
    return this.serial(async () => { const config = await this.config(); if (enabled && !config.key) throw Error('请先完成桌面配对。'); await this.area.set({ [CONFIG]: { ...config, enabled } }); });
  }
  async forget() { return this.serial(() => this.area.set({ [CONFIG]: { enabled: false, key: '' }, [OUTBOX]: [] })); }
  private async pending(): Promise<Draft[]> {
    const raw = (await this.area.get(OUTBOX))[OUTBOX];
    const items = Array.isArray(raw) ? raw : [];
    const live = items.filter((item): item is Draft => !!item && typeof item === 'object' && typeof item.expiresAt === 'number' && item.expiresAt > this.now() && item.expiresAt <= this.now() + 600_000 && validateCapturePayload(item.payload)).slice(0, 5);
    await this.area.set({ [OUTBOX]: live }); return live;
  }
  async sweep() { return this.serial(async () => { await this.pending(); }); }
  async list() { return this.serial(async () => (await this.pending()).map(e => ({ handoffId: `desktop-${e.payload.captureId}`, title: e.payload.title, company: e.payload.company, createdAt: e.payload.capturedAt, expiresAt: new Date(e.expiresAt).toISOString() }))); }
  async discard(id: string) { return this.serial(async () => {
    const pending = await this.pending(), item = pending.find(e => `desktop-${e.payload.captureId}` === id);
    if (!item) return;
    const config = await this.config();
    try { await this.call('cancel', { captureId: item.payload.captureId }, config.key); }
    catch { throw Error('取消结果尚未确认，请保持桌面打开后重试，或在桌面取消该草稿。已保存的 JD 不会被删除。'); }
    await this.area.set({ [OUTBOX]: pending.filter(e => e !== item) });
  }); }
  private async deliver(draft: Draft) {
    const config = await this.config(); if (!config.key) throw Error('请先在扩展设置中连接桌面。');
    const result = await this.call('capture', { payload: draft.payload }, config.key);
    if (typeof result.handoffId !== 'string' || !/^[a-f0-9-]{36}$/u.test(result.handoffId)) throw Error('桌面应答无效，请稍后重试。');
    await this.area.set({ [OUTBOX]: (await this.pending()).filter(e => e.payload.captureId !== draft.payload.captureId) });
    return result.handoffId;
  }
  async create(payload: CapturePayload) {
    if (!validateCapturePayload(payload) || !payload.userConfirmed) throw Error('职位内容校验失败。');
    return this.serial(async () => {
      const pending = await this.pending(); if (pending.length >= 5) throw Error('已有 5 条待发送职位，请重试或放弃旧记录后继续。');
      const draft = { payload, expiresAt: this.now() + 600_000 };
      await this.area.set({ [OUTBOX]: [...pending, draft] });
      return this.deliver(draft);
    });
  }
  async retry(id: string) { return this.serial(async () => { const item = (await this.pending()).find(e => `desktop-${e.payload.captureId}` === id); if (!item) throw Error('待发送职位已过期或已清除，请重新采集。'); return this.deliver(item); }); }
}
