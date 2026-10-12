import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { buildApp } from "./app.js";
import { ApiError } from "./errors.js";
import { composeHeaders, composePath, rewriteExchange } from "./api13-fixtures.js";
import { defaultRuntimeConfig } from "./runtime.js";

const legacyFixture = (name: string): unknown => JSON.parse(readFileSync(resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-02", name), "utf8")) as unknown;
const endpoints = [
  { id: "API02", path: "/api/v2/ai/resume-fields:assist", version: "2.0.0", request: legacyFixture("success.request.json"), result: (legacyFixture("success.response.json") as { data: unknown }).data },
  { id: "API13", path: composePath, version: "2.1.0", ...rewriteExchange() },
] as const;

for (const endpoint of endpoints) test(`${endpoint.id} real HTTP input completion holds admission until provider completes`, async () => {
  const { request, result } = endpoint; let entered!: () => void; let release!: () => void;
  const started = new Promise<void>(resolve => { entered = resolve; }); const held = new Promise<void>(resolve => { release = resolve; }); let calls = 0;
  const app = buildApp({ runtime: { ...defaultRuntimeConfig, aiConcurrency: 1 }, provider: { generateJson: async () => { calls++; if (calls === 1) { entered(); await held; } return { value: result }; } } });
  const origin = await app.listen({ port: 0, host: "127.0.0.1" });
  const options = { method: "POST", headers: composeHeaders, body: JSON.stringify(request) };
  try {
    const first = fetch(`${origin}${endpoint.path}`, options); await started;
    const overloaded = await fetch(`${origin}${endpoint.path}`, options);
    assert.equal(overloaded.status, 429); assert.equal(overloaded.headers.get("x-contract-version"), endpoint.version); assert.equal(calls, 1); await overloaded.json();
    release(); const completed = await first; assert.equal(completed.status, 200); await completed.json();
    const next = await fetch(`${origin}${endpoint.path}`, options); assert.equal(next.status, 200); assert.equal(next.headers.get("x-contract-version"), endpoint.version); await next.json();
  } finally { release(); app.server.closeAllConnections(); await app.close(); }
});

for (const endpoint of endpoints) test(`${endpoint.id} real HTTP errors and cancellation release admission for reentry`, async () => {
  let calls = 0; let entered!: () => void; let cancelled!: () => void;
  const started = new Promise<void>(resolve => { entered = resolve; }); const aborted = new Promise<void>(resolve => { cancelled = resolve; });
  const app = buildApp({ runtime: { ...defaultRuntimeConfig, aiConcurrency: 1 }, provider: { generateJson: async call => {
    calls++; if (calls === 1) throw new ApiError("PROVIDER_UNAVAILABLE");
    if (calls === 3) { entered(); return new Promise((_resolve, reject) => { call.signal.addEventListener("abort", () => { cancelled(); reject(new ApiError("TIMEOUT")); }, { once: true }); }); }
    return { value: endpoint.result };
  } } });
  const origin = await app.listen({ port: 0, host: "127.0.0.1" }); const options = { method: "POST", headers: composeHeaders, body: JSON.stringify(endpoint.request) };
  try {
    const failed = await fetch(`${origin}${endpoint.path}`, options); assert.equal(failed.status, 503); assert.equal(failed.headers.get("x-contract-version"), endpoint.version); await failed.json();
    const reentered = await fetch(`${origin}${endpoint.path}`, options); assert.equal(reentered.status, 200); await reentered.json();
    const controller = new AbortController(); const pending = fetch(`${origin}${endpoint.path}`, { ...options, signal: controller.signal }).catch(error => error);
    await started; controller.abort();
    await Promise.race([aborted, new Promise<never>((_resolve, reject) => { setTimeout(() => reject(new Error("abort not propagated")), 1000).unref(); })]);
    assert.equal((await pending).name, "AbortError");
    const next = await fetch(`${origin}${endpoint.path}`, options); assert.equal(next.status, 200); assert.equal(next.headers.get("x-contract-version"), endpoint.version); await next.json();
  } finally { app.server.closeAllConnections(); await app.close(); }
});
