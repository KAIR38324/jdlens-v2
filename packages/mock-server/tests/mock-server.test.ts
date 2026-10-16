import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { API_ROUTES, type ManifestFixture } from "../src/contracts.js";
import { createMockServer, type MockServer } from "../src/server.js";

let mock: MockServer;
let baseUrl: string;

beforeAll(async () => {
  process.env.MOCK_STREAM_DELAY_MS = "0";
  mock = createMockServer({ port: 0 });
  const port = await mock.listen();
  baseUrl = `http://127.0.0.1:${String(port)}`;
});

afterAll(async () => {
  await mock.close();
});

// --- helpers ---------------------------------------------------------------

function fixture(id: string): ManifestFixture {
  const found = mock.contracts.fixturesById.get(id);
  if (!found) throw new Error(`fixture not found: ${id}`);
  return found;
}

function requestBodyOf(f: ManifestFixture): unknown {
  if (!f.requestFile) throw new Error(`fixture ${f.id} has no requestFile`);
  return JSON.parse(readFileSync(mock.contracts.fixturePath(f.requestFile), "utf8")) as unknown;
}

function successSchemaOf(f: ManifestFixture): string {
  const schema = f.schemaIds.find((s) => s !== f.schemaIds[0]);
  if (!schema) throw new Error(`fixture ${f.id} has no response schema`);
  return schema;
}

async function postJson(
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<{ status: number; headers: Headers; json: unknown }> {
  const res = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, json: await res.json() };
}

interface FileParseRequestFixture {
  fileName: string;
  mediaType: string;
  contentBase64: string;
  options?: Record<string, unknown>;
}

/**
 * Posts a fixture's request against its route using the wire format the
 * contract mandates: multipart/form-data for API-03, JSON elsewhere.
 * The API-03 requestFile is the JSON representation of the multipart
 * upload (fileName/mediaType/contentBase64/options) and is mapped back to
 * a real FormData body here.
 */
async function postFixture(
  route: { path: string; multipart: boolean },
  f: ManifestFixture,
  headers: Record<string, string> = {},
): Promise<{ status: number; headers: Headers; json: unknown }> {
  if (!route.multipart) {
    return postJson(route.path, requestBodyOf(f), headers);
  }
  const req = requestBodyOf(f) as FileParseRequestFixture;
  const form = new FormData();
  if (req.options) form.append("options", JSON.stringify(req.options));
  form.append(
    "file",
    new Blob([Buffer.from(req.contentBase64, "base64")], { type: req.mediaType }),
    req.fileName,
  );
  const res = await fetch(`${baseUrl}${route.path}`, { method: "POST", headers, body: form });
  return { status: res.status, headers: res.headers, json: await res.json() };
}

function expectContractHeaders(headers: Headers): void {
  expect(headers.get("x-contract-version")).toBe("2.0.0");
  expect(headers.get("x-request-id")).toMatch(
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/,
  );
}

function expectValid(schemaTitle: string, value: unknown): void {
  const validate = mock.contracts.validator(schemaTitle);
  const ok = validate(value);
  expect(validate.errors ? JSON.stringify(validate.errors) : "").toBe("");
  expect(ok).toBe(true);
}

interface SseEvent {
  sequence: number;
  type: string;
  error?: { code: string };
}

async function readSse(
  path: string,
  body: unknown,
  scenario: string,
  options: { abortAfterEvents?: number } = {},
): Promise<{ status: number; contentType: string | null; events: SseEvent[] }> {
  const controller = new AbortController();
  const res = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-mock-scenario": scenario },
    body: JSON.stringify(body),
    signal: controller.signal,
  });
  const events: SseEvent[] = [];
  const reader = res.body?.getReader();
  if (!reader) throw new Error("no response body");
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let idx: number;
      while ((idx = buffer.indexOf("\n\n")) >= 0) {
        const frame = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        const dataLine = frame.split("\n").find((line) => line.startsWith("data:"));
        if (dataLine) {
          events.push(JSON.parse(dataLine.slice("data:".length).trim()) as SseEvent);
          if (options.abortAfterEvents !== undefined && events.length >= options.abortAfterEvents) {
            controller.abort();
          }
        }
      }
    }
  } catch (err) {
    if (!controller.signal.aborted) throw err;
  }
  return { status: res.status, contentType: res.headers.get("content-type"), events };
}

