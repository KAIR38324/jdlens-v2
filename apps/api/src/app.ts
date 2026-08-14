import Fastify, { type FastifyInstance } from "fastify";
import { randomUUID } from "node:crypto";
import { Api02Service } from "./api02.js";
import { ContractValidator } from "./contracts.js";
import { ApiError, contractHeaders, errorResponse } from "./errors.js";
import { noOpAuditSink, type AuditSink } from "./observability.js";
import { OpenAiCompatibleProvider, type Provider } from "./provider.js";

const requestIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type AppOptions = Readonly<{ provider?: Provider; auditSink?: AuditSink; timeoutMs?: number }>;

function requestId(header: string | string[] | undefined): string {
  const candidate = Array.isArray(header) ? header[0] : header;
  return candidate && requestIdPattern.test(candidate) ? candidate : randomUUID();
}

function bearerKey(header: string | undefined): string | undefined {
  const match = header?.match(/^Bearer\s+(.+)$/i);
  return match?.[1]?.trim() || undefined;
}

function writeSse(reply: { raw: { write(chunk: string): boolean } }, event: unknown): void {
  reply.raw.write(`id: ${(event as { eventId: string }).eventId}\nevent: ${(event as { type: string }).type}\ndata: ${JSON.stringify(event)}\n\n`);
}

export function buildApp(options: AppOptions = {}): FastifyInstance {
  const validator = new ContractValidator();
  const service = new Api02Service(validator, options.provider ?? new OpenAiCompatibleProvider());
  const audit = options.auditSink ?? noOpAuditSink;
  const app = Fastify({ logger: false, bodyLimit: 2 * 1024 * 1024 });

  app.setErrorHandler((error, request, reply) => {
    const id = requestId(request.headers["x-request-id"]);
    const code = error.code === "FST_ERR_CTP_BODY_TOO_LARGE"
      ? "VALIDATION_PAYLOAD_TOO_LARGE"
      : error.code === "FST_ERR_CTP_INVALID_MEDIA_TYPE"
        ? "VALIDATION_UNSUPPORTED_MEDIA_TYPE"
        : "INTERNAL_ERROR";
    const response = errorResponse(validator, id, new ApiError(code));
    void reply.code(response.statusCode).headers(contractHeaders(id)).send(response.body);
  });

  const health = (incomingRequestId: string | string[] | undefined) => {
    const id = requestId(incomingRequestId);
    const body = { status: "ok", contractVersion: "2.0.0", checkedAt: new Date().toISOString() };
    validator.assert("HealthStatus", body);
    return { ...body, headers: contractHeaders(id) };
  };
  app.get("/health/live", async (request, reply) => {
    const response = health(request.headers["x-request-id"]);
    return reply.headers(response.headers).send({ status: response.status, contractVersion: response.contractVersion, checkedAt: response.checkedAt });
  });
  app.get("/health/ready", async (request, reply) => {
    const response = health(request.headers["x-request-id"]);
    return reply.headers(response.headers).send({ status: response.status, contractVersion: response.contractVersion, checkedAt: response.checkedAt });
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
    let abortReason: "client" | "deadline" | undefined;
    const controller = new AbortController();
    const timeout = setTimeout(() => {
      abortReason = "deadline";
      controller.abort();
    }, options.timeoutMs ?? 120_000);
    const onAbort = () => {
      abortReason ??= "client";
      controller.abort();
    };
    const onResponseClose = () => {
      if (!reply.raw.writableEnded) {
        abortReason ??= "client";
        controller.abort();
      }
    };
    request.raw.once("aborted", onAbort);
    reply.raw.once("close", onResponseClose);

    try {
      if (!request.headers["content-type"]?.toLowerCase().startsWith("application/json")) {
        throw new ApiError("VALIDATION_UNSUPPORTED_MEDIA_TYPE");
      }
      const body = service.validateRequest(request.body);
      const provider = body.provider as { providerId: string; model: string };
      providerId = provider.providerId;
      model = provider.model;
      const prompt = service.resolvePrompt(body);
      promptVersion = prompt.version;
      const apiKey = bearerKey(request.headers.authorization);
      if (!apiKey) throw new ApiError("AI_KEY_MISSING");

      if (accept.includes("text/event-stream")) {
        reply.hijack();
        reply.raw.writeHead(200, { ...contractHeaders(id), "content-type": "text/event-stream; charset=utf-8", "cache-control": "no-cache", connection: "keep-alive" });
        writeSse(reply, service.event(id, streamEventCount++, "started"));
        writeSse(reply, service.event(id, streamEventCount++, "progress", { progress: { stage: "prepare", completed: 0, total: 1 } }));
        const output = await service.assist(body, apiKey, controller.signal, prompt);
        const candidates = (output.result as { candidates?: unknown[] }).candidates;
        if (Array.isArray(candidates) && candidates.length > 0) {
          writeSse(reply, service.event(id, streamEventCount++, "partial", { data: { candidates } }));
        }
        writeSse(reply, service.event(id, streamEventCount++, "completed", {
          data: output.result,
          provider: providerId,
          model,
          promptVersion,
          ...(typeof (output.body as { usage?: unknown }).usage === "object" ? { usage: (output.body as { usage: unknown }).usage } : {}),
        }));
        reply.raw.end();
        status = 200;
        return;
      }

      const output = await service.assist(body, apiKey, controller.signal, prompt);
      status = 200;
      return reply.code(200).headers(contractHeaders(id)).send({ ...(output.body as object), requestId: id });
    } catch (error) {
      if (abortReason === "client" && accept.includes("text/event-stream") && reply.sent) return;
      const apiError = abortReason === "deadline" ? new ApiError("TIMEOUT") : error instanceof ApiError ? error : new ApiError("INTERNAL_ERROR");
      errorCode = apiError.code;
      const response = errorResponse(validator, id, apiError);
      status = response.statusCode;
      if (accept.includes("text/event-stream") && reply.sent) {
        writeSse(reply, service.event(id, streamEventCount++, "failed", { error: (response.body as { error: unknown }).error }));
        reply.raw.end();
        return;
      }
      return reply.code(response.statusCode).headers(contractHeaders(id)).send(response.body);
    } finally {
      clearTimeout(timeout);
      request.raw.off("aborted", onAbort);
      reply.raw.off("close", onResponseClose);
      audit.write({ requestId: id, capability: "API-02", status, durationMs: Date.now() - startedAt, ...(errorCode ? { errorCode } : {}), ...(providerId ? { providerId } : {}), ...(model ? { model: model.slice(0, 200) } : {}), ...(promptVersion ? { promptVersion } : {}), ...(streamEventCount ? { streamEventCount } : {}) });
    }
  });

  return app;
}
