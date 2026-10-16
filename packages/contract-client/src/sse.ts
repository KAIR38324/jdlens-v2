/**
 * Shared SSE (text/event-stream) adapter for the 9 streaming operations
 * (API-02/04/06/07/08/09/10/11/12).
 *
 * The wire is parsed by hand from `response.body` (fetch ReadableStream) —
 * no dependency on EventSource, which cannot POST. Every `data:` payload is
 * JSON.parsed and then narrowed at runtime with Ajv against the operation's
 * APIxxStreamEvent schema (the generated TS types lose the if/then
 * conditional constraints, so this runtime narrowing is mandatory).
 *
 * Protocol enforcement (per frozen contract):
 *  - the first event is started, exactly once;
 *  - response/request identity and capability are bound before callbacks;
 *  - `sequence` must be strictly increasing;
 *  - `eventId` must be unique within the stream;
 *  - `completed.data` is validated a second time against the operation's
 *    Result schema;
 *  - partial events are prefix snapshots — the latest one replaces the
 *    previous; the last partial is kept and surfaced together with a
 *    terminal `failed` event or a client-side cancellation;
 *  - aborting the AbortSignal stops reading immediately and is reported via
 *    `onCancelled` — no terminal event is expected afterwards.
 */
import { ContractError, ContractValidationError } from "./errors.js";
import { assertValid } from "./validator.js";

/** Minimal structural shape shared by every APIxxStreamEvent (validated by Ajv). */
export interface StreamEventWire {
  eventId: string;
  requestId: string;
  capability: string;
  sequence: number;
  type: "started" | "progress" | "partial" | "warning" | "completed" | "failed";
  timestamp: string;
  progress?: unknown;
  data?: unknown;
  warning?: unknown;
  error?: { code: string; message: string; retryable: boolean; details?: unknown[] };
  provider?: string;
  model?: string;
  promptVersion?: string;
  usage?: unknown;
}

export interface StreamCallbacks<TEvent = StreamEventWire, TPartial = unknown, TResult = unknown> {
  onStarted?: (event: TEvent) => void;
  onProgress?: (progress: unknown, event: TEvent) => void;
  /** Prefix snapshot: each call replaces the previous partial. */
  onPartial?: (data: TPartial, event: TEvent) => void;
  onWarning?: (warning: unknown, event: TEvent) => void;
  onCompleted?: (data: TResult, event: TEvent) => void;
  /** Terminal failed event, protocol violation, or incomplete stream. */
  onFailed?: (error: ContractError, event?: TEvent) => void;
  /** Client-side abort via AbortSignal; receives the last partial snapshot, if any. */
  onCancelled?: (partial: TPartial | undefined) => void;
}

export interface ConsumeEventStreamOptions<TEvent = StreamEventWire, TPartial = unknown, TResult = unknown> {
  response: Response;
  /** Schema title used to narrow every event, e.g. "API02StreamEvent". */
  eventSchemaTitle: string;
  /** Schema title used to re-validate `completed.data`, e.g. "ResumeFieldAssistResult". */
  resultSchemaTitle: string;
  /** Actual identity sent by the client, independent of the response headers. */
  expectedRequestId?: string;
  expectedCapability?: string;
  signal?: AbortSignal;
  callbacks?: StreamCallbacks<TEvent, TPartial, TResult>;
}

class Cancelled extends Error {
  constructor() {
    super("stream cancelled by caller");
    this.name = "Cancelled";
  }
}

interface RawSseEvent {
  data: string;
  event?: string;
}

/** Incremental text/event-stream parser (line-based state machine). */
export class SseParser {
  private lineBuffer = "";
  private dataLines: string[] = [];
  private eventType: string | undefined;

  feed(chunk: string): RawSseEvent[] {
    this.lineBuffer += chunk;
    const events: RawSseEvent[] = [];
    let idx: number;
    while ((idx = this.lineBuffer.indexOf("\n")) !== -1) {
      const line = this.lineBuffer.slice(0, idx);
      this.lineBuffer = this.lineBuffer.slice(idx + 1);
      const ev = this.processLine(line);
      if (ev) events.push(ev);
    }
    return events;
  }

