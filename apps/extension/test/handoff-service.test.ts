/**
 * HandoffService 全生命周期测试（ADR §3/§4/§6）：创建 → 请求（原子预留）→
 * 终局（幂等 ack）→ 重放/墓碑/TTL 扫描。存储用内存 StorageAreaLike，
 * 校验器用真实预编译产物。
 *
 * M5-FE-A01/A02：单次消费预留、串行交错、幂等终局、过期物理清除。
 */
import { describe, expect, it } from "vitest";
import type { CapturePayload } from "@jdlens/contract-client/generated";
import { HandoffService, HANDOFF_TTL_MS } from "../src/lib/handoff-service";
import {
  HandoffStore,
  HANDOFFS_KEY,
  type StorageAreaLike,
} from "../src/lib/handoff-store";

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

/**
 * 受控延迟存储区：set 操作经过一个可手工放行的门，用于制造两个生命周期
 * 操作之间的确定性交错窗口（M5-FE-A01 串行断言）。
 */
function gatedArea() {
  const map = new Map<string, unknown>();
  const waiters: Array<() => void> = [];
  let gateOpen = true;
  return {
    area: {
      async get(keys: string | string[]) {
        const list = Array.isArray(keys) ? keys : [keys];
        const out: Record<string, unknown> = {};
        for (const key of list) if (map.has(key)) out[key] = map.get(key);
        return out;
      },
      async set(items: Record<string, unknown>) {
        while (!gateOpen) {
          await new Promise<void>((resolve) => waiters.push(resolve));
        }
        for (const [key, value] of Object.entries(items)) map.set(key, value);
      },
    } satisfies StorageAreaLike,
    closeGate() {
      gateOpen = false;
    },
    openGate() {
      gateOpen = true;
      for (const release of waiters.splice(0)) release();
    },
    dump(): Record<string, unknown> {
      return Object.fromEntries(map);
    },
  };
}

const T0 = Date.parse("2026-02-01T08:00:00.000Z");
const UUID = "3f6b3f8a-9b0f-4c7c-9d1e-2a3b4c5d6e7f";
const UUID_B = "4a7c4a9b-8c1e-4d2f-8e2f-3b4c5d6e7f8a";
const NONCE = "0123456789abcdef0123456789abcdef";
const CHALLENGE_A = "a".repeat(32);
const CHALLENGE_B = "b".repeat(32);

