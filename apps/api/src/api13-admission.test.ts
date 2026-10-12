import assert from "node:assert/strict";
import test from "node:test";
import { buildApp } from "./app.js";
import { composeHeaders, composePath, rewriteExchange } from "./api13-fixtures.js";
import { defaultRuntimeConfig } from "./runtime.js";

test("API13 real HTTP input completion holds admission until provider completes", async () => {
  const { request, result } = rewriteExchange(); let entered!: () => void; let release!: () => void;
  const started = new Promise<void>(resolve => { entered = resolve; }); const held = new Promise<void>(resolve => { release = resolve; }); let calls = 0;
  const app = buildApp({ runtime: { ...defaultRuntimeConfig, aiConcurrency: 1 }, provider: { generateJson: async () => { calls++; if (calls === 1) { entered(); await held; } return { value: result }; } } });
  const origin = await app.listen({ port: 0, host: "127.0.0.1" });
  const options = { method: "POST", headers: composeHeaders, body: JSON.stringify(request) };
  try {
    const first = fetch(`${origin}${composePath}`, options); await started;
    const overloaded = await fetch(`${origin}${composePath}`, options);
    assert.equal(overloaded.status, 429); assert.equal(overloaded.headers.get("x-contract-version"), "2.1.0"); assert.equal(calls, 1); await overloaded.json();
    release(); assert.equal((await first).status, 200);
    const next = await fetch(`${origin}${composePath}`, options); assert.equal(next.status, 200); await next.json();
  } finally { release(); await app.close(); }
});