  /** Flush at EOF: a trailing line without \n, then a trailing event without a blank line. */
  end(): RawSseEvent[] {
    const events: RawSseEvent[] = [];
    if (this.lineBuffer.length > 0) {
      const ev = this.processLine(this.lineBuffer);
      this.lineBuffer = "";
      if (ev) events.push(ev);
    }
    const trailing = this.dispatch();
    if (trailing) events.push(trailing);
    return events;
  }

  private processLine(rawLine: string): RawSseEvent | undefined {
    const line = rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine;
    if (line === "") return this.dispatch();
    if (line.startsWith(":")) return undefined; // comment / keepalive
    const colon = line.indexOf(":");
    const field = colon === -1 ? line : line.slice(0, colon);
    let value = colon === -1 ? "" : line.slice(colon + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "data") this.dataLines.push(value);
    else if (field === "event") this.eventType = value;
    return undefined;
  }

  private dispatch(): RawSseEvent | undefined {
    if (this.dataLines.length === 0) {
      this.eventType = undefined;
      return undefined;
    }
    const ev: RawSseEvent = { data: this.dataLines.join("\n") };
    if (this.eventType !== undefined) ev.event = this.eventType;
    this.dataLines = [];
    this.eventType = undefined;
    return ev;
  }
}

/**
 * Reads an SSE response to completion, validating and dispatching each event.
 * Resolves with the `completed` payload; rejects with {@link ContractError}
 * on terminal `failed`, protocol violations, incomplete streams, or
 * client-side cancellation (code "CLIENT_CANCELLED", after `onCancelled`).
 */
