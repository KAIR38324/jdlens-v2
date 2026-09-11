// @vitest-environment jsdom
/**
 * F08 PAGE 侧握手会话逻辑测试（ADR §4/§6）：
 * - ready 广播形状（32 hex challenge、targetOrigin=自身 origin）；
 * - deliver 的全量本地校验（origin / source / challenge / handoffId / nonce /
 *   信封结构 / CapturePayload / expiresAt），fail closed；
 * - unavailable 各 reason、20s 超时与重试、accept/cancel 出站信封。
 * 正例 payload 使用冻结契约的合成 capture fixture（只读引用）。
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import bossCapture from "../../../../../../packages/contracts/fixtures/v2/extensions/boss.capture.json";
import {
  startHandoffSession,
  type HandoffDelivery,
  type HandoffSessionHandlers,
} from "../_lib/handoff-client";
import { HANDOFF_ID_RE, HEX_32_RE } from "../_lib/handoff-envelope";

const HANDOFF_ID = "55555555-5555-4555-8555-555555555555";
const NONCE = "0123456789abcdef0123456789abcdef";
const FUTURE = "2099-01-01T00:00:00Z";

function makeHandlers() {
  return {
    onDelivered: vi.fn(),
    onUnavailable: vi.fn(),
    onTimeout: vi.fn(),
    onViolation: vi.fn(),
  } satisfies HandoffSessionHandlers;
}

/** 以 CSW 身份向页面投递消息（jsdom 构造器未必带 origin/source，显式补齐）。 */
function dispatchFromCsw(
  data: unknown,
  options: { origin?: string; source?: MessageEventSource | null } = {},
) {
  const event = new MessageEvent("message", { data });
  Object.defineProperty(event, "origin", {
    value: options.origin ?? window.location.origin,
  });
  Object.defineProperty(event, "source", {
    value: options.source === undefined ? window : options.source,
  });
  window.dispatchEvent(event);
}

function deliverEnvelope(challenge: string, overrides: Record<string, unknown> = {}) {
  return {
    source: "jdlens-extension",
    version: 1,
    kind: "handoff-deliver",
    handoffId: HANDOFF_ID,
    challenge,
    nonce: NONCE,
    expiresAt: FUTURE,
    payload: structuredClone(bossCapture),
    ...overrides,
  };
}

let postMessageSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  postMessageSpy = vi.spyOn(window, "postMessage");
});

afterEach(() => {
  postMessageSpy.mockRestore();
  vi.useRealTimers();
});

function lastBroadcast() {
  const call = postMessageSpy.mock.calls.at(-1);
  expect(call).toBeTruthy();
  return { envelope: call![0] as Record<string, unknown>, targetOrigin: call![1] as string };
}

describe("ready 广播", () => {
  it("挂载即广播 handoff-ready：handoffId + 32 位 hex challenge，targetOrigin 为自身 origin", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    const { envelope, targetOrigin } = lastBroadcast();
    expect(envelope).toMatchObject({
      source: "jdlens-extension",
      version: 1,
      kind: "handoff-ready",
      handoffId: HANDOFF_ID,
    });
    expect(HEX_32_RE.test(envelope["challenge"] as string)).toBe(true);
    expect(targetOrigin).toBe(window.location.origin);
    expect(HANDOFF_ID_RE.test(HANDOFF_ID)).toBe(true);
    session.dispose();
  });
});

