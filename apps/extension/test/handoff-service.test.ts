/**
 * HandoffService 全生命周期测试（ADR §3/§4/§6）：创建 → 请求 → 终局 →
 * 重放/墓碑/TTL 扫描。存储用内存 StorageAreaLike，校验器用真实预编译产物。
 */
import { describe, expect, it } from "vitest";
import type { CapturePayload } from "@jdlens/contract-client/generated";
import { HandoffService, HANDOFF_TTL_MS } from "../src/lib/handoff-service";
import { HandoffStore, type StorageAreaLike } from "../src/lib/handoff-store";

function memoryArea(): StorageAreaLike {
  const map = new Map<string, unknown>();
  return {
    async get(keys: string | string[]) {
      const list = Array.isArray(keys) ? keys : [keys];
      const out: Record<string, unknown> = {};
      for (const key of list) if (map.has(key)) out[key] = map.get(key);
      return out;
    },
    async set(items: Record<string, unknown>) {
      for (const [key, value] of Object.entries(items)) map.set(key, value);
    },
  };
}

const T0 = Date.parse("2026-02-01T08:00:00.000Z");
const UUID = "3f6b3f8a-9b0f-4c7c-9d1e-2a3b4c5d6e7f";
const NONCE = "0123456789abcdef0123456789abcdef";

function makeService(nowRef: { value: number }) {
  return new HandoffService({
    store: new HandoffStore(memoryArea()),
    now: () => nowRef.value,
    randomHex: () => NONCE,
    randomUuid: () => UUID,
  });
}

function goodPayload(): CapturePayload {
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

const CONFIG = { webOrigin: "https://jdlens.example.com", devLoopbackAcknowledged: false };

describe("创建（ADR §3）", () => {
  it("https origin 创建成功，record 通过冻结校验且 TTL 为 10 分钟", async () => {
    const nowRef = { value: T0 };
    const service = makeService(nowRef);
    const result = await service.createHandoff({ payload: goodPayload(), ...CONFIG });
    expect(result).toEqual({ ok: true, handoffId: UUID });
    const pending = await service.listPending();
    expect(pending).toHaveLength(1);
    expect(Date.parse(pending[0]!.expiresAt) - Date.parse(pending[0]!.createdAt)).toBe(HANDOFF_TTL_MS);
  });

  it("http 非 loopback origin 拒绝；loopback 未确认拒绝、已确认允许", async () => {
    const nowRef = { value: T0 };
    const service = makeService(nowRef);
    expect(
      (await service.createHandoff({ payload: goodPayload(), webOrigin: "http://evil.example.com", devLoopbackAcknowledged: false })).ok,
    ).toBe(false);
    expect(
      (await service.createHandoff({ payload: goodPayload(), webOrigin: "http://localhost:3000", devLoopbackAcknowledged: false })).ok,
    ).toBe(false);
    expect(
      (await service.createHandoff({ payload: goodPayload(), webOrigin: "http://localhost:3000", devLoopbackAcknowledged: true })).ok,
    ).toBe(true);
  });

  it("带未知字段的 payload 被冻结校验拒绝", async () => {
    const nowRef = { value: T0 };
    const service = makeService(nowRef);
    const result = await service.createHandoff({
      payload: { ...goodPayload(), injected: true } as unknown as CapturePayload,
      ...CONFIG,
    });
    expect(result.ok).toBe(false);
  });
});

describe("请求与终局（ADR §4）", () => {
  async function createdService(nowRef: { value: number }) {
    const service = makeService(nowRef);
    await service.createHandoff({ payload: goodPayload(), ...CONFIG });
    return service;
  }

  it("resolve 返回 deliver（nonce/expiresAt/payload）", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    const result = await service.resolveHandoffRequest({ handoffId: UUID, pageOrigin: CONFIG.webOrigin });
    expect(result.status).toBe("deliver");
    if (result.status === "deliver") {
      expect(result.nonce).toBe(NONCE);
      expect(result.payload.title).toBe("前端工程师");
    }
  });

  it("origin 不匹配 → origin-mismatch（不泄露 payload）", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    const result = await service.resolveHandoffRequest({ handoffId: UUID, pageOrigin: "https://evil.example.com" });
    expect(result).toEqual({ status: "unavailable", reason: "origin-mismatch" });
  });

  it("不存在的 handoff → not-found", async () => {
    const nowRef = { value: T0 };
    const service = makeService(nowRef);
    expect(await service.resolveHandoffRequest({ handoffId: UUID, pageOrigin: CONFIG.webOrigin })).toEqual({
      status: "unavailable",
      reason: "not-found",
    });
  });

  it("accept 终局：nonce 正确 → 删除并写 consumed 墓碑；重放收到 consumed", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    expect(await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "accept" })).toEqual({ ok: true });
    expect(await service.resolveHandoffRequest({ handoffId: UUID, pageOrigin: CONFIG.webOrigin })).toEqual({
      status: "unavailable",
      reason: "consumed",
    });
  });

  it("cancel 终局 → cancelled 墓碑", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    expect(await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "cancel" })).toEqual({ ok: true });
    expect(await service.resolveHandoffRequest({ handoffId: UUID, pageOrigin: CONFIG.webOrigin })).toEqual({
      status: "unavailable",
      reason: "cancelled",
    });
  });

  it("nonce 错误一律拒绝且记录保留", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    const result = await service.finalizeHandoff({ handoffId: UUID, nonce: "f".repeat(32), outcome: "accept" });
    expect(result.ok).toBe(false);
    expect((await service.resolveHandoffRequest({ handoffId: UUID, pageOrigin: CONFIG.webOrigin })).status).toBe("deliver");
  });

  it("过期记录：resolve 报 expired，finalize 拒绝，sweep 写 expired 墓碑", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    nowRef.value = T0 + HANDOFF_TTL_MS + 1;
    expect(await service.resolveHandoffRequest({ handoffId: UUID, pageOrigin: CONFIG.webOrigin })).toEqual({
      status: "unavailable",
      reason: "expired",
    });
    expect((await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "accept" })).ok).toBe(false);
    const swept = await service.sweepExpired();
    expect(swept.expired).toBe(1);
    expect(await service.resolveHandoffRequest({ handoffId: UUID, pageOrigin: CONFIG.webOrigin })).toEqual({
      status: "unavailable",
      reason: "expired",
    });
  });

  it("popup 放弃 → cancelled 墓碑，listPending 不再列出", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    expect((await service.discardHandoff(UUID)).ok).toBe(true);
    expect(await service.listPending()).toHaveLength(0);
    expect(await service.resolveHandoffRequest({ handoffId: UUID, pageOrigin: CONFIG.webOrigin })).toEqual({
      status: "unavailable",
      reason: "cancelled",
    });
  });
});