function routeOf(capability: string) {
  const route = API_ROUTES.find((r) => r.capability === capability);
  if (!route) throw new Error(`route not found: ${capability}`);
  return route;
}

// --- tests -----------------------------------------------------------------

describe("default success scenarios", () => {
  for (const route of API_ROUTES) {
    it(`${route.capability} ${route.path} returns 200 with schema-valid response`, async () => {
      const success = fixture(`${route.capability.toLowerCase()}-success`);
      const requestId = randomUUID();
      const { status, headers, json } = await postFixture(route, success, {
        "x-request-id": requestId,
      });
      expect(status).toBe(200);
      expectContractHeaders(headers);
      expect(headers.get("x-request-id")).toBe(requestId);
      expectValid(successSchemaOf(success), json);
    });
  }
});

describe("error scenarios", () => {
  for (const route of API_ROUTES) {
    it(`${route.capability} structure-error returns contract envelope`, async () => {
      const f = fixture(`${route.capability.toLowerCase()}-structure-error`);
      const { status, headers, json } = await postFixture(route, f, {
        "x-mock-scenario": f.id,
      });
      expect(status).toBe(f.expectedStatus);
      expect(status).toBe(400);
      expectContractHeaders(headers);
      expectValid("ErrorEnvelope", json);
      expect((json as { error: { code: string } }).error.code).toBe("VALIDATION_SCHEMA");
    });

    it(`${route.capability} retryable-error returns manifest status and code`, async () => {
      const f = fixture(`${route.capability.toLowerCase()}-retryable-error`);
      const expected = JSON.parse(
        readFileSync(mock.contracts.fixturePath(f.responseFile ?? ""), "utf8"),
      ) as { error: { code: string; retryable: boolean } };
      const { status, headers, json } = await postFixture(route, f, {
        "x-mock-scenario": f.id,
      });
      expect(status).toBe(f.expectedStatus);
      expectContractHeaders(headers);
      expectValid("ErrorEnvelope", json);
      expect((json as { error: { code: string } }).error.code).toBe(expected.error.code);
      expect((json as { error: { retryable: boolean } }).error.retryable).toBe(true);
    });
  }
});