describe("deliver 校验（ADR §4.4）", () => {
  it("合法 deliver → onDelivered 携带冻结 CapturePayload", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw(deliverEnvelope(session.challenge));
    expect(handlers.onDelivered).toHaveBeenCalledTimes(1);
    const delivery = handlers.onDelivered.mock.calls[0]![0] as HandoffDelivery;
    expect(delivery.nonce).toBe(NONCE);
    expect(delivery.payload.rawText).toBe(bossCapture.rawText);
    expect(delivery.payload.sourceUrl).toBe(bossCapture.sourceUrl);
    expect(handlers.onViolation).not.toHaveBeenCalled();
    session.dispose();
  });

  it("origin 不符 → 静默忽略", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw(deliverEnvelope(session.challenge), { origin: "https://evil.example" });
    expect(handlers.onDelivered).not.toHaveBeenCalled();
    expect(handlers.onViolation).not.toHaveBeenCalled();
    session.dispose();
  });

  it("来源窗口不符 → 静默忽略", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw(deliverEnvelope(session.challenge), { source: null });
    expect(handlers.onDelivered).not.toHaveBeenCalled();
    session.dispose();
  });

  it("challenge 不匹配 → 忽略且不展示；随后正确 challenge 仍可交付", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw(deliverEnvelope("f".repeat(32)));
    expect(handlers.onDelivered).not.toHaveBeenCalled();
    expect(handlers.onViolation).not.toHaveBeenCalled();
    dispatchFromCsw(deliverEnvelope(session.challenge));
    expect(handlers.onDelivered).toHaveBeenCalledTimes(1);
    session.dispose();
  });

  it("handoffId 不匹配 → 忽略", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw(deliverEnvelope(session.challenge, { handoffId: crypto.randomUUID() }));
    expect(handlers.onDelivered).not.toHaveBeenCalled();
    expect(handlers.onViolation).not.toHaveBeenCalled();
    session.dispose();
  });

  it("nonce 格式非法 → 拒绝且不交付", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw(deliverEnvelope(session.challenge, { nonce: "not-a-128-bit-hex-nonce" }));
    expect(handlers.onDelivered).not.toHaveBeenCalled();
    expect(handlers.onViolation).toHaveBeenCalledTimes(1);
    session.dispose();
  });

  it("信封含未知字段 → 拒绝且不交付", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw(deliverEnvelope(session.challenge, { smuggled: true }));
    expect(handlers.onDelivered).not.toHaveBeenCalled();
    expect(handlers.onViolation).toHaveBeenCalledTimes(1);
    session.dispose();
  });

  it("未知信封类型 → 拒绝", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw({
      source: "jdlens-extension",
      version: 1,
      kind: "handoff-steal",
      handoffId: HANDOFF_ID,
      challenge: session.challenge,
    });
    expect(handlers.onViolation).toHaveBeenCalledTimes(1);
    session.dispose();
  });

  it("payload 缺字段（不过冻结 CapturePayload 校验）→ 拒绝且不交付", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    const payload = structuredClone(bossCapture) as Record<string, unknown>;
    delete payload["rawText"];
    dispatchFromCsw(deliverEnvelope(session.challenge, { payload }));
    expect(handlers.onDelivered).not.toHaveBeenCalled();
    expect(handlers.onViolation).toHaveBeenCalledTimes(1);
    session.dispose();
  });

  it("payload 含未知字段（additionalProperties: false）→ 拒绝", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw(
      deliverEnvelope(session.challenge, {
        payload: { ...structuredClone(bossCapture), apiKey: "leak" },
      }),
    );
    expect(handlers.onDelivered).not.toHaveBeenCalled();
    expect(handlers.onViolation).toHaveBeenCalledTimes(1);
    session.dispose();
  });

  it("expiresAt 已过期 → 拒绝且不交付", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw(deliverEnvelope(session.challenge, { expiresAt: "2000-01-01T00:00:00Z" }));
    expect(handlers.onDelivered).not.toHaveBeenCalled();
    expect(handlers.onViolation).toHaveBeenCalledTimes(1);
    session.dispose();
  });

  it("非本协议的消息（无 source/version 标记）→ 完全忽略", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw({ hello: "world" });
    dispatchFromCsw("handoff-deliver");
    expect(handlers.onViolation).not.toHaveBeenCalled();
    expect(handlers.onDelivered).not.toHaveBeenCalled();
    session.dispose();
  });
});

