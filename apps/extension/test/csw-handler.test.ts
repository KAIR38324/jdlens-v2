/**
 * CSW 握手全链路测试（ADR §4）：模拟 PAGE 广播 ready → CSW 应答 deliver /
 * unavailable；accept/cancel 转发 BG；阴性路径（origin 错 / 非本窗口 /
 * handoffId 与 URL 不符 / 畸形信封 / 未知类型）一律静默。
 */
import { describe, expect, it } from "vitest";
import type { CapturePayload } from "@jdlens/contract-client/generated";
import { createCswMessageHandler, type HandoffRequestResult } from "../src/lib/csw-handler";

const ORIGIN = "https://jdlens.example.com";
const PAGE_URL = `${ORIGIN}/app/jds/handoff?handoffId=3f6b3f8a-9b0f-4c7c-9d1e-2a3b4c5d6e7f`;
const UUID = "3f6b3f8a-9b0f-4c7c-9d1e-2a3b4c5d6e7f";
const HEX32 = "0123456789abcdef0123456789abcdef";

function payload(): CapturePayload {
  return {
    captureId: UUID,
    capturedAt: "2026-02-01T07:59:00.000Z",
    sourceUrl: "https://www.zhipin.com/job_detail/abc.html",
    sourceType: "site-adapter",
    adapterId: "boss-v1",
    title: "前端工程师",
    company: "某公司",
    location: null,
    rawText: "岗位职责：……",
    userConfirmed: true,
  };
}

interface Harness {
  posted: Record<string, unknown>[];
  finals: { handoffId: string; nonce: string; outcome: string; challenge: string | null }[];
  requests: { handoffId: string; pageOrigin: string; challenge: string }[];
  handle: (event: { origin: string; isOwnWindow: boolean; data: unknown }) => Promise<void>;
}

function makeHarness(
  resolveResult: HandoffRequestResult,
  finalResult: { ok: true } | { ok: false; error?: string } = { ok: true },
): Harness {
  const posted: Record<string, unknown>[] = [];
  const finals: Harness["finals"] = [];
  const requests: Harness["requests"] = [];
  const handle = createCswMessageHandler({
    locationOrigin: ORIGIN,
    pageUrl: PAGE_URL,
    postToPage: (envelope) => posted.push(envelope),
    requestHandoff: async (handoffId, pageOrigin, challenge) => {
      requests.push({ handoffId, pageOrigin, challenge });
      return resolveResult;
    },
    forwardFinal: async (msg) => {
      finals.push(msg);
      return finalResult;
    },
  });
  return { posted, finals, requests, handle };
}

const ready = { kind: "handoff-ready", source: "jdlens-extension", version: 1, handoffId: UUID, challenge: HEX32 };

describe("ready → deliver", () => {
  it("challenge 原样回显，携带 nonce/expiresAt/payload", async () => {
    const h = makeHarness({ status: "deliver", nonce: HEX32, expiresAt: "2026-02-01T08:10:00.000Z", payload: payload() });
    await h.handle({ origin: ORIGIN, isOwnWindow: true, data: ready });
    expect(h.posted).toHaveLength(1);
    const deliver = h.posted[0]!;
    expect(deliver.kind).toBe("handoff-deliver");
    expect(deliver.challenge).toBe(HEX32);
    expect(deliver.nonce).toBe(HEX32);
    expect((deliver.payload as CapturePayload).title).toBe("前端工程师");
  });

  it("unavailable 透传 reason 且不含 payload", async () => {
    const h = makeHarness({ status: "unavailable", reason: "consumed" });
    await h.handle({ origin: ORIGIN, isOwnWindow: true, data: ready });
    expect(h.posted).toEqual([
      { kind: "handoff-unavailable", source: "jdlens-extension", version: 1, handoffId: UUID, challenge: HEX32, reason: "consumed" },
    ]);
  });
});

