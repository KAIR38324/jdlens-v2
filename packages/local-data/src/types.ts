/**
 * Shared record/result types for @jdlens/local-data.
 *
 * Storage model note: frozen v2 contract entities nest identity/version fields
 * under `meta` (EntityMeta), while the frozen IndexedDB v1 index table
 * (M0-Frontend-Contract-Review §5.2) declares top-level key paths
 * (`id`, `updatedAt`, `archivedAt`, ...). The gateway reconciles both by
 * mirroring the six EntityMeta fields onto the stored Dexie row at write time
 * and stripping them again on read, so callers only ever see the pure
 * contract-shaped entity.
 */

// Domain structural types come from the @jdlens/domain barrel; no domain
// semantics are duplicated here.
import type {
  Activity,
  Application,
  ApplicationEvent,
  BaseEntity,
  CustomResume,
  EntityCollectionKey,
  EntityMeta,
  JD,
  MockInterviewSession,
  Question,
  Resume,
  ResumeVariant,
  SelfIntroDraft,
  ViewConfig,
} from "@jdlens/domain";
import type { ResumeVersion } from "@jdlens/contract-client/resume-history";

export type { EntityCollectionKey };

/** Collection key -> stored entity type (domain structural types). */
export interface CollectionEntityMap {
  customResumes: CustomResume;
  resumes: Resume;
  resumeVariants: ResumeVariant;
  jds: JD;
  applications: Application;
  applicationEvents: ApplicationEvent;
  questions: Question;
  selfIntroDrafts: SelfIntroDraft;
  mockInterviewSessions: MockInterviewSession;
  activities: Activity;
  viewConfigs: ViewConfig;
}

/** EntityMeta fields mirrored to the Dexie row top level for indexing. */
export const META_MIRROR_KEYS = [
  "id",
  "schemaVersion",
  "revision",
  "createdAt",
  "updatedAt",
  "archivedAt",
] as const satisfies readonly (keyof EntityMeta)[];

/** A stored Dexie row: the contract entity plus top-level EntityMeta mirrors. */
export type EntityRow<T extends BaseEntity> = T & Pick<EntityMeta, (typeof META_MIRROR_KEYS)[number]>;

/** Result of a successful CAS update. */
export interface UpdateOk<T extends BaseEntity> {
  status: "ok";
  entity: T;
  revision: number;
}

/**
 * Revision conflict returned when the caller's baseRevision does not match the
 * stored revision. Field semantics align with the frozen ConflictRecord schema
 * (entityType/entityId + local vs incoming timestamps + pending resolution),
 * extended with the expected/actual revision pair. The stored row is left
 * untouched; the caller decides how to resolve (TRD §5.3).
 */
export interface RevisionConflict {
  entityType: EntityCollectionKey;
  entityId: string;
  /** Revision the caller based its edit on. */
  expectedRevision: number;
  /** Revision actually stored (the winner). */
  actualRevision: number;
  /** updatedAt of the stored (local) entity. */
  localUpdatedAt: string;
  /** updatedAt of the caller-supplied (incoming) entity. */
  incomingUpdatedAt: string;
  resolution: "pending";
}

export interface UpdateConflict {
  status: "conflict";
  conflict: RevisionConflict;
}

export interface UpdateNotFound {
  status: "not-found";
  entityId: string;
}

export type UpdateResult<T extends BaseEntity> = UpdateOk<T> | UpdateConflict | UpdateNotFound;

export interface CreateOk<T extends BaseEntity> {
  status: "created";
  entity: T;
}

export interface CreateExists {
  status: "exists";
  entityId: string;
}

export type CreateResult<T extends BaseEntity> = CreateOk<T> | CreateExists;

/** taskStates row (M0-Frontend-Contract-Review §5.2). */
export interface TaskStateRow {
  id: string;
  kind: "wizardDraft" | "importTask" | "matchTask" | "aiTask" | "assemblyTask";
  status: string;
  updatedAt: string;
  expiresAt: string | null;
  /** Opaque task payload (draft form data, task progress, ...). */
  payload: Record<string, unknown>;
}

/** searchDocuments row; entityKey = "{store}:{id}" (M0-Frontend-Contract-Review §5.2). */
export interface SearchDocumentRow {
  entityKey: string;
  tokens: string[];
  updatedAt: string;
}

/** One local search hit: the entity plus the collection it was found in. */
export interface SearchHit {
  collection: EntityCollectionKey;
  entity: CollectionEntityMap[EntityCollectionKey];
}

// ---------------------------------------------------------------------------
// Backup restore (TRD §5.5; F13)
// ---------------------------------------------------------------------------

