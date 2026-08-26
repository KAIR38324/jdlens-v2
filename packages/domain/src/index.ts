/**
 * Public entry point of @jdlens/domain: pure, IO-free business rules.
 * No React, HTTP, or IndexedDB imports are allowed in this package.
 */
export {
  BACKUP_EXCLUSIONS,
  buildBackupPackage,
  canonicalStringify,
  verifyBackupPackage,
} from "./backup.js";
export type {
  BackupDependencyCheck,
  BackupPackage,
  BuildBackupPackageInput,
  HashFn,
  SchemaValidator,
  VerifyBackupOptions,
  VerifyBackupResult,
} from "./backup.js";
export {
  RELATIONS,
  buildDependencyGraph,
  findDanglingReferences,
  planDeletion,
} from "./dependencies.js";
export type {
  DeletionOption,
  DeletionPlan,
  DependencyEdge,
  DependencyGraph,
  DependentImpact,
  RelationSpec,
} from "./dependencies.js";
export {
  COLLECTION_SCHEMA_TITLES,
  ENTITY_COLLECTION_KEYS,
  emptyEntityCollection,
} from "./types.js";
export type {
  Activity,
  Application,
  ApplicationEvent,
  BaseEntity,
  EntityCollection,
  EntityCollectionKey,
  EntityMeta,
  JD,
  LinkedAssetSnapshot,
  MockInterviewSession,
  Question,
  Resume,
  ResumeVariant,
  SelfIntroDraft,
  ViewConfig,
} from "./types.js";