export async function consumeEventStream<TEvent = StreamEventWire, TPartial = unknown, TResult = unknown>(
  options: ConsumeEventStreamOptions<TEvent, TPartial, TResult>,
): Promise<TResult> {
  const { response, eventSchemaTitle, resultSchemaTitle, signal, callbacks } = options;
  if (!response.body) {
    throw new ContractError({
      code: "STREAM_PROTOCOL_VIOLATION",
      message: "SSE response has no body",
      retryable: true,
      httpStatus: response.status,
    });
  }

  const parser = new SseParser();
  const seenEventIds = new Set<string>();
  let started = false;
  let lastSequence = -1;
  let lastPartial: TPartial | undefined;
  let terminal: { ok: true; data: TResult; event: TEvent } | { ok: false; error: ContractError; event: TEvent } | undefined;
  const responseRequestId = response.headers.get("x-request-id");
  const boundRequestId = options.expectedRequestId ?? responseRequestId;
  const violation = (message: string): ContractError => new ContractError({
    code: "STREAM_PROTOCOL_VIOLATION", message, retryable: false, partial: lastPartial,
  });

  const dispatchEvent = (raw: RawSseEvent): void => {
    if (signal?.aborted) throw new Cancelled();
    if (terminal) throw new ContractError({
      code: "STREAM_PROTOCOL_VIOLATION",
      message: "event received after a terminal event",
      retryable: false,
    });
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw.data);
    } catch {
      throw new ContractError({
        code: "STREAM_PROTOCOL_VIOLATION",
        message: "SSE data frame is not valid JSON",
        retryable: false,
      });
    }
    // Runtime narrowing against the operation's APIxxStreamEvent schema
    // (restores the if/then constraints dropped by the type generator).
    assertValid(eventSchemaTitle, parsed);
    const event = parsed as StreamEventWire;

    if (event.requestId !== boundRequestId) throw violation("SSE requestId differs from the current request");
    if (options.expectedCapability && event.capability !== options.expectedCapability) throw violation("SSE capability differs from the current operation");

    if (seenEventIds.has(event.eventId)) {
      throw new ContractError({
        code: "STREAM_PROTOCOL_VIOLATION",
        message: `duplicate eventId ${event.eventId}`,
        retryable: false,
      });
    }
    seenEventIds.add(event.eventId);
    if (event.sequence <= lastSequence) {
      throw new ContractError({
        code: "STREAM_PROTOCOL_VIOLATION",
        message: `sequence not strictly increasing (got ${event.sequence} after ${lastSequence})`,
        retryable: false,
      });
    }
    lastSequence = event.sequence;
    if (!started && event.type !== "started") throw violation("SSE first event must be started");
    if (started && event.type === "started") throw violation("SSE started event must occur exactly once");

    const typed = event as unknown as TEvent;
    switch (event.type) {
      case "started":
        started = true;
        callbacks?.onStarted?.(typed);
        break;
      case "progress":
        callbacks?.onProgress?.(event.progress, typed);
        break;
      case "partial":
        lastPartial = event.data as TPartial;
        callbacks?.onPartial?.(lastPartial, typed);
        break;
      case "warning":
        callbacks?.onWarning?.(event.warning, typed);
        break;
      case "completed": {
        // Second-pass validation of the payload against the Result schema.
        assertValid(resultSchemaTitle, event.data);
        const data = event.data as TResult;
        // Publish the terminal callback only after the whole received batch
        // passes, so a second terminal in this batch cannot publish success.
        terminal = { ok: true, data, event: typed };
        break;
      }
      case "failed": {
        const wire = event.error ?? { code: "UNKNOWN", message: "stream failed", retryable: false };
        const error = new ContractError({
          code: wire.code,
          message: wire.message,
          retryable: wire.retryable,
          details: wire.details ?? [],
          requestId: event.requestId,
          partial: lastPartial,
        });
        terminal = { ok: false, error, event: typed };
        break;
      }
    }
  };

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const onAbort = (): void => {
    reader.cancel().catch(() => undefined);
  };
  signal?.addEventListener("abort", onAbort, { once: true });

  try {
    if (signal?.aborted) throw new Cancelled();
    if (!boundRequestId || !/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(boundRequestId)
      || responseRequestId !== boundRequestId) throw violation("SSE response X-Request-Id differs from the current request or is missing");
    if (response.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase() !== "text/event-stream") throw violation("SSE response must use text/event-stream");
    for (;;) {
      if (signal?.aborted) throw new Cancelled();
      let chunk: ReadableStreamReadResult<Uint8Array>;
      try {
        chunk = await reader.read();
      } catch (err) {
        if (signal?.aborted) throw new Cancelled();
        throw err;
      }
      if (signal?.aborted) throw new Cancelled();
      if (chunk.done) break;
      for (const ev of parser.feed(decoder.decode(chunk.value, { stream: true }))) {
        dispatchEvent(ev);
      }
      if (terminal) {
        // Drain nothing further; the contract sends nothing after a terminal event.
        break;
      }
    }
    if (!terminal) {
      for (const ev of parser.end()) dispatchEvent(ev);
    }
  } catch (err) {
    if (err instanceof Cancelled) {
      callbacks?.onCancelled?.(lastPartial);
      throw new ContractError({
        code: "CLIENT_CANCELLED",
        message: "stream cancelled by caller",
        retryable: false,
        partial: lastPartial,
      });
    }
    if (err instanceof ContractError) {
      callbacks?.onFailed?.(err);
      throw err;
    }
    if (err instanceof ContractValidationError) {
      // The server sent an event (or completed payload) that violates the
      // frozen contract — treat as a protocol violation, not transport noise.
      const wrapped = new ContractError({
        code: "STREAM_PROTOCOL_VIOLATION",
        message: err.message,
        retryable: false,
        details: err.issues,
        partial: lastPartial,
      });
      callbacks?.onFailed?.(wrapped);
      throw wrapped;
    }
    const wrapped = new ContractError({
      code: "STREAM_TRANSPORT",
      message: err instanceof Error ? err.message : String(err),
      retryable: true,
    });
    callbacks?.onFailed?.(wrapped);
    throw wrapped;
  } finally {
    signal?.removeEventListener("abort", onAbort);
    // Includes malformed/foreign events, incomplete streams, pre-abort and
    // callback failures: do not leave the upstream reader running or locked.
    void reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }

  if (!terminal) {
    const error = new ContractError({
      code: "STREAM_INCOMPLETE",
      message: "stream ended without a terminal (completed/failed) event",
      retryable: true,
      partial: lastPartial,
    });
    callbacks?.onFailed?.(error);
    throw error;
  }
  if (!terminal.ok) {
    callbacks?.onFailed?.(terminal.error, terminal.event);
    throw terminal.error;
  }
  callbacks?.onCompleted?.(terminal.data, terminal.event);
  return terminal.data;
}
