import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { buildApp } from "./app.js";
import { ContractValidator } from "./contracts.js";
import { ApiError } from "./errors.js";
import type { Provider } from "./provider.js";
import { defaultRuntimeConfig } from "./runtime.js";

const allowedOrigin = "https://app.example.test";
const deniedOrigin = "https://attacker.example.test";
const exposedHeaders = "X-Contract-Version, X-Request-Id";
const requestId = "11111111-1111-4111-8111-111111111111";
const fixtureRoot = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2");
const fixture = (api: string, name: string): any => JSON.parse(readFileSync(resolve(fixtureRoot, api, name), "utf8"));
const routes = [
  ["api-02", "/api/v2/ai/resume-fields:assist", "API02StreamEvent"],
  ["api-04", "/api/v2/ai/resumes:structure", "API04StreamEvent"],
  ["api-06", "/api/v2/ai/jds:analyze", "API06StreamEvent"],
  ["api-07", "/api/v2/ai/matches:report", "API07StreamEvent"],
  ["api-08", "/api/v2/ai/resumes:rewrite", "API08StreamEvent"],
  ["api-09", "/api/v2/ai/interview/questions:generate", "API09StreamEvent"],
  ["api-10", "/api/v2/ai/interview/self-intros:generate", "API10StreamEvent"],
  ["api-11", "/api/v2/ai/interview/turns:next", "API11StreamEvent"],
  ["api-12", "/api/v2/ai/interview/reports:generate", "API12StreamEvent"],
] as const;
const events = (body: string): any[] => body.split("\n\n").filter(Boolean).map((chunk) => JSON.parse(chunk.split("\n").find((line) => line.startsWith("data: "))!.slice(6)));

test("UAT-A01 real HTTP SSE keeps exact CORS policy across all raw writer families and failure terminal", async () => {
  const provider: Provider = { generateJson: async () => { throw new ApiError("PROVIDER_UNAVAILABLE"); } };
  const app = buildApp({ provider, runtime: { ...defaultRuntimeConfig, corsOrigins: [allowedOrigin], rateLimitMax: 100 } });
  const base = await app.listen({ port: 0, host: "127.0.0.1" });
  const validator = new ContractValidator();
  const send = (api: string, path: string, origin?: string, accept = "text/event-stream") => {
    const body = fixture(api, "success.request.json");
    if (api === "api-08") body.input.jd.rawText += " 性能优化经验。";
    return fetch(`${base}${path}`, {
      method: "POST", headers: { "content-type": "application/json", authorization: "Bearer synthetic-key", "x-request-id": requestId, accept, ...(origin ? { origin } : {}) },
      body: JSON.stringify(body),
    });
  };
  try {
    const preflight = await fetch(`${base}${routes[0][1]}`, { method: "OPTIONS", headers: { origin: allowedOrigin, "access-control-request-method": "POST" } });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), allowedOrigin);
    assert.equal(preflight.headers.get("access-control-allow-methods"), "GET, POST, OPTIONS");
    assert.equal(preflight.headers.get("access-control-allow-headers"), "Accept, Authorization, Content-Type, X-Contract-Version, X-Request-Id");
    assert.equal((await fetch(`${base}${routes[0][1]}`, { method: "OPTIONS", headers: { origin: deniedOrigin, "access-control-request-method": "POST" } })).status, 403);

    for (const [api, path, schema] of routes) {
      for (const origin of [allowedOrigin, deniedOrigin, undefined]) {
        const response = await send(api, path, origin);
        const body = await response.text();
        assert.equal(response.status, 200, `${api}/${origin}: ${body}`);
        assert.match(response.headers.get("content-type") ?? "", /^text\/event-stream/u);
        assert.equal(response.headers.get("x-contract-version"), "2.0.0");
        assert.equal(response.headers.get("x-request-id"), requestId);
        assert.equal(response.headers.get("access-control-allow-origin"), origin === allowedOrigin ? allowedOrigin : null, `${api}/${origin}`);
        assert.equal(response.headers.get("vary"), origin === allowedOrigin ? "origin" : null, `${api}/${origin}`);
        assert.equal(response.headers.get("access-control-allow-methods"), origin === allowedOrigin ? "GET, POST, OPTIONS" : null);
        assert.equal(response.headers.get("access-control-allow-headers"), origin === allowedOrigin ? "Accept, Authorization, Content-Type, X-Contract-Version, X-Request-Id" : null);
        assert.equal(response.headers.get("access-control-expose-headers"), origin === allowedOrigin ? exposedHeaders : null, `${api}/${origin}`);
        assert.equal(response.headers.get("access-control-allow-credentials"), null);
        const parsed = events(body);
        assert.deepEqual(parsed.map((event) => event.type), ["started", "progress", "failed"], api);
        parsed.forEach((event) => validator.assert(schema, event));
        assert.equal(parsed.at(-1)?.error.code, "PROVIDER_UNAVAILABLE", api);
      }
      const jsonResponse = await send(api, path, allowedOrigin, "application/json");
      assert.equal(jsonResponse.status, 503, api);
      assert.equal(jsonResponse.headers.get("access-control-expose-headers"), exposedHeaders, api);
      assert.equal(jsonResponse.headers.get("x-contract-version"), "2.0.0", api);
      assert.equal((await jsonResponse.json()).error.code, "PROVIDER_UNAVAILABLE", api);
    }

    const json = await send("api-02", routes[0][1], allowedOrigin, "application/json");
    assert.equal(json.status, 503);
    assert.equal(json.headers.get("access-control-allow-origin"), allowedOrigin);
    assert.equal((await json.json()).error.code, "PROVIDER_UNAVAILABLE");
    const deniedJson = await send("api-02", routes[0][1], deniedOrigin, "application/json");
    assert.equal(deniedJson.headers.get("access-control-allow-origin"), null);
    assert.equal(deniedJson.headers.get("access-control-expose-headers"), null);
    const originlessJson = await send("api-02", routes[0][1], undefined, "application/json");
    assert.equal(originlessJson.headers.get("access-control-allow-origin"), null);
    assert.equal(originlessJson.headers.get("access-control-expose-headers"), null);
    const health = await fetch(`${base}/health/ready`, { headers: { origin: allowedOrigin } });
    assert.equal(health.status, 200);
    assert.equal(health.headers.get("access-control-allow-origin"), allowedOrigin);
    assert.equal((await health.json()).status, "ok");
  } finally { await app.close(); }
});

test("UAT-A01 real HTTP allowed SSE success preserves completed terminal", async () => {
  const success = fixture("api-02", "success.response.json");
  const provider: Provider = { generateJson: async () => ({ value: success.data, usage: success.usage }) };
  const app = buildApp({ provider, runtime: { ...defaultRuntimeConfig, corsOrigins: [allowedOrigin] } });
  const base = await app.listen({ port: 0, host: "127.0.0.1" });
  try {
    const response = await fetch(`${base}/api/v2/ai/resume-fields:assist`, { method: "POST", headers: { origin: allowedOrigin, accept: "text/event-stream", "content-type": "application/json", authorization: "Bearer synthetic-key", "x-request-id": requestId }, body: JSON.stringify(fixture("api-02", "success.request.json")) });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("access-control-allow-origin"), allowedOrigin);
    assert.equal(response.headers.get("access-control-expose-headers"), exposedHeaders);
    const parsed = events(await response.text());
    assert.deepEqual(parsed.map((event) => event.type), ["started", "progress", "partial", "completed"]);
    assert.equal(parsed.at(-1)?.data.candidates.length, success.data.candidates.length);
  } finally { await app.close(); }
});
