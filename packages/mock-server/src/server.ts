import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import Busboy from "busboy";
import {
  API_ROUTES,
  COMPOSE_ROUTE,
  CONTRACT_VERSION,
  HEALTH_ROUTES,
  MAX_UPLOAD_BYTES,
  ajvDetails,
  loadContracts,
  makeError,
  resolveContractsDir,
  type ApiRoute,
  type ContractError,
  type Contracts,
  type ManifestFixture,
} from "./contracts.js";

export interface MockServerOptions {
  /** Defaults to ../../contracts relative to this package, or JDLENS_CONTRACTS_DIR. */
  contractsDir?: string;
  /** Defaults to 4010; pass 0 for an ephemeral port. */
  port?: number;
  host?: string;
}

export interface MockServer {
  server: Server;
  contracts: Contracts;
  routes: readonly ApiRoute[];
  /** Actual bound port (valid after listen()). */
  port: number;
  listen(): Promise<number>;
  close(): Promise<void>;
}

const UUID_V4 =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;

const ALLOWED_UPLOAD_MEDIA_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function streamDelayMs(): number {
  const raw = process.env.MOCK_STREAM_DELAY_MS;
  const parsed = raw === undefined ? Number.NaN : Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 10;
}

export function createMockServer(options: MockServerOptions = {}): MockServer {
  const contracts = loadContracts(resolveContractsDir(options.contractsDir));
  const requestedPort = options.port ?? 4010;
  const host = options.host ?? "127.0.0.1";

  const handle: MockServer = {
    server: undefined as unknown as Server,
    contracts,
    routes: [...API_ROUTES, COMPOSE_ROUTE],
    port: requestedPort,
    listen() {
      return new Promise<number>((resolve, reject) => {
        handle.server.once("error", reject);
        handle.server.listen(requestedPort, host, () => {
          const address = handle.server.address();
          handle.port = typeof address === "object" && address !== null ? address.port : requestedPort;
          resolve(handle.port);
        });
      });
    },
    close() {
      return new Promise<void>((resolve, reject) => {
        handle.server.close((err) => (err ? reject(err) : resolve()));
      });
    },
  };

  handle.server = createServer((req, res) => {
    void handleRequest(contracts, req, res).catch((err: unknown) => {
      // Last-resort guard: never leak a stack trace; answer with a contract envelope.
      if (!res.headersSent) {
        sendError(res, req, makeError(contracts, requestIdFor(req), "INTERNAL_ERROR"), new URL(req.url ?? "/", "http://localhost").pathname === COMPOSE_ROUTE.path ? contracts.responseVersion("API-13") : CONTRACT_VERSION);
      } else if (!res.writableEnded) {
        res.end();
      }
      // Error objects can contain JSON parser input; do not log them.
      void err;
      console.error("[jdlens-mock] unhandled error");
    });
  });

  return handle;
}

function requestIdFor(req: IncomingMessage): string {
  const incoming = req.headers["x-request-id"];
  const value = Array.isArray(incoming) ? incoming[0] : incoming;
  return value && UUID_V4.test(value) ? value : randomUUID();
}

function baseHeaders(req: IncomingMessage, version = CONTRACT_VERSION, assignedRequestId?: string): Record<string, string> {
  const incoming = req.headers["x-request-id"];
  const echo = Array.isArray(incoming) ? incoming[0] : incoming;
  return {
    "X-Contract-Version": version,
    "X-Request-Id": assignedRequestId ?? (echo && echo.length > 0 ? echo : requestIdFor(req)),
    // The mock exists so a browser frontend on another loopback port can call
    // it during development and E2E; permissive CORS is intentional here.
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, X-Mock-Scenario, X-Request-Id",
    // Without this, browser JS cannot read the contract headers from responses.
    "Access-Control-Expose-Headers": "X-Contract-Version, X-Request-Id",
  };
}

function sendJson(res: ServerResponse, req: IncomingMessage, status: number, body: string, version = CONTRACT_VERSION, assignedRequestId?: string): void {
  res.writeHead(status, {
    ...baseHeaders(req, version, assignedRequestId),
    "Content-Type": "application/json; charset=utf-8",
  });
  res.end(body);
}

