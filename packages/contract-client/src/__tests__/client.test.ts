/**
 * Contract client behavior tests with an injected fetch implementation.
 * Request/response/stream payloads are the frozen fixtures from
 * packages/contracts/fixtures/v2, so the client is exercised against the
 * exact wire shapes the contract freezes.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  CONTRACT_VERSION,
  createContractClient,
  type FetchLike,
  type TestConnectionRequest,
} from "../client.js";
import { ContractError, ContractValidationError } from "../errors.js";
import type { API02StreamEvent, ResumeFieldAssistResult } from "../generated/schemas/index.js";

const FIXTURES_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../../packages/contracts/fixtures/v2",
);

function readJsonFixture(rel: string): unknown {
  return JSON.parse(readFileSync(path.join(FIXTURES_DIR, rel), "utf8")) as unknown;
}

function readNdjsonFixture(rel: string): unknown[] {
  return readFileSync(path.join(FIXTURES_DIR, rel), "utf8")
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line) as unknown);
}

function sseBody(events: unknown[]): string {
  return events.map((ev) => `data: ${JSON.stringify(ev)}\n\n`).join("");
}

function contractHeaders(extra: Record<string, string> = {}): Record<string, string> {
  return { "X-Contract-Version": CONTRACT_VERSION, ...extra };
}

interface CapturedCall {
  url: string;
  init?: RequestInit | undefined;
}

/** fetch stub returning a fixed response and recording the call. */
/** fetch stub producing a fresh response per call and recording the call. */
function stubFetch(makeResponse: (init?: RequestInit) => Response): { fetchImpl: FetchLike; calls: CapturedCall[] } {
  const calls: CapturedCall[] = [];
  const fetchImpl: FetchLike = (input, init) => {
    calls.push({ url: input, init });
    return Promise.resolve(makeResponse(init));
  };
  return { fetchImpl, calls };
}

const API01_REQUEST = readJsonFixture("api-01/success.request.json") as TestConnectionRequest;
const API01_RESPONSE = readJsonFixture("api-01/success.response.json");
const API02_STREAM_REQUEST = readJsonFixture("api-02/stream-complete.request.json");
const API02_STREAM_EVENTS = readNdjsonFixture("api-02/stream-complete.ndjson");

// A real stream echoes the identity of the request receiving the fixture.
function boundStream(events: unknown[], init?: RequestInit): { body: string; headers: Record<string, string> } {
  const requestId = new Headers(init?.headers).get("X-Request-Id")!;
  return {
    body: sseBody(events.map(event => ({ ...(event as object), requestId }))),
    headers: contractHeaders({ "Content-Type": "text/event-stream", "X-Request-Id": requestId }),
  };
}

