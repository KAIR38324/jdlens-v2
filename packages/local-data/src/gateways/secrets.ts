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
 * Web records remain plaintext in a separate IndexedDB database (TRD §5.1).
 * Desktop injects an OS protector: only ciphertext and a masked preview are
 * persisted. This does not encrypt business data or isolate an unlocked app
 * from other code running as the same logged-in user.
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

/** Fields accepted on write. Key protection is performed before any write. */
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

export type SecretProtectionErrorCode = NonNullable<ProviderConfigMasked["keyProtectionError"]>;

/** This port has no Electron dependency and never receives a Dexie transaction. */
export interface SecretProtector {
  protect(value: string): Promise<string>;
  unprotect(ciphertext: string): Promise<string>;
}

const PROTECTION_CODES = new Set<SecretProtectionErrorCode>([
  "SECRET_PROTECTION_UNAVAILABLE", "SECRET_ENCRYPT_FAILED", "SECRET_DECRYPT_FAILED", "SECRET_INPUT_INVALID",
]);

/** Never attach native errors, causes, values or ciphertext to this error. */
export class SecretProtectionError extends Error {
  constructor(readonly code: SecretProtectionErrorCode) {
    super(code);
    this.name = "SecretProtectionError";
  }
}

export function getSecretProtectionErrorCode(error: unknown): SecretProtectionErrorCode | undefined {
  try {
    if (error instanceof Error && error.name === "SecretProtectionError" && "code" in error &&
        PROTECTION_CODES.has(error.code as SecretProtectionErrorCode)) {
      return error.code as SecretProtectionErrorCode;
    }
  } catch { /* Untrusted exception properties must not escape the sanitizer. */ }
  return undefined;
}

function protectionFailure(error: unknown, fallback: SecretProtectionErrorCode): SecretProtectionError {
  return new SecretProtectionError(getSecretProtectionErrorCode(error) ?? fallback);
}