function sendError(res: ServerResponse, req: IncomingMessage, error: ContractError, version = CONTRACT_VERSION): void {
  sendJson(res, req, error.httpStatus, JSON.stringify(error.envelope), version, version === CONTRACT_VERSION ? undefined : error.envelope.requestId);
}

async function handleRequest(
  contracts: Contracts,
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  const url = new URL(req.url ?? "/", "http://localhost");
  const pathname = url.pathname;
  const method = req.method ?? "GET";

  // Browser preflight for cross-origin dev/E2E calls.
  if (method === "OPTIONS") {
    res.writeHead(204, baseHeaders(req, pathname === COMPOSE_ROUTE.path ? contracts.responseVersion("API-13") : CONTRACT_VERSION));
    res.end();
    return;
  }

  if (pathname === COMPOSE_ROUTE.path) {
    await handleCompose(contracts, req, res);
    return;
  }

  if (method === "GET" && (HEALTH_ROUTES as readonly string[]).includes(pathname)) {
    sendJson(
      res,
      req,
      200,
      JSON.stringify({
        status: "ok",
        contractVersion: CONTRACT_VERSION,
        checkedAt: new Date().toISOString(),
      }),
    );
    return;
  }

  const route = API_ROUTES.find((r) => r.method === method && r.path === pathname);
  if (!route) {
    sendError(
      res,
      req,
      makeError(contracts, requestIdFor(req), "INTERNAL_ERROR", `route not found: ${method} ${pathname}`, [
        { path: null, reason: "route-not-found", stage: "ingress" },
      ]),
    );
    return;
  }

  // --- Request validation -------------------------------------------------
  // The parsed JSON body is kept for route-specific guards below (API-06).
  let jsonBody: unknown;
  if (route.multipart) {
    const parsed = await parseMultipart(contracts, req);
    if ("error" in parsed) {
      sendError(res, req, parsed.error);
      return;
    }
  } else {
    const raw = await readBody(req);
    try {
      jsonBody = JSON.parse(raw.length > 0 ? raw : "null");
    } catch {
      sendError(
        res,
        req,
        makeError(contracts, requestIdFor(req), "VALIDATION_SCHEMA", "请求体不是合法 JSON", [
          { path: "", reason: "invalid JSON body", stage: "ingress" },
        ]),
      );
      return;
    }
    const validate = contracts.validator(route.requestSchema);
    if (!validate(jsonBody)) {
      sendError(
        res,
        req,
        makeError(contracts, requestIdFor(req), "VALIDATION_SCHEMA", undefined, ajvDetails(validate.errors)),
      );
      return;
    }
  }

  // --- Scenario selection ---------------------------------------------------
  const scenarioHeader = req.headers["x-mock-scenario"];
  const scenarioId = Array.isArray(scenarioHeader) ? scenarioHeader[0] : scenarioHeader;
  let fixture: ManifestFixture | undefined;
  if (scenarioId && scenarioId.length > 0) {
    const candidate = contracts.fixturesById.get(scenarioId);
    if (!candidate || candidate.capability !== route.capability) {
      sendError(
        res,
        req,
        makeError(
          contracts,
          requestIdFor(req),
          "VALIDATION_SCHEMA",
          `unknown mock scenario "${scenarioId}" for capability ${route.capability}`,
          [{ path: null, reason: "unknown-scenario", stage: "ingress" }],
        ),
      );
      return;
    }
    fixture = candidate;
  } else {
    fixture = contracts.defaultFixtureByCapability.get(route.capability);
  }
  if (!fixture) {
    sendError(
      res,
      req,
      makeError(contracts, requestIdFor(req), "INTERNAL_ERROR", `no fixture for ${route.capability}`),
    );
    return;
  }

  // --- API-06 confirmed-fields fact guard ---------------------------------
  // Mirrors the merged backend's fact protection (apps/api validateJdResult):
  // every confirmedField must equal the corresponding result value. The mock
  // emulates a well-behaved provider for SCALAR confirmations (the provider
  // honors the confirmed value, so it is substituted into the replayed result
  // before the equality check). A confirmed value that can never match — e.g.
  // a JSON-stringified array masquerading as a primitive — is rejected with
  // 502 PARSE_AI_OUTPUT_INVALID, exactly like the real backend.
  let api06StreamLines: string[] | undefined;
  let api06ResponseBody: string | undefined;
  if (route.capability === "API-06") {
    const prepared = prepareApi06ConfirmedFields(contracts, fixture, jsonBody, requestIdFor(req));
    if ("error" in prepared) {
      sendError(res, req, prepared.error);
      return;
    }
    api06StreamLines = prepared.streamLines;
    api06ResponseBody = prepared.responseBody;
  }

  // --- Response replay ------------------------------------------------------
  if (fixture.streamFile) {
    await replayStream(contracts, req, res, fixture, api06StreamLines);
    return;
  }
  if (!fixture.responseFile) {
    sendError(
      res,
      req,
      makeError(contracts, requestIdFor(req), "INTERNAL_ERROR", `fixture ${fixture.id} has no response`),
    );
    return;
  }
  sendJson(
    res,
    req,
    fixture.expectedStatus,
    api06ResponseBody ?? readFileSync(contracts.fixturePath(fixture.responseFile), "utf8"),
  );
}

