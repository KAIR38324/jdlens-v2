/**
 * Handoff 生命周期核心（ADR §3/§4/§6），与 chrome.* 解耦：所有副作用经
 * 注入的 store 与时间/随机源完成，BG 与测试共享同一实现。
 *
 * M5-FE-A01/A02 收口：
 * - 所有生命周期操作（create/resolve/finalize/discard/reopen/sweep）经同一
 *   promise 链串行执行，整表 get→set 之间不会与另一操作交错（丢更新/复活
 *   在 SW 单例内结构性不可能）；
 * - 首次合法 resolve 在同一串行段内原子写入 reservation（owner = 发送者
 *   tabId + pageOrigin），此后其他 owner 的 resolve 一律 `reserved` 拒绝，
 *   同一 owner 幂等返回 deliver（页面重载/challenge 轮换不受影响）；
 * - 墓碑优先于可疑 payload：record 与 tombstone 同时存在时先物理删除
 *   record 再按墓碑拒绝；已消费/取消/过期记录不会被竞态复活；
 * - 终局幂等：finalize 成功后墓碑携带 nonce，ack 丢失后的同 nonce 同
 *   outcome 重试返回 ok（重新生成 ack），不重复删除、不报错；
 * - 过期即清除（M5-FE-A02）：resolve/reopen/finalize 遇到过期记录时物理
 *   删除 payload 与 reservation、写 expired 墓碑后再返回。
 */
import type { CapturePayload } from "@jdlens/contract-client/generated";
import {
  validateCapturePayload,
  validateExtensionHandoff,
  describeErrors,
} from "../generated/validators";
import { isTrustedWebOrigin } from "./web-origin";
import type { ExtensionHandoffRecord, HandoffStore } from "./handoff-store";

export const HANDOFF_TTL_MS = 10 * 60 * 1000;
/** 墓碑保留时长：短于它则重放仍能拿到准确拒绝原因（ADR §1「短期墓碑」）。 */
export const TOMBSTONE_TTL_MS = 60 * 60 * 1000;

export interface HandoffServiceDeps {
  store: HandoffStore;
  now?: () => number;
  randomHex?: (byteLength: number) => string;
  randomUuid?: () => string;
}

export type UnavailableReason =
  | "not-found"
  | "consumed"
  | "cancelled"
  | "expired"
  | "origin-mismatch"
  /** 已被另一 owner（tab/页面）预留，单次消费边界（M5-FE-A01）。 */
  | "reserved";

export type ResolveResult =
  | { status: "deliver"; nonce: string; expiresAt: string; payload: CapturePayload }
  | { status: "unavailable"; reason: UnavailableReason };

export type FinalizeResult = { ok: true } | { ok: false; error: string };

export class HandoffService {
  private readonly now: () => number;
  private readonly randomHex: (byteLength: number) => string;
  private readonly randomUuid: () => string;
  /** 串行生命周期链：任何时刻最多一个状态读写段在执行。 */
  private queue: Promise<void> = Promise.resolve();

  constructor(private readonly deps: HandoffServiceDeps) {
    this.now = deps.now ?? (() => Date.now());
    this.randomHex =
      deps.randomHex ??
      ((byteLength: number) => {
        const bytes = new Uint8Array(byteLength);
        crypto.getRandomValues(bytes);
        return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
      });
    this.randomUuid = deps.randomUuid ?? (() => crypto.randomUUID());
  }

  private get store(): HandoffStore {
    return this.deps.store;
  }

