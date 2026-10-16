import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { consumeEventStream, type StreamEventWire } from "../sse.js";
import { assertValid } from "../validator.js";

const fixture = new URL("../../../contracts/fixtures/v2/api-02/stream-complete.ndjson", import.meta.url);
const original = readFileSync(fileURLToPath(fixture), "utf8").trim().split(/\r?\n/u).map((line) => JSON.parse(line) as StreamEventWire);
function consume(events: StreamEventWire[], seen: string[]) {
  events.forEach((event) => assertValid("API02StreamEvent", event));
  return consumeEventStream({
    response: new Response(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join(""), {
      headers: { "content-type": "text/event-stream", "x-request-id": original[0]!.requestId },
    }),
    eventSchemaTitle: "API02StreamEvent",
    resultSchemaTitle: "ResumeFieldAssistResult",
    callbacks: { onPartial: () => seen.push("partial"), onCompleted: () => seen.push("completed") },
  });
}

describe("FULL-QA architecture SSE integrity", () => {
  it("control: the unchanged frozen stream resolves exactly once", async () => {
    const seen: string[] = [];
    await expect(consume(structuredClone(original), seen)).resolves.toEqual(original.at(-1)!.data);
    expect(seen).toEqual(["partial", "completed"]);
  });

  it("rejects a stream whose first event is completed without started", async () => {
    const seen: string[] = [];
    await expect(consume([structuredClone(original.at(-1)!)], seen)).rejects.toMatchObject({ code: "STREAM_PROTOCOL_VIOLATION" });
    expect(seen).toEqual([]);
  });

  it("rejects a completed result belonging to another requestId before callback", async () => {
    const seen: string[] = [];
    const events = structuredClone(original);
    events.at(-1)!.requestId = "99999999-9999-4999-8999-999999999999";
    await expect(consume(events, seen)).rejects.toMatchObject({ code: "STREAM_PROTOCOL_VIOLATION" });
    expect(seen).toEqual(["partial"]);
  });
});