/** Replays complete formal JSON fixtures. Dynamic evidence/fact rules belong to domain/API delivery. */
async function handleCompose(contracts: Contracts, req: IncomingMessage, res: ServerResponse): Promise<void> {
  const version = contracts.responseVersion("API-13");
  const requestId = requestIdFor(req);
  const fail = (code: string, details: Parameters<typeof makeError>[4] = []) => sendError(res, req, makeError(contracts, requestId, code, undefined, details), version);
  if (req.method !== "POST") { fail("VALIDATION_SCHEMA", [{ reason: "unsupported-method", stage: "ingress" }]); return; }
  let body: unknown;
  const raw = await readBody(req);
  try { body = JSON.parse(raw); } catch { fail("VALIDATION_SCHEMA", [{ reason: "invalid-json", stage: "ingress" }]); return; }
  const validate = contracts.current.validator(COMPOSE_ROUTE.requestSchema);
  if (!validate(body)) { fail("VALIDATION_SCHEMA", ajvDetails(validate.errors)); return; }
  const record = body as { mode: string };
  const incoming = req.headers["x-mock-scenario"];
  const scenario = Array.isArray(incoming) ? incoming[0] : incoming;
  const defaultId = record.mode === "rewrite" ? "rewrite.response" : "suggestions.response";
  const id = scenario || defaultId;
  const fixture = contracts.current.manifest.fixtures.find((entry) => entry.id === id);
  if (!fixture || ![defaultId, "compose-provider-error", "compose-validation-error"].includes(id)) { fail("VALIDATION_SCHEMA", [{ reason: "unknown-or-mismatched-scenario", stage: "ingress" }]); return; }
  const payload = JSON.parse(readFileSync(contracts.current.fixturePath(fixture.file), "utf8")) as Record<string, unknown>;
  payload.requestId = requestId;
  let status = 200;
  if (fixture.schemaId === "ErrorEnvelope") {
    const error = payload.error as { code: string };
    const def = contracts.errorCodes.get(error.code);
    if (!def) { fail("INTERNAL_ERROR"); return; }
    status = def.httpStatus;
  }
  const check = contracts.current.validator(fixture.schemaId);
  if (!check(payload)) { fail("INTERNAL_ERROR"); return; }
  sendJson(res, req, status, JSON.stringify(payload), version, requestId);
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as JsonRecord)
    : undefined;
}

function isScalar(value: unknown): value is string | number | boolean | null {
  return value === null || ["string", "number", "boolean"].includes(typeof value);
}

/**
 * API-06 confirmed-fields fact guard (see the call site in handleRequest).
 * Returns transformed replay payloads with honored scalar confirmations
 * substituted, `{}` when there is nothing to guard, or a 502 error when a
 * confirmed value can never equal the result (the backend's behavior for
 * confirmed-field tampering / type-mismatched primitives).
 */