describe("testConnection (API-01)", () => {
  it("posts a validated request with Bearer key, X-Request-Id and returns validated data", async () => {
    const { fetchImpl, calls } = stubFetch(
      () => new Response(JSON.stringify(API01_RESPONSE), { status: 200, headers: contractHeaders() }),
    );
    const client = createContractClient({
      baseUrl: "http://127.0.0.1:4010/",
      getAuthToken: () => "test-key",
      fetchImpl,
    });
    const result = await client.testConnection(API01_REQUEST);

    expect(result).toEqual(API01_RESPONSE);
    expect(calls).toHaveLength(1);
    const call = calls[0];
    expect(call?.url).toBe("http://127.0.0.1:4010/api/v2/ai/connections:test");
    expect(call?.init?.method).toBe("POST");
    const headers = call?.init?.headers as Record<string, string>;
    expect(headers["Authorization"]).toBe("Bearer test-key");
    expect(headers["Content-Type"]).toBe("application/json");
    expect(headers["X-Request-Id"]).toMatch(
      /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/,
    );
    expect(JSON.parse(String(call?.init?.body))).toEqual(API01_REQUEST);
  });

  it("omits the Authorization header when no key is configured", async () => {
    const { fetchImpl, calls } = stubFetch(
      () => new Response(JSON.stringify(API01_RESPONSE), { status: 200, headers: contractHeaders() }),
    );
    const client = createContractClient({ baseUrl: "http://127.0.0.1:4010", fetchImpl });
    await client.testConnection(API01_REQUEST);
    const headers = calls[0]?.init?.headers as Record<string, string>;
    expect("Authorization" in headers).toBe(false);
  });

  it("rejects an invalid request body before any network call", async () => {
    const { fetchImpl, calls } = stubFetch(
      () => new Response("{}", { status: 200, headers: contractHeaders() }),
    );
    const client = createContractClient({ baseUrl: "http://127.0.0.1:4010", fetchImpl });
    await expect(
      client.testConnection({} as TestConnectionRequest),
    ).rejects.toBeInstanceOf(ContractValidationError);
    expect(calls).toHaveLength(0);
  });

  it("maps a contract ErrorEnvelope to ContractError with code/retryable/requestId", async () => {
    const envelope = readJsonFixture("api-01/structure-error.response.json") as {
      requestId: string;
      error: { code: string; retryable: boolean };
    };
    const { fetchImpl } = stubFetch(
      () => new Response(JSON.stringify(envelope), { status: 400, headers: contractHeaders() }),
    );
    const client = createContractClient({ baseUrl: "http://127.0.0.1:4010", fetchImpl });
    const error = await client.testConnection(API01_REQUEST).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(ContractError);
    const contractError = error as ContractError;
    expect(contractError.code).toBe(envelope.error.code);
    expect(contractError.code).toBe("VALIDATION_SCHEMA");
    expect(contractError.retryable).toBe(envelope.error.retryable);
    expect(contractError.requestId).toBe(envelope.requestId);
    expect(contractError.httpStatus).toBe(400);
  });

  it("rejects responses without the frozen X-Contract-Version header", async () => {
    const { fetchImpl } = stubFetch(
      () => new Response(JSON.stringify(API01_RESPONSE), {
        status: 200,
        headers: { "X-Contract-Version": "1.9.0" },
      }),
    );
    const client = createContractClient({ baseUrl: "http://127.0.0.1:4010", fetchImpl });
    const error = await client.testConnection(API01_REQUEST).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(ContractError);
    expect((error as ContractError).code).toBe("CONTRACT_VERSION_MISMATCH");
  });

  it("treats a non-JSON error body as HTTP_ERROR", async () => {
    const { fetchImpl } = stubFetch(
      () => new Response("gateway exploded", { status: 502, headers: contractHeaders() }),
    );
    const client = createContractClient({ baseUrl: "http://127.0.0.1:4010", fetchImpl });
    const error = await client.testConnection(API01_REQUEST).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(ContractError);
    expect((error as ContractError).code).toBe("HTTP_ERROR");
    expect((error as ContractError).retryable).toBe(true);
  });
});

describe("health probes", () => {
  it("GET /health/live without a body and without auth", async () => {
    const status = {
      status: "ok",
      contractVersion: CONTRACT_VERSION,
      checkedAt: new Date().toISOString(),
    };
    const { fetchImpl, calls } = stubFetch(
      () => new Response(JSON.stringify(status), { status: 200, headers: contractHeaders() }),
    );
    const client = createContractClient({ baseUrl: "http://127.0.0.1:4010", fetchImpl });
    const result = await client.healthLive();
    expect(result).toEqual(status);
    expect(calls[0]?.init?.method).toBe("GET");
    expect(calls[0]?.init?.body).toBeUndefined();
    const headers = calls[0]?.init?.headers as Record<string, string>;
    expect("Authorization" in headers).toBe(false);
  });
});

