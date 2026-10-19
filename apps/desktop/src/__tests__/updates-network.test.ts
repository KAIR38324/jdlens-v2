import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer, request } from 'node:https';
import { fetchEnvelope, downloadAllowed, responseAllowed } from '../updates/transport.js';
import { tlsFixture } from './updates-tls.js';
test('bounded HTTPS metadata keeps TLS verification and rejects redirects and oversized streams', async () => {
    const tls = tlsFixture(), seen: string[] = [];
    const server = createServer(tls, (req, res) => {
        seen.push(req.url!);
        if (req.url === '/redirect') { res.writeHead(302, { location: '/valid' }); res.end(); }
        else if (req.url === '/large') { res.end(Buffer.alloc(32769)); }
        else { assert.equal(req.headers.authorization, undefined); res.end('signed envelope'); }
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const port = (server.address() as { port: number }).port, base = `https://127.0.0.1:${port}`;
    const trusted: Parameters<typeof fetchEnvelope>[2] = (url, callback) => request(url, { ca: tls.cert, headers: { accept: 'application/json' } }, callback);
    try {
        assert.equal((await fetchEnvelope(`${base}/valid`, new AbortController().signal, trusted)).toString(), 'signed envelope');
        await assert.rejects(fetchEnvelope(`${base}/valid`, new AbortController().signal), /UPDATE_NETWORK/u);
        await assert.rejects(fetchEnvelope(`${base}/redirect`, new AbortController().signal, trusted), /UPDATE_NETWORK/u);
        await assert.rejects(fetchEnvelope(`${base}/large`, new AbortController().signal, trusted), /UPDATE_NETWORK/u);
        assert.equal(seen.filter(p => p === '/valid').length, 1);
        await assert.rejects(fetchEnvelope(`http://127.0.0.1:${port}/valid`, new AbortController().signal, trusted), /UPDATE_NETWORK/u);
    } finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
});
test('download permits bind a single full HTTPS path and exact uncompressed size', () => {
    const permit = { url: 'https://updates.example.test/releases/1/app.exe', bytes: 7 };
    assert.equal(downloadAllowed(permit.url, permit), true);
    for (const url of [permit.url + '?q=1', permit.url.replace('https:', 'http:'), permit.url.replace('example.test', 'evil.test'), permit.url + '/other']) assert.equal(downloadAllowed(url, permit), false);
    assert.equal(downloadAllowed(permit.url, undefined), false);
    assert.equal(responseAllowed(200, { 'Content-Length': ['7'] }, permit), true);
    for (const headers of [{}, { 'Content-Length': ['8'] }, { 'Content-Length': ['7'], Location: ['/other'] }, { 'Content-Length': ['7'], 'Content-Encoding': ['gzip'] }]) assert.equal(responseAllowed(200, headers, permit), false);
    assert.equal(responseAllowed(302, { 'Content-Length': ['7'] }, permit), false);
});
