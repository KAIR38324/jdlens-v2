import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import test from "node:test";
import type { FastifyInstance } from "fastify";
import { buildApp } from "./app.js";
import { ContractValidator } from "./contracts.js";
import { SafeWebFetcher } from "./web-fetcher.js";

type InjectResponse = { statusCode: number; body: string; json(): any };
const inject = (app: FastifyInstance, options: unknown): Promise<InjectResponse> => app.inject(options as never) as unknown as Promise<InjectResponse>;

async function listen(server: Server): Promise<number> {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  return address.port;
}

async function close(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

test("API-05 route accepts exactly 200000 characters and rejects 200001 without silent truncation", async () => {
  const server = createServer((request, response) => {
    const length = request.url === "/text-200000" ? 200_000 : 200_001;
    response.writeHead(200, { "content-type": "text/plain" });
    response.end("x".repeat(length));
  });
  const port = await listen(server);
  const app = buildApp({ webFetcher: new SafeWebFetcher({ allowDevelopmentLoopbackHttp: true, lookupAll: async () => [{ address: "127.0.0.1", family: 4 }] }) });
  try {
    const exact = await inject(app, { method: "POST", url: "/api/v2/web/jds:fetch", headers: { "content-type": "application/json" }, payload: { url: `http://loopback.test:${port}/text-200000` } });
    assert.equal(exact.statusCode, 200);
    assert.equal(Array.from(exact.json().data.text).length, 200_000);
    new ContractValidator().assert("API05SuccessResponse", exact.json());

    const oversized = await inject(app, { method: "POST", url: "/api/v2/web/jds:fetch", headers: { "content-type": "application/json" }, payload: { url: `http://loopback.test:${port}/text-200001` } });
    assert.equal(oversized.statusCode, 413);
    assert.equal(oversized.json().error.code, "VALIDATION_PAYLOAD_TOO_LARGE");
    assert.doesNotMatch(oversized.body, /xxxxxxxxxx/u);
  } finally { await app.close(); await close(server); }
});

test("API-05 route accepts a 300-character title and deterministically discards a 301-character title", async () => {
  const title300 = "T".repeat(300);
  const title301 = "U".repeat(301);
  const server = createServer((request, response) => {
    const title = request.url === "/title-300" ? title300 : title301;
    response.writeHead(200, { "content-type": "text/html" });
    response.end(`<html><head><title>${title}</title></head><body><main><p>Backend role content</p></main></body></html>`);
  });
  const port = await listen(server);
  const app = buildApp({ webFetcher: new SafeWebFetcher({ allowDevelopmentLoopbackHttp: true, lookupAll: async () => [{ address: "127.0.0.1", family: 4 }] }) });
  try {
    const exact = await inject(app, { method: "POST", url: "/api/v2/web/jds:fetch", headers: { "content-type": "application/json" }, payload: { url: `http://loopback.test:${port}/title-300` } });
    assert.equal(exact.statusCode, 200);
    assert.deepEqual(exact.json().data.titleCandidates, [title300]);
    new ContractValidator().assert("API05SuccessResponse", exact.json());

    const discarded = await inject(app, { method: "POST", url: "/api/v2/web/jds:fetch", headers: { "content-type": "application/json" }, payload: { url: `http://loopback.test:${port}/title-301` } });
    assert.equal(discarded.statusCode, 200);
    assert.deepEqual(discarded.json().data.titleCandidates, []);
    assert.ok(discarded.json().warnings.some((item: { code: string; path?: string }) => item.code === "NORMALIZATION_APPLIED" && item.path === "/titleCandidates"));
    new ContractValidator().assert("API05SuccessResponse", discarded.json());
  } finally { await app.close(); await close(server); }
});
