import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { request } from 'node:http';
import { createGateway } from '../gateway.js';
import { ExtensionInbox } from '../extension-inbox.js';

const origin = `chrome-extension://${'a'.repeat(32)}`, key = 'b'.repeat(64), session = 'c'.repeat(64);
const payload = () => ({ captureId: randomUUID(), capturedAt: new Date().toISOString(), sourceUrl: 'https://example.com/job/1', sourceType: 'manual', adapterId: null, title: '测试岗位', company: '合成公司', location: null, rawText: '这是用于扩展交接的合成职位说明。', userConfirmed: true });
async function setup() {
    const dir = await mkdtemp(join(tmpdir(), 'jdlens-extension-test-')), config = join(dir, 'pairing.json');
    let now = Date.now(), apiCalls = 0;
    const inbox = new ExtensionInbox(config, () => now); await inbox.load();
    const server = createGateway({ token: session, port: 0, nextPort: 1, api: (_q, r) => { apiCalls++; r.end('api'); }, extension: (q, r, trusted) => { void inbox.handle(q, r, trusted); } });
    await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
    const address = server.address(); assert.ok(address && typeof address === 'object');
    const base = `http://127.0.0.1:${address.port}`;
    const ask = (path: string, body?: unknown, trusted = false, headers: Record<string, string> = {}) => new Promise<{ status: number; data: { code?: string; handoffId?: string; error?: string; ok?: boolean; payload?: { rawText: string }; nonce?: string; terminal?: boolean; items?: unknown[]; needsReset?: boolean } }>((resolve, reject) => {
        const req = request(`${base}${path}`, { method: body === undefined ? 'GET' : 'POST', headers: { ...(body !== undefined ? { 'content-type': 'application/json' } : {}), ...(trusted ? { 'x-jdlens-desktop-session': session } : { 'x-jdlens-extension-origin': origin, 'x-jdlens-extension-key': key, origin }), ...headers } }, response => {
            const chunks: Buffer[] = []; response.on('data', chunk => chunks.push(Buffer.from(chunk))); response.on('end', () => { const text = Buffer.concat(chunks).toString(); let data = {}; try { data = text ? JSON.parse(text) : {}; } catch { /* API probe may be plain text. */ } resolve({ status: response.statusCode!, data }); });
        }); req.on('error', reject); req.end(body === undefined ? undefined : JSON.stringify(body));
    });
    const pair = async () => { const code = (await ask('/desktop-extension/manage', { action: 'pair' }, true)).data.code; assert.equal((await ask('/desktop-extension/pair', { code, key })).status, 200); return code; };
    return { ask, pair, config, inbox, advance: (ms: number) => { now += ms; inbox.tick(); }, apiCalls: () => apiCalls, close: async () => { server.closeAllConnections(); await new Promise<void>(r => server.close(() => r())); } };
}