function prepareApi06ConfirmedFields(
  contracts: Contracts,
  fixture: ManifestFixture,
  body: unknown,
  requestId: string,
): { streamLines?: string[]; responseBody?: string } | { error: ContractError } {
  const confirmed = asRecord(asRecord(body)?.input)?.confirmedFields;
  const confirmedRecord = asRecord(confirmed);
  if (!confirmedRecord || Object.keys(confirmedRecord).length === 0) return {};

  // Locate the result object inside the fixture payload: the completed
  // event's data for streams, the envelope's data for plain responses.
  let streamEvents: JsonRecord[] | undefined;
  let responseJson: JsonRecord | undefined;
  let result: JsonRecord | undefined;
  if (fixture.streamFile) {
    streamEvents = readFileSync(contracts.fixturePath(fixture.streamFile), "utf8")
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0)
      .map((line) => JSON.parse(line) as JsonRecord);
    result = asRecord(streamEvents.find((event) => event.type === "completed")?.data);
  } else if (fixture.responseFile) {
    responseJson = JSON.parse(
      readFileSync(contracts.fixturePath(fixture.responseFile), "utf8"),
    ) as JsonRecord;
    result = asRecord(responseJson.data);
  }
  if (!result) return {}; // error fixtures carry no result to guard

  for (const [name, confirmedValue] of Object.entries(confirmedRecord)) {
    const candidate = result[name];
    const resultValue = Array.isArray(candidate)
      ? candidate.map((item) => asRecord(item)?.value)
      : asRecord(candidate)?.value;
    if (JSON.stringify(resultValue) === JSON.stringify(confirmedValue)) continue;
    // Well-behaved provider emulation: scalar confirmations on scalar result
    // fields are honored — substitute, after which equality holds.
    const candidateRecord = asRecord(candidate);
    if (
      !Array.isArray(candidate) &&
      candidateRecord &&
      isScalar(confirmedValue) &&
      isScalar(candidateRecord.value)
    ) {
      candidateRecord.value = confirmedValue;
      continue;
    }
    return {
      error: makeError(contracts, requestId, "PARSE_AI_OUTPUT_INVALID", undefined, [
        {
          path: `/input/confirmedFields/${name}`,
          reason: `confirmed ${JSON.stringify(confirmedValue)} != candidate ${JSON.stringify(resultValue)}`,
          stage: "upstream",
        },
      ]),
    };
  }

  if (streamEvents) return { streamLines: streamEvents.map((event) => JSON.stringify(event)) };
  if (responseJson) return { responseBody: JSON.stringify(responseJson) };
  return {};
}

/**
 * Replay an NDJSON stream fixture as SSE `data:` frames. Stops immediately
 * when the client disconnects (client-Abort cancellation). Fixtures whose
 * terminalState is "cancelled" hold the connection open after the recorded
 * frames so the client observes a stream that never terminates.
 */
async function replayStream(
  contracts: Contracts,
  req: IncomingMessage,
  res: ServerResponse,
  fixture: ManifestFixture,
  linesOverride?: string[],
): Promise<void> {
  const lines =
    linesOverride ??
    readFileSync(contracts.fixturePath(fixture.streamFile ?? ""), "utf8")
      .split(/\r?\n/)
      .filter((line) => line.trim().length > 0);

  const requestId = requestIdFor(req);
  res.writeHead(200, {
    ...baseHeaders(req, CONTRACT_VERSION, requestId),
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  let closed = false;
  res.on("close", () => {
    closed = true;
  });

  const delay = streamDelayMs();
  for (const line of lines) {
    if (closed) return;
    // Fixtures remain immutable; bind their wire envelope to this replay.
    const event = JSON.parse(line) as Record<string, unknown>;
    res.write(`data: ${JSON.stringify({ ...event, requestId })}\n\n`);
    if (delay > 0) await sleep(delay);
  }

  if (closed) return;
  if (fixture.terminalState === "cancelled") {
    // Hold the connection until the client aborts (safety cap: 30s).
    await new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, 30_000);
      res.on("close", () => {
        clearTimeout(timer);
        resolve();
      });
    });
  }
  if (!res.writableEnded) res.end();
}

interface MultipartSuccess {
  fileName: string;
  mediaType: string;
  sizeBytes: number;
  options?: unknown;
}