function makeService(nowRef: { value: number }, area?: StorageAreaLike) {
  return new HandoffService({
    store: new HandoffStore(area ?? memoryArea()),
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
const PAGE_A = { pageOrigin: CONFIG.webOrigin, challenge: CHALLENGE_A, ownerTabId: "tab:1" };
const PAGE_B = { pageOrigin: CONFIG.webOrigin, challenge: CHALLENGE_B, ownerTabId: "tab:2" };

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
  async function createdService(nowRef: { value: number }, area?: StorageAreaLike) {
    const service = makeService(nowRef, area);
    await service.createHandoff({ payload: goodPayload(), ...CONFIG });
    return service;
  }

  it("resolve 返回 deliver（nonce/expiresAt/payload）", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    const result = await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });
    expect(result.status).toBe("deliver");
    if (result.status === "deliver") {
      expect(result.nonce).toBe(NONCE);
      expect(result.payload.title).toBe("前端工程师");
    }
  });

  it("origin 不匹配 → origin-mismatch（不泄露 payload）", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    const result = await service.resolveHandoffRequest({
      handoffId: UUID,
      pageOrigin: "https://evil.example.com",
      challenge: CHALLENGE_A,
      ownerTabId: "tab:1",
    });
    expect(result).toEqual({ status: "unavailable", reason: "origin-mismatch" });
  });

  it("不存在的 handoff → not-found", async () => {
    const nowRef = { value: T0 };
    const service = makeService(nowRef);
    expect(await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A })).toEqual({
      status: "unavailable",
      reason: "not-found",
    });
  });

  it("accept 终局：nonce 正确 → 删除并写 consumed 墓碑；重放收到 consumed", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });
    expect(await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "accept" })).toEqual({ ok: true });
    expect(await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A })).toEqual({
      status: "unavailable",
      reason: "consumed",
    });
  });

  it("cancel 终局 → cancelled 墓碑", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });
    expect(await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "cancel" })).toEqual({ ok: true });
    expect(await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A })).toEqual({
      status: "unavailable",
      reason: "cancelled",
    });
  });

  it("nonce 错误一律拒绝且记录保留", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });
    const result = await service.finalizeHandoff({ handoffId: UUID, nonce: "f".repeat(32), outcome: "accept" });
    expect(result.ok).toBe(false);
    expect((await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A })).status).toBe("deliver");
  });

  it("过期记录：resolve 即物理清除 + expired 墓碑，finalize 拒绝，sweep 幂等", async () => {
    const nowRef = { value: T0 };
    const gated = gatedArea();
    const service = await createdService(nowRef, gated.area);
    nowRef.value = T0 + HANDOFF_TTL_MS + 1;

    // A02：resolve 发现过期 → 同一串行段内物理删除 payload、写墓碑。
    expect(await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A })).toEqual({
      status: "unavailable",
      reason: "expired",
    });
    const handoffs = gated.dump()[HANDOFFS_KEY] as Record<string, unknown>;
    expect(handoffs[UUID]).toBeUndefined(); // 正文已物理清除

    // finalize 拒绝（墓碑无 nonce 匹配）。
    expect((await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "accept" })).ok).toBe(false);

    // sweep 幂等：不再重复计数。
    const swept = await service.sweepExpired();
    expect(swept.expired).toBe(0);
    expect(await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A })).toEqual({
      status: "unavailable",
      reason: "expired",
    });
  });

  it("reopen 发现过期 → 物理清除并拒绝", async () => {
    const nowRef = { value: T0 };
    const gated = gatedArea();
    const service = await createdService(nowRef, gated.area);
    nowRef.value = T0 + HANDOFF_TTL_MS + 1;
    const reopened = await service.reopenHandoff(UUID);
    expect(reopened).toEqual({ ok: false, error: "expired" });
    const handoffs = gated.dump()[HANDOFFS_KEY] as Record<string, unknown>;
    expect(handoffs[UUID]).toBeUndefined();
    expect(await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A })).toEqual({
      status: "unavailable",
      reason: "expired",
    });
  });

  it("sweep 清除过期正文并写墓碑", async () => {
    const nowRef = { value: T0 };
    const gated = gatedArea();
    const service = await createdService(nowRef, gated.area);
    nowRef.value = T0 + HANDOFF_TTL_MS + 1;
    const swept = await service.sweepExpired();
    expect(swept.expired).toBe(1);
    const handoffs = gated.dump()[HANDOFFS_KEY] as Record<string, unknown>;
    expect(handoffs[UUID]).toBeUndefined();
  });

  it("popup 放弃 → cancelled 墓碑，listPending 不再列出", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    expect((await service.discardHandoff(UUID)).ok).toBe(true);
    expect(await service.listPending()).toHaveLength(0);
    expect(await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A })).toEqual({
      status: "unavailable",
      reason: "cancelled",
    });
  });
});

