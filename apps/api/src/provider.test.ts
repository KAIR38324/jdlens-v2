import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { ApiError } from "./errors.js";
import { OpenAiCompatibleProvider } from "./provider.js";

test("JSON connection probes satisfy the upstream JSON prompt requirement for complete and streaming requests", async () => {
  const seen: boolean[] = [];
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk: Buffer) => { body += chunk; });
    request.on("end", () => {
      const input = JSON.parse(body) as { stream: boolean; response_format?: { type: string }; messages: Array<{ content: string }> };
      seen.push(input.stream);
      if (input.response_format?.type === "json_object" && !input.messages.some((message) => /json/iu.test(message.content))) {
        response.writeHead(400, { "content-type": "application/json" }).end(JSON.stringify({ error: { code: "invalid_request_error", message: "JSON mode requires json in the prompt" } }));
        return;
      }
      if (input.stream) {
        response.writeHead(200, { "content-type": "text/event-stream" });
        response.end(`data: ${JSON.stringify({ choices: [{ delta: { content: '{"ok":true}' } }] })}\n\ndata: [DONE]\n\n`);
      } else {
        response.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ choices: [{ message: { content: '{"ok":true}' } }] }));
      }
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    const provider = new OpenAiCompatibleProvider({ allowDevelopmentLoopbackHttp: true });
    const result = await provider.testConnection({
      provider: { providerId: "deepseek", model: "synthetic-model", baseUrl: `http://127.0.0.1:${address.port}` },
      apiKey: "synthetic-key", messages: [], signal: AbortSignal.timeout(5000),
    }, { requireJson: true, requireStreaming: true });
    assert.ok(result.capabilities.includes("json"));
    assert.ok(result.capabilities.includes("streaming"));
    assert.deepEqual(seen, [false, true]);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test("custom provider endpoints reject insecure and loopback destinations before sending a key", async () => {
  const provider = new OpenAiCompatibleProvider();
  await assert.rejects(
    provider.generateJson({
      provider: { providerId: "custom", model: "synthetic-model", baseUrl: "http://127.0.0.1:4010" },
      apiKey: "synthetic-key",
      messages: [],
      signal: new AbortController().signal,
    }),
    (error: unknown) => error instanceof ApiError && error.code === "SECURITY_ENDPOINT_BLOCKED",
  );
});

test("provider rejects reserved parameter overrides before an upstream request", async () => {
  const provider = new OpenAiCompatibleProvider({ allowDevelopmentLoopbackHttp: true });
  await assert.rejects(
    provider.generateJson({
      provider: { providerId: "custom", model: "synthetic-model", baseUrl: "http://127.0.0.1:4010", parameters: { model: "attacker-model", stream: true } },
      apiKey: "synthetic-key",
      messages: [],
      signal: new AbortController().signal,
    }),
    (error: unknown) => error instanceof ApiError && error.code === "VALIDATION_SCHEMA" && error.details[0] !== undefined,
  );
});

test("provider consumes delayed upstream bodies before closing its dispatcher and classifies status codes", async () => {
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk: Buffer) => { body += chunk; });
    request.on("end", () => {
      const model = JSON.parse(body) as { model: string; messages: unknown; response_format: unknown; stream: unknown };
      assert.equal(model.stream, false);
      assert.equal(model.response_format, undefined);
      const requestedStatus = /^status-(\d+)$/.exec(model.model)?.[1];
      if (requestedStatus) {
        response.writeHead(Number(requestedStatus), { "content-type": "application/json" });
        response.end(JSON.stringify({ error: "sensitive upstream body" }));
        return;
      }
      const payload = JSON.stringify({ choices: [{ message: { content: JSON.stringify({ ok: true }) } }] });
      response.writeHead(200, { "content-type": "application/json" });
      response.write(payload.slice(0, Math.floor(payload.length / 2)));
      setTimeout(() => response.end(payload.slice(Math.floor(payload.length / 2))), 30);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const provider = new OpenAiCompatibleProvider({ allowDevelopmentLoopbackHttp: true });
  const invoke = (model: string) => provider.generateJson({
    provider: { providerId: "custom", model, baseUrl, parameters: { temperature: 0.2 } },
    apiKey: "synthetic-key",
    messages: [{ role: "system", content: "test" }],
    signal: new AbortController().signal,
  });
  try {
    assert.deepEqual((await invoke("synthetic-model")).value, { ok: true });
    for (const [status, code] of [[401, "AI_KEY_INVALID"], [402, "PROVIDER_BALANCE_INSUFFICIENT"], [403, "AI_KEY_PERMISSION_DENIED"], [404, "PROVIDER_MODEL_NOT_FOUND"], [429, "RATE_LIMITED"], [503, "PROVIDER_UNAVAILABLE"]] as const) {
      await assert.rejects(invoke(`status-${status}`), (error: unknown) => error instanceof ApiError && error.code === code);
    }
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});
