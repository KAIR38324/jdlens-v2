/**
 * Handoff 生命周期核心（ADR §3/§4/§6），与 chrome.* 解耦：所有副作用经
 * 注入的 store 与时间/随机源完成，BG 与测试共享同一实现。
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

export type UnavailableReason = "not-found" | "consumed" | "cancelled" | "expired" | "origin-mismatch";

export type ResolveResult =
  | { status: "deliver"; nonce: string; expiresAt: string; payload: CapturePayload }
  | { status: "unavailable"; reason: UnavailableReason };

export class HandoffService {
  private readonly now: () => number;
  private readonly randomHex: (byteLength: number) => string;
  private readonly randomUuid: () => string;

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
    await this.store.putHandoff(record);
    return { ok: true, handoffId: record.handoffId };
  }

  /** ADR §4.2/§4.7：CSW 代 PAGE 请求记录；墓碑给出准确的重放拒绝原因。 */
  async resolveHandoffRequest(input: {
    handoffId: string;
    pageOrigin: string;
  }): Promise<ResolveResult> {
    const record = await this.store.getHandoff(input.handoffId);
    if (!record) {
      const tombstone = await this.store.getTombstone(input.handoffId);
      if (tombstone) {
        const reason: UnavailableReason =
          tombstone.outcome === "consumed"
            ? "consumed"
            : tombstone.outcome === "cancelled"
              ? "cancelled"
              : "expired";
        return { status: "unavailable", reason };
      }
      return { status: "unavailable", reason: "not-found" };
    }
    if (record.targetOrigin !== input.pageOrigin) {
      return { status: "unavailable", reason: "origin-mismatch" };
    }
    if (record.consumedAt !== null) {
      return { status: "unavailable", reason: "consumed" };
    }
    if (Date.parse(record.expiresAt) <= this.now()) {
      return { status: "unavailable", reason: "expired" };
    }
    return {
      status: "deliver",
      nonce: record.nonce,
      expiresAt: record.expiresAt,
      payload: record.payload,
    };
  }

  /** ADR §4.6：accept/cancel 终局 —— nonce 与状态核对后删除 payload 并写墓碑。 */
  async finalizeHandoff(input: {
    handoffId: string;
    nonce: string;
    outcome: "accept" | "cancel";
  }): Promise<{ ok: boolean; error?: string }> {
    const record = await this.store.getHandoff(input.handoffId);
    if (!record) return { ok: false, error: "not-found" };
    if (record.nonce !== input.nonce) return { ok: false, error: "nonce-mismatch" };
    if (record.consumedAt !== null) return { ok: false, error: "consumed" };
    if (Date.parse(record.expiresAt) <= this.now()) return { ok: false, error: "expired" };
    await this.store.deleteHandoff(input.handoffId);
    await this.store.putTombstone(input.handoffId, {
      outcome: input.outcome === "accept" ? "consumed" : "cancelled",
      at: new Date(this.now()).toISOString(),
    });
    return { ok: true };
  }

  /** popup 主动放弃待交接记录（ADR §4.9）。 */
  async discardHandoff(handoffId: string): Promise<{ ok: boolean }> {
    const record = await this.store.getHandoff(handoffId);
    if (!record) return { ok: false };
    await this.store.deleteHandoff(handoffId);
    await this.store.putTombstone(handoffId, {
      outcome: "cancelled",
      at: new Date(this.now()).toISOString(),
    });
    return { ok: true };
  }

  /** ADR §4.8：TTL 扫描 —— 过期记录清除并写墓碑；顺带清理老墓碑。 */
  async sweepExpired(): Promise<{ expired: number }> {
    const nowMs = this.now();
    let expired = 0;
    for (const record of await this.store.listHandoffs()) {
      if (Date.parse(record.expiresAt) <= nowMs) {
        await this.store.deleteHandoff(record.handoffId);
        await this.store.putTombstone(record.handoffId, {
          outcome: "expired",
          at: new Date(nowMs).toISOString(),
        });
        expired += 1;
      }
    }
    await this.store.pruneTombstones(new Date(nowMs - TOMBSTONE_TTL_MS).toISOString());
    return { expired };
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
