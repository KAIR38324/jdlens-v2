/**
 * Public API of @jdlens/local-data (M0).
 *
 * UI and domain services must go through the gateways — never touch Dexie
 * tables directly (TRD §5.4). Out of scope for M0: backup ZIP I/O, search
 * tokenization worker, UI logic.
 */
export {
  BUSINESS_DB_NAME,
  BUSINESS_MIGRATIONS,
  BUSINESS_SCHEMA_V1,
  BUSINESS_SCHEMA_VERSION,
  BusinessDatabase,
} from "./db/business.js";
export type { BusinessDatabaseOptions } from "./db/business.js";
export {
  SECRETS_DB_NAME,
  SECRETS_SCHEMA_V1,
  SecretsDatabase,
} from "./db/secrets.js";
export type { SecretsDatabaseOptions } from "./db/secrets.js";

export {
  BusinessGateway,
  createBusinessGateway,
} from "./gateways/business.js";
export type { BusinessGatewayOptions } from "./gateways/business.js";
export {
  SecretsGateway,
  createSecretsGateway,
  maskApiKey,
} from "./gateways/secrets.js";
export type { ProviderConfigInput, SecretsGatewayOptions } from "./gateways/secrets.js";

export {
  META_SCHEMA_VERSION_KEY,
  applyMigrations,
  migrationCheckpointKey,
  readMigrationCheckpoint,
  readSchemaVersion,
} from "./migrations.js";
export type {
  ApplyMigrationsOptions,
  Migration,
  MigrationCheckpoint,
} from "./migrations.js";

export {
  LOCAL_DATA_CHANNEL,
  createRevisionBroadcaster,
} from "./broadcast.js";
export type {
  BroadcastHandler,
  LocalDataBroadcastMessage,
  RevisionBroadcaster,
} from "./broadcast.js";

export {
  EntityValidationError,
  contractValidator,
  resolveValidator,
} from "./validation.js";
export type { EntityValidationIssue, EntityValidator } from "./validation.js";

export { META_MIRROR_KEYS } from "./types.js";
export type {
  CollectionEntityMap,
  CreateExists,
  CreateOk,
  CreateResult,
  EntityCollectionKey,
  EntityRow,
  MetaRow,
  ProviderConfigMasked,
  ProviderConfigRecord,
  RevisionConflict,
  SearchDocumentRow,
  TaskStateRow,
  UpdateConflict,
  UpdateNotFound,
  UpdateOk,
  UpdateResult,
} from "./types.js";
