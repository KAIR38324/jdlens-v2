import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { RateLimitedError, RequestAdmission } from "./admission.js";
import { buildApp } from "./app.js";
import { InMemoryMetrics, JsonAuditSink } from "./observability.js";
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
  const configured = runtimeConfig({ API_CORS_ORIGINS: "https://app.example.test", API_TRUST_PROXY: "compose", API_AI_CONCURRENCY: "2", API_NON_AI_TIMEOUT_MS: "30000", API_AI_TIMEOUT_MS: "120000" });
  assert.deepEqual(configured.corsOrigins, ["https://app.example.test"]);
  assert.equal(configured.aiConcurrency, 2);
  assert.equal(configured.nonAiTimeoutMs, 30_000);
  assert.equal(configured.aiTimeoutMs, 120_000);
  assert.equal(configured.trustProxy, "172.30.0.10");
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

test("M5 deployment audit and metrics omit cross-field key/content traps on success and provider failure", async () => {
  const lines: string[] = [];
  const metrics = new InMemoryMetrics();
  const trap = "SYNTHETIC-API-KEY-MUST-NOT-LOG-9f3D7q";
  let calls = 0;
  const provider: Provider = { generateJson: async () => {
    calls += 1;
    if (calls === 2) throw new Error(`provider failure ${trap}`);
    return { value: { candidates: [] } };
  } };
  const app = buildApp({ provider, metricsSink: metrics, auditSink: new JsonAuditSink((line) => lines.push(line)), runtime: runtime({ rateLimitMax: 10 }) });
  const trappedBody = {
    ...body,
    provider: { ...(body.provider as object), model: trap },
    input: { ...(body.input as object), currentValue: `English resume body ${trap}`, instruction: `Rewrite ${trap}` },
  };
  try {
    const success = await app.inject({ method: "POST", url: "/api/v2/ai/resume-fields:assist", headers: { ...headers, authorization: `Bearer ${trap}` }, payload: trappedBody });
    assert.equal(success.statusCode, 200);
    const failure = await app.inject({ method: "POST", url: "/api/v2/ai/resume-fields:assist", headers: { ...headers, authorization: `Bearer ${trap}`, "x-request-id": "22222222-2222-4222-8222-222222222222" }, payload: trappedBody });
    assert.equal(failure.statusCode, 500);
    assert.equal(failure.body.includes(trap), false);
    const recovered = await app.inject({ method: "POST", url: "/api/v2/ai/resume-fields:assist", headers: { ...headers, authorization: `Bearer ${trap}`, "x-request-id": "33333333-3333-4333-8333-333333333333" }, payload: trappedBody });
    assert.equal(recovered.statusCode, 200, "provider failure must release the AI permit");
    const snapshot = metrics.snapshot();
    const observable = `${lines.join("\n")}\n${JSON.stringify(snapshot)}`;
    for (const forbidden of [trap, trap.toLowerCase(), trap.slice(0, 16), trap.slice(-16), createHash("sha256").update(trap).digest("hex"), Buffer.from(trap).toString("base64")]) {
      assert.equal(observable.includes(forbidden), false, `observable output contains forbidden key/content derivative: ${forbidden}`);
    }
    assert.equal(lines.length, 3);
    assert.equal(lines.some((line) => line.includes('"model"')), false);
    assert.equal(JSON.parse(lines[1]!).errorCode, "INTERNAL_ERROR");
    const serverSource = readFileSync(resolve(import.meta.dirname, "server.ts"), "utf8");
    assert.match(serverSource, /new JsonAuditSink\(\)/u);
    assert.match(serverSource, /new InMemoryMetrics\(\)/u);
    assert.match(serverSource, /buildApp\(\{ runtime, auditSink, metricsSink \}\)/u);
    console.log("M5-A01", JSON.stringify({ statuses: [success.statusCode, failure.statusCode, recovered.statusCode], auditLines: lines.length, trapOrDerivativeAppears: false, modelFieldAppears: false, metricsRecorded: Object.keys(snapshot.requests).length > 0 }));
  } finally { await app.close(); }
});

test("M5 Compose proxy clients have isolated buckets and forwarding chains cannot reset identity", async () => {
  const provider: Provider = { generateJson: async () => ({ value: { candidates: [] } }) };
  const proxyRuntime = runtime({ trustProxy: "172.30.0.10", rateLimitMax: 1, rateLimitWindowMs: 60_000, aiConcurrency: 8 });
  const send = (app: ReturnType<typeof buildApp>, requestId: string, forwardedFor: string, remoteAddress: string) => app.inject({
    method: "POST", url: "/api/v2/ai/resume-fields:assist", remoteAddress,
    headers: { ...headers, "x-request-id": requestId, "x-forwarded-for": forwardedFor }, payload: body,
  });
  const app = buildApp({ provider, runtime: proxyRuntime });
  try {
    assert.equal((await send(app, "10000000-0000-4000-8000-000000000001", "198.51.100.10", "172.30.0.10")).statusCode, 200);
    assert.equal((await send(app, "10000000-0000-4000-8000-000000000002", "198.51.100.11", "172.30.0.10")).statusCode, 200);
    const limited = await send(app, "10000000-0000-4000-8000-000000000003", "198.51.100.10", "172.30.0.10");
    assert.equal(limited.statusCode, 429);
    assert.equal(limited.json().error.code, "RATE_LIMITED");
    assert.equal(limited.headers["retry-after"], "60");
    console.log("M5-A02", JSON.stringify({ differentClients: [200, 200], sameClient: limited.statusCode, errorCode: limited.json().error.code, retryAfter: limited.headers["retry-after"] }));
  } finally { await app.close(); }

  const chainApp = buildApp({ provider, runtime: proxyRuntime });
  try {
    assert.equal((await send(chainApp, "20000000-0000-4000-8000-000000000001", "203.0.113.9", "172.30.0.10")).statusCode, 200);
    const forged = await send(chainApp, "20000000-0000-4000-8000-000000000002", "192.0.2.77, 203.0.113.9", "172.30.0.10");
    assert.equal(forged.statusCode, 429);
  } finally { await chainApp.close(); }

  const directApp = buildApp({ provider, runtime: runtime({ rateLimitMax: 1, aiConcurrency: 8 }) });
  try {
    assert.equal((await send(directApp, "30000000-0000-4000-8000-000000000001", "198.51.100.20", "192.0.2.44")).statusCode, 200);
    assert.equal((await send(directApp, "30000000-0000-4000-8000-000000000002", "198.51.100.21", "192.0.2.44")).statusCode, 429);
  } finally { await directApp.close(); }
});

