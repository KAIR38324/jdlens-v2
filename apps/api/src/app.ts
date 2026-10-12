import multipart from "@fastify/multipart";
import Fastify, { type FastifyInstance, type FastifyReply, type FastifyRequest } from "fastify";
import { randomUUID } from "node:crypto";
import { Api01Service } from "./api01.js";
import { Api02Service } from "./api02.js";
import { Api13Service } from "./api13.js";
import { COMPOSE_PROMPT_VERSION } from "./api13-prompts.js";
import { AiM2Service, type AiM2Output } from "./ai-m2.js";
import { AiM3Service, type AiM3Output } from "./ai-m3.js";
import { AiM4Service, type AiM4Output } from "./ai-m4.js";
import { ContractValidationError, ContractValidator } from "./contracts.js";
import { RequestAdmission, RateLimitedError } from "./admission.js";
import { ApiError, contractHeaders, errorResponse } from "./errors.js";
import { MAX_FILE_BYTES, parseResumeFile, readLimited, type ResumeFileInput } from "./file-parser.js";
import { noOpAuditSink, noOpMetricsSink, type AuditEvent, type AuditSink, type MetricsSink } from "./observability.js";
import { OpenAiCompatibleProvider, type Provider } from "./provider.js";
import { defaultRuntimeConfig, type RuntimeConfig } from "./runtime.js";
import { SafeWebFetcher } from "./web-fetcher.js";

const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;
type JsonRecord = Record<string, unknown>;

export type FileParserPort = Readonly<{ parse(input: ResumeFileInput): Promise<unknown> }>;
export type WebFetcherPort = Readonly<{ fetch(url: string, signal: AbortSignal): Promise<unknown> }>;
export type AppOptions = Readonly<{
  provider?: Provider;
  auditSink?: AuditSink;
  timeoutMs?: number;
  nonAiTimeoutMs?: number;
  runtime?: RuntimeConfig;
  metricsSink?: MetricsSink;
  fileParser?: FileParserPort;
  webFetcher?: WebFetcherPort;
}>;
export type JdlensApp = FastifyInstance & Readonly<{ beginShutdown: () => void; abortInFlight: () => void }>;

function requestId(header: string | string[] | undefined): string {
  const candidate = Array.isArray(header) ? header[0] : header;
  return candidate && requestIdPattern.test(candidate) ? candidate : randomUUID();
}

function bearerKey(header: string | undefined): string | undefined {
  const match = header?.match(/^Bearer\s+(.+)$/iu);
  return match?.[1]?.trim() || undefined;
}

function writeSse(reply: { raw: { write(chunk: string): boolean } }, event: unknown): void {
  reply.raw.write(`id: ${(event as { eventId: string }).eventId}\nevent: ${(event as { type: string }).type}\ndata: ${JSON.stringify(event)}\n\n`);
}

function jsonMediaType(request: FastifyRequest): void {
  if (!request.headers["content-type"]?.toLowerCase().startsWith("application/json")) throw new ApiError("VALIDATION_UNSUPPORTED_MEDIA_TYPE");
}

function safeAudit(audit: AuditSink, event: AuditEvent): void {
  const providerIds = new Set(["kimi", "deepseek", "qwen", "glm", "custom"]);
  const promptVersions = new Set(["2.0.0-prompt.1", COMPOSE_PROMPT_VERSION]);
  const { providerId, promptVersion, ...rest } = event;
  const safeProviderId = providerId && providerIds.has(providerId) ? providerId : undefined;
  const safePromptVersion = promptVersion && promptVersions.has(promptVersion) ? promptVersion : undefined;
  audit.write({
    ...rest,
    ...(safeProviderId ? { providerId: safeProviderId } : {}),
    ...(safePromptVersion ? { promptVersion: safePromptVersion } : {}),
  });
}

function abortContext(request: FastifyRequest, reply: FastifyReply, timeoutMs: number, activeControllers?: Set<AbortController>): {
  controller: AbortController;
  reason: () => "client" | "deadline" | undefined;
  cleanup: () => void;
} {
  const controller = new AbortController();
  activeControllers?.add(controller);
  let abortReason: "client" | "deadline" | undefined;
  const timeout = setTimeout(() => { abortReason = "deadline"; controller.abort(); }, timeoutMs);
  const onAbort = () => { abortReason ??= "client"; controller.abort(); };
  const onClose = () => { if (!reply.raw.writableEnded) { abortReason ??= "client"; controller.abort(); } };
  request.raw.once("aborted", onAbort);
  reply.raw.once("close", onClose);
  return {
    controller,
    reason: () => abortReason,
    cleanup: () => {
      clearTimeout(timeout);
      activeControllers?.delete(controller);
      request.raw.off("aborted", onAbort);
      reply.raw.off("close", onClose);
    },
  };
}

