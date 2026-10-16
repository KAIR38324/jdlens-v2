/**
 * Typed HTTP client for frozen legacy 2.0 operations and current 2.1 API-13.
 *
 *  - Request and response bodies are validated at runtime with Ajv against
 *    the frozen schemas (the generated TS types alone cannot express the
 *    contract's conditional constraints).
 *  - The AI key is injected as `Authorization: Bearer` ONLY on routes that
 *    require provider authentication (API-01 and the streaming AI operations
 *    API-02/04/06..12 and JSON API-13), resolved per call via `getAuthToken()`; it is never
 *    stored by this package. Non-AI routes (API-03 file parse, API-05 JD URL
 *    fetch, /health/*) never resolve the token at all, so the raw key cannot
 *    leak to endpoints that have no use for it (minimal disclosure).
 *  - Every request carries a generated `X-Request-Id` (UUID v4); every
 *    legacy response must carry 2.0.0, while API-13 requires exactly 2.1.0.
 *  - Non-2xx responses are parsed as ErrorEnvelope and thrown as
 *    {@link ContractError}.
 */
import type { paths } from "./generated/openapi.js";
import type { API13SuccessResponse, ResumeAssemblyRequestIdentity, ResumeComposeRequest, ResumeComposeResult } from "./generated/current/schemas/index.js";
import versionRegistry from "./generated/version-registry.json" with { type: "json" };
import type {
  API02PartialData,
  API02StreamEvent,
  API04PartialData,
  API04StreamEvent,
  API06PartialData,
  API06StreamEvent,
  API07PartialData,
  API07StreamEvent,
  API08PartialData,
  API08StreamEvent,
  API09PartialData,
  API09StreamEvent,
  API10PartialData,
  API10StreamEvent,
  API11PartialData,
  API11StreamEvent,
  API12PartialData,
  API12StreamEvent,
  FileParseOptions,
  InterviewNextTurnResult,
  InterviewReportResult,
  JdAnalysisResult,
  MatchReport,
  QuestionGenerateResult,
  ResumeFieldAssistResult,
  ResumeRewriteResult,
  ResumeStructureResult,
  SelfIntroGenerateResult,
} from "./generated/schemas/index.js";
import { ContractError, ContractValidationError } from "./errors.js";
import { consumeEventStream, type StreamCallbacks } from "./sse.js";
import { assertCurrentValid, assertValid, validateCurrentSchema, validateSchema } from "./validator.js";

export const CONTRACT_VERSION = "2.0.0" as const;

// ---------------------------------------------------------------------------
// Type helpers over the generated OpenAPI paths
// ---------------------------------------------------------------------------

type JsonRequest<P extends keyof paths> = paths[P] extends {
  post: { requestBody: { content: { "application/json": infer B } } };
}
  ? B
  : never;

type JsonSuccess<P extends keyof paths, M extends "post" | "get" = "post"> = paths[P] extends {
  [K in M]: { responses: { 200: { content: { "application/json": infer R } } } };
}
  ? R
  : never;

