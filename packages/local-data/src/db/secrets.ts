/**
 * `jdlens-secrets-v2` — provider configurations including API keys
 * (TRD §5.1, M0-Frontend-Contract-Review §5.3).
 *
 * This database is the ONLY place a provider key may be persisted. It is
 * excluded from backups, exports, diagnostics and logs. All access goes
 * through `secretsGateway`, which never returns a full key.
 *
 * Honest security note (TRD §5.1): a browser cannot provide real on-device
 * secret isolation for the same logged-in profile — values are stored in
 * plaintext IndexedDB in Web mode, separated from the business database.
 * Desktop injects an OS protector through the gateway and stores ciphertext
 * plus non-indexed version/masked-preview fields under the same v1 indexes.
 * Business data is not encrypted by this mechanism.
 */
import Dexie, { type Table } from "dexie";
import type { ProviderConfigRecord } from "../types.js";

export const SECRETS_DB_NAME = "jdlens-secrets-v2";

/** Frozen v1 schema (M0-Frontend-Contract-Review §5.3). */
export const SECRETS_SCHEMA_V1: Record<string, string> = {
  providerConfigs: "id, providerId, isDefault, updatedAt",
};

export interface SecretsDatabaseOptions {
  /** Override the database name (tests). */
  name?: string;
}

export class SecretsDatabase extends Dexie {
  providerConfigs!: Table<ProviderConfigRecord, string>;

  constructor(options: SecretsDatabaseOptions = {}) {
    super(options.name ?? SECRETS_DB_NAME);
    this.version(1).stores(SECRETS_SCHEMA_V1);
  }
}
