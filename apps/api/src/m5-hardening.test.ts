import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { buildApp } from "./app.js";
import { InMemoryMetrics, type AuditEvent } from "./observability.js";
import type { Provider, ProviderResult } from "./provider.js";
import { defaultRuntimeConfig, runtimeConfig, type RuntimeConfig } from "./runtime.js";

const fixturePath = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-02/success.request.json");
const body = JSON.parse(readFileSync(fixturePath, "utf8"));
const headers = { "content-type": "application/json", authorization: "Bearer m5-secret-trap-value", "x-request-id": "11111111-1111-4111-8111-111111111111" };
const runtime = (overrides: Partial<RuntimeConfig> = {}): RuntimeConfig => ({ ...defaultRuntimeConfig, ...overrides });

test("M5 config rejects unsafe values and keeps the frozen resource ceilings", () => {
  assert.throws(() => runtimeConfig({ API_AI_CONCURRENCY: "0" }), /API_AI_CONCURRENCY/);
  assert.throws(() => runtimeConfig({ API_CORS_ORIGINS: "*" }), /invalid origin/);
  assert.throws(() => runtimeConfig({ API_TRUST_PROXY: "true" }), /API_TRUST_PROXY/);
  const configured = runtimeConfig({ API_CORS_ORIGINS: "https://app.example.test", API_AI_CONCURRENCY: "2", API_NON_AI_TIMEOUT_MS: "30000", API_AI_TIMEOUT_MS: "120000" });
  assert.deepEqual(configured.corsOrigins, ["https://app.example.test"]);
  assert.equal(configured.aiConcurrency, 2);
  assert.equal(configured.nonAiTimeoutMs, 30_000);
  assert.equal(configured.aiTimeoutMs, 120_000);
});

test("M5 CORS is an exact allowlist and health is independent of AI keys", async () => {
  const app = buildApp({ runtime: runtime({ corsOrigins: ["https://app.example.test"] }) });
  try {
    const allowed = await app.inject({ method: "OPTIONS", url: "/api/v2/ai/resume-fields:assist", headers: { origin: "https://app.example.test", "access-control-request-method": "POST" } });
    assert.equal(allowed.statusCode, 204);
    assert.equal(allowed.headers["access-control-allow-origin"], "https://app.example.test");
    assert.equal(allowed.headers["access-control-allow-credentials"], undefined);
    const denied = await app.inject({ method: "OPTIONS", url: "/api/v2/ai/resume-fields:assist", headers: { origin: "https://attacker.example.test" } });
    assert.equal(denied.statusCode, 403);
    const ready = await app.inject({ method: "GET", url: "/health/ready", headers: { origin: "https://app.example.test" } });
    assert.equal(ready.statusCode, 200);
    assert.equal(ready.json().status, "ok");
  } finally { await app.close(); }
});

test("M5 admission rejects deterministically and frees an AI slot after completion", async () => {
  let complete!: () => void;
  let started!: () => void;
  const gate = new Promise<void>((resolve) => { complete = resolve; });
  const entered = new Promise<void>((resolve) => { started = resolve; });
  let calls = 0;
  const provider: Provider = { generateJson: async (): Promise<ProviderResult> => {
    calls += 1;
    if (calls === 1) { started(); await gate; }
    return { value: { candidates: [] } };
  } };
  const app = buildApp({ provider, runtime: runtime({ aiConcurrency: 1, rateLimitMax: 10 }) });
  try {
    const first = app.inject({ method: "POST", url: "/api/v2/ai/resume-fields:assist", headers, payload: body });
    await entered;
    const rejected = await app.inject({ method: "POST", url: "/api/v2/ai/resume-fields:assist", headers: { ...headers, "x-request-id": "22222222-2222-4222-8222-222222222222" }, payload: body });
    assert.equal(rejected.statusCode, 429);
    assert.equal(rejected.headers["retry-after"], "1");
    assert.equal(rejected.json().error.code, "RATE_LIMITED");
    complete();
    assert.equal((await first).statusCode, 200);
    assert.equal((await app.inject({ method: "POST", url: "/api/v2/ai/resume-fields:assist", headers: { ...headers, "x-request-id": "33333333-3333-4333-8333-333333333333" }, payload: body })).statusCode, 200);
  } finally { await app.close(); }
});

test("M5 audit and metrics are allowlisted on a real provider failure", async () => {
  const events: AuditEvent[] = [];
  const metrics = new InMemoryMetrics();
  const trap = "TOP-SECRET-JD-and-key-must-never-appear";
  const provider: Provider = { generateJson: async () => { throw new Error(trap); } };
  const app = buildApp({ provider, metricsSink: metrics, auditSink: { write: (event) => events.push(event) } });
  try {
    const response = await app.inject({ method: "POST", url: "/api/v2/ai/resume-fields:assist", headers: { ...headers, authorization: `Bearer ${trap}` }, payload: { ...body, input: { ...(body.input as object), instruction: trap } } });
    assert.equal(response.statusCode, 500);
    assert.equal(response.body.includes(trap), false);
    assert.equal(JSON.stringify(events).includes(trap), false);
    const snapshot = metrics.snapshot();
    assert.equal(JSON.stringify(snapshot).includes(trap), false);
    assert.equal(events.length, 1);
    assert.equal(events[0]!.errorCode, "INTERNAL_ERROR");
  } finally { await app.close(); }
});

test("M5 shutdown rejects new work and aborts in-flight provider calls", async () => {
  let cancelled!: () => void;
  let entered!: () => void;
  const observed = new Promise<void>((resolve) => { cancelled = resolve; });
  const providerEntered = new Promise<void>((resolve) => { entered = resolve; });
  const provider: Provider = { generateJson: async (request) => new Promise<ProviderResult>((_resolve, reject) => { entered(); request.signal.addEventListener("abort", () => { cancelled(); reject(new Error("aborted")); }, { once: true }); }) };
  const app = buildApp({ provider, runtime: runtime({ rateLimitMax: 10 }) });
  try {
    const inflight = app.inject({ method: "POST", url: "/api/v2/ai/resume-fields:assist", headers, payload: body });
    await providerEntered;
    app.beginShutdown();
    const rejected = await app.inject({ method: "POST", url: "/api/v2/ai/resume-fields:assist", headers, payload: body });
    assert.equal(rejected.statusCode, 503);
    app.abortInFlight();
    await observed;
    await inflight;
  } finally { await app.close(); }
});