export type TestConnectionRequest = JsonRequest<"/api/v2/ai/connections:test">;
export type TestConnectionResponse = JsonSuccess<"/api/v2/ai/connections:test">;
export type AssistResumeFieldsRequest = JsonRequest<"/api/v2/ai/resume-fields:assist">;
export type ParseResumeFileResponse = JsonSuccess<"/api/v2/files/resumes:parse">;
export type StructureResumeRequest = JsonRequest<"/api/v2/ai/resumes:structure">;
export type FetchJdRequest = JsonRequest<"/api/v2/web/jds:fetch">;
export type FetchJdResponse = JsonSuccess<"/api/v2/web/jds:fetch">;
export type AnalyzeJdRequest = JsonRequest<"/api/v2/ai/jds:analyze">;
export type ReportMatchRequest = JsonRequest<"/api/v2/ai/matches:report">;
export type RewriteResumeRequest = JsonRequest<"/api/v2/ai/resumes:rewrite">;
export type GenerateQuestionsRequest = JsonRequest<"/api/v2/ai/interview/questions:generate">;
export type GenerateSelfIntroRequest = JsonRequest<"/api/v2/ai/interview/self-intros:generate">;
export type NextInterviewTurnRequest = JsonRequest<"/api/v2/ai/interview/turns:next">;
export type GenerateInterviewReportRequest = JsonRequest<"/api/v2/ai/interview/reports:generate">;
export type HealthLiveResponse = JsonSuccess<"/health/live", "get">;
export type HealthReadyResponse = JsonSuccess<"/health/ready", "get">;

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface ContractClientOptions {
  /** e.g. "http://127.0.0.1:4010" — trailing slash is stripped. */
  baseUrl: string;
  /** Called per AI request; return the AI key to inject as Bearer, or undefined to omit. */
  getAuthToken?: () => string | undefined | Promise<string | undefined>;
  /**
   * Extra headers merged into every request (after Authorization). Intended
   * for development/mock transport concerns such as the mock server's
   * X-Mock-Scenario selector; production clients should omit this.
   * API-13 fixes its request identity, JSON headers and selected key after this merge.
   */
  extraHeaders?: () => Record<string, string>;
  /** Injectable fetch implementation (used by tests / non-standard runtimes). */
  fetchImpl?: FetchLike;
}

export interface RequestOptions {
  signal?: AbortSignal;
}

export type ComposeResumeRequest = ResumeComposeRequest;
export type ComposeResumeResponse<M extends ResumeComposeRequest["mode"] = ResumeComposeRequest["mode"]> =
  Omit<API13SuccessResponse, "data"> & { data: Extract<ResumeComposeResult, { mode: M }> };
export interface ComposeResumeOptions extends RequestOptions {
  /** Allocated before sending, so a local assembly task can bind to this exact HTTP identity. */
  requestId?: ResumeAssemblyRequestIdentity["requestId"];
}

export interface StreamRequestOptions<TEvent, TPartial, TResult> extends RequestOptions {
  callbacks?: StreamCallbacks<TEvent, TPartial, TResult>;
}

/** API-03 multipart input: the resume file plus optional parse options. */
export interface ParseResumeFileInput {
  file: Blob;
  fileName?: string;
  options?: FileParseOptions;
}

/**
 * Static description of a streaming operation. The event/partial/result
 * types are bound at the call site of {@link createContractClient}'s
 * streamMethod factory, not on this record — the wire shape is enforced
 * at runtime through the schema titles below.
 */
interface StreamOperation {
  path: string;
  requestSchemaTitle: string;
  eventSchemaTitle: string;
  resultSchemaTitle: string;
}

export interface ContractClient {
  // API-13 is complete JSON only; it never enters the SSE adapter.
  composeResume<M extends ResumeComposeRequest["mode"]>(body: Extract<ResumeComposeRequest, { mode: M }>, options?: ComposeResumeOptions): Promise<ComposeResumeResponse<M>>;
  // API-01 (non-streaming)
  testConnection(body: TestConnectionRequest, options?: RequestOptions): Promise<TestConnectionResponse>;
  // API-02..API-12 streaming operations
  assistResumeFields(
    body: AssistResumeFieldsRequest,
    options?: StreamRequestOptions<API02StreamEvent, API02PartialData, ResumeFieldAssistResult>,
  ): Promise<ResumeFieldAssistResult>;
  structureResume(
    body: StructureResumeRequest,
    options?: StreamRequestOptions<API04StreamEvent, API04PartialData, ResumeStructureResult>,
  ): Promise<ResumeStructureResult>;
  analyzeJd(
    body: AnalyzeJdRequest,
    options?: StreamRequestOptions<API06StreamEvent, API06PartialData, JdAnalysisResult>,
  ): Promise<JdAnalysisResult>;
  reportMatch(
    body: ReportMatchRequest,
    options?: StreamRequestOptions<API07StreamEvent, API07PartialData, MatchReport>,
  ): Promise<MatchReport>;
  rewriteResume(
    body: RewriteResumeRequest,
    options?: StreamRequestOptions<API08StreamEvent, API08PartialData, ResumeRewriteResult>,
  ): Promise<ResumeRewriteResult>;
  generateQuestions(
    body: GenerateQuestionsRequest,
    options?: StreamRequestOptions<API09StreamEvent, API09PartialData, QuestionGenerateResult>,
  ): Promise<QuestionGenerateResult>;
  generateSelfIntro(
    body: GenerateSelfIntroRequest,
    options?: StreamRequestOptions<API10StreamEvent, API10PartialData, SelfIntroGenerateResult>,
  ): Promise<SelfIntroGenerateResult>;
  nextInterviewTurn(
    body: NextInterviewTurnRequest,
    options?: StreamRequestOptions<API11StreamEvent, API11PartialData, InterviewNextTurnResult>,
  ): Promise<InterviewNextTurnResult>;
  generateInterviewReport(
    body: GenerateInterviewReportRequest,
    options?: StreamRequestOptions<API12StreamEvent, API12PartialData, InterviewReportResult>,
  ): Promise<InterviewReportResult>;
  // API-03 multipart (non-streaming)
  parseResumeFile(input: ParseResumeFileInput, options?: RequestOptions): Promise<ParseResumeFileResponse>;
  // API-05 (non-streaming)
  fetchJd(body: FetchJdRequest, options?: RequestOptions): Promise<FetchJdResponse>;
  // Health probes
  healthLive(options?: RequestOptions): Promise<HealthLiveResponse>;
  healthReady(options?: RequestOptions): Promise<HealthReadyResponse>;
}