describe("阴性路径（fail closed，静默忽略）", () => {
  it("origin 不符", async () => {
    const h = makeHarness({ status: "unavailable", reason: "not-found" });
    await h.handle({ origin: "https://evil.example.com", isOwnWindow: true, data: ready });
    expect(h.posted).toHaveLength(0);
  });

  it("非本窗口来源", async () => {
    const h = makeHarness({ status: "unavailable", reason: "not-found" });
    await h.handle({ origin: ORIGIN, isOwnWindow: false, data: ready });
    expect(h.posted).toHaveLength(0);
  });

  it("handoffId 与 URL query 不一致", async () => {
    const h = makeHarness({ status: "unavailable", reason: "not-found" });
    await h.handle({ origin: ORIGIN, isOwnWindow: true, data: { ...ready, handoffId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa" } });
    expect(h.posted).toHaveLength(0);
  });

  it("畸形信封（缺字段/未知字段）", async () => {
    const h = makeHarness({ status: "unavailable", reason: "not-found" });
    await h.handle({ origin: ORIGIN, isOwnWindow: true, data: { ...ready, challenge: undefined } });
    await h.handle({ origin: ORIGIN, isOwnWindow: true, data: { ...ready, extra: 1 } });
    expect(h.posted).toHaveLength(0);
  });

  it("非协议消息与未知 kind", async () => {
    const h = makeHarness({ status: "unavailable", reason: "not-found" });
    await h.handle({ origin: ORIGIN, isOwnWindow: true, data: { hello: 1 } });
    await h.handle({ origin: ORIGIN, isOwnWindow: true, data: { source: "jdlens-extension", version: 1, kind: "handoff-hack" } });
    await h.handle({ origin: ORIGIN, isOwnWindow: true, data: "string" });
    expect(h.posted).toHaveLength(0);
  });
});

describe("accept/cancel 转发（连同 challenge）与终局 ack（M5-FE-A01）", () => {
  it("accept 校验通过后转发，challenge 来自已应答的 ready；BG ok → ack ok:true", async () => {
    const h = makeHarness({ status: "deliver", nonce: HEX32, expiresAt: "2026-02-01T08:10:00.000Z", payload: payload() });
    await h.handle({ origin: ORIGIN, isOwnWindow: true, data: ready });
    // ready 携带的 challenge 被透传给 BG（原子预留）。
    expect(h.requests).toEqual([{ handoffId: UUID, pageOrigin: ORIGIN, challenge: HEX32 }]);
    await h.handle({
      origin: ORIGIN,
      isOwnWindow: true,
      data: { kind: "handoff-accept", source: "jdlens-extension", version: 1, handoffId: UUID, nonce: HEX32 },
    });
    expect(h.finals).toEqual([{ handoffId: UUID, nonce: HEX32, outcome: "accept", challenge: HEX32 }]);
    expect(h.posted[1]).toEqual({
      kind: "handoff-final-ack",
      source: "jdlens-extension",
      version: 1,
      handoffId: UUID,
      nonce: HEX32,
      outcome: "accept",
      ok: true,
    });
  });

  it("cancel 转发 outcome=cancel；BG 拒绝 → ack ok:false 携带 error；畸形 accept 不转发", async () => {
    const h = makeHarness(
      { status: "deliver", nonce: HEX32, expiresAt: "2026-02-01T08:10:00.000Z", payload: payload() },
      { ok: false, error: "expired" },
    );
    await h.handle({
      origin: ORIGIN,
      isOwnWindow: true,
      data: { kind: "handoff-cancel", source: "jdlens-extension", version: 1, handoffId: UUID, nonce: HEX32 },
    });
    await h.handle({
      origin: ORIGIN,
      isOwnWindow: true,
      data: { kind: "handoff-accept", source: "jdlens-extension", version: 1, handoffId: UUID, nonce: "bad" },
    });
    expect(h.finals).toEqual([{ handoffId: UUID, nonce: HEX32, outcome: "cancel", challenge: null }]);
    expect(h.posted).toEqual([
      {
        kind: "handoff-final-ack",
        source: "jdlens-extension",
        version: 1,
        handoffId: UUID,
        nonce: HEX32,
        outcome: "cancel",
        ok: false,
        error: "expired",
      },
    ]);
  });
});