describe("unavailable（ADR §4.2）", () => {
  it.each(["not-found", "consumed", "cancelled", "expired", "origin-mismatch"] as const)(
    "reason=%s → onUnavailable，不含 payload",
    (reason) => {
      const handlers = makeHandlers();
      const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
      dispatchFromCsw({
        source: "jdlens-extension",
        version: 1,
        kind: "handoff-unavailable",
        handoffId: HANDOFF_ID,
        challenge: session.challenge,
        reason,
      });
      expect(handlers.onUnavailable).toHaveBeenCalledWith(reason);
      expect(handlers.onDelivered).not.toHaveBeenCalled();
      session.dispose();
    },
  );

  it("未知 reason → 拒绝", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw({
      source: "jdlens-extension",
      version: 1,
      kind: "handoff-unavailable",
      handoffId: HANDOFF_ID,
      challenge: session.challenge,
      reason: "everything-is-fine",
    });
    expect(handlers.onUnavailable).not.toHaveBeenCalled();
    expect(handlers.onViolation).toHaveBeenCalledTimes(1);
    session.dispose();
  });
});

describe("超时与重试（ADR §4.8）", () => {
  it("20s 未收到 deliver → onTimeout；retry 轮换 challenge 重新广播，旧 challenge 应答被忽略", () => {
    vi.useFakeTimers();
    const handlers = makeHandlers();
    const session = startHandoffSession({
      handoffId: HANDOFF_ID,
      handlers,
      timeoutMs: 20_000,
    });
    const firstChallenge = session.challenge;
    vi.advanceTimersByTime(20_000);
    expect(handlers.onTimeout).toHaveBeenCalledTimes(1);

    session.retry();
    const secondChallenge = session.challenge;
    expect(secondChallenge).not.toBe(firstChallenge);
    const { envelope } = lastBroadcast();
    expect(envelope).toMatchObject({ kind: "handoff-ready", challenge: secondChallenge });

    // 旧 challenge 的迟到 deliver 不得交付。
    dispatchFromCsw(deliverEnvelope(firstChallenge));
    expect(handlers.onDelivered).not.toHaveBeenCalled();
    // 新 challenge 正常交付，且超时不再触发。
    dispatchFromCsw(deliverEnvelope(secondChallenge));
    expect(handlers.onDelivered).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000);
    expect(handlers.onTimeout).toHaveBeenCalledTimes(1);
    session.dispose();
  });
});

describe("accept / cancel（ADR §4.5）", () => {
  it("deliver 后 sendAccept 广播 handoff-accept（携带 nonce，targetOrigin 为自身 origin）", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw(deliverEnvelope(session.challenge));
    postMessageSpy.mockClear();
    session.sendAccept();
    const { envelope, targetOrigin } = lastBroadcast();
    expect(envelope).toEqual({
      source: "jdlens-extension",
      version: 1,
      kind: "handoff-accept",
      handoffId: HANDOFF_ID,
      nonce: NONCE,
    });
    expect(targetOrigin).toBe(window.location.origin);
    session.dispose();
  });

  it("deliver 后 sendCancel 广播 handoff-cancel", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    dispatchFromCsw(deliverEnvelope(session.challenge));
    postMessageSpy.mockClear();
    session.sendCancel();
    const { envelope } = lastBroadcast();
    expect(envelope).toMatchObject({ kind: "handoff-cancel", nonce: NONCE });
    session.dispose();
  });

  it("未收到 deliver 时 accept/cancel 是 no-op", () => {
    const handlers = makeHandlers();
    const session = startHandoffSession({ handoffId: HANDOFF_ID, handlers });
    postMessageSpy.mockClear();
    session.sendAccept();
    session.sendCancel();
    expect(postMessageSpy).not.toHaveBeenCalled();
    session.dispose();
  });
});