function ingressDetails(error: ContractValidationError): unknown[] {
  return (error.errors ?? []).slice(0, 50).map((detail) => ({ path: detail.instancePath || null, reason: detail.keyword, stage: "ingress" }));
}

function sendError(validator: ContractValidator, id: string, reply: FastifyReply, error: unknown, deadline = false): FastifyReply {
  const apiError = deadline ? new ApiError("TIMEOUT") : error instanceof ApiError ? error : new ApiError("INTERNAL_ERROR");
  const response = errorResponse(validator, id, apiError);
  if (error instanceof RateLimitedError) reply.header("retry-after", String(error.retryAfterSeconds));
  return reply.code(response.statusCode).headers(contractHeaders(id, validator.version)).send(response.body);
}

function buildAppInternal(options: AppOptions): JdlensApp {
  const runtime = options.runtime ?? defaultRuntimeConfig;
  const validator = new ContractValidator();
  const composeValidator = new ContractValidator("2.1.0");
  const operationValidator = (request: FastifyRequest) => request.url.split("?")[0] === "/api/v2/ai/resumes:compose" ? composeValidator : validator;
  const provider = options.provider ?? new OpenAiCompatibleProvider();
  const api01 = new Api01Service(validator, provider);
  const api02 = new Api02Service(validator, provider);
  const api13 = new Api13Service(composeValidator, provider);
  const aiM2 = new AiM2Service(validator, provider);
  const aiM3 = new AiM3Service(validator, provider);
  const aiM4 = new AiM4Service(validator, provider);
  const metrics = options.metricsSink ?? noOpMetricsSink;
  const configuredAudit = options.auditSink ?? noOpAuditSink;
  const audit: AuditSink = { write: (event) => { configuredAudit.write(event); metrics.observe({ capability: event.capability, status: event.status, durationMs: event.durationMs, ...(event.errorCode ? { errorCode: event.errorCode } : {}) }); } };
  const fileParser = options.fileParser ?? { parse: parseResumeFile };
  const webFetcher = options.webFetcher ?? new SafeWebFetcher();
  const admission = new RequestAdmission({ windowMs: runtime.rateLimitWindowMs, maxRequests: runtime.rateLimitMax, aiConcurrency: runtime.aiConcurrency });
  const permits = new WeakMap<FastifyRequest, () => void>();
  const activeControllers = new Set<AbortController>();
  let stopping = false;
  const app = Fastify({ logger: false, bodyLimit: 2 * 1024 * 1024, trustProxy: runtime.trustProxy });
  void app.register(multipart, { limits: { files: 1, fields: 1, parts: 2, fileSize: MAX_FILE_BYTES + 1, fieldNameSize: 100, fieldSize: 16 * 1024 } });

  const corsHeaders = (request: FastifyRequest): Record<string, string> => {
    const origin = request.headers.origin;
    if (typeof origin !== "string" || !runtime.corsOrigins.includes(origin)) return {};
    return {
      "access-control-allow-origin": origin,
      vary: "origin",
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "access-control-allow-headers": "Accept, Authorization, Content-Type, X-Contract-Version, X-Request-Id",
      "access-control-expose-headers": "X-Contract-Version, X-Request-Id",
      "access-control-max-age": "600",
    };
  };
  const release = (request: FastifyRequest): void => { const permit = permits.get(request); if (permit) { permits.delete(request); permit(); } };
  app.addHook("onRequest", async (request, reply) => {
    reply.headers(corsHeaders(request));
    if (stopping && request.url !== "/health/live") return sendError(operationValidator(request), requestId(request.headers["x-request-id"]), reply, new ApiError("PROVIDER_UNAVAILABLE"));
    if (request.method === "OPTIONS") {
      if (operationValidator(request) === composeValidator) {
        const id = requestId(request.headers["x-request-id"]);
        if (typeof request.headers.origin === "string" && !runtime.corsOrigins.includes(request.headers.origin)) return sendError(composeValidator, id, reply, new ApiError("SECURITY_ENDPOINT_BLOCKED"));
        return reply.headers(contractHeaders(id, composeValidator.version)).code(204).send();
      }
      if (typeof request.headers.origin === "string" && !runtime.corsOrigins.includes(request.headers.origin)) return reply.code(403).send();
      return reply.code(204).send();
    }
  });
  app.addHook("preHandler", async (request) => {
    const ai = request.url.startsWith("/api/v2/ai/");
    const permit = admission.admit(request.ip, ai);
    if (permit) {
      permits.set(request, permit);
      request.raw.once("close", () => {
        // For API13, normal completion of the incoming JSON body is not
        // completion of the billable Provider operation. Keep its permit until
        // the route's finally; aborted input may still release it immediately.
        if (operationValidator(request) !== composeValidator || request.raw.aborted) release(request);
      });
    }
  });
  app.addHook("onResponse", async (request) => { release(request); });
  app.addHook("onClose", async () => { for (const controller of activeControllers) controller.abort(); });

  app.setErrorHandler((error, request, reply) => {
    const selectedValidator = operationValidator(request);
    const id = requestId(request.headers["x-request-id"]);
    const errorCode = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
    if (error instanceof ApiError) return sendError(selectedValidator, id, reply, error);
    const code = errorCode === "FST_ERR_CTP_BODY_TOO_LARGE" || errorCode === "FST_REQ_FILE_TOO_LARGE"
      ? "VALIDATION_PAYLOAD_TOO_LARGE"
      : errorCode === "FST_ERR_CTP_INVALID_MEDIA_TYPE"
        ? "VALIDATION_UNSUPPORTED_MEDIA_TYPE"
        : selectedValidator === composeValidator && ["FST_ERR_CTP_INVALID_JSON_BODY", "FST_ERR_CTP_EMPTY_JSON_BODY"].includes(errorCode) ? "VALIDATION_SCHEMA" : "INTERNAL_ERROR";
    const response = errorResponse(selectedValidator, id, new ApiError(code));
    void reply.code(response.statusCode).headers(contractHeaders(id, selectedValidator.version)).send(response.body);
  });
  app.setNotFoundHandler((request, reply) => {
    if (operationValidator(request) === composeValidator) return sendError(composeValidator, requestId(request.headers["x-request-id"]), reply, new ApiError("VALIDATION_SCHEMA"));
    return reply.code(404).send({ message: `Route ${request.method}:${request.url} not found`, error: "Not Found", statusCode: 404 });
  });

  const health = (incomingRequestId: string | string[] | undefined) => {
    const id = requestId(incomingRequestId);
    const body = { status: "ok", contractVersion: "2.0.0", checkedAt: new Date().toISOString() };
    validator.assert("HealthStatus", body);
    return { body, headers: contractHeaders(id) };
  };
  app.get("/health/live", async (request, reply) => { const response = health(request.headers["x-request-id"]); return reply.headers(response.headers).send(response.body); });
  app.get("/health/ready", async (request, reply) => { const response = health(request.headers["x-request-id"]); return reply.headers(response.headers).send(response.body); });

  app.post("/api/v2/ai/resumes::compose", async (request, reply) => {
    const id = requestId(request.headers["x-request-id"]); const startedAt = Date.now();
    const abort = abortContext(request, reply, options.timeoutMs ?? runtime.aiTimeoutMs, activeControllers);
    let status = 500; let errorCode: string | undefined; let providerId: string | undefined;
    try {
      jsonMediaType(request);
      if (request.headers.accept !== undefined && request.headers.accept !== "application/json") throw new ApiError("VALIDATION_SCHEMA", [{ path: "/headers/accept", reason: "const", stage: "ingress" }]);
      const body = api13.validateRequest(request.body); providerId = body.provider.providerId;
      const apiKey = bearerKey(request.headers.authorization);
      if (!apiKey) throw new ApiError("AI_KEY_MISSING");
      const response = await api13.run(body, apiKey, abort.controller.signal, id);
      status = 200;
      return reply.code(200).headers(contractHeaders(id, composeValidator.version)).send(response);
    } catch (error) {
      if (abort.reason() === "client") return;
      const mapped = abort.reason() === "deadline" ? new ApiError("TIMEOUT") : error instanceof ApiError ? error : new ApiError("INTERNAL_ERROR");
      errorCode = mapped.code; status = mapped.definition.httpStatus;
      return sendError(composeValidator, id, reply, mapped);
    } finally {
      abort.cleanup();
      release(request);
      safeAudit(audit, { requestId: id, capability: "API-13", status, durationMs: Date.now() - startedAt, ...(errorCode ? { errorCode } : {}), ...(providerId ? { providerId } : {}), promptVersion: COMPOSE_PROMPT_VERSION });
    }
  });

  app.post("/api/v2/ai/connections:test", async (request, reply) => {
    const id = requestId(request.headers["x-request-id"]);
    const startedAt = Date.now();
    const abort = abortContext(request, reply, options.timeoutMs ?? runtime.aiTimeoutMs, activeControllers);
    let status = 500;
    let errorCode: string | undefined;
    let providerId: string | undefined;
    try {
      jsonMediaType(request);
      const body = api01.validateRequest(request.body);
      const invocation = body.provider as { providerId: string; model: string };
      providerId = invocation.providerId;
      const apiKey = bearerKey(request.headers.authorization);
      if (!apiKey) throw new ApiError("AI_KEY_MISSING");
      const response = await api01.test(body, apiKey, abort.controller.signal) as JsonRecord;
      status = 200;
      return reply.code(200).headers(contractHeaders(id)).send({ ...response, requestId: id });
    } catch (error) {
      const mapped = abort.reason() === "deadline" ? new ApiError("TIMEOUT") : error instanceof ApiError ? error : new ApiError("INTERNAL_ERROR");
      errorCode = mapped.code; status = mapped.definition.httpStatus;
      return sendError(validator, id, reply, mapped);
    } finally {
      abort.cleanup();
      safeAudit(audit, { requestId: id, capability: "API-01", status, durationMs: Date.now() - startedAt, ...(errorCode ? { errorCode } : {}), ...(providerId ? { providerId } : {}), promptVersion: "2.0.0-prompt.1" });
    }
  });

  app.post("/api/v2/ai/resume-fields:assist", async (request, reply) => {
    const id = requestId(request.headers["x-request-id"]);
    const startedAt = Date.now();
    const accept = request.headers.accept ?? "application/json";
    let streamEventCount = 0;
    let providerId: string | undefined;
    let model: string | undefined;
    let promptVersion: string | undefined;
    let status = 500;
    let errorCode: string | undefined;
    const abort = abortContext(request, reply, options.timeoutMs ?? runtime.aiTimeoutMs, activeControllers);
    try {
      jsonMediaType(request);
      const body = api02.validateRequest(request.body);
      const invocation = body.provider as { providerId: string; model: string };
      providerId = invocation.providerId; model = invocation.model;
      const prompt = api02.resolvePrompt(body); promptVersion = prompt.version;
      const apiKey = bearerKey(request.headers.authorization);
      if (!apiKey) throw new ApiError("AI_KEY_MISSING");
      if (accept.includes("text/event-stream")) {
        reply.hijack();
        reply.raw.writeHead(200, { ...contractHeaders(id), ...corsHeaders(request), "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache", connection: "keep-alive" });
        writeSse(reply, api02.event(id, streamEventCount++, "started"));
        writeSse(reply, api02.event(id, streamEventCount++, "progress", { progress: { stage: "prepare", completed: 0, total: 1 } }));
        const output = await api02.assist(body, apiKey, abort.controller.signal, prompt);
        const candidates = (output.result as { candidates?: unknown[] }).candidates;
        if (Array.isArray(candidates) && candidates.length > 0) writeSse(reply, api02.event(id, streamEventCount++, "partial", { data: { candidates } }));
        writeSse(reply, api02.event(id, streamEventCount++, "completed", { data: output.result, provider: providerId, model, promptVersion, ...(typeof (output.body as { usage?: unknown }).usage === "object" ? { usage: (output.body as { usage: unknown }).usage } : {}) }));
        reply.raw.end(); status = 200; return;
      }
      const output = await api02.assist(body, apiKey, abort.controller.signal, prompt);
      status = 200;
      return reply.code(200).headers(contractHeaders(id)).send({ ...(output.body as object), requestId: id });
    } catch (error) {
      if (abort.reason() === "client" && accept.includes("text/event-stream") && reply.sent) return;
      const mapped = abort.reason() === "deadline" ? new ApiError("TIMEOUT") : error instanceof ApiError ? error : new ApiError("INTERNAL_ERROR");
      errorCode = mapped.code; status = mapped.definition.httpStatus;
      const response = errorResponse(validator, id, mapped);
      if (accept.includes("text/event-stream") && reply.sent) { writeSse(reply, api02.event(id, streamEventCount++, "failed", { error: (response.body as { error: unknown }).error })); reply.raw.end(); return; }
      return reply.code(response.statusCode).headers(contractHeaders(id)).send(response.body);
    } finally {
      abort.cleanup();
      safeAudit(audit, { requestId: id, capability: "API-02", status, durationMs: Date.now() - startedAt, ...(errorCode ? { errorCode } : {}), ...(providerId ? { providerId } : {}), ...(promptVersion ? { promptVersion } : {}), ...(streamEventCount ? { streamEventCount } : {}) });
    }
  });

  app.post("/api/v2/files/resumes:parse", async (request, reply) => {
    const id = requestId(request.headers["x-request-id"]);
    const startedAt = Date.now();
    const abort = abortContext(request, reply, options.nonAiTimeoutMs ?? runtime.nonAiTimeoutMs, activeControllers);
    let status = 500;
    let errorCode: string | undefined;
    let requestBytes = 0;
    try {
      if (!request.isMultipart()) throw new ApiError("VALIDATION_UNSUPPORTED_MEDIA_TYPE");
      let file: { fileName: string; mediaType: string; bytes: Buffer } | undefined;
      let parseOptions: JsonRecord | undefined;
      for await (const part of request.parts()) {
        if (part.type === "file") {
          if (file) throw new ApiError("VALIDATION_SCHEMA", [{ path: "/file", reason: "maxItems", stage: "ingress" }]);
          const bytes = await readLimited(part.file, MAX_FILE_BYTES, abort.controller.signal);
          if (part.file.truncated) throw new ApiError("VALIDATION_PAYLOAD_TOO_LARGE");
          requestBytes = bytes.length;
          file = { fileName: part.filename, mediaType: part.mimetype, bytes };
        } else if (part.fieldname === "options") {
          if (parseOptions) throw new ApiError("VALIDATION_SCHEMA", [{ path: "/options", reason: "duplicate", stage: "ingress" }]);
          try { parseOptions = typeof part.value === "string" ? JSON.parse(part.value) as JsonRecord : part.value as JsonRecord; }
          catch { throw new ApiError("VALIDATION_SCHEMA", [{ path: "/options", reason: "parse", stage: "ingress" }]); }
        } else {
          throw new ApiError("VALIDATION_SCHEMA", [{ path: `/${part.fieldname}`, reason: "additionalProperties", stage: "ingress" }]);
        }
      }
      if (!file) throw new ApiError("VALIDATION_REQUIRED", [{ path: "/file", reason: "required", stage: "ingress" }]);
      if (parseOptions) {
        try { validator.assert("FileParseOptions", parseOptions); }
        catch (error) { if (error instanceof ContractValidationError) throw new ApiError("VALIDATION_SCHEMA", ingressDetails(error)); throw error; }
      }
      const data = await fileParser.parse({ ...file, ...(parseOptions ? { options: parseOptions } : {}), signal: abort.controller.signal });
      const body = { requestId: id, data, warnings: (data as { warnings?: unknown[] }).warnings ?? [] };
      validator.assert("API03SuccessResponse", body);
      status = 200;
      return reply.code(200).headers(contractHeaders(id)).send(body);
    } catch (error) {
      const mapped = abort.reason() === "deadline" ? new ApiError("TIMEOUT") : error instanceof ApiError ? error : error instanceof ContractValidationError ? new ApiError("PARSE_FILE_CORRUPT") : new ApiError("INTERNAL_ERROR");
      errorCode = mapped.code; status = mapped.definition.httpStatus;
      return sendError(validator, id, reply, mapped);
    } finally {
      abort.cleanup();
      safeAudit(audit, { requestId: id, capability: "API-03", status, durationMs: Date.now() - startedAt, ...(errorCode ? { errorCode } : {}), ...(requestBytes ? { requestBytes, tempBytesReleased: 0 } : {}) });
    }
  });

  const registerM2Ai = (capability: "API-04" | "API-06", path: string, progressStage: "map" | "extract") => {
    app.post(path, async (request, reply) => {
      const id = requestId(request.headers["x-request-id"]);
      const startedAt = Date.now();
      const accept = request.headers.accept ?? "application/json";
      const abort = abortContext(request, reply, options.timeoutMs ?? runtime.aiTimeoutMs, activeControllers);
      let status = 500;
      let errorCode: string | undefined;
      let providerId: string | undefined;
      let model: string | undefined;
      let promptVersion: string | undefined;
      let streamEventCount = 0;
      try {
        jsonMediaType(request);
        const body = aiM2.validateRequest(capability, request.body);
        const invocation = body.provider as { providerId: string; model: string };
        providerId = invocation.providerId; model = invocation.model;
        const prompt = aiM2.resolvePrompt(capability, body); promptVersion = prompt.version;
        const apiKey = bearerKey(request.headers.authorization);
        if (!apiKey) throw new ApiError("AI_KEY_MISSING");
        if (accept.includes("text/event-stream")) {
          reply.hijack();
          reply.raw.writeHead(200, { ...contractHeaders(id), ...corsHeaders(request), "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache", connection: "keep-alive" });
          writeSse(reply, aiM2.event(capability, id, streamEventCount++, "started"));
          writeSse(reply, aiM2.event(capability, id, streamEventCount++, "progress", { progress: { stage: progressStage, completed: 0, total: 1 } }));
          const output = await aiM2.run(capability, body, apiKey, abort.controller.signal, prompt);
          writeSse(reply, aiM2.event(capability, id, streamEventCount++, "partial", { data: output.partial }));
          writeSse(reply, aiM2.event(capability, id, streamEventCount++, "completed", { data: output.result, provider: providerId, model, promptVersion, ...usageField(output) }));
          reply.raw.end(); status = 200; return;
        }
        const output = await aiM2.run(capability, body, apiKey, abort.controller.signal, prompt);
        status = 200;
        return reply.code(200).headers(contractHeaders(id)).send({ ...(output.body as object), requestId: id });
      } catch (error) {
        if (abort.reason() === "client" && accept.includes("text/event-stream") && reply.sent) return;
        const mapped = abort.reason() === "deadline" ? new ApiError("TIMEOUT") : error instanceof ApiError ? error : new ApiError("INTERNAL_ERROR");
        errorCode = mapped.code; status = mapped.definition.httpStatus;
        const response = errorResponse(validator, id, mapped);
        if (accept.includes("text/event-stream") && reply.sent) { writeSse(reply, aiM2.event(capability, id, streamEventCount++, "failed", { error: (response.body as { error: unknown }).error })); reply.raw.end(); return; }
        return reply.code(response.statusCode).headers(contractHeaders(id)).send(response.body);
      } finally {
        abort.cleanup();
        safeAudit(audit, { requestId: id, capability, status, durationMs: Date.now() - startedAt, ...(errorCode ? { errorCode } : {}), ...(providerId ? { providerId } : {}), ...(promptVersion ? { promptVersion } : {}), ...(streamEventCount ? { streamEventCount } : {}) });
      }
    });
  };
  registerM2Ai("API-04", "/api/v2/ai/resumes:structure", "map");
  registerM2Ai("API-06", "/api/v2/ai/jds:analyze", "extract");

  const registerM3Ai = (capability: "API-07" | "API-08", path: string, progressStage: "analyze") => {
    app.post(path, async (request, reply) => {
      const id = requestId(request.headers["x-request-id"]);
      const startedAt = Date.now();
      const accept = request.headers.accept ?? "application/json";
      const abort = abortContext(request, reply, options.timeoutMs ?? runtime.aiTimeoutMs, activeControllers);
      let status = 500;
      let errorCode: string | undefined;
      let providerId: string | undefined;
      let model: string | undefined;
      let promptVersion: string | undefined;
      let streamEventCount = 0;
      try {
        jsonMediaType(request);
        const body = aiM3.validateRequest(capability, request.body);
        const invocation = body.provider as { providerId: string; model: string };
        providerId = invocation.providerId; model = invocation.model;
        const prompt = aiM3.resolvePrompt(capability, body); promptVersion = prompt.version;
        const apiKey = bearerKey(request.headers.authorization);
        if (!apiKey) throw new ApiError("AI_KEY_MISSING");
        if (accept.includes("text/event-stream")) {
          reply.hijack();
          reply.raw.writeHead(200, { ...contractHeaders(id), ...corsHeaders(request), "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache", connection: "keep-alive" });
          writeSse(reply, aiM3.event(capability, id, streamEventCount++, "started"));
          writeSse(reply, aiM3.event(capability, id, streamEventCount++, "progress", { progress: { stage: progressStage, completed: 0, total: 1 } }));
          const output = await aiM3.run(capability, body, apiKey, abort.controller.signal, prompt);
          const hasPartial = capability === "API-07"
            ? Array.isArray((output.partial as { capabilities?: unknown[] }).capabilities) && (output.partial as { capabilities: unknown[] }).capabilities.length > 0
            : Array.isArray((output.partial as { proposals?: unknown[] }).proposals) && (output.partial as { proposals: unknown[] }).proposals.length > 0;
          if (hasPartial) writeSse(reply, aiM3.event(capability, id, streamEventCount++, "partial", { data: output.partial }));
          writeSse(reply, aiM3.event(capability, id, streamEventCount++, "completed", { data: output.result, provider: providerId, model, promptVersion, ...m3UsageField(output) }));
          reply.raw.end(); status = 200; return;
        }
        const output = await aiM3.run(capability, body, apiKey, abort.controller.signal, prompt);
        status = 200;
        return reply.code(200).headers(contractHeaders(id)).send({ ...output.body, requestId: id });
      } catch (error) {
        if (abort.reason() === "client" && accept.includes("text/event-stream") && reply.sent) return;
        const mapped = abort.reason() === "deadline" ? new ApiError("TIMEOUT") : error instanceof ApiError ? error : new ApiError("INTERNAL_ERROR");
        errorCode = mapped.code; status = mapped.definition.httpStatus;
        const response = errorResponse(validator, id, mapped);
        if (accept.includes("text/event-stream") && reply.sent) { writeSse(reply, aiM3.event(capability, id, streamEventCount++, "failed", { error: (response.body as { error: unknown }).error })); reply.raw.end(); return; }
        return reply.code(response.statusCode).headers(contractHeaders(id)).send(response.body);
      } finally {
        abort.cleanup();
        safeAudit(audit, { requestId: id, capability, status, durationMs: Date.now() - startedAt, ...(errorCode ? { errorCode } : {}), ...(providerId ? { providerId } : {}), ...(promptVersion ? { promptVersion } : {}), ...(streamEventCount ? { streamEventCount } : {}) });
      }
    });
  };
  registerM3Ai("API-07", "/api/v2/ai/matches:report", "analyze");
  // Fastify reserves ':' for route parameters; '::' registers the literal contract colon.
  registerM3Ai("API-08", "/api/v2/ai/resumes::rewrite", "analyze");

  const registerM4Ai = (capability: "API-09" | "API-10" | "API-11" | "API-12", path: string, progressStage: "plan" | "select-evidence" | "context" | "aggregate") => {
    app.post(path, async (request, reply) => {
      const id = requestId(request.headers["x-request-id"]); const startedAt = Date.now(); const accept = request.headers.accept ?? "application/json";
      const abort = abortContext(request, reply, options.timeoutMs ?? runtime.aiTimeoutMs, activeControllers); let status = 500; let errorCode: string | undefined; let providerId: string | undefined; let model: string | undefined; let promptVersion: string | undefined; let streamEventCount = 0;
      try {
        jsonMediaType(request); const body = aiM4.validateRequest(capability, request.body); const invocation = body.provider as { providerId: string; model: string };
        providerId = invocation.providerId; model = invocation.model; const prompt = aiM4.resolvePrompt(capability, body); promptVersion = prompt.version;
        const apiKey = bearerKey(request.headers.authorization); if (!apiKey) throw new ApiError("AI_KEY_MISSING");
        if (accept.includes("text/event-stream")) {
          reply.hijack(); reply.raw.writeHead(200, { ...contractHeaders(id), ...corsHeaders(request), "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache", connection: "keep-alive" });
          writeSse(reply, aiM4.event(capability, id, streamEventCount++, "started")); writeSse(reply, aiM4.event(capability, id, streamEventCount++, "progress", { progress: { stage: progressStage, completed: 0, total: 1 } }));
          const output = await aiM4.run(capability, body, apiKey, abort.controller.signal, prompt);
          if (Object.keys(output.partial).length > 0) writeSse(reply, aiM4.event(capability, id, streamEventCount++, "partial", { data: output.partial }));
          writeSse(reply, aiM4.event(capability, id, streamEventCount++, "completed", { data: output.result, provider: providerId, model, promptVersion, ...m4UsageField(output) })); reply.raw.end(); status = 200; return;
        }
        const output = await aiM4.run(capability, body, apiKey, abort.controller.signal, prompt); status = 200; return reply.code(200).headers(contractHeaders(id)).send({ ...output.body, requestId: id });
      } catch (error) {
        if (abort.reason() === "client" && accept.includes("text/event-stream") && reply.sent) return;
        const mapped = abort.reason() === "deadline" ? new ApiError("TIMEOUT") : error instanceof ApiError ? error : new ApiError("INTERNAL_ERROR"); errorCode = mapped.code; status = mapped.definition.httpStatus;
        const response = errorResponse(validator, id, mapped); if (accept.includes("text/event-stream") && reply.sent) { writeSse(reply, aiM4.event(capability, id, streamEventCount++, "failed", { error: (response.body as { error: unknown }).error })); reply.raw.end(); return; }
        return reply.code(response.statusCode).headers(contractHeaders(id)).send(response.body);
      } finally { abort.cleanup(); safeAudit(audit, { requestId: id, capability, status, durationMs: Date.now() - startedAt, ...(errorCode ? { errorCode } : {}), ...(providerId ? { providerId } : {}), ...(promptVersion ? { promptVersion } : {}), ...(streamEventCount ? { streamEventCount } : {}) }); }
    });
  };
  registerM4Ai("API-09", "/api/v2/ai/interview/questions::generate", "plan");
  registerM4Ai("API-10", "/api/v2/ai/interview/self-intros::generate", "select-evidence");
  registerM4Ai("API-11", "/api/v2/ai/interview/turns::next", "context");
  registerM4Ai("API-12", "/api/v2/ai/interview/reports::generate", "aggregate");

  app.post("/api/v2/web/jds:fetch", async (request, reply) => {
    const id = requestId(request.headers["x-request-id"]);
    const startedAt = Date.now();
    const abort = abortContext(request, reply, options.nonAiTimeoutMs ?? runtime.nonAiTimeoutMs, activeControllers);
    let status = 500;
    let errorCode: string | undefined;
    try {
      jsonMediaType(request);
      try { validator.assert("JdFetchRequest", request.body); }
      catch (error) { if (error instanceof ContractValidationError) throw new ApiError("VALIDATION_SCHEMA", ingressDetails(error)); throw error; }
      const url = String((request.body as { url: string }).url);
      const data = await webFetcher.fetch(url, abort.controller.signal);
      const body = { requestId: id, data, warnings: (data as { warnings?: unknown[] }).warnings ?? [] };
      validator.assert("API05SuccessResponse", body);
      status = 200;
      return reply.code(200).headers(contractHeaders(id)).send(body);
    } catch (error) {
      const mapped = abort.reason() === "deadline" ? new ApiError("TIMEOUT") : error instanceof ApiError ? error : new ApiError("INTERNAL_ERROR");
      errorCode = mapped.code; status = mapped.definition.httpStatus;
      return sendError(validator, id, reply, mapped);
    } finally {
      abort.cleanup();
      safeAudit(audit, { requestId: id, capability: "API-05", status, durationMs: Date.now() - startedAt, ...(errorCode ? { errorCode } : {}) });
    }
  });

  return Object.assign(app, {
    beginShutdown: () => { stopping = true; },
    abortInFlight: () => { for (const controller of activeControllers) controller.abort(); },
  });
}

/** Production factory: M3 safety guards cannot be disabled through public configuration. */
export function buildApp(options: AppOptions = {}): JdlensApp { return buildAppInternal(options); }

function usageField(output: AiM2Output): JsonRecord {
  const usage = (output.body as { usage?: unknown }).usage;
  return typeof usage === "object" && usage !== null ? { usage } : {};
}

function m3UsageField(output: AiM3Output): JsonRecord {
  const usage = output.body.usage;
  return typeof usage === "object" && usage !== null ? { usage } : {};
}

function m4UsageField(output: AiM4Output): JsonRecord {
  const usage = output.body.usage;
  return typeof usage === "object" && usage !== null ? { usage } : {};
}