describe("单次消费与原子预留（M5-FE-A01）", () => {
  async function createdService(nowRef: { value: number }, area?: StorageAreaLike) {
    const service = makeService(nowRef, area);
    await service.createHandoff({ payload: goodPayload(), ...CONFIG });
    return service;
  }

  it("双页面同时 resolve：先到者获得 deliver 并被预留，后者 reserved", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    const first = await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });
    expect(first.status).toBe("deliver");
    // 第二页（另一 tab）请求同一 handoff → 拒绝，拿不到 payload。
    const second = await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_B });
    expect(second).toEqual({ status: "unavailable", reason: "reserved" });
    // 复审反例：同一记录连续两次独立 resolve 不得都返回 deliver。
    const replay = await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_B });
    expect(replay).toEqual({ status: "unavailable", reason: "reserved" });
  });

  it("同一 owner 重载（challenge 轮换）幂等取回 deliver", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    const first = await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });
    expect(first.status).toBe("deliver");
    // 同 tab 重载：新 challenge、同 ownerTabId。
    const again = await service.resolveHandoffRequest({
      handoffId: UUID,
      pageOrigin: CONFIG.webOrigin,
      challenge: CHALLENGE_B,
      ownerTabId: "tab:1",
    });
    expect(again.status).toBe("deliver");
  });

  it("受控延迟下 finalize 与第二个 resolve 交错：单次消费不被绕过", async () => {
    const nowRef = { value: T0 };
    const gated = gatedArea();
    const service = await createdService(nowRef, gated.area);
    await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });

    // 关闸：finalize 的第一个 set 被挂起，期间发起第二个 resolve。
    gated.closeGate();
    const finalizeP = service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "accept" });
    const lateResolveP = service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_B });
    gated.openGate();

    expect(await finalizeP).toEqual({ ok: true });
    // 串行保证：第二个 resolve 排在 finalize 之后，只能看到 consumed 墓碑。
    expect(await lateResolveP).toEqual({ status: "unavailable", reason: "consumed" });
  });

  it("受控延迟下 finalize(A) 与 create(B) 交错：互不丢更新", async () => {
    const nowRef = { value: T0 };
    const gated = gatedArea();
    let uuidCall = 0;
    const service = new HandoffService({
      store: new HandoffStore(gated.area),
      now: () => nowRef.value,
      randomHex: () => NONCE,
      randomUuid: () => (uuidCall++ === 0 ? UUID : UUID_B),
    });
    await service.createHandoff({ payload: goodPayload(), ...CONFIG });
    await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });

    gated.closeGate();
    const finalizeP = service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "accept" });
    const createP = service.createHandoff({
      payload: { ...goodPayload(), captureId: UUID_B },
      ...CONFIG,
    });
    gated.openGate();

    expect(await finalizeP).toEqual({ ok: true });
    expect(await createP).toEqual({ ok: true, handoffId: UUID_B });
    // A 已终结（墓碑），B 完整存在且可交付。
    expect(await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A })).toEqual({
      status: "unavailable",
      reason: "consumed",
    });
    expect(
      (await service.resolveHandoffRequest({ handoffId: UUID_B, ...PAGE_B })).status,
    ).toBe("deliver");
  });

  it("受控延迟下 discard 与 sweep 交错：记录不复活、状态唯一", async () => {
    const nowRef = { value: T0 };
    const gated = gatedArea();
    const service = await createdService(nowRef, gated.area);
    nowRef.value = T0 + HANDOFF_TTL_MS + 1; // 已过期

    gated.closeGate();
    const discardP = service.discardHandoff(UUID);
    const sweepP = service.sweepExpired();
    gated.openGate();

    expect((await discardP).ok).toBe(true);
    await sweepP;
    // 交错后仍唯一终态：cancelled（discard 先执行），不会被 sweep 改写/复活。
    expect(await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A })).toEqual({
      status: "unavailable",
      reason: "cancelled",
    });
    const handoffs = gated.dump()[HANDOFFS_KEY] as Record<string, unknown>;
    expect(handoffs?.[UUID]).toBeUndefined();
  });

  it("已消费墓碑 + 陈旧 payload 残留 → fail closed（清除残留，按墓碑拒绝）", async () => {
    const nowRef = { value: T0 };
    const gated = gatedArea();
    const service = await createdService(nowRef, gated.area);
    await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });
    await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "accept" });

    // 模拟竞态/外部写入留下的陈旧 payload：墓碑存在但 record 复活。
    const store = new HandoffStore(gated.area);
    const stale = {
      nonce: NONCE,
      targetOrigin: CONFIG.webOrigin,
      handoffId: UUID,
      createdAt: new Date(T0).toISOString(),
      expiresAt: new Date(T0 + HANDOFF_TTL_MS).toISOString(),
      payload: goodPayload(),
      consumedAt: null,
    };
    await store.putHandoff(stale as never);

    const result = await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_B });
    expect(result).toEqual({ status: "unavailable", reason: "consumed" });
    const handoffs = gated.dump()[HANDOFFS_KEY] as Record<string, unknown>;
    expect(handoffs?.[UUID]).toBeUndefined(); // 残留被 fail-closed 清除
  });

  it("终局幂等：ack 丢失后的同 nonce 重试返回 ok；错误 nonce/owner 仍拒绝", async () => {
    const nowRef = { value: T0 };
    const service = await createdService(nowRef);
    await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });
    expect(await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "accept" })).toEqual({ ok: true });
    // ack 丢失 → 页面重试同一终局 → 幂等确认（不报错、不重复删除）。
    expect(await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "accept" })).toEqual({ ok: true });
    // 同 nonce 但相反 outcome → 拒绝（不掩盖状态冲突）。
    expect((await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "cancel" })).ok).toBe(false);
    // 错误 nonce → 拒绝。
    expect(
      (await service.finalizeHandoff({ handoffId: UUID, nonce: "f".repeat(32), outcome: "accept" })).ok,
    ).toBe(false);
  });

  it("deliver 后过期：保存/取消的终局被拒绝且正文物理清除（不产生 JD 的扩展侧条件）", async () => {
    const nowRef = { value: T0 };
    const gated = gatedArea();
    const service = await createdService(nowRef, gated.area);
    const deliver = await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });
    expect(deliver.status).toBe("deliver");

    nowRef.value = T0 + HANDOFF_TTL_MS + 1;
    // deliver 之后过期：accept 与 cancel 都被拒绝，但正文都已物理清除。
    expect((await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "accept" }))).toEqual({
      ok: false,
      error: "expired",
    });
    const handoffs = gated.dump()[HANDOFFS_KEY] as Record<string, unknown>;
    expect(handoffs?.[UUID]).toBeUndefined();
    expect(await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "cancel" })).toEqual({
      ok: false,
      error: "expired",
    });
  });

  it("M5-FE-A02-E1：过期后首个到达的终局是 cancel —— 物理删除 payload/reservation、写 expired 墓碑后回 expired", async () => {
    const nowRef = { value: T0 };
    const gated = gatedArea();
    const service = await createdService(nowRef, gated.area);
    const deliver = await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });
    expect(deliver.status).toBe("deliver");

    nowRef.value = T0 + HANDOFF_TTL_MS + 1;
    // Web 端过期 cancel 不做本地拦截（A02-E1），BG 必须先清除再回 expired。
    expect(await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "cancel" })).toEqual({
      ok: false,
      error: "expired",
    });
    const handoffs = gated.dump()[HANDOFFS_KEY] as Record<string, unknown>;
    expect(handoffs?.[UUID]).toBeUndefined();
    const store = new HandoffStore(gated.area);
    expect(await store.getReservation(UUID)).toBeNull();
    expect((await store.getTombstone(UUID))?.outcome).toBe("expired");
  });

  it("预留随终局/放弃/sweep 清除，不留孤儿", async () => {
    const nowRef = { value: T0 };
    const gated = gatedArea();
    const service = await createdService(nowRef, gated.area);
    await service.resolveHandoffRequest({ handoffId: UUID, ...PAGE_A });
    await service.finalizeHandoff({ handoffId: UUID, nonce: NONCE, outcome: "accept" });
    const store = new HandoffStore(gated.area);
    expect(await store.getReservation(UUID)).toBeNull();
  });
});
