/**
 * Secrets gateway — the ONLY access path to `jdlens-secrets-v2`
 * (TRD §5.1, M0-Frontend-Contract-Review §5.1/§5.3).
 *
 * Exposes exactly five capabilities: write provider configs, patch them
 * (key-preserving update), read them back MASKED, delete them, and a single
 * deliberate request-time key channel
 * (`getApiKey`) that exists so an outgoing AI request can carry the user's
 * BYO key (PRD D-004/F12). Outside that channel the full API key never
 * leaves this module. The secrets database is excluded from backups,
 * diagnostics and logs.
 *
 * Security honesty (TRD §5.1): a browser cannot isolate secrets from other
 * code running under the same site profile. Records are plaintext IndexedDB
 * rows in a separate database — a boundary of discipline, not encryption.
 * Nothing in this module may claim otherwise.
 */
import {
  createRevisionBroadcaster,
  type RevisionBroadcaster,
} from "../broadcast.js";
import { SecretsDatabase, type SecretsDatabaseOptions } from "../db/secrets.js";
import type {
  ProviderCapability,
  ProviderConfigMasked,
  ProviderConfigRecord,
} from "../types.js";

/** Fields accepted on write. `apiKey` is stored raw in the secrets DB only. */
export interface ProviderConfigInput {
  id: string;
  providerId: string;
  displayName: string;
  baseUrl: string | null;
  model: string;
  apiKey: string;
  isDefault: boolean;
  /** F12: omit to preserve the stored values when replacing a config. */
  capabilities?: ProviderCapability[];
  lastTestedAt?: string | null;
}

/**
 * Partial update (F12). Every field is optional; `apiKey` omitted (undefined)
 * KEEPS the stored key, so editing metadata never silently drops the user's
 * key. Pass an explicit `apiKey` value only when the user typed a new one.
 */
export interface ProviderConfigUpdate {
  displayName?: string;
  baseUrl?: string | null;
  model?: string;
  apiKey?: string;
  isDefault?: boolean;
  capabilities?: ProviderCapability[];
  lastTestedAt?: string | null;
}

/** Masks a key for display: shows at most the last 4 characters. */
export function maskApiKey(apiKey: string): string {
  if (apiKey.length === 0) return "";
  const tail = apiKey.slice(-4);
  return `••••${tail}`;
}