describe("streaming scenarios", () => {
  it("binds every replayed event and response header to this request without changing the fixture", async () => {
    const f = fixture("api-02-stream-complete");
    const raw = readFileSync(mock.contracts.fixturePath(f.streamFile!), "utf8");
    const requestId = randomUUID();
    const response = await fetch(`${baseUrl}${routeOf("API-02").path}`, { method: "POST", headers: { "content-type": "application/json", "x-mock-scenario": f.id, "x-request-id": requestId }, body: JSON.stringify(requestBodyOf(f)) });
    expectContractHeaders(response.headers);
    expect(response.headers.get("x-request-id")).toBe(requestId);
    const events = (await response.text()).split("\n\n").filter(Boolean).map(frame => JSON.parse(frame.slice("data: ".length)) as Record<string, unknown>);
    expect(events.every(event => event.requestId === requestId)).toBe(true);
    const frozen = raw.trim().split(/\r?\n/u).map(line => JSON.parse(line) as Record<string, unknown>);
    expect(events.map(({ requestId: _requestId, ...event }) => event)).toEqual(frozen.map(({ requestId: _requestId, ...event }) => event));
    expect(readFileSync(mock.contracts.fixturePath(f.streamFile!), "utf8")).toBe(raw);
  });
  it("API-02 stream-complete replays ordered events ending in completed", async () => {
    const f = fixture("api-02-stream-complete");
    const { status, contentType, events } = await readSse(
      routeOf("API-02").path,
      requestBodyOf(f),
      f.id,
    );
    expect(status).toBe(200);
    expect(contentType).toContain("text/event-stream");
    expect(events.map((e) => e.type)).toEqual(["started", "progress", "partial", "completed"]);
    expect(events.map((e) => e.sequence)).toEqual([0, 1, 2, 3]);
  });

  it("API-09 stream-complete replays ordered events ending in completed", async () => {
    const f = fixture("api-09-stream-complete");
    const { status, events } = await readSse(routeOf("API-09").path, requestBodyOf(f), f.id);
    expect(status).toBe(200);
    expect(events.length).toBeGreaterThan(1);
    expect(events.map((e) => e.sequence)).toEqual(events.map((_, i) => i));
    expect(events.at(-1)?.type).toBe("completed");
  });

  it("API-02 stream-partial-failed ends in failed with error code", async () => {
    const f = fixture("api-02-stream-partial-failed");
    const { events } = await readSse(routeOf("API-02").path, requestBodyOf(f), f.id);
    const last = events.at(-1);
    expect(last?.type).toBe("failed");
    expect(last?.error?.code).toBe("PROVIDER_UNAVAILABLE");
    expect(events.some((e) => e.type === "completed")).toBe(false);
  });

  it("API-02 stream-cancelled stops when the client aborts", async () => {
    const f = fixture("api-02-stream-cancelled");
    const { events } = await readSse(routeOf("API-02").path, requestBodyOf(f), f.id, {
      abortAfterEvents: 1,
    });
    expect(events.length).toBeGreaterThanOrEqual(1);
    expect(events.length).toBeLessThanOrEqual(2);
    expect(events[0]?.type).toBe("started");
    expect(events.some((e) => e.type === "completed" || e.type === "failed")).toBe(false);
  });
});

describe("API-06 confirmed-fields fact guard (M2-FE-A03)", () => {
  const f = () => fixture("api-06-stream-complete");

  function requestWithConfirmed(confirmedFields: Record<string, unknown>): unknown {
    const base = requestBodyOf(f()) as { input: Record<string, unknown> };
    return { ...base, input: { ...base.input, confirmedFields } };
  }

  it("无 confirmedFields 或全部匹配：流式结果原样回放", async () => {
    const { status, events } = await readSse(
      routeOf("API-06").path,
      requestWithConfirmed({ title: "后端工程师" }),
      f().id,
    );
    expect(status).toBe(200);
    const completed = events.at(-1) as { type: string; data: { title: { value: unknown } } };
    expect(completed.type).toBe("completed");
    expect(completed.data.title.value).toBe("后端工程师");
  });

  it("标量确认值不同：模拟守规矩的 provider 尊重确认（结果代回确认值）", async () => {
    const { status, events } = await readSse(
      routeOf("API-06").path,
      requestWithConfirmed({ title: "我的自定义标题" }),
      f().id,
    );
    expect(status).toBe(200);
    const completed = events.at(-1) as { type: string; data: { title: { value: unknown } } };
    expect(completed.data.title.value).toBe("我的自定义标题");
  });

  it("数组字段被 JSON 序列化伪装成标量：502 PARSE_AI_OUTPUT_INVALID（后端事实校验）", async () => {
    const res = await fetch(`${baseUrl}${routeOf("API-06").path}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-mock-scenario": f().id },
      body: JSON.stringify(requestWithConfirmed({ hardSkills: JSON.stringify(["TypeScript"]) })),
    });
    expect(res.status).toBe(502);
    const envelope = (await res.json()) as { error: { code: string; details: { reason: string }[] } };
    expect(envelope.error.code).toBe("PARSE_AI_OUTPUT_INVALID");
    expect(envelope.error.details[0]?.reason).toContain('confirmed "[\\"TypeScript\\"]"');
  });

  it("对象字段伪装成标量同样拒绝（experienceYears）", async () => {
    const res = await fetch(`${baseUrl}${routeOf("API-06").path}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-mock-scenario": f().id },
      body: JSON.stringify(
        requestWithConfirmed({
          experienceYears: JSON.stringify({ minimumYears: 3, maximumYears: null, rawText: "3 年以上" }),
        }),
      ),
    });
    expect(res.status).toBe(502);
    const envelope = (await res.json()) as { error: { code: string } };
    expect(envelope.error.code).toBe("PARSE_AI_OUTPUT_INVALID");
  });
});

