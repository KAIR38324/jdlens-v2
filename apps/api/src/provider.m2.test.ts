import assert from "node:assert/strict";
import { createServer, type IncomingMessage, type Server } from "node:http";
import test from "node:test";
import { ApiError } from "./errors.js";
import { OpenAiCompatibleProvider } from "./provider.js";

const providerIds = ["kimi", "deepseek", "qwen", "glm", "custom"] as const;

async function listen(server: Server): Promise<number> {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  return address.port;
}

async function close(server: Server): Promise<void> {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

async function readRequest(request: IncomingMessage): Promise<any> {
  let text = "";
  for await (const chunk of request) text += chunk.toString();
  return JSON.parse(text);
}

function invocation(providerId: string, baseUrl: string, signal = new AbortController().signal, model = "synthetic-model") {
  return {
    provider: { providerId, model, baseUrl }, apiKey: `secret-for-${providerId}`,
    messages: [{ role: "system" as const, content: "synthetic system" }], signal,
  };
}

test("all five provider adapters support Markdown JSON, streaming, capability normalization, and native-JSON fallback", async () => {
  const requests: Array<{ authorization: string | undefined; body: any }> = [];
  const server = createServer(async (request, response) => {
    const body = await readRequest(request);
    requests.push({ authorization: request.headers.authorization, body });
    if (body.stream) {
      response.writeHead(200, { "content-type": "text/event-stream" });
      response.write(`data: ${JSON.stringify({ choices: [{ delta: { content: "{\"ok\"" } }] })}\n\n`);
      response.write(`data: ${JSON.stringify({ choices: [{ delta: { content: ":true}" } }] })}\n\n`);
      response.end("data: [DONE]\n\n");
      return;
    }
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: "```json\n{\"ok\":true}\n```" } }], usage: { prompt_tokens: 1, completion_tokens: 2, total_tokens: 3 } }));
  });
  const port = await listen(server);
  const baseUrl = `http://127.0.0.1:${port}`;
  const provider = new OpenAiCompatibleProvider({ allowDevelopmentLoopbackHttp: true });
  try {
    for (const providerId of providerIds) {
      const request = invocation(providerId, baseUrl);
      assert.deepEqual((await provider.generateJson(request)).value, { ok: true }, providerId);
      const stream = [];
      for await (const event of provider.streamJson(request)) stream.push(event);
      assert.deepEqual(stream.at(-1), { type: "completed", result: { value: { ok: true } } }, providerId);
      const probe = await provider.testConnection(request, { requireJson: true, requireStreaming: true });
      assert.ok(probe.capabilities.includes("streaming"), providerId);
      assert.equal(probe.diagnosticWarnings.length, providerId === "custom" ? 1 : 0, providerId);
    }
    for (const providerId of providerIds) {
      const providerRequests = requests.filter((entry) => entry.authorization === `Bearer secret-for-${providerId}`);
      assert.ok(providerRequests.length >= 4, providerId);
      assert.ok(providerRequests.every((entry) => entry.body.model === "synthetic-model"), providerId);
      assert.ok(providerRequests.every((entry) => providerId === "custom" ? entry.body.response_format === undefined : entry.body.response_format?.type === "json_object"), providerId);
    }
  } finally { await close(server); }
});

test("all five provider adapters classify status, missing fields, truncation, and refusal without retries", async () => {
  const counts = new Map<string, number>();
  const server = createServer(async (request, response) => {
    const body = await readRequest(request);
    counts.set(body.model, (counts.get(body.model) ?? 0) + 1);
    const status = /^status-(\d+)$/u.exec(body.model)?.[1];
    if (status) { response.writeHead(Number(status), { "content-type": "application/json" }); response.end('{"error":"sensitive"}'); return; }
    response.writeHead(200, { "content-type": "application/json" });
    if (body.model === "missing-field") response.end(JSON.stringify({ choices: [{}] }));
    else if (body.model === "truncated") response.end(JSON.stringify({ choices: [{ message: { content: '{"ok":' } }] }));
    else response.end(JSON.stringify({ choices: [{ message: { content: null, refusal: "cannot comply" } }] }));
  });
  const port = await listen(server);
  const baseUrl = `http://127.0.0.1:${port}`;
  const provider = new OpenAiCompatibleProvider({ allowDevelopmentLoopbackHttp: true });
  try {
    for (const providerId of providerIds) {
      for (const [status, code] of [[401, "AI_KEY_INVALID"], [402, "PROVIDER_BALANCE_INSUFFICIENT"], [403, "AI_KEY_PERMISSION_DENIED"], [404, "PROVIDER_MODEL_NOT_FOUND"], [429, "RATE_LIMITED"], [503, "PROVIDER_UNAVAILABLE"]] as const) {
        await assert.rejects(provider.generateJson(invocation(providerId, baseUrl, undefined, `status-${status}`)), (error: unknown) => error instanceof ApiError && error.code === code, `${providerId}/${status}`);
      }
      for (const model of ["missing-field", "truncated", "refusal"]) {
        await assert.rejects(provider.generateJson(invocation(providerId, baseUrl, undefined, model)), (error: unknown) => error instanceof ApiError && error.code === "PROVIDER_RESPONSE_INVALID", `${providerId}/${model}`);
      }
    }
    assert.ok([...counts.values()].every((count) => count === providerIds.length), "each scenario is attempted exactly once per provider");
  } finally { await close(server); }
});

test("all five provider adapters propagate AbortSignal/deadline and cancel immediately", async () => {
  const server = createServer(async (request, response) => {
    await readRequest(request);
    setTimeout(() => { if (!response.destroyed) { response.writeHead(200, { "content-type": "application/json" }); response.end(JSON.stringify({ choices: [{ message: { content: "{\"ok\":true}" } }] })); } }, 500);
  });
  const port = await listen(server);
  const baseUrl = `http://127.0.0.1:${port}`;
  const provider = new OpenAiCompatibleProvider({ allowDevelopmentLoopbackHttp: true });
  try {
    for (const providerId of providerIds) {
      const controller = new AbortController();
      const pending = provider.generateJson(invocation(providerId, baseUrl, controller.signal));
      setTimeout(() => provider.cancel(controller), 10);
      await assert.rejects(pending, (error: unknown) => error instanceof ApiError && error.code === "TIMEOUT", providerId);
    }
  } finally { await close(server); }
});

test("provider redirects are not followed and credentials never reach a changed origin", async () => {
  let redirectedAuthorization: string | undefined;
  const destination = createServer((request, response) => { redirectedAuthorization = request.headers.authorization; response.end("unexpected"); });
  const destinationPort = await listen(destination);
  const origin = createServer(async (request, response) => { await readRequest(request); response.writeHead(302, { location: `http://127.0.0.1:${destinationPort}/capture` }); response.end(); });
  const originPort = await listen(origin);
  const provider = new OpenAiCompatibleProvider({ allowDevelopmentLoopbackHttp: true });
  try {
    await assert.rejects(provider.generateJson(invocation("custom", `http://127.0.0.1:${originPort}`)), (error: unknown) => error instanceof ApiError && error.code === "SECURITY_ENDPOINT_BLOCKED");
    assert.equal(redirectedAuthorization, undefined);
  } finally { await close(origin); await close(destination); }
});
