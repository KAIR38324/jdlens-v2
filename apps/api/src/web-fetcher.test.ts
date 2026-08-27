import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import test from "node:test";
import { gzipSync } from "node:zlib";
import { ApiError } from "./errors.js";
import { SafeWebFetcher } from "./web-fetcher.js";

async function listen(server: Server): Promise<number> {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  return address.port;
}

async function close(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

test("safe fetch preserves title/paragraph/list order and removes scripts, forms, navigation, hidden tracking, and query trackers", async () => {
  const server = createServer((_request, response) => {
    const html = `<html><head><title>Backend Role</title><link rel="canonical" href="/job?utm_source=x&id=7"></head><body><nav>ignore nav</nav><main><h1>Backend Engineer</h1><p>Build Node.js services.</p><ul><li>TypeScript</li><li>API design</li></ul><p hidden>tracking secret</p><form>password</form><script>steal()</script></main></body></html>`;
    const body = gzipSync(html);
    response.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-encoding": "gzip", "content-length": String(body.length) });
    response.end(body);
  });
  const port = await listen(server);
  try {
    const result = await new SafeWebFetcher({ allowDevelopmentLoopbackHttp: true, now: () => new Date("2026-08-26T00:00:00Z") }).fetch(`http://127.0.0.1:${port}/job?utm_source=tracker&id=7`, new AbortController().signal) as { requestedUrl: string; canonicalUrl: string; text: string; titleCandidates: string[] };
    assert.equal(result.requestedUrl, `http://127.0.0.1:${port}/job?id=7`);
    assert.equal(result.canonicalUrl, `http://127.0.0.1:${port}/job?id=7`);
    assert.deepEqual(result.titleCandidates.slice(0, 2), ["Backend Engineer", "Backend Role"]);
    assert.match(result.text, /Backend Engineer\nBuild Node\.js services\.\nTypeScript\nAPI design/u);
    assert.doesNotMatch(result.text, /ignore nav|tracking secret|password|steal/iu);
  } finally { await close(server); }
});

test("fetch revalidates every redirect and blocks DNS rebinding", async () => {
  const server = createServer((_request, response) => { response.writeHead(302, { location: "/final" }); response.end(); });
  const port = await listen(server);
  let calls = 0;
  try {
    const fetcher = new SafeWebFetcher({
      allowDevelopmentLoopbackHttp: true,
      lookupAll: async () => (++calls === 1 ? [{ address: "127.0.0.1", family: 4 as const }] : [{ address: "10.0.0.1", family: 4 as const }]),
    });
    await assert.rejects(fetcher.fetch(`http://rebind.test:${port}/start`, new AbortController().signal), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_REDIRECT_BLOCKED");
    assert.equal(calls, 2);
  } finally { await close(server); }
});

test("development redirect from an allowed loopback target to a public target is blocked before connecting", async () => {
  const server = createServer((_request, response) => { response.writeHead(302, { location: "http://blocked.test:8080/final" }); response.end(); });
  const port = await listen(server);
  const lookedUp: string[] = [];
  try {
    const fetcher = new SafeWebFetcher({
      allowDevelopmentLoopbackHttp: true,
      lookupAll: async (hostname) => {
        lookedUp.push(hostname);
        return hostname === "allowed.test" ? [{ address: "127.0.0.1", family: 4 }] : [{ address: "8.8.8.8", family: 4 }];
      },
    });
    await assert.rejects(fetcher.fetch(`http://allowed.test:${port}/start`, new AbortController().signal), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_REDIRECT_BLOCKED");
    assert.deepEqual(lookedUp, ["allowed.test", "blocked.test"]);
  } finally { await close(server); }
});

test("fetch blocks loopback in production, unsupported content, login walls, oversized bodies, and excessive redirects", async () => {
  await assert.rejects(new SafeWebFetcher().fetch("http://127.0.0.1/job", new AbortController().signal), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_PRIVATE_ADDRESS_BLOCKED");
  const server = createServer((request, response) => {
    if (request.url === "/binary") { response.writeHead(200, { "content-type": "application/octet-stream" }); response.end("binary"); return; }
    if (request.url === "/login") { response.writeHead(200, { "content-type": "text/html" }); response.end("<form><input type='password'>Sign in captcha</form>"); return; }
    if (request.url === "/large") { response.writeHead(200, { "content-type": "text/plain" }); response.end("x".repeat(2 * 1024 * 1024 + 1)); return; }
    response.writeHead(302, { location: `/redirect-${Number(request.url?.split("-").at(-1) ?? 0) + 1}` }); response.end();
  });
  const port = await listen(server);
  const fetcher = new SafeWebFetcher({ allowDevelopmentLoopbackHttp: true });
  try {
    for (const path of ["binary", "login"]) await assert.rejects(fetcher.fetch(`http://127.0.0.1:${port}/${path}`, new AbortController().signal), (error: unknown) => error instanceof ApiError && error.code === "PARSE_URL_FETCH_FAILED");
    await assert.rejects(fetcher.fetch(`http://127.0.0.1:${port}/large`, new AbortController().signal), (error: unknown) => error instanceof ApiError && error.code === "VALIDATION_PAYLOAD_TOO_LARGE");
    await assert.rejects(fetcher.fetch(`http://127.0.0.1:${port}/redirect-0`, new AbortController().signal), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_REDIRECT_BLOCKED");
  } finally { await close(server); }
});

test("safe fetch handles plain text and revalidates a cross-origin redirect", async () => {
  const destination = createServer((_request, response) => { response.writeHead(200, { "content-type": "text/plain" }); response.end("Backend Engineer\nBuild TypeScript APIs"); });
  const destinationPort = await listen(destination);
  const origin = createServer((_request, response) => { response.writeHead(302, { location: `http://127.0.0.1:${destinationPort}/job?utm_source=redirect&id=9` }); response.end(); });
  const originPort = await listen(origin);
  try {
    const result = await new SafeWebFetcher({ allowDevelopmentLoopbackHttp: true }).fetch(`http://127.0.0.1:${originPort}/start`, new AbortController().signal) as { finalUrl: string; redirectCount: number; contentType: string; text: string };
    assert.equal(result.finalUrl, `http://127.0.0.1:${destinationPort}/job?id=9`);
    assert.equal(result.redirectCount, 1);
    assert.equal(result.contentType, "text/plain");
    assert.match(result.text, /Build TypeScript APIs/u);
  } finally { await close(origin); await close(destination); }
});

test("safe fetch enforces the decompressed limit and propagates cancellation during a slow response", async () => {
  const expanded = gzipSync("x".repeat(2 * 1024 * 1024 + 1));
  const server = createServer((request, response) => {
    if (request.url === "/compressed") { response.writeHead(200, { "content-type": "text/plain", "content-encoding": "gzip" }); response.end(expanded); return; }
    setTimeout(() => { if (!response.destroyed) { response.writeHead(200, { "content-type": "text/plain" }); response.end("late body"); } }, 500);
  });
  const port = await listen(server);
  const fetcher = new SafeWebFetcher({ allowDevelopmentLoopbackHttp: true });
  try {
    await assert.rejects(fetcher.fetch(`http://127.0.0.1:${port}/compressed`, new AbortController().signal), (error: unknown) => error instanceof ApiError && error.code === "VALIDATION_PAYLOAD_TOO_LARGE");
    const controller = new AbortController();
    const pending = fetcher.fetch(`http://127.0.0.1:${port}/slow`, controller.signal);
    setTimeout(() => controller.abort(), 10);
    await assert.rejects(pending, (error: unknown) => error instanceof ApiError && error.code === "TIMEOUT");
  } finally { await close(server); }
});