/** Parse and validate the API-03 multipart body (file part + options JSON). */
function parseMultipart(
  contracts: Contracts,
  req: IncomingMessage,
): Promise<MultipartSuccess | { error: ContractError }> {
  return new Promise((resolve) => {
    const requestId = requestIdFor(req);
    const fail = (code: string, message?: string, details?: Parameters<typeof makeError>[4]) =>
      resolve({ error: makeError(contracts, requestId, code, message, details) });

    const contentType = req.headers["content-type"] ?? "";
    if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
      fail("VALIDATION_UNSUPPORTED_MEDIA_TYPE", "API-03 要求 multipart/form-data 请求体", [
        { path: null, reason: `unexpected content-type: ${contentType || "none"}`, stage: "ingress" },
      ]);
      return;
    }

    let fileName: string | undefined;
    let mediaType: string | undefined;
    let sizeBytes = 0;
    let truncated = false;
    let sawFile = false;
    let optionsRaw: string | undefined;
    let settled = false;
    const done = (result: MultipartSuccess | { error: ContractError }) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };

    const busboy = Busboy({ headers: req.headers, limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 } });

    busboy.on("file", (name, stream, info) => {
      if (name !== "file" || sawFile) {
        stream.resume();
        return;
      }
      sawFile = true;
      fileName = info.filename;
      mediaType = info.mimeType;
      stream.on("data", (chunk: Buffer) => {
        sizeBytes += chunk.length;
      });
      stream.on("limit", () => {
        truncated = true;
      });
      stream.on("error", () => {
        done({ error: makeError(contracts, requestId, "INTERNAL_ERROR", "failed to read upload") });
      });
    });

    busboy.on("field", (name, value) => {
      if (name === "options") optionsRaw = value;
    });

    busboy.on("error", () => {
      done({ error: makeError(contracts, requestId, "VALIDATION_SCHEMA", "multipart 请求体解析失败") });
    });

    busboy.on("finish", () => {
      if (!sawFile || fileName === undefined || mediaType === undefined) {
        done({
          error: makeError(contracts, requestId, "VALIDATION_SCHEMA", "缺少 file 表单字段", [
            { path: "/file", reason: "required", stage: "ingress" },
          ]),
        });
        return;
      }
      if (truncated || sizeBytes > MAX_UPLOAD_BYTES) {
        done({
          error: makeError(contracts, requestId, "VALIDATION_PAYLOAD_TOO_LARGE", undefined, [
            { path: "/file", reason: "file exceeds 10MB limit", limit: MAX_UPLOAD_BYTES, stage: "ingress" },
          ]),
        });
        return;
      }
      if (fileName.length < 1 || fileName.length > 255) {
        done({
          error: makeError(contracts, requestId, "VALIDATION_SCHEMA", "文件名长度不合法", [
            { path: "/fileName", reason: "fileName must be 1-255 characters", stage: "ingress" },
          ]),
        });
        return;
      }
      if (!ALLOWED_UPLOAD_MEDIA_TYPES.has(mediaType)) {
        done({
          error: makeError(contracts, requestId, "VALIDATION_UNSUPPORTED_MEDIA_TYPE", undefined, [
            { path: "/mediaType", reason: `unsupported media type: ${mediaType}`, stage: "ingress" },
          ]),
        });
        return;
      }
      if (sizeBytes < 1) {
        done({
          error: makeError(contracts, requestId, "VALIDATION_SCHEMA", "空文件不允许上传", [
            { path: "/sizeBytes", reason: "file must not be empty", stage: "ingress" },
          ]),
        });
        return;
      }
      let options: unknown;
      if (optionsRaw !== undefined && optionsRaw.length > 0) {
        try {
          options = JSON.parse(optionsRaw);
        } catch {
          done({
            error: makeError(contracts, requestId, "VALIDATION_SCHEMA", "options 字段不是合法 JSON", [
              { path: "/options", reason: "invalid JSON", stage: "ingress" },
            ]),
          });
          return;
        }
        const validateOptions = contracts.validator("FileParseOptions");
        if (!validateOptions(options)) {
          done({
            error: makeError(contracts, requestId, "VALIDATION_SCHEMA", undefined, ajvDetails(validateOptions.errors)),
          });
          return;
        }
      }
      done({ fileName, mediaType, sizeBytes, options });
    });

    req.pipe(busboy);
  });
}