test('write-only pairing, exact Host/Origin, unknown fields and ordinary API/session isolation', async () => {
    const h = await setup(); try {
        assert.equal((await h.ask('/desktop-extension/capture', { payload: payload() })).status, 403);
        const code = await h.pair();
        assert.equal(typeof code, 'string');
        assert.equal((await h.ask('/desktop-extension/pair', { code, key })).data.error, 'pairing-expired');
        assert.equal((await h.ask('/desktop-extension/capture', { payload: payload() }, false, { host: 'evil.test' })).status, 403);
        assert.equal((await h.ask('/desktop-extension/capture', { payload: payload() }, false, { origin: 'https://evil.test' })).status, 403);
        assert.equal((await h.ask('/desktop-extension/capture', { payload: payload() }, false, { 'x-jdlens-extension-key': 'd'.repeat(64) })).status, 403);
        assert.equal((await h.ask('/desktop-extension/capture', { payload: { ...payload(), apiKey: 'not-a-key' } })).data.error, 'invalid');
        assert.equal((await h.ask('/desktop-extension/capture', { payload: { ...payload(), userConfirmed: false } })).data.error, 'invalid');
        assert.equal((await h.ask('/desktop-extension/manage', { action: 'pair' })).status, 403);
        assert.equal((await h.ask('/desktop-extension/pending')).status, 403);
        assert.equal((await h.ask('/api/v2/probe', {})).status, 403);
        assert.equal((await h.ask('/app', {})).status, 403);
        assert.equal(h.apiCalls(), 0);
        const saved = await readFile(h.config, 'utf8');
        assert.ok(!saved.includes(key) && !saved.includes(code!) && !saved.includes('测试岗位'));
    } finally { await h.close(); }
});
test('delivery reservation, idempotent retry, altered capture rejection and physical cancel/expiry', async () => {
    const h = await setup(); try {
        await h.pair(); const p = payload();
        const id = (await h.ask('/desktop-extension/capture', { payload: p })).data.handoffId;
        assert.equal((await h.ask('/desktop-extension/capture', { payload: p })).data.handoffId, id);
        const reordered = Object.fromEntries(Object.entries(p).reverse());
        assert.equal((await h.ask('/desktop-extension/capture', { payload: reordered })).data.handoffId, id);
        assert.equal((await h.ask('/desktop-extension/capture', { payload: { ...p, title: '改变' } })).data.error, 'capture-mismatch');
        const owner = randomUUID();
        const delivery = (await h.ask('/desktop-extension/resolve', { handoffId: id, owner }, true)).data;
        assert.equal(delivery.payload?.rawText, p.rawText);
        assert.equal((await h.ask('/desktop-extension/resolve', { handoffId: id, owner: randomUUID() }, true)).data.error, 'reserved');
        const final = { handoffId: id, owner, nonce: delivery.nonce, outcome: 'cancel' };
        assert.equal((await h.ask('/desktop-extension/finalize', final, true)).data.ok, true);
        assert.equal((await h.ask('/desktop-extension/finalize', final, true)).data.ok, true);
        assert.equal((await h.ask('/desktop-extension/resolve', { handoffId: id, owner }, true)).data.error, 'cancelled');
        assert.deepEqual((await h.ask('/desktop-extension/pending', undefined, true)).data.items, []);
        assert.equal((await h.ask('/desktop-extension/capture', { payload: p })).data.terminal, true);
        const id2 = (await h.ask('/desktop-extension/capture', { payload: payload() })).data.handoffId;
        h.advance(600_001);
        assert.equal((await h.ask('/desktop-extension/resolve', { handoffId: id2, owner }, true)).data.error, 'expired');
        assert.deepEqual((await h.ask('/desktop-extension/pending', undefined, true)).data.items, []);
    } finally { await h.close(); }
});
test('restart preserves hash-only permission, revocation blocks old capability; pending bodies are not persisted', async () => {
    const h = await setup(); try {
        await h.pair(); await h.ask('/desktop-extension/capture', { payload: payload() });
        const restored = new ExtensionInbox(h.config); await restored.load();
        assert.equal((await h.ask('/desktop-extension/manage', { action: 'revoke' }, true)).status, 200);
        assert.equal((await h.ask('/desktop-extension/capture', { payload: payload() })).status, 403);
        assert.deepEqual((await h.ask('/desktop-extension/pending', undefined, true)).data.items, []);
        assert.ok(!(await readFile(h.config, 'utf8')).includes('测试岗位'));
    } finally { await h.close(); }
});
test('pending capacity and pairing expiry fail closed', async () => {
    const h = await setup(); try {
        const code = (await h.ask('/desktop-extension/manage', { action: 'pair' }, true)).data.code;
        h.advance(300_001);
        assert.equal((await h.ask('/desktop-extension/pair', { code, key })).data.error, 'pairing-expired');
        await h.pair();
        for (let i = 0; i < 10; i++) assert.equal((await h.ask('/desktop-extension/capture', { payload: payload() })).status, 200);
        assert.equal((await h.ask('/desktop-extension/capture', { payload: payload() })).status, 429);
    } finally { await h.close(); }
});
test('malformed pairing config does not grant a capability', async () => {
    const h = await setup(); try {
        await writeFile(h.config, '{"version":1,"bindings":[{"origin":"https://evil.test","hash":"x"}]}');
        // Optional extension config corruption must not abort gateway startup.
        const restored = new ExtensionInbox(h.config); await restored.load();
        await h.inbox.load();
        assert.equal((await h.ask('/desktop-extension/manage', { action: 'status' }, true)).data.needsReset, true);
        assert.equal((await h.ask('/desktop-extension/capture', { payload: payload() })).status, 403);
        assert.equal((await h.ask('/api/v2/probe', {}, true)).status, 200);
        assert.equal((await h.ask('/desktop-extension/manage', { action: 'revoke' }, true)).data.needsReset, false);
    } finally { await h.close(); }
});
test('extension cancellation handles accepted-but-lost response and cancel-before-delayed-capture', async () => {
    const h = await setup(); try {
        await h.pair();
        const p = payload();
        await h.ask('/desktop-extension/capture', { payload: p }); // Model an ack lost after the receiver accepted.
        assert.equal((await h.ask('/desktop-extension/cancel', { captureId: p.captureId })).data.ok, true);
        assert.deepEqual((await h.ask('/desktop-extension/pending', undefined, true)).data.items, []);
        assert.equal((await h.ask('/desktop-extension/capture', { payload: p })).data.terminal, true);
        const delayed = payload();
        assert.equal((await h.ask('/desktop-extension/cancel', { captureId: delayed.captureId })).data.ok, true);
        assert.equal((await h.ask('/desktop-extension/capture', { payload: delayed })).data.terminal, true);
        assert.deepEqual((await h.ask('/desktop-extension/pending', undefined, true)).data.items, []);
    } finally { await h.close(); }
});
