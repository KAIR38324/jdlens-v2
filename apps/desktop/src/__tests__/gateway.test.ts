import assert from 'node:assert/strict';
import { request } from 'node:http';
import test from 'node:test';
import { createGateway } from '../gateway.js';
test('gateway rejects unauthorized/host/origin requests before dispatch, then serves authorized API without another API listener', async () => {
    let calls = 0;
    const server = createGateway({ token: 'a'.repeat(64), port: 0, nextPort: 1, api: (req, res) => { calls++; res.end(req.url); } });
    await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
    const addr = server.address();
    assert.ok(addr && typeof addr === 'object');
    const port = addr.port;
    const ask = (headers: Record<string, string>) => new Promise<number>(r => { request({ host: '127.0.0.1', port, path: '/api/v2/probe', headers }, res => { res.resume(); r(res.statusCode!); }).end(); });
    try {
        assert.equal(await ask({}), 403);
        assert.equal(await ask({ 'x-jdlens-desktop-session': 'a'.repeat(64), host: 'evil.test' }), 403);
        assert.equal(await ask({ 'x-jdlens-desktop-session': 'a'.repeat(64), origin: 'https://evil.test' }), 403);
        assert.equal(calls, 0);
        assert.equal(await ask({ 'x-jdlens-desktop-session': 'a'.repeat(64) }), 200);
        assert.equal(calls, 1);
    }
    finally {
        await new Promise<void>(r => server.close(() => r()));
    }
});