describe("终局 ack（M5-FE-A01）", () => {
  function finalAck(overrides: Record<string, unknown> = {}) {
    return {
      source: "jdlens-extension",
      version: 1,
      kind: "handoff-final-ack",
      handoffId: HANDOFF_ID,
      nonce: NONCE,
      outcome: "accept",
      ok: true,
      ...overrides,
    };
  }

  function deliveredSession(handlers = makeHandlers(), extra: Record<string, unknown> = {}) {
    const session = startHandoffSession({
      handoffId: HANDOFF_ID,
      handlers,
      ackTimeoutMs: 30,
      ackMaxAttempts: 3,
      ...extra,
    });
    dispatchFromCsw(deliverEnvelope(session.challenge));
    postMessageSpy.mockClear();
    return session;
  }

  it("accept ack 成功：匹配 handoffId+nonce+outcome 的 ok ack 使 sendAccept 收敛", async () => {
    const session = deliveredSession();
    const pending = session.sendAccept();
    dispatchFromCsw(finalAck());
    await expect(pending).resolves.toEqual({ ok: true });
    session.dispose();
  });

  it("accept ack 拒绝：BG 确定性错误原样返回（如 expired）", async () => {
    const session = deliveredSession();
    const pending = session.sendAccept();
    dispatchFromCsw(finalAck({ ok: false, error: "expired" }));
    await expect(pending).resolves.toEqual({ ok: false, error: "expired" });
    session.dispose();
  });

  it("ack 丢失：自动重发同一终局（幂等），重试期间到达的 ack 正常收敛", async () => {
    const session = deliveredSession();
    const pending = session.sendAccept();
    // 第一次尝试的 ack 丢失 → 等待自动重发。
    await new Promise((resolve) => setTimeout(resolve, 60));
    const acceptPosts = postMessageSpy.mock.calls.filter(
      (call) => (call[0] as { kind?: string }).kind === "handoff-accept",
    );
    expect(acceptPosts.length).toBeGreaterThanOrEqual(2);
    dispatchFromCsw(finalAck());
    await expect(pending).resolves.toEqual({ ok: true });
    session.dispose();
  });

  it("ack 全部丢失：重试耗尽返回 ack-timeout（不确定性出口，非失败断言）", async () => {
    const session = deliveredSession();
    const pending = session.sendAccept();
    await expect(pending).resolves.toEqual({ ok: false, error: "ack-timeout" });
    const acceptPosts = postMessageSpy.mock.calls.filter(
      (call) => (call[0] as { kind?: string }).kind === "handoff-accept",
    );
    expect(acceptPosts).toHaveLength(3); // 1 次首发 + 2 次重发 = 3 次尝试
    session.dispose();
  });

  it("不匹配的 ack（错 nonce / 错 outcome / 错 handoffId）被静默忽略", async () => {
    const session = deliveredSession();
    const pending = session.sendAccept();
    dispatchFromCsw(finalAck({ nonce: "f".repeat(32) }));
    dispatchFromCsw(finalAck({ outcome: "cancel" }));
    dispatchFromCsw(finalAck({ handoffId: "66666666-6666-4666-8666-666666666666" }));
    dispatchFromCsw(finalAck({ kind: "handoff-final-ack", extra: 1 })); // 畸形 → invalid，忽略
    await expect(pending).resolves.toEqual({ ok: false, error: "ack-timeout" });
    session.dispose();
  });

  it("发送前重查 TTL：deliver 后过期 → accept 不发送直接返回 expired（fail closed）", async () => {
    const nowRef = { value: Date.parse("2026-02-01T08:00:00Z") };
    const handlers = makeHandlers();
    const session = startHandoffSession({
      handoffId: HANDOFF_ID,
      handlers,
      now: () => nowRef.value,
    });
    dispatchFromCsw(
      deliverEnvelope(session.challenge, { expiresAt: "2026-02-01T08:10:00.000Z" }),
    );
    expect(handlers.onDelivered).toHaveBeenCalledTimes(1);
    postMessageSpy.mockClear();

    nowRef.value = Date.parse("2026-02-01T08:10:01Z"); // 已过有效期
    await expect(session.sendAccept()).resolves.toEqual({ ok: false, error: "expired" });
    const finalPosts = postMessageSpy.mock.calls.filter((call) =>
      ["handoff-accept", "handoff-cancel"].includes(
        (call[0] as { kind?: string }).kind ?? "",
      ),
    );
    expect(finalPosts).toHaveLength(0); // 过期后不再发起 accept 终局
    session.dispose();
  });

  it("M5-FE-A02-E1：deliver 后过期再 cancel 仍发送 handoff-cancel，BG expired ack 使终局收敛", async () => {
    const nowRef = { value: Date.parse("2026-02-01T08:00:00Z") };
    const handlers = makeHandlers();
    const session = startHandoffSession({
      handoffId: HANDOFF_ID,
      handlers,
      now: () => nowRef.value,
      ackTimeoutMs: 30,
      ackMaxAttempts: 3,
    });
    dispatchFromCsw(
      deliverEnvelope(session.challenge, { expiresAt: "2026-02-01T08:10:00.000Z" }),
    );
    expect(handlers.onDelivered).toHaveBeenCalledTimes(1);
    postMessageSpy.mockClear();

    nowRef.value = Date.parse("2026-02-01T08:10:01Z"); // 已过有效期
    const pending = session.sendCancel();
    // 过期不拦截 cancel：确实向 BG 发出了 cleanup 请求（带原 handoffId/nonce）。
    const { envelope } = lastBroadcast();
    expect(envelope).toEqual({
      source: "jdlens-extension",
      version: 1,
      kind: "handoff-cancel",
      handoffId: HANDOFF_ID,
      nonce: NONCE,
    });
    // BG 物理清除正文、写 expired 墓碑后回终局 ack → 原样收敛为 expired。
    dispatchFromCsw(finalAck({ outcome: "cancel", ok: false, error: "expired" }));
    await expect(pending).resolves.toEqual({ ok: false, error: "expired" });
    // ack 已到达：不再重发。
    await new Promise((resolve) => setTimeout(resolve, 120));
    const cancelPosts = postMessageSpy.mock.calls.filter(
      (call) => (call[0] as { kind?: string }).kind === "handoff-cancel",
    );
    expect(cancelPosts).toHaveLength(1);
    session.dispose();
  });

  it("M5-FE-A02-E1：过期 cancel 无 ack → 重试耗尽返回 ack-timeout（不得视为已清除）", async () => {
    const nowRef = { value: Date.parse("2026-02-01T08:00:00Z") };
    const handlers = makeHandlers();
    const session = startHandoffSession({
      handoffId: HANDOFF_ID,
      handlers,
      now: () => nowRef.value,
      ackTimeoutMs: 30,
      ackMaxAttempts: 3,
    });
    dispatchFromCsw(
      deliverEnvelope(session.challenge, { expiresAt: "2026-02-01T08:10:00.000Z" }),
    );
    postMessageSpy.mockClear();

    nowRef.value = Date.parse("2026-02-01T08:10:01Z");
    const pending = session.sendCancel();
    await expect(pending).resolves.toEqual({ ok: false, error: "ack-timeout" });
    const cancelPosts = postMessageSpy.mock.calls.filter(
      (call) => (call[0] as { kind?: string }).kind === "handoff-cancel",
    );
    expect(cancelPosts).toHaveLength(3); // 1 次首发 + 2 次重发
    session.dispose();
  });

  it("dispose 使未决终局以 disposed 收敛（不悬挂）", async () => {
    const session = deliveredSession();
    const pending = session.sendAccept();
    session.dispose();
    await expect(pending).resolves.toEqual({ ok: false, error: "disposed" });
  });

  it("进行中的终局使第二个 sendCancel 立即返回 busy 且不重发（R3 防并发终局）", async () => {
    const session = deliveredSession();
    const first = session.sendCancel();
    await expect(session.sendCancel()).resolves.toEqual({ ok: false, error: "busy" });
    // 第二个调用不产生新的出站信封。
    const cancelPosts = postMessageSpy.mock.calls.filter(
      (call) => (call[0] as { kind?: string }).kind === "handoff-cancel",
    );
    expect(cancelPosts).toHaveLength(1);
    dispatchFromCsw(finalAck({ outcome: "cancel" }));
    await expect(first).resolves.toEqual({ ok: true });
    session.dispose();
  });

  it("cancel ack 成功收敛；未 deliver 时返回 no-delivery", async () => {
    const session = deliveredSession();
    const pending = session.sendCancel();
    dispatchFromCsw(finalAck({ outcome: "cancel" }));
    await expect(pending).resolves.toEqual({ ok: true });

    const idle = startHandoffSession({ handoffId: HANDOFF_ID, handlers: makeHandlers() });
    await expect(idle.sendAccept()).resolves.toEqual({ ok: false, error: "no-delivery" });
    idle.dispose();
    session.dispose();
  });
});