describe("parseResumeFile (API-03 multipart)", () => {
  it("sends multipart form data and validates the parse result", async () => {
    const parseResponse = readJsonFixture("api-03/success.response.json");
    const { fetchImpl, calls } = stubFetch(
      () => new Response(JSON.stringify(parseResponse), { status: 200, headers: contractHeaders() }),
    );
    const client = createContractClient({ baseUrl: "http://127.0.0.1:4010", fetchImpl });
    const file = new Blob([new Uint8Array([0x25, 0x50, 0x44, 0x46])], { type: "application/pdf" });
    const result = await client.parseResumeFile({
      file,
      fileName: "resume.pdf",
      options: { languageHint: "zh-CN" },
    });
    expect(result).toEqual(parseResponse);
    const body = calls[0]?.init?.body;
    expect(body).toBeInstanceOf(FormData);
    const form = body as FormData;
    expect(form.get("file")).toBeInstanceOf(Blob);
    expect(JSON.parse(String(form.get("options")))).toEqual({ languageHint: "zh-CN" });
    // fetch must set the multipart boundary itself
    const headers = calls[0]?.init?.headers as Record<string, string>;
    expect(headers["Content-Type"]).toBeUndefined();
  });

  it("rejects schema-invalid FileParseOptions before upload", async () => {
    const { fetchImpl, calls } = stubFetch(
      () => new Response("{}", { status: 200, headers: contractHeaders() }),
    );
    const client = createContractClient({ baseUrl: "http://127.0.0.1:4010", fetchImpl });
    await expect(
      client.parseResumeFile({
        file: new Blob([new Uint8Array([1])], { type: "application/pdf" }),
        options: { languageHint: 42 },
      }),
    ).rejects.toBeInstanceOf(ContractValidationError);
    expect(calls).toHaveLength(0);
  });
});

describe("streaming operations (API-02)", () => {
  function streamClient(events: unknown[]) {
    const { fetchImpl, calls } = stubFetch(
      (init) => { const bound = boundStream(events, init); return new Response(bound.body, { status: 200, headers: bound.headers }); },
    );
    const client = createContractClient({ baseUrl: "http://127.0.0.1:4010", fetchImpl });
    return { client, calls };
  }

  it("replays a complete stream and resolves with the completed payload", async () => {
    const { client, calls } = streamClient(API02_STREAM_EVENTS);
    const seen: string[] = [];
    const partials: unknown[] = [];
    const result = await client.assistResumeFields(API02_STREAM_REQUEST as never, {
      callbacks: {
        onStarted: () => seen.push("started"),
        onProgress: () => seen.push("progress"),
        onPartial: (data) => {
          seen.push("partial");
          partials.push(data);
        },
        onCompleted: () => seen.push("completed"),
      },
    });
    const completed = API02_STREAM_EVENTS.at(-1) as { data: unknown };
    expect(result).toEqual(completed.data);
    expect(seen).toEqual(["started", "progress", "partial", "completed"]);
    expect(partials).toHaveLength(1);
    const headers = calls[0]?.init?.headers as Record<string, string>;
    expect(headers["Accept"]).toBe("text/event-stream");
  });

  it("rejects with the failed event's error and keeps the last partial", async () => {
    const events = readNdjsonFixture("api-02/stream-partial-failed.ndjson");
    const { client } = streamClient(events);
    let failed: ContractError | undefined;
    const error = await client
      .assistResumeFields(API02_STREAM_REQUEST as never, {
        callbacks: {
          onFailed: (err) => {
            failed = err;
          },
        },
      })
      .catch((err: unknown) => err as ContractError);
    expect(error).toBeInstanceOf(ContractError);
    expect(error.code).toBe("PROVIDER_UNAVAILABLE");
    expect(error.retryable).toBe(true);
    expect(error.partial).toBeDefined();
    expect(failed?.code).toBe("PROVIDER_UNAVAILABLE");
  });

  it("rejects duplicate eventIds as a protocol violation", async () => {
    const dup = [API02_STREAM_EVENTS[0], API02_STREAM_EVENTS[0], API02_STREAM_EVENTS.at(-1)];
    const { client } = streamClient(dup);
    const error = await client
      .assistResumeFields(API02_STREAM_REQUEST as never)
      .catch((err: unknown) => err as ContractError);
    expect(error).toBeInstanceOf(ContractError);
    expect(error.code).toBe("STREAM_PROTOCOL_VIOLATION");
    expect(error.message).toContain("duplicate eventId");
  });

  it("rejects non-increasing sequences as a protocol violation", async () => {
    const reordered = [
      API02_STREAM_EVENTS[0],
      { ...(API02_STREAM_EVENTS[1] as object), sequence: 0, eventId: "00000009-0000-4000-8000-000000000009" },
      API02_STREAM_EVENTS.at(-1),
    ];
    const { client } = streamClient(reordered);
    const error = await client
      .assistResumeFields(API02_STREAM_REQUEST as never)
      .catch((err: unknown) => err as ContractError);
    expect((error as ContractError).code).toBe("STREAM_PROTOCOL_VIOLATION");
    expect((error as ContractError).message).toContain("sequence");
  });

  it("rejects a stream that ends without a terminal event", async () => {
    const { client } = streamClient(API02_STREAM_EVENTS.slice(0, 3));
    const error = await client
      .assistResumeFields(API02_STREAM_REQUEST as never)
      .catch((err: unknown) => err as ContractError);
    expect((error as ContractError).code).toBe("STREAM_INCOMPLETE");
  });

  it("rejects a completed event whose payload fails the Result schema", async () => {
    const tampered = API02_STREAM_EVENTS.map((ev) => structuredClone(ev)) as {
      type: string;
      data?: unknown;
    }[];
    const completed = tampered.at(-1);
    if (completed) completed.data = { candidates: "not-an-array" };
    const { client } = streamClient(tampered);
    const error = await client
      .assistResumeFields(API02_STREAM_REQUEST as never)
      .catch((err: unknown) => err as ContractError);
    expect((error as ContractError).code).toBe("STREAM_PROTOCOL_VIOLATION");
  });

  it("cancels via AbortSignal, reports onCancelled with the last partial", async () => {
    const events = API02_STREAM_EVENTS;
    const { fetchImpl } = stubFetch(
      (init) => {
        const bound = boundStream(events.slice(0, 3), init);
        const stream = new ReadableStream<Uint8Array>({ start(controller) { controller.enqueue(new TextEncoder().encode(bound.body)); } });
        return new Response(stream, { status: 200, headers: bound.headers });
      },
    );
    const client = createContractClient({ baseUrl: "http://127.0.0.1:4010", fetchImpl });
    const controller = new AbortController();
    let cancelled: unknown = "not-called";
    const pending = client
      .assistResumeFields(API02_STREAM_REQUEST as never, {
        signal: controller.signal,
        callbacks: {
          onCancelled: (partial) => {
            cancelled = partial ?? null;
          },
        },
      })
      .catch((err: unknown) => err as ContractError);
    setTimeout(() => controller.abort(), 20);
    const error = await pending;
    expect((error as ContractError).code).toBe("CLIENT_CANCELLED");
    expect(cancelled).not.toBe("not-called");
    expect(cancelled).toEqual((events[2] as { data: unknown }).data);
  });
});

