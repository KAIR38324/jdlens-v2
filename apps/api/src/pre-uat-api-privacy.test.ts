import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildApp } from "./app.js";
import { InMemoryMetrics, JsonAuditSink } from "./observability.js";
import type { Provider, ProviderRequest } from "./provider.js";
import { defaultRuntimeConfig } from "./runtime.js";

const fixture = JSON.parse(
  readFileSync(resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-02/success.request.json"), "utf8"),
) as Record<string, any>;

test("T25 API failure response, audit output, and metrics exclude distinct key and resume/JD sentinels", async () => {
  const apiKeySentinel = "SYNTH_KEY_T25_4e7b9c2a";
  const resumeSentinel = "SYNTH_RESUME_T25_1a8d5f3c";
  const jdSentinel = "SYNTH_JD_T25_6c2f9b4e";
  const lines: string[] = [];
  const metrics = new InMemoryMetrics();
  let providerRequest: ProviderRequest | undefined;
  const provider: Provider = {
    generateJson: async (request) => {
      providerRequest = request;
      throw new Error(`Synthetic upstream failure key=${apiKeySentinel} body=${resumeSentinel} jd=${jdSentinel}`);
    },
  };
  const body = structuredClone(fixture);
  body.input.currentValue = resumeSentinel;
  body.input.factualContext[0].text = resumeSentinel;
  body.input.instruction = `Rewrite for role ${jdSentinel}`;
  const app = buildApp({
    provider,
    auditSink: new JsonAuditSink((line) => lines.push(line)),
    metricsSink: metrics,
    runtime: { ...defaultRuntimeConfig, rateLimitMax: 5 },
  });
  const base = await app.listen({ port: 0, host: "127.0.0.1" });

  try {
    const response = await fetch(`${base}/api/v2/ai/resume-fields:assist`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKeySentinel}`,
        "x-request-id": "44444444-4444-4444-8444-444444444444",
      },
      body: JSON.stringify(body),
    });

    const responseBody = await response.text();
    assert.equal(response.status, 500);
    assert.equal(JSON.parse(responseBody).error.code, "INTERNAL_ERROR");
    assert.ok(providerRequest, "synthetic request reached the provider boundary");
    assert.equal(providerRequest.apiKey, apiKeySentinel);
    const providerInput = JSON.stringify(providerRequest.messages);
    assert.ok(providerInput.includes(resumeSentinel));
    assert.ok(providerInput.includes(jdSentinel));

    const observable = `${responseBody}\n${lines.join("\n")}\n${JSON.stringify(metrics.snapshot())}`;
    for (const sentinel of [apiKeySentinel, resumeSentinel, jdSentinel]) {
      assert.equal(observable.includes(sentinel), false, `API observable output contains ${sentinel}`);
    }
    assert.equal(lines.length, 1);
    assert.equal(JSON.parse(lines[0]!).errorCode, "INTERNAL_ERROR");

  } finally {
    await app.close();
  }
});