function toMasked(record: ProviderConfigRecord): ProviderConfigMasked {
  return {
    id: record.id,
    providerId: record.providerId,
    displayName: record.displayName,
    baseUrl: record.baseUrl,
    model: record.model,
    hasApiKey: record.apiKey.length > 0,
    apiKeyPreview: maskApiKey(record.apiKey),
    isDefault: record.isDefault,
    capabilities: record.capabilities ?? [],
    lastTestedAt: record.lastTestedAt ?? null,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

export interface SecretsGatewayOptions extends SecretsDatabaseOptions {
  broadcaster?: RevisionBroadcaster;
  now?: () => string;
}

export class SecretsGateway {
  /**
   * ECMAScript-private: the raw Dexie instance is unreachable from outside
   * this class, at compile time AND at runtime — the only way in or out of
   * the secrets store is a masked/write/lifecycle method below.
   */
  #db: SecretsDatabase;
  private readonly broadcaster: RevisionBroadcaster;
  private readonly now: () => string;

  constructor(options: SecretsGatewayOptions = {}) {
    const { broadcaster, now, ...dbOptions } = options;
    this.#db = new SecretsDatabase(dbOptions);
    this.broadcaster = broadcaster ?? createRevisionBroadcaster();
    this.now = now ?? (() => new Date().toISOString());
  }

  /**
   * Creates or replaces a provider config. `isDefault` is GLOBAL (PRD F12
   * "一个默认配置"): setting it demotes every OTHER config — across all
   * providers — in the same transaction. `capabilities`/`lastTestedAt` are
   * preserved from the stored row when the input omits them.
   */
  async putProviderConfig(input: ProviderConfigInput): Promise<ProviderConfigMasked> {
    const table = this.#db.providerConfigs;
    const record = await this.#db.transaction("rw", table, async () => {
      const existing = await table.get(input.id);
      const timestamp = this.now();
      if (input.isDefault) {
        await this.demoteOtherDefaults(table, input.id, timestamp);
      }
      const record: ProviderConfigRecord = {
        ...input,
        capabilities: input.capabilities ?? existing?.capabilities,
        lastTestedAt:
          input.lastTestedAt !== undefined
            ? input.lastTestedAt
            : (existing?.lastTestedAt ?? null),
        createdAt: existing?.createdAt ?? timestamp,
        updatedAt: timestamp,
      };
      await table.put(record);
      return record;
    });
    return toMasked(record);
  }

  /**
   * Minimal partial update (F12): metadata edits and connection-test
   * write-back. `apiKey` omitted from the patch KEEPS the stored key — the
   * settings editor never resubmits the old key, so this is the only safe
   * update path. Setting `isDefault: true` demotes every other config
   * globally, same as putProviderConfig. Returns undefined when the id is
   * unknown.
   */
  async updateProviderConfig(
    id: string,
    patch: ProviderConfigUpdate,
  ): Promise<ProviderConfigMasked | undefined> {
    const table = this.#db.providerConfigs;
    const record = await this.#db.transaction("rw", table, async () => {
      const existing = await table.get(id);
      if (!existing) return undefined;
      const timestamp = this.now();
      if (patch.isDefault) {
        await this.demoteOtherDefaults(table, id, timestamp);
      }
      const next: ProviderConfigRecord = {
        ...existing,
        ...(patch.displayName !== undefined ? { displayName: patch.displayName } : {}),
        ...(patch.baseUrl !== undefined ? { baseUrl: patch.baseUrl } : {}),
        ...(patch.model !== undefined ? { model: patch.model } : {}),
        ...(patch.apiKey !== undefined ? { apiKey: patch.apiKey } : {}),
        ...(patch.isDefault !== undefined ? { isDefault: patch.isDefault } : {}),
        ...(patch.capabilities !== undefined ? { capabilities: patch.capabilities } : {}),
        ...(patch.lastTestedAt !== undefined ? { lastTestedAt: patch.lastTestedAt } : {}),
        updatedAt: timestamp,
      };
      await table.put(next);
      return next;
    });
    return record ? toMasked(record) : undefined;
  }

  /** Demotes every OTHER default config (global uniqueness, PRD F12). */
  private async demoteOtherDefaults(
    table: SecretsDatabase["providerConfigs"],
    keepId: string,
    timestamp: string,
  ): Promise<void> {
    const all = await table.toArray();
    for (const sibling of all) {
      if (sibling.id !== keepId && sibling.isDefault) {
        await table.put({ ...sibling, isDefault: false, updatedAt: timestamp });
      }
    }
  }

  /** Masked read by id. The full key is never returned. */
  async getMasked(id: string): Promise<ProviderConfigMasked | undefined> {
    const record = await this.#db.providerConfigs.get(id);
    return record ? toMasked(record) : undefined;
  }

  /** Masked listing, optionally filtered by providerId. */
  async listMasked(providerId?: string): Promise<ProviderConfigMasked[]> {
    const records = providerId
      ? await this.#db.providerConfigs.where("providerId").equals(providerId).toArray()
      : await this.#db.providerConfigs.toArray();
    return records.map(toMasked);
  }

  /**
   * Request-time key channel (F12): returns the raw key so the current
   * outgoing AI request can authenticate. Callers may use the result ONLY as
   * the Authorization bearer of that request — never persist it, log it,
   * mirror it into UI state, or include it in backups or error details
   * (PRD F12, TRD §0.2.4). Masked reads remain the default; this is the
   * single deliberate exception that makes BYO-key requests possible.
   */
  async getApiKey(id: string): Promise<string | null> {
    const record = await this.#db.providerConfigs.get(id);
    return record && record.apiKey.length > 0 ? record.apiKey : null;
  }

  /** Deletes a provider config; returns whether a row was removed. */
  async deleteProviderConfig(id: string): Promise<boolean> {
    const table = this.#db.providerConfigs;
    return this.#db.transaction("rw", table, async () => {
      const existing = await table.get(id);
      if (!existing) return false;
      await table.delete(id);
      return true;
    });
  }

  /** Wipes the secrets database (user-initiated site-data reset). */
  async clearAll(): Promise<void> {
    await this.#db.providerConfigs.clear();
    this.broadcaster.publish({ kind: "data-cleared", scope: "secrets" });
  }

  close(): void {
    this.broadcaster.close();
    this.#db.close();
  }
}

export function createSecretsGateway(options: SecretsGatewayOptions = {}): SecretsGateway {
  return new SecretsGateway(options);
}