describe("BYO Key 按路由最小披露（M2-FE-A02）", () => {
  const SYNTHETIC_KEY = "SYNTHETIC_KEY";
  const health = () => ({
    status: "ok",
    contractVersion: CONTRACT_VERSION,
    checkedAt: new Date().toISOString(),
  });

  type Client = ReturnType<typeof createContractClient>;

  /** Every AI route that requires provider authentication, exercised with its frozen fixtures. */
  const AI_STREAM_CALLS = (
    [
      ["api-02", "assistResumeFields"],
      ["api-04", "structureResume"],
      ["api-06", "analyzeJd"],
      ["api-07", "reportMatch"],
      ["api-08", "rewriteResume"],
      ["api-09", "generateQuestions"],
      ["api-10", "generateSelfIntro"],
      ["api-11", "nextInterviewTurn"],
      ["api-12", "generateInterviewReport"],
    ] as const
  ).map(([dir, method]) => ({
    name: `${dir} ${method}`,
    events: readNdjsonFixture(`${dir}/stream-complete.ndjson`),
    run: (client: Client) =>
      (client[method] as (body: unknown) => Promise<unknown>).call(
        client,
        readJsonFixture(`${dir}/stream-complete.request.json`),
      ),
  }));

  function matrixClient(fetchImpl: FetchLike) {
    return createContractClient({
      baseUrl: "http://127.0.0.1:4010",
      getAuthToken: () => SYNTHETIC_KEY,
      fetchImpl,
    });
  }

  it("每个需要 Provider 鉴权的 AI 路由都携带 Authorization", async () => {
    // API-01 (non-streaming)
    {
      const { fetchImpl, calls } = stubFetch(
        () =>
          new Response(JSON.stringify(API01_RESPONSE), { status: 200, headers: contractHeaders() }),
      );
      await matrixClient(fetchImpl).testConnection(API01_REQUEST);
      const headers = calls[0]?.init?.headers as Record<string, string>;
      expect(headers["Authorization"], "API-01 must carry the BYO key").toBe(
        `Bearer ${SYNTHETIC_KEY}`,
      );
    }
    // API-02/04/06/07/08/09/10/11/12 (streaming)
    for (const ai of AI_STREAM_CALLS) {
      const { fetchImpl, calls } = stubFetch(
        (init) => { const bound = boundStream(ai.events, init); return new Response(bound.body, { status: 200, headers: bound.headers }); },
      );
      await ai.run(matrixClient(fetchImpl));
      const headers = calls[0]?.init?.headers as Record<string, string>;
      expect(headers["Authorization"], `${ai.name} must carry the BYO key`).toBe(
        `Bearer ${SYNTHETIC_KEY}`,
      );
    }
  });

  it("API-03、API-05、health 及常规非 AI 路由绝不携带 Authorization", async () => {
    const calls: CapturedCall[] = [];
    const fetchImpl: FetchLike = (input, init) => {
      calls.push({ url: input, init });
      const url = input;
      if (url.includes("/health/")) {
        return Promise.resolve(
          new Response(JSON.stringify(health()), { status: 200, headers: contractHeaders() }),
        );
      }
      if (url.includes("/api/v2/web/jds:fetch")) {
        return Promise.resolve(
          new Response(JSON.stringify(readJsonFixture("api-05/success.response.json")), {
            status: 200,
            headers: contractHeaders(),
          }),
        );
      }
      // API-03 multipart
      return Promise.resolve(
        new Response(JSON.stringify(readJsonFixture("api-03/success.response.json")), {
          status: 200,
          headers: contractHeaders(),
        }),
      );
    };
    const client = matrixClient(fetchImpl);
    await client.parseResumeFile({
      file: new Blob([new Uint8Array([0x25, 0x50, 0x44, 0x46])], { type: "application/pdf" }),
      fileName: "resume.pdf",
    });
    await client.fetchJd(readJsonFixture("api-05/success.request.json") as never);
    await client.healthLive();
    await client.healthReady();

    expect(calls.map((c) => c.url)).toEqual([
      "http://127.0.0.1:4010/api/v2/files/resumes:parse",
      "http://127.0.0.1:4010/api/v2/web/jds:fetch",
      "http://127.0.0.1:4010/health/live",
      "http://127.0.0.1:4010/health/ready",
    ]);
    for (const call of calls) {
      const headers = call.init?.headers as Record<string, string>;
      expect(
        "Authorization" in headers,
        `${call.url} must NOT receive the BYO key`,
      ).toBe(false);
    }
  });

  it("Provider 未激活/Key 缺失：AI 路由也不伪造凭证（fail closed）", async () => {
    const { fetchImpl, calls } = stubFetch(
      () =>
        new Response(JSON.stringify(API01_RESPONSE), { status: 200, headers: contractHeaders() }),
    );
    const client = createContractClient({
      baseUrl: "http://127.0.0.1:4010",
      getAuthToken: () => undefined,
      fetchImpl,
    });
    await client.testConnection(API01_REQUEST);
    const headers = calls[0]?.init?.headers as Record<string, string>;
    expect("Authorization" in headers).toBe(false);
  });
});

describe("type-level wiring", () => {
  it("exposes stream event/partial/result generics on the public interface", () => {
    // Compile-time only: ensure the public method signature keeps its types.
    const _check = (client: ReturnType<typeof createContractClient>) => {
      const p: Promise<ResumeFieldAssistResult> = client.assistResumeFields(API02_STREAM_REQUEST as never, {
        callbacks: {
          onPartial: (data, event) => {
            const _e: API02StreamEvent = event;
            void _e;
            void data;
          },
        },
      });
      void p;
    };
    void _check;
    expect(true).toBe(true);
  });
});
