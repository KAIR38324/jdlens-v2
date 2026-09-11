/**
 * chrome.storage.local 上的 handoff 持久化（ADR §1）：
 * - `jdlens.config`       → { webOrigin, devLoopbackAcknowledged }
 * - `jdlens.handoffs`     → Record<handoffId, ExtensionHandoff>（冻结 Schema）
 * - `jdlens.tombstones`   → Record<handoffId, Tombstone>（payload 清除后的短期墓碑）
 * - `jdlens.reservations` → Record<handoffId, Reservation>（首次 deliver 的原子预留）
 *
 * record 本体必须严格匹配冻结 ExtensionHandoff Schema（additionalProperties:
 * false），因此预留信息放在独立键，不混入 record（M5-FE-A01）。
 *
 * 存储区通过 StorageAreaLike 注入，测试可用内存实现，BG 用 chrome.storage.local。
 */
import type { CapturePayload } from "@jdlens/contract-client/generated";

export interface ExtensionHandoffRecord {
  nonce: string;
  targetOrigin: string;
  handoffId: string;
  createdAt: string;
  expiresAt: string;
  payload: CapturePayload;
  consumedAt: string | null;
}

export interface Tombstone {
  outcome: "consumed" | "cancelled" | "expired";
  at: string;
  /**
   * 终局 nonce（仅 consumed/cancelled 墓碑携带）：ack 丢失后页面用同一 nonce
   * 重试终局时，BG 据此判定幂等成功并重新给出 ack（M5-FE-A01）。
   */
  nonce?: string;
}

/**
 * 首次合法 deliver 的原子预留（M5-FE-A01）：owner 由 BG 以消息发送者的
 * tabId + pageOrigin 确定，同一 tab 重载（challenge 轮换）仍可幂等取回，
 * 其他 tab/页面的 resolve 一律拒绝（reserved）。
 */
export interface Reservation {
  ownerTabId: string;
  pageOrigin: string;
  challenge: string;
  at: string;
}

export interface StorageAreaLike {
  get(keys: string | string[]): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
}

export const CONFIG_KEY = "jdlens.config";
export const HANDOFFS_KEY = "jdlens.handoffs";
export const TOMBSTONES_KEY = "jdlens.tombstones";
export const RESERVATIONS_KEY = "jdlens.reservations";

export interface StoredConfig {
  webOrigin: string;
  devLoopbackAcknowledged: boolean;
}

export const DEFAULT_CONFIG: StoredConfig = { webOrigin: "", devLoopbackAcknowledged: false };

export class HandoffStore {
  constructor(private readonly area: StorageAreaLike) {}

  async loadConfig(): Promise<StoredConfig> {
    const raw = await this.area.get(CONFIG_KEY);
    const value = raw[CONFIG_KEY] as Partial<StoredConfig> | undefined;
    return {
      webOrigin: typeof value?.webOrigin === "string" ? value.webOrigin : "",
      devLoopbackAcknowledged: value?.devLoopbackAcknowledged === true,
    };
  }

  async saveConfig(config: StoredConfig): Promise<void> {
    await this.area.set({ [CONFIG_KEY]: { ...config } });
  }

  private async loadHandoffs(): Promise<Record<string, ExtensionHandoffRecord>> {
    const raw = await this.area.get(HANDOFFS_KEY);
    return (raw[HANDOFFS_KEY] as Record<string, ExtensionHandoffRecord> | undefined) ?? {};
  }

  private async saveHandoffs(records: Record<string, ExtensionHandoffRecord>): Promise<void> {
    await this.area.set({ [HANDOFFS_KEY]: records });
  }

  async listHandoffs(): Promise<ExtensionHandoffRecord[]> {
    return Object.values(await this.loadHandoffs());
  }

  async getHandoff(handoffId: string): Promise<ExtensionHandoffRecord | null> {
    return (await this.loadHandoffs())[handoffId] ?? null;
  }

  async putHandoff(record: ExtensionHandoffRecord): Promise<void> {
    const records = await this.loadHandoffs();
    records[record.handoffId] = record;
    await this.saveHandoffs(records);
  }

  async deleteHandoff(handoffId: string): Promise<void> {
    const records = await this.loadHandoffs();
    if (handoffId in records) {
      delete records[handoffId];
      await this.saveHandoffs(records);
    }
  }

  private async loadTombstones(): Promise<Record<string, Tombstone>> {
    const raw = await this.area.get(TOMBSTONES_KEY);
    return (raw[TOMBSTONES_KEY] as Record<string, Tombstone> | undefined) ?? {};
  }

  async getTombstone(handoffId: string): Promise<Tombstone | null> {
    return (await this.loadTombstones())[handoffId] ?? null;
  }

  async putTombstone(handoffId: string, tombstone: Tombstone): Promise<void> {
    const tombstones = await this.loadTombstones();
    tombstones[handoffId] = tombstone;
    await this.area.set({ [TOMBSTONES_KEY]: tombstones });
  }

  /** 墓碑随 TTL 扫描一并清除（ADR §1）：删除 at 早于 cutoffMs 的墓碑。 */
  async pruneTombstones(cutoffIso: string): Promise<number> {
    const tombstones = await this.loadTombstones();
    let removed = 0;
    for (const [id, stone] of Object.entries(tombstones)) {
      if (stone.at < cutoffIso) {
        delete tombstones[id];
        removed += 1;
      }
    }
    if (removed > 0) await this.area.set({ [TOMBSTONES_KEY]: tombstones });
    return removed;
  }

  private async loadReservations(): Promise<Record<string, Reservation>> {
    const raw = await this.area.get(RESERVATIONS_KEY);
    return (raw[RESERVATIONS_KEY] as Record<string, Reservation> | undefined) ?? {};
  }

  async getReservation(handoffId: string): Promise<Reservation | null> {
    return (await this.loadReservations())[handoffId] ?? null;
  }

  async putReservation(handoffId: string, reservation: Reservation): Promise<void> {
    const reservations = await this.loadReservations();
    reservations[handoffId] = reservation;
    await this.area.set({ [RESERVATIONS_KEY]: reservations });
  }

  async deleteReservation(handoffId: string): Promise<void> {
    const reservations = await this.loadReservations();
    if (handoffId in reservations) {
      delete reservations[handoffId];
      await this.area.set({ [RESERVATIONS_KEY]: reservations });
    }
  }

  /** sweep 用：删除没有对应 handoff 记录的孤儿预留，返回清理数。 */
  async pruneOrphanReservations(): Promise<number> {
    const [reservations, handoffs, tombstones] = await Promise.all([
      this.loadReservations(),
      this.loadHandoffs(),
      this.loadTombstones(),
    ]);
    let removed = 0;
    for (const id of Object.keys(reservations)) {
      if (!(id in handoffs) || id in tombstones) {
        delete reservations[id];
        removed += 1;
      }
    }
    if (removed > 0) await this.area.set({ [RESERVATIONS_KEY]: reservations });
    return removed;
  }
}