// ---------------------------------------------------------------------------
// Implementation
// ---------------------------------------------------------------------------

const STREAM_OPERATIONS = {
  assistResumeFields: {
    path: "/api/v2/ai/resume-fields:assist",
    requestSchemaTitle: "ResumeFieldAssistRequest",
    eventSchemaTitle: "API02StreamEvent",
    resultSchemaTitle: "ResumeFieldAssistResult",
  },
  structureResume: {
    path: "/api/v2/ai/resumes:structure",
    requestSchemaTitle: "ResumeStructureRequest",
    eventSchemaTitle: "API04StreamEvent",
    resultSchemaTitle: "ResumeStructureResult",
  },
  analyzeJd: {
    path: "/api/v2/ai/jds:analyze",
    requestSchemaTitle: "JdAnalyzeRequest",
    eventSchemaTitle: "API06StreamEvent",
    resultSchemaTitle: "JdAnalysisResult",
  },
  reportMatch: {
    path: "/api/v2/ai/matches:report",
    requestSchemaTitle: "MatchReportRequest",
    eventSchemaTitle: "API07StreamEvent",
    resultSchemaTitle: "MatchReport",
  },
  rewriteResume: {
    path: "/api/v2/ai/resumes:rewrite",
    requestSchemaTitle: "ResumeRewriteRequest",
    eventSchemaTitle: "API08StreamEvent",
    resultSchemaTitle: "ResumeRewriteResult",
  },
  generateQuestions: {
    path: "/api/v2/ai/interview/questions:generate",
    requestSchemaTitle: "QuestionGenerateRequest",
    eventSchemaTitle: "API09StreamEvent",
    resultSchemaTitle: "QuestionGenerateResult",
  },
  generateSelfIntro: {
    path: "/api/v2/ai/interview/self-intros:generate",
    requestSchemaTitle: "SelfIntroGenerateRequest",
    eventSchemaTitle: "API10StreamEvent",
    resultSchemaTitle: "SelfIntroGenerateResult",
  },
  nextInterviewTurn: {
    path: "/api/v2/ai/interview/turns:next",
    requestSchemaTitle: "InterviewNextTurnRequest",
    eventSchemaTitle: "API11StreamEvent",
    resultSchemaTitle: "InterviewNextTurnResult",
  },
  generateInterviewReport: {
    path: "/api/v2/ai/interview/reports:generate",
    requestSchemaTitle: "InterviewReportRequest",
    eventSchemaTitle: "API12StreamEvent",
    resultSchemaTitle: "InterviewReportResult",
  },
} as const;

function randomRequestId(): string {
  return globalThis.crypto.randomUUID();
}

