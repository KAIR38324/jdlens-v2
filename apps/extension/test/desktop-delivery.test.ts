import { describe, expect, it } from 'vitest';
import { DesktopDelivery, DESKTOP_ORIGIN } from '../src/lib/desktop-delivery';
import type { StorageAreaLike } from '../src/lib/handoff-store';
import type { CapturePayload } from '@jdlens/contract-client/generated';

function setup() {
  const data: Record<string, unknown> = {};
  const area: StorageAreaLike = { async get(keys) { return Object.fromEntries((Array.isArray(keys) ? keys : [keys]).map(k => [k, structuredClone(data[k])])); }, async set(items) { Object.assign(data, structuredClone(items)); } };
  let now = Date.now(), offline = false;
  const calls: { url: string; options: RequestInit }[] = [];
  const transport: typeof fetch = async (url, options) => { calls.push({ url: String(url), options: options! }); if (offline) throw Error('offline'); return new Response(JSON.stringify({ ok: true, handoffId: '320f32d0-c466-4453-8332-a5bfc26465bb' }), { status: 200 }); };
  const service = new DesktopDelivery(area, `chrome-extension://${'a'.repeat(32)}`, transport, () => now);
  return { service, data, calls, offline: () => { offline = true; }, online: () => { offline = false; }, advance: () => { now += 600_001; } };
}
const payload = (): CapturePayload => ({ captureId: crypto.randomUUID(), capturedAt: new Date().toISOString(), sourceUrl: 'https://example.com/job', sourceType: 'manual', adapterId: null, title: '合成岗位', company: '合成公司', location: null, rawText: '合成职位说明', userConfirmed: true });
describe('desktop write-only delivery and bounded local outbox', () => {
  it('does not return capability in public status and sends only to fixed loopback without URL secrets', async () => {
    const h = setup(); await h.service.pair('a'.repeat(32));
    expect(await h.service.status()).toEqual({ enabled: true, paired: true });
    await h.service.create(payload());
    expect(await h.service.list()).toEqual([]);
    expect(h.calls.map(c => c.url)).toEqual([`${DESKTOP_ORIGIN}/desktop-extension/pair`, `${DESKTOP_ORIGIN}/desktop-extension/capture`]);
    expect(h.calls[1]!.options).toMatchObject({ credentials: 'omit', redirect: 'error', cache: 'no-store' });
    expect(JSON.stringify(h.calls[1]!.options.headers)).not.toContain('desktop-session');
  });
  it('keeps failed sends only until retry, cancellation or TTL, including cold-start sweep', async () => {
    const h = setup(); await h.service.pair('a'.repeat(32)); h.offline();
    await expect(h.service.create(payload())).rejects.toThrow('offline');
    const item = (await h.service.list())[0]!;
    h.online(); await h.service.retry(item.handoffId); expect(await h.service.list()).toEqual([]);
    h.offline(); await expect(h.service.create(payload())).rejects.toThrow();
    await expect(h.service.discard((await h.service.list())[0]!.handoffId)).rejects.toThrow('尚未确认');
    expect(await h.service.list()).toHaveLength(1);
    h.online(); await h.service.discard((await h.service.list())[0]!.handoffId); expect(await h.service.list()).toEqual([]);
    h.offline();
    await expect(h.service.create(payload())).rejects.toThrow(); h.advance(); await h.service.sweep();
    expect(await h.service.list()).toEqual([]); expect(JSON.stringify(h.data)).not.toContain('合成职位说明');
  });
  it('rejects unconfirmed payloads and outbox overflow; forgetting removes local permission and drafts', async () => {
    const h = setup(); await h.service.pair('a'.repeat(32)); h.offline();
    await expect(h.service.create({ ...payload(), userConfirmed: false } as unknown as CapturePayload)).rejects.toThrow();
    expect(await h.service.list()).toEqual([]);
    for (let i = 0; i < 5; i++) await expect(h.service.create(payload())).rejects.toThrow('offline');
    await expect(h.service.create(payload())).rejects.toThrow('5 条');
    await h.service.forget(); expect(await h.service.status()).toEqual({ enabled: false, paired: false });
    expect(await h.service.list()).toEqual([]);
  });
  it('preserves a pre-existing Web destination until explicitly paired', async () => {
    const h = setup(); h.data['jdlens.config'] = { webOrigin: 'https://example.com' };
    expect(await h.service.status()).toEqual({ enabled: false, paired: false });
    await expect(h.service.select(true)).rejects.toThrow('先完成');
  });
});
