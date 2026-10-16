import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { createContractClient } from "../client.js";
import { consumeEventStream, type StreamEventWire } from "../sse.js";

const original = readFileSync(new URL("../../../contracts/fixtures/v2/api-02/stream-complete.ndjson", import.meta.url), "utf8")
  .trim().split(/\r?\n/u).map(line => JSON.parse(line) as StreamEventWire);
const request = JSON.parse(readFileSync(new URL("../../../contracts/fixtures/v2/api-02/stream-complete.request.json", import.meta.url), "utf8"));
const foreignId = "99999999-9999-4999-8999-999999999999";
const identity = original[0]!.requestId;
const body = (events: StreamEventWire[]) => events.map(event => `data: ${JSON.stringify(event)}\n\n`).join("");

function harness(events: StreamEventWire[], options: { header?: string | null; expected?: string; text?: string; held?: boolean; signal?: AbortSignal; onPartial?: () => void; cancelNeverSettles?: boolean } = {}) {
  const cancelled = vi.fn(() => options.cancelNeverSettles ? new Promise<void>(() => undefined) : undefined);
  const callbacks = { onStarted: vi.fn(), onPartial: vi.fn(options.onPartial), onCompleted: vi.fn(), onFailed: vi.fn(), onCancelled: vi.fn() };
  const stream = new ReadableStream<Uint8Array>({
    start(controller) { controller.enqueue(new TextEncoder().encode(options.text ?? body(events))); if (!options.held) controller.close(); },
    cancel: cancelled,
  });
  const header = options.header === undefined ? identity : options.header;
  const response = new Response(stream, { headers: { "content-type": "text/event-stream", ...(header ? { "x-request-id": header } : {}) } });
  const pending = consumeEventStream({ response, eventSchemaTitle: "API02StreamEvent", resultSchemaTitle: "ResumeFieldAssistResult", expectedRequestId: options.expected ?? identity, expectedCapability: "API-02", callbacks, signal: options.signal });
  return { pending, callbacks, cancelled, response };
}

describe("request-bound SSE integrity", () => {
  it("allows strictly increasing gaps and comments without requiring contiguous sequences", async () => {
    const events = structuredClone(original).map((event, i) => ({ ...event, sequence: 10 + i * 5 }));
    const run = harness(events, { text: `: keepalive\n\n${body(events)}` });
    await expect(run.pending).resolves.toEqual(original.at(-1)!.data);
    expect(run.callbacks.onCompleted).toHaveBeenCalledOnce();
    expect(run.response.body!.locked).toBe(false);
  });

  it.each([null, foreignId])("rejects absent/foreign response identity before any callback: %s", async header => {
    const run = harness(structuredClone(original), { header, held: true });
    await expect(run.pending).rejects.toMatchObject({ code: "STREAM_PROTOCOL_VIOLATION" });
    expect(run.callbacks.onStarted).not.toHaveBeenCalled();
    expect(run.callbacks.onFailed).toHaveBeenCalledOnce();
    expect(run.cancelled).toHaveBeenCalledOnce();
    expect(run.response.body!.locked).toBe(false);
  });

  it.each([0, 2, 3])("rejects another request at event %s before its callback", async index => {
    const events = structuredClone(original); events[index]!.requestId = foreignId;
    const run = harness(events);
    await expect(run.pending).rejects.toMatchObject({ code: "STREAM_PROTOCOL_VIOLATION" });
    expect(run.callbacks.onCompleted).not.toHaveBeenCalled();
    expect(run.callbacks.onPartial).toHaveBeenCalledTimes(index > 2 ? 1 : 0);
    expect(run.callbacks.onFailed).toHaveBeenCalledOnce();
  });

  it("rejects a repeated started with a fresh eventId and increasing sequence", async () => {
    const events = structuredClone(original);
    events[1] = { ...events[0]!, sequence: 1, eventId: foreignId };
    const run = harness(events);
    await expect(run.pending).rejects.toMatchObject({ code: "STREAM_PROTOCOL_VIOLATION" });
    expect(run.callbacks.onStarted).toHaveBeenCalledOnce();
    expect(run.callbacks.onCompleted).not.toHaveBeenCalled();
  });

  it("rejects a foreign capability before started", async () => {
    const events = structuredClone(original); events[0]!.capability = "API-12";
    const run = harness(events);
    await expect(run.pending).rejects.toMatchObject({ code: "STREAM_PROTOCOL_VIOLATION" });
    expect(run.callbacks.onStarted).not.toHaveBeenCalled();
  });

  it("does not publish completed when another terminal arrives in the same batch", async () => {
    const events = structuredClone(original);
    events.push({ ...events.at(-1)!, sequence: 4, eventId: foreignId });
    const run = harness(events);
    await expect(run.pending).rejects.toMatchObject({ code: "STREAM_PROTOCOL_VIOLATION" });
    expect(run.callbacks.onCompleted).not.toHaveBeenCalled();
    expect(run.callbacks.onFailed).toHaveBeenCalledOnce();
  });

  it("cancels and unlocks malformed streams even if the source never settles cancellation", async () => {
    const run = harness([], { text: "data: broken-json\n\n", held: true, cancelNeverSettles: true });
    await expect(run.pending).rejects.toMatchObject({ code: "STREAM_PROTOCOL_VIOLATION" });
    expect(run.cancelled).toHaveBeenCalledOnce();
    expect(run.response.body!.locked).toBe(false);
  });

  it("ignores the remainder of a batch when the caller aborts from a partial callback", async () => {
    const controller = new AbortController();
    const run = harness(structuredClone(original), { signal: controller.signal, onPartial: () => controller.abort() });
    await expect(run.pending).rejects.toMatchObject({ code: "CLIENT_CANCELLED", partial: original[2]!.data });
    expect(run.callbacks.onCancelled).toHaveBeenCalledOnce();
    expect(run.callbacks.onCompleted).not.toHaveBeenCalled();
    expect(run.callbacks.onFailed).not.toHaveBeenCalled();
    expect(run.response.body!.locked).toBe(false);
  });

  it("rejects a complete foreign stream and matching foreign response header against the sent request", async () => {
    let sentId = "";
    const client = createContractClient({ baseUrl: "http://synthetic.invalid", extraHeaders: () => ({ "x-request-id": foreignId }), fetchImpl: async (_url, init) => {
      sentId = new Headers(init?.headers).get("x-request-id")!;
      return new Response(body(original.map(event => ({ ...event, requestId: foreignId }))), { headers: { "x-contract-version": "2.0.0", "content-type": "text/event-stream", "x-request-id": foreignId } });
    } });
    const completed = vi.fn();
    await expect(client.assistResumeFields(request, { callbacks: { onCompleted: completed } })).rejects.toMatchObject({ code: "STREAM_PROTOCOL_VIOLATION" });
    expect(sentId).toMatch(/^[0-9a-f-]{36}$/iu);
    expect(sentId).not.toBe(foreignId);
    expect(completed).not.toHaveBeenCalled();
  });
});