export type RestoreMode = "merge" | "replace";

/** Conflict decision for one entity in merge mode. */
export type MergeResolution = "keep-existing" | "use-incoming";

/**
 * Approval for the exact local and incoming entity reviewed in a merge
 * conflict. The fingerprints bind complete canonical entities even if another
 * restore changes their contents while retaining the same revisions.
 */
export interface ApprovedConflict {
  collection: EntityCollectionKey;
  entityId: string;
  /** Revision of the local row at decision time. */
  existingRevision: number | null;
  /** Revision of the incoming (backup) entity at decision time. */
  incomingRevision: number;
  existingFingerprint: string;
  incomingFingerprint: string;
  resolution: MergeResolution;
}

export interface RestorePlan {
  mode: RestoreMode;
  versions?: ResumeVersion[];
  expectedHistoryFingerprint?: string;
  /**
   * Merge mode: one approval per conflicting entity, bound to the exact
   * entity pair seen at inspection time. Missing, stale or leftover
   * approvals abort the restore with RestorePlanExpiredError before any
   * write persists.
   */
  approvedConflicts?: ApprovedConflict[];
  /**
   * Test-only fault injection: invoked INSIDE the restore transaction after
   * all writes and the integrity verification. Throwing aborts the
   * transaction, so tests can prove index/integrity/quota-style failures
   * leave the old world intact (integration review B-05). Never used by
   * production callers.
   */
  hooks?: {
    beforeCommit?: (report: RestoreWriteReport) => void | Promise<void>;
  };
}

export interface RestoreWriteReport {
  inserted: number;
  overwritten: number;
  skipped: number;
  /** True when replace mode cleared the previous business data first. */
  cleared: boolean;
  history?: { inserted: number; skipped: number; removed: number };
}

/** meta store row (schemaVersion, lastBackupAt, searchIndexVersion, migration checkpoints). */
export interface MetaRow {
  key: string;
  value: unknown;
}

/**
 * Runtime-detected provider capabilities (F12). Mirrors the frozen
 * AIProviderConfigPublic/ConnectionTestResult capability enum; written back
 * after a successful API-01 connection test.
 */
export type ProviderCapability = "json" | "streaming" | "long-context" | "unknown";

/**
 * providerConfigs row. The API key lives ONLY in the secrets database; this
 * record never leaves `secretsGateway` unmasked (TRD §5.1).
 */
export interface ProviderConfigRecord {
  id: string;
  providerId: string;
  displayName: string;
  baseUrl: string | null;
  model: string;
  /** Web: raw key. Desktop keyProtection=1: opaque OS-protected ciphertext. */
  apiKey: string;
  /** Non-indexed storage metadata, not part of any shared/wire DTO. */
  keyProtection?: number;
  apiKeyPreview?: string;
  isDefault: boolean;
  /**
   * Non-indexed F12 additions (optional so pre-F12 rows stay readable without
   * a Dexie schema upgrade): capabilities detected by the last successful
   * connection test, and when that test ran (null = never tested).
   */
  capabilities?: ProviderCapability[];
  lastTestedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Public, masked view of a provider config; safe for UI and diagnostics. */
export interface ProviderConfigMasked {
  id: string;
  providerId: string;
  displayName: string;
  baseUrl: string | null;
  model: string;
  hasApiKey: boolean;
  /** Masked preview, e.g. "sk-…wxyz". Never the full key. */
  apiKeyPreview: string;
  /** Static recovery code only; never carries the key or native error. */
  keyProtectionError?: "SECRET_PROTECTION_UNAVAILABLE" | "SECRET_ENCRYPT_FAILED" | "SECRET_DECRYPT_FAILED" | "SECRET_INPUT_INVALID";
  isDefault: boolean;
  /** Capabilities from the last successful connection test ([] = none/never). */
  capabilities: ProviderCapability[];
  /** When the last successful connection test ran; null = never tested. */
  lastTestedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// JD rows (F07)
// ---------------------------------------------------------------------------

/**
 * Stored `jds` Dexie row: the contract entity plus the EntityMeta mirrors AND
 * the top-level `sourceUrlHash` declared by the frozen v1 index table
 * (TRD §5.2). The hash is storage-only — computed from the normalized
 * sourceUrl at write time by the gateway (domain hashJdUrl, FNV-1a,
 * non-security dedup key) and stripped again on read, so callers only ever
 * see the pure contract-shaped JD (which is additionalProperties:false).
 * "" is the sentinel for rows without a sourceUrl.
 */
export type JdEntityRow = EntityRow<JD> & { sourceUrlHash: string };
