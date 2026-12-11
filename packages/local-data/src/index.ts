/**
 * Public API of @jdlens/local-data (M0).
 *
 * UI and domain services must go through the gateways — never touch Dexie
 * tables directly (TRD §5.4). To enforce that boundary, the concrete
 * BusinessDatabase / SecretsDatabase classes and the raw ProviderConfigRecord
 * type (which carries the full apiKey) are deliberately NOT exported here;
 * the gateways keep their Dexie instances in ECMAScript-private fields and
 * only expose masked reads, writes and lifecycle operations
 * (M0-Frontend-Contract-Review §5.1/§5.3). Tests may reach the low-level DB
 * classes via intra-package relative imports only.
 * M1 adds: taskStates persistence/recovery, searchDocuments token sync with
 * rebuild, storage-event broadcast fallback and the backup ZIP flow.
 */
export {
  BUSINESS_DB_NAME,
  BUSINESS_MIGRATIONS,
  BUSINESS_SCHEMA_V1,
  BUSINESS_SCHEMA_V2,
  BUSINESS_SCHEMA_VERSION,
} from "./db/business.js";
export type { BusinessDatabaseOptions } from "./db/business.js";
export {
  SECRETS_DB_NAME,
  SECRETS_SCHEMA_V1,
} from "./db/secrets.js";
export type { SecretsDatabaseOptions } from "./db/secrets.js";

export {
  BusinessGateway,
  createBusinessGateway,
  AssemblyTaskError,
  SourceRevisionConflictError,
} from "./gateways/business.js";
export type { BusinessGatewayOptions, SourceRevisionExpectation } from "./gateways/business.js";
export type { AssemblyTaskPayload, AssemblyTaskPatch, AssemblyCommitInput } from "./gateways/business.js";
export {
  SecretsGateway,
  createSecretsGateway,
  maskApiKey,
  SecretProtectionError,
  getSecretProtectionErrorCode,
} from "./gateways/secrets.js";
export type {
  ProviderConfigInput,
  ProviderConfigUpdate,
  SecretsGatewayOptions,
  SecretProtector,
  SecretProtectionErrorCode,
} from "./gateways/secrets.js";

export {
  META_SCHEMA_VERSION_KEY,
  applyMigrations,
  migrationCheckpointKey,
  openWithMigrationCheckpoints,
  prepareMigrationCheckpoints,
  readMigrationCheckpoint,
  readSchemaVersion,
} from "./migrations.js";
export type {
  ApplyMigrationsOptions,
  Migration,
  MigrationCheckpoint,
  MigrationPreparation,
} from "./migrations.js";

export {
  LOCAL_DATA_CHANNEL,
  StorageFallbackBroadcaster,
  createRevisionBroadcaster,
} from "./broadcast.js";
export type {
  BroadcastHandler,
  LocalDataBroadcastMessage,
  RevisionBroadcaster,
  StorageEventLike,
  StorageEventTargetLike,
  StorageLike,
} from "./broadcast.js";

export {
  EntityValidationError,
  contractValidator,
  resolveValidator,
} from "./validation.js";
export type { EntityValidationIssue, EntityValidator } from "./validation.js";

export { META_MIRROR_KEYS } from "./types.js";
export type {
  ApprovedConflict,
  CollectionEntityMap,
  CreateExists,
  CreateOk,
  CreateResult,
  EntityCollectionKey,
  EntityRow,
  JdEntityRow,
  MergeResolution,
  MetaRow,
  ProviderCapability,
  ProviderConfigMasked,
  RestoreMode,
  RestorePlan,
  RestoreWriteReport,
  RevisionConflict,
  SearchDocumentRow,
  SearchHit,
  TaskStateRow,
  UpdateConflict,
  UpdateNotFound,
  UpdateOk,
  UpdateResult,
} from "./types.js";

export { RestorePlanExpiredError, RestoreIntegrityError, TaskStateConflictError } from "./gateways/business.js";
export { HistoryLibraryError } from "./db/business-generation.js";
export { ResumeHistoryError, historyOwnerKey } from "./resume-versions.js";
export type { ResumeVersionOwner, VersionedResume } from "./resume-versions.js";
export type {
  DeleteEntityGraphInput,
  DeleteEntityGraphResult,
  EntitiesCommitResult,
  EntityCommitResult,
  GraphDeleteDependentSpec,
  GraphDeleteUndoEntry,
} from "./gateways/business.js";

export {
  DEFAULT_BACKUP_BUDGETS,
  BackupArchiveError,
  BackupBudgetError,
  parseZipCentralDirectory,
  readBackupArchive,
} from "./backup-archive.js";
export type { BackupBudgets, CentralDirectoryEntry, ParsedZip } from "./backup-archive.js";
export type { ResumeFileCollection, ResumeFileDependencyAction, ResumeFileImportPlan } from "./resume-file.js";

export {
  BACKUP_MANIFEST_PATH,
  BackupInspectionError,
  backupEntityPath,
  backupFileHashKey,
  exportBackupZip,
  inspectBackupPackage,
  inspectBackupZip,
  packBackupPackage,
  packHistoryBackupPackage,
  backupVersions,
  planBackupConflicts,
  planBackupHistory,
  restoreBackupZip,
  sha256Hex,
} from "./backup.js";
export type {
  BackupConflict,
  BackupInspection,
  BackupHistoryPlan,
  BackupManifest,
  BackupPackageInspection,
  ExportBackupOptions,
  ExportedBackup,
  RestoreOptions,
  RestoreResult,
} from "./backup.js";
