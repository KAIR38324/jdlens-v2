// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { startDesktopHandoffSession } from '../desktop-handoff-client';
import type { HandoffDelivery, HandoffSessionHandlers } from '../handoff-client';

const id = '320f32d0-c466-4453-8332-a5bfc26465bb';
const delivered: HandoffDelivery = { handoffId: id, nonce: 'a'.repeat(32), expiresAt: new Date(Date.now() + 600_000).toISOString(), payload: { captureId: id, capturedAt: new Date().toISOString(), sourceUrl: 'https://example.com/job', sourceType: 'manual', adapterId: null, title: '合成职位', company: '合成公司', location: null, rawText: '合成职位说明', userConfirmed: true } };
const handlers = (): HandoffSessionHandlers => ({ onDelivered: vi.fn(), onUnavailable: vi.fn(), onTimeout: vi.fn(), onViolation: vi.fn() });
afterEach(() => { vi.unstubAllGlobals(); sessionStorage.clear(); });
describe('protected desktop handoff transport', () => {
  it('validates capture then confirms once through protected endpoint, keeping secrets out of URLs', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response(JSON.stringify(delivered))).mockResolvedValue(new Response('{"ok":true}'));
    vi.stubGlobal('fetch', fetcher); const h = handlers();
    const session = startDesktopHandoffSession({ handoffId: id, handlers: h });
    await vi.waitFor(() => expect(h.onDelivered).toHaveBeenCalledOnce());
    expect(await session.sendAccept()).toEqual({ ok: true });
    expect(fetcher.mock.calls.map(c => c[0])).toEqual(['/desktop-extension/resolve', '/desktop-extension/finalize']);
    expect(JSON.parse(fetcher.mock.calls[1]![1].body)).toMatchObject({ handoffId: id, nonce: delivered.nonce, outcome: 'accept' });
    expect(fetcher.mock.calls[0]![1].headers).not.toHaveProperty('x-jdlens-desktop-session');
    session.dispose();
  });
  it('rejects unknown fields and expired payload before displaying it', async () => {
    for (const value of [{ ...delivered, payload: { ...delivered.payload, surprise: true } }, { ...delivered, expiresAt: '2000-01-01T00:00:00.000Z' }]) {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(value))));
      const h = handlers(), session = startDesktopHandoffSession({ handoffId: id, handlers: h });
      await vi.waitFor(() => expect(h.onViolation).toHaveBeenCalledOnce());
      expect(h.onDelivered).not.toHaveBeenCalled(); expect(await session.sendAccept()).toEqual({ ok: false, error: 'no-delivery' }); session.dispose();
    }
  });
  it('handles terminal refusal and response loss honestly; disposed sessions never display late data', async () => {
    const h = handlers(); vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"ok":false,"error":"expired"}', { status: 400 })));
    const session = startDesktopHandoffSession({ handoffId: id, handlers: h });
    await vi.waitFor(() => expect(h.onUnavailable).toHaveBeenCalledWith('expired')); session.dispose();
    const h2 = handlers(); let resolve!: (r: Response) => void;
    vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>(r => { resolve = r; })));
    const late = startDesktopHandoffSession({ handoffId: id, handlers: h2 }); late.dispose(); resolve(new Response(JSON.stringify(delivered)));
    await new Promise(r => setTimeout(r, 0)); expect(h2.onDelivered).not.toHaveBeenCalled();
    expect(await late.sendCancel()).toEqual({ ok: false, error: 'disposed' });
  });
});