test("M5 rate bucket table has a hard cap, preserves existing counters, and reclaims expired clients", () => {
  let now = 0;
  const admission = new RequestAdmission({ windowMs: 1_000, maxRequests: 2, aiConcurrency: 1, maxTrackedClients: 2 }, () => now);
  admission.admit("198.51.100.1", false);
  admission.admit("198.51.100.2", false);
  assert.deepEqual(admission.snapshot(), { activeAi: 0, trackedClients: 2 });
  assert.throws(() => admission.admit("198.51.100.3", false), (error: unknown) => error instanceof RateLimitedError && error.retryAfterSeconds === 1);
  assert.deepEqual(admission.snapshot(), { activeAi: 0, trackedClients: 2 });
  admission.admit("198.51.100.1", false);
  assert.throws(() => admission.admit("198.51.100.1", false), RateLimitedError);
  assert.equal(admission.snapshot().trackedClients, 2);
  now = 1_001;
  admission.admit("198.51.100.3", false);
  assert.deepEqual(admission.snapshot(), { activeAi: 0, trackedClients: 1 });
  console.log("M5-A03", JSON.stringify({ cap: 2, capPlusOne: "RATE_LIMITED", retainedAtCap: 2, afterExpiry: admission.snapshot().trackedClients }));
});

test("M5 client cancellation releases the AI permit on a real SSE route", async () => {
  let cancelled!: () => void;
  let audited!: () => void;
  let block = true;
  const cancellation = new Promise<void>((resolve) => { cancelled = resolve; });
  const auditFinished = new Promise<void>((resolve) => { audited = resolve; });
  const provider: Provider = { generateJson: async (request) => {
    if (!block) return { value: { candidates: [] } };
    return new Promise<ProviderResult>((_resolve, reject) => request.signal.addEventListener("abort", () => { reject(new Error("aborted")); cancelled(); }, { once: true }));
  } };
  const app = buildApp({ provider, runtime: runtime({ aiConcurrency: 1, rateLimitMax: 10 }), auditSink: { write: () => audited() } });
  const origin = await app.listen({ port: 0, host: "127.0.0.1" });
  const controller = new AbortController();
  try {
    const response = await fetch(`${origin}/api/v2/ai/resume-fields:assist`, { method: "POST", headers: { ...headers, accept: "text/event-stream" }, body: JSON.stringify(body), signal: controller.signal });
    const first = await response.body!.getReader().read();
    assert.match(new TextDecoder().decode(first.value), /event: started/u);
    controller.abort();
    await cancellation;
    await auditFinished;
    block = false;
    const recovered = await app.inject({ method: "POST", url: "/api/v2/ai/resume-fields:assist", headers: { ...headers, "x-request-id": "40000000-0000-4000-8000-000000000001" }, payload: body });
    assert.equal(recovered.statusCode, 200);
    console.log("M5-A03-PERMIT-CANCEL", JSON.stringify({ providerCancellationObserved: true, recoveredStatus: recovered.statusCode }));
  } finally { await app.close(); }
});

test("M5 Nginx keeps JSON at 2 MiB, reserves multipart overhead, and replaces forwarding identity", () => {
  const nginx = readFileSync(resolve(import.meta.dirname, "../../../deploy/nginx/jdlens.conf"), "utf8");
  assert.match(nginx, /server\s*\{[\s\S]*?client_max_body_size 2m;/u);
  assert.match(nginx, /location = \/api\/v2\/files\/resumes:parse\s*\{[\s\S]*?client_max_body_size 11m;/u);
  assert.equal((nginx.match(/proxy_set_header X-Forwarded-For \$remote_addr;/gu) ?? []).length, 2);
  assert.doesNotMatch(nginx, /\$proxy_add_x_forwarded_for/u);
  const compose = readFileSync(resolve(import.meta.dirname, "../../../docker-compose.yml"), "utf8");
  assert.match(compose, /API_TRUST_PROXY: compose/u);
  assert.match(compose, /proxy:[\s\S]*?ipv4_address: 172\.30\.0\.10/u);
  assert.doesNotMatch(compose, /\n\s+ports:[\s\S]*?3001/u);
  console.log("M5-A04", JSON.stringify({ jsonProxyLimit: "2m", fileRouteProxyLimit: "11m", apiFileLimit: "10MiB", forwardedHeaderPolicy: "replace" }));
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