function toMasked(record: ProviderConfigRecord, migrationError?: SecretProtectionErrorCode): ProviderConfigMasked {
  const protectedKey = record.keyProtection !== undefined;
  // Never derive a preview from ciphertext or display untrusted stored text.
  const preview = protectedKey
    ? (record.keyProtection === 1 && typeof record.apiKeyPreview === "string" && /^••••.{0,4}$/u.test(record.apiKeyPreview)
        ? record.apiKeyPreview : "••••")
    : maskApiKey(record.apiKey);
  const keyProtectionError = protectedKey && record.keyProtection !== 1
    ? "SECRET_DECRYPT_FAILED" : !protectedKey && record.apiKey ? migrationError : undefined;
  return {
    id: record.id,
    providerId: record.providerId,
    displayName: record.displayName,
    baseUrl: record.baseUrl,
    model: record.model,
    hasApiKey: record.apiKey.length > 0,
    apiKeyPreview: record.apiKey ? preview : "",
    ...(keyProtectionError ? { keyProtectionError } : {}),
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
  /** Omit only in Web mode; an unavailable desktop bridge must reject instead. */
  protector?: SecretProtector;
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
  private readonly protector?: SecretProtector;
  #migration: Promise<void> | null = null;

  constructor(options: SecretsGatewayOptions = {}) {
    const { broadcaster, now, protector, ...dbOptions } = options;
    this.#db = new SecretsDatabase(dbOptions);
    this.broadcaster = broadcaster ?? createRevisionBroadcaster();
    this.now = now ?? (() => new Date().toISOString());
    this.protector = protector;
  }

  private async protectKey(apiKey: string): Promise<Pick<ProviderConfigRecord, "apiKey" | "keyProtection" | "apiKeyPreview">> {
    if (!this.protector || !apiKey) return { apiKey };
    try {
      const ciphertext = await this.protector.protect(apiKey);
      if (typeof ciphertext !== "string" || ciphertext.length === 0 || ciphertext === apiKey) {
        throw new SecretProtectionError("SECRET_ENCRYPT_FAILED");
      }
      return { apiKey: ciphertext, keyProtection: 1, apiKeyPreview: maskApiKey(apiKey) };
    } catch (error) {
      throw protectionFailure(error, "SECRET_ENCRYPT_FAILED");
    }
  }

  /** Snapshot -> IPC outside IDB -> whole-snapshot CAS and one atomic write. */
  private async migratePlaintextKeys(): Promise<void> {
    if (!this.protector) return;
    if (this.#migration) return this.#migration;
    const migrate = async () => {
      const table = this.#db.providerConfigs;
      const snapshot = await table.toArray();
      const legacy = snapshot.filter((row) => row.apiKey && row.keyProtection === undefined);
      if (!legacy.length) return;
      const protectedRows: ProviderConfigRecord[] = [];
      for (const row of legacy) protectedRows.push({ ...row, ...await this.protectKey(row.apiKey) });
      await this.#db.transaction("rw", table, async () => {
        if (JSON.stringify(await table.toArray()) !== JSON.stringify(snapshot)) {
          throw new SecretProtectionError("SECRET_ENCRYPT_FAILED");
        }
        await table.bulkPut(protectedRows);
      });
    };
    const pending = migrate();
    this.#migration = pending;
    try { await pending; } finally { if (this.#migration === pending) this.#migration = null; }
  }

  private async migrateForMaskedRead(): Promise<SecretProtectionErrorCode | undefined> {
    try {
      await this.migratePlaintextKeys();
      return undefined;
    } catch (error) {
      // Keep old rows recoverable when encryption is unavailable. The request
      // channel remains strict; no failure path writes or sends plaintext.
      return getSecretProtectionErrorCode(error) ?? "SECRET_ENCRYPT_FAILED";
    }
  }

  /**
   * Creates or replaces a provider config. `isDefault` is GLOBAL (PRD F12
   * "一个默认配置"): setting it demotes every OTHER config — across all
   * providers — in the same transaction. `capabilities`/`lastTestedAt` are
   * preserved from the stored row when the input omits them.
   */
  async putProviderConfig(input: ProviderConfigInput): Promise<ProviderConfigMasked> {
    const key = await this.protectKey(input.apiKey);
    const table = this.#db.providerConfigs;
    const record = await this.#db.transaction("rw", table, async () => {
      const existing = await table.get(input.id);
      const timestamp = this.now();
      if (input.isDefault) {
        await this.demoteOtherDefaults(table, input.id, timestamp);
      }
      const record: ProviderConfigRecord = {
        ...input,
        ...key,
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
    // IPC must finish before opening the transaction; metadata never decrypts.
    const key = patch.apiKey !== undefined ? await this.protectKey(patch.apiKey) : undefined;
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
        ...(key ? { ...key, keyProtection: key.keyProtection, apiKeyPreview: key.apiKeyPreview } : {}),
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
    const migrationError = await this.migrateForMaskedRead();
    const record = await this.#db.providerConfigs.get(id);
    return record ? toMasked(record, migrationError) : undefined;
  }

  /** Masked listing, optionally filtered by providerId. */
  async listMasked(providerId?: string): Promise<ProviderConfigMasked[]> {
    const migrationError = await this.migrateForMaskedRead();
    const records = providerId
      ? await this.#db.providerConfigs.where("providerId").equals(providerId).toArray()
      : await this.#db.providerConfigs.toArray();
    return records.map((record) => toMasked(record, migrationError));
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
    try { await this.migratePlaintextKeys(); } catch (error) { throw protectionFailure(error, "SECRET_ENCRYPT_FAILED"); }
    const record = await this.#db.providerConfigs.get(id);
    if (!record || !record.apiKey) return null;
    if (record.keyProtection === undefined) {
      // Re-read catches a concurrent legacy writer after the migration CAS.
      if (this.protector) throw new SecretProtectionError("SECRET_ENCRYPT_FAILED");
      return record.apiKey;
    }
    if (record.keyProtection !== 1) throw new SecretProtectionError("SECRET_DECRYPT_FAILED");
    if (!this.protector) throw new SecretProtectionError("SECRET_PROTECTION_UNAVAILABLE");
    try {
      const key = await this.protector.unprotect(record.apiKey);
      if (typeof key !== "string" || !key || key === record.apiKey) throw new SecretProtectionError("SECRET_DECRYPT_FAILED");
      return key;
    } catch (error) {
      throw protectionFailure(error, "SECRET_DECRYPT_FAILED");
    }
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