  /** 把操作挂到串行链尾；前序操作失败不影响后续。 */
  private serialized<T>(op: () => Promise<T>): Promise<T> {
    const run = this.queue.then(op);
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  /** ADR §3：校验 origin 可信 + payload 过冻结 Schema → 建 record 入库。 */
  async createHandoff(input: {
    payload: CapturePayload;
    webOrigin: string;
    devLoopbackAcknowledged: boolean;
  }): Promise<{ ok: true; handoffId: string } | { ok: false; error: string }> {
    const trust = isTrustedWebOrigin(input.webOrigin, input.devLoopbackAcknowledged);
    if (!trust.trusted || trust.origin === null) {
      return { ok: false, error: trust.reason ?? "webOrigin 不可信" };
    }
    if (!validateCapturePayload(input.payload)) {
      return {
        ok: false,
        error: `CapturePayload 未通过冻结校验: ${describeErrors(validateCapturePayload).join("; ")}`,
      };
    }
    const createdMs = this.now();
    const record: ExtensionHandoffRecord = {
      nonce: this.randomHex(16),
      targetOrigin: trust.origin,
      handoffId: this.randomUuid(),
      createdAt: new Date(createdMs).toISOString(),
      expiresAt: new Date(createdMs + HANDOFF_TTL_MS).toISOString(),
      payload: input.payload,
      consumedAt: null,
    };
    if (!validateExtensionHandoff(record)) {
      return {
        ok: false,
        error: `ExtensionHandoff 未通过冻结校验: ${describeErrors(validateExtensionHandoff).join("; ")}`,
      };
    }
    return this.serialized(async () => {
      await this.store.putHandoff(record);
      return { ok: true as const, handoffId: record.handoffId };
    });
  }

  /**
   * 物理清除一条记录：删 payload、删预留、写墓碑。所有「发现记录已终结」
   * 的路径共用这一出口，确保正文不会被遗留（M5-FE-A02）。
   */
  private async terminateRecord(
    record: ExtensionHandoffRecord,
    outcome: "consumed" | "cancelled" | "expired",
    nonce?: string,
  ): Promise<void> {
    await this.store.deleteHandoff(record.handoffId);
    await this.store.deleteReservation(record.handoffId);
    await this.store.putTombstone(record.handoffId, {
      outcome,
      at: new Date(this.now()).toISOString(),
      ...(nonce !== undefined ? { nonce } : {}),
    });
  }

  /**
   * ADR §4.2/§4.7：CSW 代 PAGE 请求记录。首次合法请求在同一串行段内原子
   * 预留给唯一 owner；墓碑优先于可疑 payload（M5-FE-A01）。
   */
  async resolveHandoffRequest(input: {
    handoffId: string;
    pageOrigin: string;
    /** 本次 ready 广播的 challenge（回显诊断用；owner 判定见 ownerTabId）。 */
    challenge: string;
    /** BG 以消息发送者 tabId 确定的 owner；同一 tab 重载后保持稳定。 */
    ownerTabId: string;
  }): Promise<ResolveResult> {
    return this.serialized(async () => {
      const [record, tombstone] = await Promise.all([
        this.store.getHandoff(input.handoffId),
        this.store.getTombstone(input.handoffId),
      ]);
      // 墓碑优先：可疑的残留 payload 先物理清除，再按墓碑原因拒绝。
      if (tombstone) {
        if (record) await this.terminateRecordQuietly(record);
        const reason: UnavailableReason =
          tombstone.outcome === "consumed"
            ? "consumed"
            : tombstone.outcome === "cancelled"
              ? "cancelled"
              : "expired";
        return { status: "unavailable", reason };
      }
      if (!record) return { status: "unavailable", reason: "not-found" };
      if (record.targetOrigin !== input.pageOrigin) {
        return { status: "unavailable", reason: "origin-mismatch" };
      }
      if (record.consumedAt !== null) {
        await this.terminateRecord(record, "consumed");
        return { status: "unavailable", reason: "consumed" };
      }
      if (Date.parse(record.expiresAt) <= this.now()) {
        // A02：过期即物理清除正文并写墓碑，而不是仅报告 expired。
        await this.terminateRecord(record, "expired");
        return { status: "unavailable", reason: "expired" };
      }

      const reservation = await this.store.getReservation(input.handoffId);
      if (reservation) {
        const sameOwner =
          reservation.ownerTabId === input.ownerTabId &&
          reservation.pageOrigin === input.pageOrigin;
        if (!sameOwner) return { status: "unavailable", reason: "reserved" };
        // 同一 owner 幂等 deliver（页面重载 / challenge 轮换后的重试）。
        return {
          status: "deliver",
          nonce: record.nonce,
          expiresAt: record.expiresAt,
          payload: record.payload,
        };
      }

      await this.store.putReservation(input.handoffId, {
        ownerTabId: input.ownerTabId,
        pageOrigin: input.pageOrigin,
        challenge: input.challenge,
        at: new Date(this.now()).toISOString(),
      });
      return {
        status: "deliver",
        nonce: record.nonce,
        expiresAt: record.expiresAt,
        payload: record.payload,
      };
    });
  }

  /** 残留 record 的静默清除（墓碑已存在时）：不覆盖既有墓碑。 */
  private async terminateRecordQuietly(record: ExtensionHandoffRecord): Promise<void> {
    await this.store.deleteHandoff(record.handoffId);
    await this.store.deleteReservation(record.handoffId);
  }

  /**
   * ADR §4.6：accept/cancel 终局 —— nonce 与状态核对后物理删除 payload
   * 并写携带 nonce 的墓碑。ack 丢失后的同 nonce 同 outcome 重试幂等返回
   * ok（M5-FE-A01）；过期记录先清除再拒绝（M5-FE-A02）。
   */
  async finalizeHandoff(input: {
    handoffId: string;
    nonce: string;
    outcome: "accept" | "cancel";
  }): Promise<FinalizeResult> {
    const expectedOutcome = input.outcome === "accept" ? "consumed" : "cancelled";
    return this.serialized(async () => {
      const [record, tombstone] = await Promise.all([
        this.store.getHandoff(input.handoffId),
        this.store.getTombstone(input.handoffId),
      ]);
      if (!record) {
        if (!tombstone) return { ok: false as const, error: "not-found" };
        // 幂等重试：同一终局已成功过 → 重新确认，让页面收敛到成功态。
        if (tombstone.nonce === input.nonce && tombstone.outcome === expectedOutcome) {
          return { ok: true as const };
        }
        return { ok: false as const, error: tombstone.outcome };
      }
      if (record.nonce !== input.nonce) return { ok: false as const, error: "nonce-mismatch" };
      if (record.consumedAt !== null) {
        await this.terminateRecord(record, "consumed");
        return { ok: false as const, error: "consumed" };
      }
      if (Date.parse(record.expiresAt) <= this.now()) {
        await this.terminateRecord(record, "expired");
        return { ok: false as const, error: "expired" };
      }
      await this.terminateRecord(record, expectedOutcome, input.nonce);
      return { ok: true as const };
    });
  }

  /** popup 主动放弃待交接记录（ADR §4.9）。 */
  async discardHandoff(handoffId: string): Promise<{ ok: boolean }> {
    return this.serialized(async () => {
      const record = await this.store.getHandoff(handoffId);
      if (!record) return { ok: false as const };
      await this.terminateRecord(record, "cancelled");
      return { ok: true as const };
    });
  }

  /**
   * popup 重新打开交接页（ADR §4.9）：发现过期记录时同样物理清除 +
   * expired 墓碑（M5-FE-A02），成功时返回目标 origin 供 BG 开 tab。
   */
  async reopenHandoff(
    handoffId: string,
  ): Promise<{ ok: true; targetOrigin: string } | { ok: false; error: string }> {
    return this.serialized(async () => {
      const record = await this.store.getHandoff(handoffId);
      if (!record) return { ok: false as const, error: "not-found" };
      if (Date.parse(record.expiresAt) <= this.now()) {
        await this.terminateRecord(record, "expired");
        return { ok: false as const, error: "expired" };
      }
      return { ok: true as const, targetOrigin: record.targetOrigin };
    });
  }

  /** ADR §4.8：TTL 扫描 —— 过期记录物理清除并写墓碑；顺带清理老墓碑与孤儿预留。 */
  async sweepExpired(): Promise<{ expired: number }> {
    return this.serialized(async () => {
      const nowMs = this.now();
      let expired = 0;
      for (const record of await this.store.listHandoffs()) {
        if (Date.parse(record.expiresAt) <= nowMs) {
          await this.terminateRecord(record, "expired");
          expired += 1;
        }
      }
      await this.store.pruneTombstones(new Date(nowMs - TOMBSTONE_TTL_MS).toISOString());
      await this.store.pruneOrphanReservations();
      return { expired };
    });
  }

  async listPending(): Promise<
    { handoffId: string; title: string; company: string; createdAt: string; expiresAt: string }[]
  > {
    const nowMs = this.now();
    return (await this.store.listHandoffs())
      .filter((record) => Date.parse(record.expiresAt) > nowMs && record.consumedAt === null)
      .map((record) => ({
        handoffId: record.handoffId,
        title: record.payload.title,
        company: record.payload.company,
        createdAt: record.createdAt,
        expiresAt: record.expiresAt,
      }))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  }
}