export function createContractClient(options: ContractClientOptions): ContractClient {
  const baseUrl = options.baseUrl.replace(/\/+$/, "");
  const fetchImpl: FetchLike =
    options.fetchImpl ?? ((input, init) => globalThis.fetch(input, init));

  /**
   * Builds request headers. `auth: true` is reserved for routes that require
   * provider authentication; only then is `getAuthToken` resolved, so non-AI
   * routes (API-03, API-05, /health/*) never touch the key channel at all.
   */
  async function buildHeaders(
    auth: boolean,
    extra?: Record<string, string>,
  ): Promise<Record<string, string>> {
    const headers: Record<string, string> = {
      "X-Request-Id": randomRequestId(),
      ...extra,
    };
    if (auth) {
      const token = await options.getAuthToken?.();
      if (token) headers["Authorization"] = `Bearer ${token}`;
    }
    Object.assign(headers, options.extraHeaders?.() ?? {});
    return headers;
  }

  function checkContractVersion(response: Response): void {
    const version = response.headers.get("x-contract-version");
    if (version !== CONTRACT_VERSION) {
      throw new ContractError({
        code: "CONTRACT_VERSION_MISMATCH",
        message: `expected X-Contract-Version ${CONTRACT_VERSION}, got ${version ?? "(missing)"}`,
        retryable: false,
        httpStatus: response.status,
      });
    }
  }

  async function readErrorEnvelope(response: Response, current = false): Promise<never> {
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      throw new ContractError({
        code: "HTTP_ERROR",
        message: `HTTP ${response.status} with non-JSON body`,
        retryable: response.status >= 500,
        httpStatus: response.status,
      });
    }
    const check = current ? validateCurrentSchema("ErrorEnvelope", body) : validateSchema("ErrorEnvelope", body);
    if (!check.valid) {
      throw new ContractError({
        code: "INVALID_ERROR_ENVELOPE",
        message: `HTTP ${response.status} body is not a valid ErrorEnvelope`,
        retryable: false,
        details: check.errors,
        httpStatus: response.status,
      });
    }
    const envelope = body as {
      requestId: string;
      error: { code: string; message: string; retryable: boolean; details?: unknown[] };
    };
    throw new ContractError({
      code: envelope.error.code,
      message: envelope.error.message,
      retryable: envelope.error.retryable,
      details: envelope.error.details ?? [],
      requestId: envelope.requestId,
      httpStatus: response.status,
    });
  }

  async function jsonRequest<Req, Res>(init: {
    method: "POST" | "GET";
    path: string;
    body?: Req;
    requestSchemaTitle?: string;
    responseSchemaTitle: string;
    /** true only for routes that require provider authentication. */
    auth: boolean;
    signal?: AbortSignal;
  }): Promise<Res> {
    if (init.body !== undefined && init.requestSchemaTitle) {
      assertValid(init.requestSchemaTitle, init.body);
    }
    const response = await fetchImpl(`${baseUrl}${init.path}`, {
      method: init.method,
      headers: await buildHeaders(
        init.auth,
        init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
      ),
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: init.signal ?? null,
    });
    checkContractVersion(response);
    if (!response.ok) await readErrorEnvelope(response);
    const payload: unknown = await response.json();
    assertValid(init.responseSchemaTitle, payload);
    return payload as Res;
  }

  async function streamRequest<Req, TEvent, TPartial, TResult>(
    op: StreamOperation,
    body: Req,
    requestOptions?: StreamRequestOptions<TEvent, TPartial, TResult>,
  ): Promise<TResult> {
    assertValid(op.requestSchemaTitle, body);
    const headers = await buildHeaders(true, { "Content-Type": "application/json", Accept: "text/event-stream" });
    // Mock headers cannot rebind this operation to another request, even by
    // using a different header casing. Keep the exact sent identity locally.
    for (const name of Object.keys(headers)) if (name.toLowerCase() === "x-request-id") delete headers[name];
    const requestId = randomRequestId();
    headers["X-Request-Id"] = requestId;
    const response = await fetchImpl(`${baseUrl}${op.path}`, {
      method: "POST",
      // Every streaming operation is an AI route that requires the BYO key.
      headers,
      body: JSON.stringify(body),
      signal: requestOptions?.signal ?? null,
    });
    checkContractVersion(response);
    if (!response.ok) await readErrorEnvelope(response);
    return consumeEventStream<TEvent, TPartial, TResult>({
      response,
      eventSchemaTitle: op.eventSchemaTitle,
      resultSchemaTitle: op.resultSchemaTitle,
      expectedRequestId: requestId,
      expectedCapability: op.eventSchemaTitle.replace(/API(\d+)StreamEvent/u, "API-$1"),
      ...(requestOptions?.signal ? { signal: requestOptions.signal } : {}),
      ...(requestOptions?.callbacks ? { callbacks: requestOptions.callbacks } : {}),
    });
  }

  function streamMethod<Req, TEvent, TPartial, TResult>(
    op: StreamOperation,
  ) {
    return (
      body: Req,
      requestOptions?: StreamRequestOptions<TEvent, TPartial, TResult>,
    ): Promise<TResult> => streamRequest(op, body, requestOptions);
  }

  return {
    composeResume: async (body, requestOptions) => {
      const signal = requestOptions?.signal;
      signal?.throwIfAborted();
      // Freeze this transport input before any auth/network await.
      const request = structuredClone(body);
      assertCurrentValid("ResumeComposeRequest", request);
      const requestId = requestOptions?.requestId ?? randomRequestId();
      if (!/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(requestId)) {
        throw new ContractValidationError("ResumeAssemblyRequestIdentity", [{ path: "/requestId", keyword: "format", message: "requestId must be UUID v4", params: {} }]);
      }
      const headers = new Headers(options.extraHeaders?.() ?? {});
      // Headers is case insensitive: caller identity and JSON semantics cannot be
      // overridden through any casing of extraHeaders.
      headers.set("X-Request-Id", requestId);
      headers.set("Content-Type", "application/json");
      headers.set("Accept", "application/json");
      headers.delete("Authorization");
      const token = await options.getAuthToken?.();
      signal?.throwIfAborted();
      if (token) headers.set("Authorization", `Bearer ${token}`);
      const response = await fetchImpl(`${baseUrl}/api/v2/ai/resumes:compose`, { method: "POST", headers, body: JSON.stringify(request), signal: signal ?? null });
      signal?.throwIfAborted();
      const operation = versionRegistry.operationVersions["API-13"];
      const version = response.headers.get("x-contract-version");
      if (version !== operation.responseVersion || !operation.supportedResponseVersions.includes(version)) {
        throw new ContractError({ code: "CONTRACT_VERSION_MISMATCH", message: `API-13 requires X-Contract-Version ${operation.responseVersion}; upgrade the server for resume composition (got ${version ?? "missing"})`, retryable: false, httpStatus: response.status });
      }
      if (!response.ok) await readErrorEnvelope(response, true);
      if (response.headers.get("content-type")?.includes("text/event-stream")) throw new ContractValidationError("API13SuccessResponse", [{ path: "", keyword: "contentType", message: "API-13 requires complete JSON", params: {} }]);
      let payload: unknown;
      try { payload = await response.json(); }
      catch {
        signal?.throwIfAborted();
        throw new ContractValidationError("API13SuccessResponse", [{ path: "", keyword: "json", message: "response must be complete JSON", params: {} }]);
      }
      signal?.throwIfAborted();
      assertCurrentValid("API13SuccessResponse", payload);
      const result = payload as API13SuccessResponse;
      if (result.data.mode !== request.mode) throw new ContractValidationError("ResumeComposeResult", [{ path: "/mode", keyword: "const", message: "result mode differs from request mode", params: {} }]);
      if (result.requestId !== requestId) throw new ContractValidationError("API13SuccessResponse", [{ path: "/requestId", keyword: "const", message: "response requestId differs from sent requestId", params: {} }]);
      return result as ComposeResumeResponse<typeof body.mode>;
    },
    testConnection: (body, requestOptions) =>
      jsonRequest<TestConnectionRequest, TestConnectionResponse>({
        method: "POST",
        path: "/api/v2/ai/connections:test",
        body,
        requestSchemaTitle: "ConnectionTestRequest",
        responseSchemaTitle: "API01SuccessResponse",
        auth: true,
        ...(requestOptions?.signal ? { signal: requestOptions.signal } : {}),
      }),

    assistResumeFields: streamMethod<
      AssistResumeFieldsRequest,
      API02StreamEvent,
      API02PartialData,
      ResumeFieldAssistResult
    >(STREAM_OPERATIONS.assistResumeFields),
    structureResume: streamMethod<
      StructureResumeRequest,
      API04StreamEvent,
      API04PartialData,
      ResumeStructureResult
    >(STREAM_OPERATIONS.structureResume),
    analyzeJd: streamMethod<AnalyzeJdRequest, API06StreamEvent, API06PartialData, JdAnalysisResult>(
      STREAM_OPERATIONS.analyzeJd,
    ),
    reportMatch: streamMethod<ReportMatchRequest, API07StreamEvent, API07PartialData, MatchReport>(
      STREAM_OPERATIONS.reportMatch,
    ),
    rewriteResume: streamMethod<
      RewriteResumeRequest,
      API08StreamEvent,
      API08PartialData,
      ResumeRewriteResult
    >(STREAM_OPERATIONS.rewriteResume),
    generateQuestions: streamMethod<
      GenerateQuestionsRequest,
      API09StreamEvent,
      API09PartialData,
      QuestionGenerateResult
    >(STREAM_OPERATIONS.generateQuestions),
    generateSelfIntro: streamMethod<
      GenerateSelfIntroRequest,
      API10StreamEvent,
      API10PartialData,
      SelfIntroGenerateResult
    >(STREAM_OPERATIONS.generateSelfIntro),
    nextInterviewTurn: streamMethod<
      NextInterviewTurnRequest,
      API11StreamEvent,
      API11PartialData,
      InterviewNextTurnResult
    >(STREAM_OPERATIONS.nextInterviewTurn),
    generateInterviewReport: streamMethod<
      GenerateInterviewReportRequest,
      API12StreamEvent,
      API12PartialData,
      InterviewReportResult
    >(STREAM_OPERATIONS.generateInterviewReport),

    parseResumeFile: async (input, requestOptions) => {
      if (input.options !== undefined) {
        assertValid("FileParseOptions", input.options);
      }
      const form = new FormData();
      form.append("file", input.file, input.fileName ?? "resume.bin");
      if (input.options !== undefined) {
        form.append("options", JSON.stringify(input.options));
      }
      const response = await fetchImpl(`${baseUrl}/api/v2/files/resumes:parse`, {
        method: "POST",
        // API-03 is not an AI route: the BYO key is never resolved for it.
        headers: await buildHeaders(false), // no Content-Type: fetch sets the multipart boundary
        body: form,
        signal: requestOptions?.signal ?? null,
      });
      checkContractVersion(response);
      if (!response.ok) await readErrorEnvelope(response);
      const payload: unknown = await response.json();
      assertValid("API03SuccessResponse", payload);
      return payload as ParseResumeFileResponse;
    },

    fetchJd: (body, requestOptions) =>
      jsonRequest<FetchJdRequest, FetchJdResponse>({
        method: "POST",
        path: "/api/v2/web/jds:fetch",
        body,
        requestSchemaTitle: "JdFetchRequest",
        responseSchemaTitle: "API05SuccessResponse",
        auth: false,
        ...(requestOptions?.signal ? { signal: requestOptions.signal } : {}),
      }),

    healthLive: (requestOptions) =>
      jsonRequest<never, HealthLiveResponse>({
        method: "GET",
        path: "/health/live",
        responseSchemaTitle: "HealthStatus",
        auth: false,
        ...(requestOptions?.signal ? { signal: requestOptions.signal } : {}),
      }),

    healthReady: (requestOptions) =>
      jsonRequest<never, HealthReadyResponse>({
        method: "GET",
        path: "/health/ready",
        responseSchemaTitle: "HealthStatus",
        auth: false,
        ...(requestOptions?.signal ? { signal: requestOptions.signal } : {}),
      }),
  };
}

export { ContractError, ContractValidationError };