describe("request validation", () => {
  it("rejects a schema-invalid JSON body with 400 VALIDATION_SCHEMA", async () => {
    const { status, headers, json } = await postJson("/api/v2/ai/connections:test", {});
    expect(status).toBe(400);
    expectContractHeaders(headers);
    expectValid("ErrorEnvelope", json);
    const error = (json as { error: { code: string; details: { path: string | null }[] } }).error;
    expect(error.code).toBe("VALIDATION_SCHEMA");
    expect(error.details.length).toBeGreaterThan(0);
    for (const detail of error.details) {
      // RFC 6901 JSON pointer (or empty root pointer)
      expect(detail.path).toMatch(/^(?:\/(?:[^~/]|~0|~1)*)*$/);
    }
  });

  it("rejects a non-JSON body with 400 VALIDATION_SCHEMA", async () => {
    const res = await fetch(`${baseUrl}/api/v2/web/jds:fetch`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "not-json{",
    });
    expect(res.status).toBe(400);
    const json = (await res.json()) as { error: { code: string } };
    expectValid("ErrorEnvelope", json);
    expect(json.error.code).toBe("VALIDATION_SCHEMA");
  });

  it("rejects an unknown X-Mock-Scenario id", async () => {
    const f = fixture("api-01-success");
    const { status, json } = await postJson(routeOf("API-01").path, requestBodyOf(f), {
      "x-mock-scenario": "no-such-scenario",
    });
    expect(status).toBe(400);
    const error = (json as { error: { code: string; message: string } }).error;
    expect(error.code).toBe("VALIDATION_SCHEMA");
    expect(error.message).toContain("no-such-scenario");
  });

  it("rejects a scenario id belonging to another capability", async () => {
    const f = fixture("api-01-success");
    const { status } = await postJson(routeOf("API-01").path, requestBodyOf(f), {
      "x-mock-scenario": "api-02-success",
    });
    expect(status).toBe(400);
  });
});

describe("API-03 multipart upload", () => {
  const route = routeOf("API-03");

  function upload(
    parts: { fileName: string; mediaType: string; bytes: Buffer; options?: unknown },
    scenario?: string,
  ): Promise<Response> {
    const form = new FormData();
    if (parts.options !== undefined) form.append("options", JSON.stringify(parts.options));
    form.append("file", new Blob([parts.bytes], { type: parts.mediaType }), parts.fileName);
    return fetch(`${baseUrl}${route.path}`, {
      method: "POST",
      headers: scenario ? { "x-mock-scenario": scenario } : {},
      body: form,
    });
  }

  it("accepts a valid pdf upload and returns the parse result", async () => {
    const req = requestBodyOf(fixture("api-03-success")) as {
      fileName: string;
      mediaType: string;
      contentBase64: string;
      options: Record<string, unknown>;
    };
    const res = await upload({
      fileName: req.fileName,
      mediaType: req.mediaType,
      bytes: Buffer.from(req.contentBase64, "base64"),
      options: req.options,
    });
    expect(res.status).toBe(200);
    expectContractHeaders(res.headers);
    expectValid("API03SuccessResponse", await res.json());
  });

  it("replays the spoofed-mime scenario via X-Mock-Scenario", async () => {
    const req = requestBodyOf(fixture("api-03-success")) as {
      fileName: string;
      mediaType: string;
      contentBase64: string;
    };
    const res = await upload(
      {
        fileName: req.fileName,
        mediaType: req.mediaType,
        bytes: Buffer.from(req.contentBase64, "base64"),
      },
      "api-03-spoofed-mime",
    );
    expect(res.status).toBe(422);
    const json = (await res.json()) as { error: { code: string } };
    expectValid("ErrorEnvelope", json);
    expect(json.error.code).toBe("SECURITY_FILE_SIGNATURE_MISMATCH");
  });

  it("rejects an unsupported media type with 415", async () => {
    const res = await upload({
      fileName: "evil.txt",
      mediaType: "text/plain",
      bytes: Buffer.from("hello"),
    });
    expect(res.status).toBe(415);
    const json = (await res.json()) as { error: { code: string } };
    expectValid("ErrorEnvelope", json);
    expect(json.error.code).toBe("VALIDATION_UNSUPPORTED_MEDIA_TYPE");
  });

  it("rejects files over the 10MB contract limit with 413", async () => {
    const res = await upload({
      fileName: "huge.pdf",
      mediaType: "application/pdf",
      bytes: Buffer.alloc(10 * 1024 * 1024 + 1, 0x41),
    });
    expect(res.status).toBe(413);
    const json = (await res.json()) as { error: { code: string } };
    expectValid("ErrorEnvelope", json);
    expect(json.error.code).toBe("VALIDATION_PAYLOAD_TOO_LARGE");
  });

  it("rejects a non-multipart content type with 415", async () => {
    const res = await fetch(`${baseUrl}${route.path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    expect(res.status).toBe(415);
    const json = (await res.json()) as { error: { code: string } };
    expect(json.error.code).toBe("VALIDATION_UNSUPPORTED_MEDIA_TYPE");
  });
});

describe("health endpoints", () => {
  for (const path of ["/health/live", "/health/ready"]) {
    it(`GET ${path} returns schema-valid ok`, async () => {
      const res = await fetch(`${baseUrl}${path}`);
      expect(res.status).toBe(200);
      expectContractHeaders(res.headers);
      const json = (await res.json()) as { status: string };
      expectValid("HealthStatus", json);
      expect(json.status).toBe("ok");
    });
  }
});

describe("manifest integrity", () => {
  it("routes cover every API capability present in the manifest", () => {
    const capabilities = new Set(
      mock.contracts.manifest.fixtures
        .map((f) => f.capability)
        .filter((c) => c.startsWith("API-")),
    );
    expect([...capabilities].sort()).toEqual(API_ROUTES.map((r) => r.capability).sort());
  });

  it("every HTTP fixture references existing files with matching sha256", () => {
    // Frozen manifest contract (TRD §2.7): every entry carries a requestFile
    // plus exactly one of responseFile / streamFile. requestFile is the JSON
    // representation of the request (multipart for API-03); responseFile holds
    // the single HTTP response, streamFile the NDJSON SSE recording.
    const failures: string[] = [];
    for (const f of mock.contracts.manifest.fixtures) {
      if (!f.capability.startsWith("API-")) continue;
      if (!f.requestFile) {
        failures.push(`${f.id}: missing requestFile`);
      }
      if (!f.responseFile === !f.streamFile) {
        failures.push(`${f.id}: must reference exactly one of responseFile/streamFile`);
      }
      for (const [kind, rel] of [
        ["request", f.requestFile],
        ["response", f.responseFile],
        ["stream", f.streamFile],
      ] as const) {
        if (!rel) continue;
        let content: Buffer;
        try {
          content = readFileSync(mock.contracts.fixturePath(rel));
        } catch {
          failures.push(`${f.id}: unreadable ${kind}File ${rel}`);
          continue;
        }
        const expected = f.sha256?.[kind];
        if (expected) {
          const actual = createHash("sha256").update(content).digest("hex");
          if (actual !== expected) failures.push(`${f.id}: sha256 mismatch on ${kind}File`);
        }
      }
    }
    expect(failures).toEqual([]);
  });

  it("every routed capability has a default success fixture", () => {
    for (const route of API_ROUTES) {
      const success = mock.contracts.defaultFixtureByCapability.get(route.capability);
      expect(success, route.capability).toBeDefined();
      expect(success?.responseFile, route.capability).toBeTruthy();
      expect(success?.expectedStatus, route.capability).toBe(200);
    }
  });
});
