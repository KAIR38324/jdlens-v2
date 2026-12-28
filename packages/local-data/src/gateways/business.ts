/**
 * Business entity gateway — the ONLY sanctioned way for UI/domain services to
 * touch `jdlens-business-v2` tables (TRD §5.4: 组件不直连 Dexie 表).
 *
 * Responsibilities:
 * - get / create / update / remove / list / whereEquals per collection;
 * - monotonically increasing `meta.revision` on every write;
 * - compare-and-swap updates: callers pass `baseRevision`; a mismatch returns
 *   a conflict result (semantics aligned with the frozen ConflictRecord) and
 *   NEVER silently overwrites the stored row (TRD §5.3);
 * - contract validation hook before every write (on by default, injectable);
 * - BroadcastChannel notifications after each committed mutation (TRD §5.4).
 *
 * Storage model: rows mirror the six EntityMeta fields to the top level so the
 * frozen v1 index table (which declares `id`, `updatedAt`, ...) resolves; the
 * mirror is stripped on read. See types.ts.
 *
 * Implementation note: the public API is generic over the collection key for
 * caller ergonomics; internally everything flows through a non-generic core
 * typed on BaseEntity, with casts confined to the generic boundary.
 */
import Dexie, { type Table, type Transaction } from "dexie";
import type { Resume, ResumeAssemblyTask, ResumeAssemblyItemLocator } from "@jdlens/contract-client/generated/current";
import { validateCurrentSchema } from "@jdlens/contract-client";
import { isResumeVersion, type ResumeVersion } from "@jdlens/contract-client/resume-history";
import type { BaseEntity, EntityCollection } from "@jdlens/domain";
import {
  ENTITY_COLLECTION_KEYS,
  RELATIONS,
  canonicalStringify,
  emptyEntityCollection,
  assembleResume,
  prepareAssemblyRewrite,
  buildCustomResume,
  computeCompleteness,
} from "@jdlens/domain";
import type { AssemblyRewriteRequest, AssemblyRewriteResult, BuildCustomResumeInput } from "@jdlens/domain";
import { findDanglingReferences } from "@jdlens/domain";
import type { EntityCollectionKey } from "@jdlens/domain";
import { SEARCH_INDEX_VERSION, buildSearchTokens, jdSourceUrlHash, queryTokens } from "@jdlens/domain";
import type { BusinessDatabase, BusinessDatabaseOptions } from "../db/business.js";
import { BusinessGeneration, HistoryLibraryError } from "../db/business-generation.js";
import { inspectBackupPackage, BackupInspectionError } from "../backup.js";
import {
  createRevisionBroadcaster,
  type BroadcastHandler,
  type RevisionBroadcaster,
} from "../broadcast.js";
import {
  EntityValidationError,
  applicationSnapshotIdentityValid,
  resolveValidator,
  type EntityValidator,
} from "../validation.js";
import {
  RESUME_FILE_COLLECTIONS,
  resumeFileCollection,
  type ResumeFileCollection,
  type ResumeFileDependencyAction,
  type ResumeFileImportPlan,
} from "../resume-file.js";
import { sha256Hex } from "../sha256.js";
import { captureResumeVersion, checkHistoryCapacity, historyOwnerKey, ResumeHistoryError, verifyHistoryOwners, type ResumeVersionOwner, type VersionedResume } from "../resume-versions.js";
import type {
  ApprovedConflict,
  CollectionEntityMap,
  CreateResult,
  EntityRow,
  JdEntityRow,
  RestorePlan,
  RestoreWriteReport,
  RevisionConflict,
  SearchDocumentRow,
  SearchHit,
  TaskStateRow,
  UpdateResult,
} from "../types.js";

/**
 * Thrown when a merge restore's approved conflict plan no longer matches the
 * current database/backup state — a conflict appeared, vanished or changed
 * revision after the user confirmed the decisions (F-R3-B01). Thrown either
 * before any write (plan comparison) or INSIDE the restore transaction
 * (in-transaction recheck), so the throw aborts the transaction and nothing
 * persists.
 */
export class RestorePlanExpiredError extends Error {
  readonly differences: string[];

  constructor(differences: string[]) {
    super(`恢复计划已过期：${differences.join("；")}`);
    this.name = "RestorePlanExpiredError";
    this.differences = differences;
  }
}

/**
 * Thrown INSIDE the restore transaction when the post-write verification
 * (dependency graph, replace-mode counts) fails. The throw aborts the Dexie
 * transaction, so data, search documents, taskStates and meta all roll back
 * to the pre-restore world (integration review B-05; F13-AC05).
 */
export class RestoreIntegrityError extends Error {
  constructor(readonly issues: readonly string[]) {
    super(`Restore verification failed: ${issues.slice(0, 3).join("; ")}`);
    this.name = "RestoreIntegrityError";
  }
}

/**
 * Thrown by saveTaskStateCAS when the row's current updatedAt does not match
 * the caller's expectation — another tab/session wrote first. The write is
 * refused; nothing is overwritten silently (F-R2-B04).
 */
export class TaskStateConflictError extends Error {
  constructor(
    readonly taskId: string,
    readonly expectedUpdatedAt: string | null,
    readonly actualUpdatedAt: string | null,
  ) {
    super(
      `TaskState conflict for ${taskId}: expected updatedAt ${expectedUpdatedAt ?? "(none)"}, found ${actualUpdatedAt ?? "(none)"}`,
    );
    this.name = "TaskStateConflictError";
  }
}

/** Result of createEntityAndCommitTask (F-R3-B02). */
export type EntityCommitResult =
  | { status: "created"; entityId: string }
  | { status: "exists"; entityId: string };

/** Result of createEntitiesAndCommitTask (M4-C3 多实体原子入库). */
export type EntitiesCommitResult =
  | { status: "created"; entityIds: string[] }
  | { status: "exists"; entityId: string };

// ---------------------------------------------------------------------------
// Graph-level atomic delete (M2-FE-A04; F07-AC06)
// ---------------------------------------------------------------------------

/** One dependent participating in a graph delete, with its CAS expectation. */
export interface GraphDeleteDependentSpec {
  collection: EntityCollectionKey;
  entityId: string;
  /** Revision the caller observed when planning; mismatch aborts everything. */
  expectedRevision: number;
  /** FK field nulled in detach mode; must currently reference the target. */
  via: string | null;
}

/** Pre-change entity snapshot covering the FULL graph operation (undo). */
export interface GraphDeleteUndoEntry {
  collection: EntityCollectionKey;
  entity: BaseEntity;
  versions?: ResumeVersion[];
}

export type DeleteEntityGraphResult =
  | { status: "ok"; undo: GraphDeleteUndoEntry[] }
  | { status: "conflict"; conflict: RevisionConflict };

export interface DeleteEntityGraphInput {
  target: { collection: EntityCollectionKey; entityId: string; expectedRevision: number };
  /**
   * detach: null the FK on direct dependents; delete: remove them;
   * snapshot: like detach, plus — for dependents on a snapshotSupported edge
   * (applications←jds, applications←resumeVariants) — append a `deleted: true`
   * entry to Application.linkedAssetSnapshots capturing the removed entity's
   * key facts before the FK is nulled (F10-AC07).
   */
  mode: "detach" | "delete" | "snapshot";
  /** Direct dependents (depth 1). */
  dependents?: GraphDeleteDependentSpec[];
  /** Transitive dependents (depth > 1, delete mode only; removed first). */
  transitiveDependents?: GraphDeleteDependentSpec[];
  /** Retire only the version records disclosed in the deletion review. */
  expectedVersions?: ResumeVersion[];
  /** Test-only fault injection: throw inside the transaction to abort it. */
  hooks?: { beforeCommit?: () => void | Promise<void> };
}

/** Internal abort signal: carries the conflict out of the Dexie transaction. */
class GraphDeleteAbort extends Error {
  constructor(readonly conflict: RevisionConflict) {
    super(`graph delete conflict on ${conflict.entityType}/${conflict.entityId}`);
    this.name = "GraphDeleteAbort";
  }
}

/** Frozen Application.linkedAssetSnapshots item shape (see Application schema). */
interface LinkedAssetSnapshotEntry {
  assetType: "jd" | "resumeVariant" | "unknown";
  assetId: string;
  deleted: boolean;
  title: string;
  company: string | null;
  capturedAt: string;
}

/**
 * True when (dependent --field--> referenced) is one of the snapshotSupported
 * edges of the frozen dependency graph (applications←jds via jdId,
 * applications←resumeVariants via resumeVariantId).
 */
function isSnapshotEdge(
  dependent: EntityCollectionKey,
  referenced: EntityCollectionKey,
  field: string,
): boolean {
  return RELATIONS.some(
    (rel) =>
      rel.dependent === dependent &&
      rel.referenced === referenced &&
      rel.field === field &&
      rel.snapshotSupported,
  );
}

/** Snapshot of the deleted target, keyed facts only (F10-AC07). */
function buildLinkedAssetSnapshot(
  targetCollection: EntityCollectionKey,
  targetEntity: AnyEntity,
  capturedAt: string,
): LinkedAssetSnapshotEntry | null {
  const record = targetEntity as unknown as Record<string, unknown>;
  if (targetCollection === "jds") {
    return {
      assetType: "jd",
      assetId: targetEntity.meta.id,
      deleted: true,
      title: typeof record.title === "string" ? record.title : "",
      company: typeof record.company === "string" ? record.company : null,
      capturedAt,
    };
  }
  if (targetCollection === "resumeVariants") {
    return {
      assetType: "resumeVariant",
      assetId: targetEntity.meta.id,
      deleted: true,
      title: typeof record.name === "string" ? record.name : "",
      company: null,
      capturedAt,
    };
  }
  return null;
}

function retainCustomSnapshot(application: AnyEntity, target: AnyEntity, now: string): NonNullable<CollectionEntityMap["applications"]["customResumeSnapshot"]> {
  const prior = (application as CollectionEntityMap["applications"]).customResumeSnapshot;
  // A delivery snapshot records what was selected then, independently of
  // subsequent editing of the live asset. Deletion marks it, never rewrites it.
  if (prior?.assetId === target.meta.id) return { ...structuredClone(prior), deleted: true };
  return { assetId: target.meta.id, deleted: true, capturedAt: now, resume: structuredClone(target) as CollectionEntityMap["customResumes"] };
}

export interface BusinessGatewayOptions extends BusinessDatabaseOptions {
  /** Browser coordination injection for isolated tests. */
  generationLocks?: Pick<LockManager, "request">;
  /**
   * Contract validation hook. `undefined` (default) validates every write
   * against the frozen v2 schemas; pass a custom function to inject different
   * behavior, or `null` to switch validation off explicitly.
   */
  validator?: EntityValidator | null;
  /** Inject a broadcaster (tests); defaults to the app-wide channel. */
  broadcaster?: RevisionBroadcaster;
  /** Clock injection for deterministic timestamps. */
  now?: () => string;
  /**
   * Test-only concurrency barrier: awaited inside the jds sourceUrlHash
   * backfill AFTER the stale read snapshot check and BEFORE the rw
   * transaction re-reads the latest row. Lets tests interleave another
   * gateway's CAS update into the exact window that previously allowed a
   * stale whole-row put to overwrite it (M5-FE-A03).
   */
  backfillBarrier?: () => Promise<void>;
}

type AnyEntity = CollectionEntityMap[EntityCollectionKey];
type AnyRow = EntityRow<AnyEntity>;

// Refine the generator's active allOf branch with its generated common fields.
// The persisted value remains exactly ResumeAssemblyTask, checked at runtime.
type AssemblyDraft = Extract<ResumeAssemblyTask, { stage: "draft" }>;
export type AssemblyTaskPayload = ResumeAssemblyTask & Omit<AssemblyDraft, "stage">;
export type AssemblyTaskPatch = Partial<Pick<AssemblyDraft, "name" | "language" | "direction" | "method">> & {
  sourceResumeId?: string;
  selectedItems?: readonly ResumeAssemblyItemLocator[];
  includeSummary?: boolean;
};
export type AssemblyCommitInput = Pick<AssemblyDraft, "taskId" | "resultId" | "snapshotId" | "inputRevision"> & {
  expectedUpdatedAt: string;
  confirmedSourceRevision: number;
  requestId?: string;
  signal?: AbortSignal;
  hooks?: { afterAssetWrite?: () => void | Promise<void>; beforeCommit?: () => void | Promise<void> };
};
export class AssemblyTaskError extends Error {
  constructor(message: string) { super(message); this.name = "AssemblyTaskError"; }
}
export type SourceRevisionExpectation = {
  collection: "resumes" | "jds" | "resumeVariants";
  id: string;
  revision: number;
};
export class SourceRevisionConflictError extends Error {
  constructor(readonly collection: SourceRevisionExpectation["collection"], readonly id: string) {
    super("来源已删除、归档或修改，请重新选择。");
    this.name = "SourceRevisionConflictError";
  }
}
const assemblySchema = (title: string, value: unknown) => validateCurrentSchema(title, value);
function checkAssemblySchema(title: string, value: unknown): void {
  if (!assemblySchema(title, value).valid) throw new AssemblyTaskError(`Invalid ${title}`);
}
function assemblyRow(task: AssemblyTaskPayload): TaskStateRow {
  checkAssemblySchema("ResumeAssemblyTask", task);
  return { id: task.taskId, kind: "assemblyTask", status: task.stage as string, updatedAt: task.updatedAt, expiresAt: task.expiresAt, payload: structuredClone(task) as Record<string, unknown> };
}
function assemblyPayload(row: TaskStateRow | undefined): AssemblyTaskPayload {
  if (!row || row.kind !== "assemblyTask") throw new AssemblyTaskError("Assembly task is missing");
  checkAssemblySchema("ResumeAssemblyTask", row.payload);
  const task = row.payload as AssemblyTaskPayload;
  if (row.id !== task.taskId || row.status !== task.stage || row.updatedAt !== task.updatedAt || row.expiresAt !== task.expiresAt) throw new AssemblyTaskError("Assembly row differs from payload");
  return structuredClone(task);
}
// Nonpersistent cancellation registry shared by gateway instances in this realm.
// A runner in another browser realm passes its AbortSignal when it saves.
const assemblySaves = new Map<string, Set<() => void>>();
const saveKey = (db: string, task: string) => `${db}/${task}`;
function abortAssemblySaves(db: string, taskId?: string): void {
  for (const [key, callbacks] of assemblySaves) {
    if (taskId === undefined ? key.startsWith(`${db}/`) : key === saveKey(db, taskId)) {
      for (const abort of callbacks) abort();
    }
  }
}
async function snapshotHash(value: unknown): Promise<string> {
  return sha256Hex(canonicalStringify(value));
}

/**
 * Row materialization. `jds` rows additionally carry the top-level
 * `sourceUrlHash` (frozen v1 index, TRD §5.2): a non-security FNV-1a hash of
 * the normalized sourceUrl, computed at write time so `whereEquals` can
 * answer duplicate-URL lookups without a Dexie schema upgrade (F07-AC03).
 */
function toRow(collection: EntityCollectionKey, entity: AnyEntity): AnyRow {
  const row: AnyRow = { ...entity, ...entity.meta };
  if (collection === "jds") {
    (row as JdEntityRow).sourceUrlHash = jdSourceUrlHash(
      entity as unknown as { sourceUrl?: string | null },
    );
  }
  return row;
}

function fromRow(row: AnyRow): AnyEntity {
  const {
    id: _id,
    schemaVersion: _schemaVersion,
    revision: _revision,
    createdAt: _createdAt,
    updatedAt: _updatedAt,
    archivedAt: _archivedAt,
    ...entity
  } = row;
  // Storage-only mirrors that are not part of the contract entity.
  delete (entity as Record<string, unknown>).sourceUrlHash;
  return entity;
}

interface PendingNotice {
  collection: EntityCollectionKey;
  entity: BaseEntity;
}

export class BusinessGateway {
  /**
   * ECMAScript-private: the raw Dexie instance is unreachable from outside
   * this class, at compile time AND at runtime (TRD §5.4: 组件不直连 Dexie 表).
   */
  #db: BusinessDatabase;
  #generation: BusinessGeneration;
  private readonly validator: EntityValidator | null;
  private readonly broadcaster: RevisionBroadcaster;
  private readonly now: () => string;

  constructor(options: BusinessGatewayOptions = {}) {
    const { validator, broadcaster, now, backfillBarrier, generationLocks, ...dbOptions } = options;
    this.#generation = new BusinessGeneration(dbOptions, generationLocks ?? globalThis.navigator?.locks);
    this.#db = this.#generation.legacy;
    this.validator = resolveValidator(validator);
    this.broadcaster = broadcaster ?? createRevisionBroadcaster();
    this.now = now ?? (() => new Date().toISOString());
    this.backfillBarrier = backfillBarrier;

    // A public database operation holds a shared generation lock until it
    // completes. Invoke the implementation on the underlying instance so
    // internal calls reuse that lock, including multi-step transactions.
    return new Proxy(this, {
      get: (target, key) => {
        const method = Reflect.get(target, key);
        if (typeof method !== "function" || key === "constructor") return method;
        if (Object.hasOwn(UNGUARDED_OPERATIONS, key) || Object.hasOwn(Object.prototype, key)) return method.bind(target);
        if (!Object.hasOwn(GUARDED_OPERATIONS, key)) return undefined;
        return (...args: unknown[]) => target.#generation.run(db => {
          target.#db = db;
          return Reflect.apply(method, target, args);
        });
      },
    });
  }

  private readonly backfillBarrier?: () => Promise<void>;

  private table(collection: EntityCollectionKey): Table<AnyRow, string> {
    return this.#db.table(collection) as Table<AnyRow, string>;
  }

  private async checkSourceRevisions(sources: readonly SourceRevisionExpectation[]): Promise<void> {
    for (const source of sources) {
      const row = await this.table(source.collection).get(source.id);
      if (!row || row.id !== source.id || row.archivedAt !== null || row.revision !== source.revision) {
        throw new SourceRevisionConflictError(source.collection, source.id);
      }
    }
  }

  private validate(collection: EntityCollectionKey, entity: BaseEntity): void {
    if (collection === "applications") {
      const app = entity as CollectionEntityMap["applications"];
      if (app.customResumeId && app.resumeVariantId) throw new AssemblyTaskError("Live custom and variant references are mutually exclusive");
      if ((Object.hasOwn(app, "customResumeId") || Object.hasOwn(app, "customResumeSnapshot")) && app.meta.schemaVersion !== "2.1.0") throw new AssemblyTaskError("Custom application fields require schema 2.1.0");
      if (!applicationSnapshotIdentityValid(app)) throw new AssemblyTaskError("Custom application snapshot identity differs");
    }
    if (!this.validator) return;
    const issues = this.validator(collection, entity);
    if (issues.length > 0) {
      throw new EntityValidationError(collection, entity.meta.id, issues);
    }
  }

  private async checkCustomApplicationReference(collection: EntityCollectionKey, entity: BaseEntity): Promise<void> {
    if (collection !== "applications") return;
    const app = entity as CollectionEntityMap["applications"];
    if (app.customResumeId && !await this.#db.customResumes.get(app.customResumeId)) throw new AssemblyTaskError("Live custom resume is missing");
  }

  /**
   * Search-document sync (TRD §5.3): entity writes and their search tokens
   * commit in the SAME transaction, so the index can never drift from the
   * authoritative entities. Must be called inside the write transaction.
   */
  private async syncSearchDocument(
    collection: EntityCollectionKey,
    entity: AnyEntity | null,
    id?: string,
  ): Promise<void> {
    const entityKey = `${collection}:${entity ? entity.meta.id : id}`;
    if (entity === null) {
      await this.#db.searchDocuments.delete(entityKey);
      return;
    }
    const tokens = buildSearchTokens(collection, entity);
    if (tokens.length === 0) {
      await this.#db.searchDocuments.delete(entityKey);
      return;
    }
    const row: SearchDocumentRow = { entityKey, tokens, updatedAt: this.now() };
    await this.#db.searchDocuments.put(row);
  }

  /** Broadcasts after the transaction has committed, never inside it. */
  private publishRevision(notice: PendingNotice): void {
    this.broadcaster.publish({
      kind: "entity-revision",
      collection: notice.collection,
      entityId: notice.entity.meta.id,
      revision: notice.entity.meta.revision,
      updatedAt: notice.entity.meta.updatedAt,
    });
  }

  private async createInternal(
    collection: EntityCollectionKey,
    input: AnyEntity,
    versions: ResumeVersion[] = [],
  ): Promise<CreateResult<AnyEntity>> {
    const stamped: AnyEntity = {
      ...input,
      meta: {
        ...input.meta,
        revision: 1,
        createdAt: this.now(),
        updatedAt: this.now(),
      },
    };
    this.validate(collection, stamped);
    const table = this.table(collection);
    const history = versions.length ? this.requireHistory() : undefined;
    if (versions.some(version => !isResumeVersion(version) || version.owner.collection !== collection || version.owner.id !== stamped.meta.id)) {
      throw new ResumeHistoryError("invalid", "简历和要恢复的版本归属不一致。");
    }
    const result = await this.#db.transaction("rw", [table, this.#db.searchDocuments, ...(collection === "applications" ? [this.#db.customResumes] : []), ...(history ? [history] : [])], async () => {
      const existing = await table.get(stamped.meta.id);
      if (existing) {
        return { status: "exists", entityId: stamped.meta.id } as const;
      }
      await this.checkCustomApplicationReference(collection, stamped);
      await table.add(toRow(collection, stamped));
      if (history) await history.bulkAdd(versions);
      await this.syncSearchDocument(collection, stamped);
      return { status: "created", entity: stamped } as const;
    });
    if (result.status === "created") {
      this.publishRevision({ collection, entity: result.entity });
    }
    return result;
  }

  private async updateInternal(
    collection: EntityCollectionKey,
    input: AnyEntity,
    base: number | AnyEntity,
  ): Promise<UpdateResult<AnyEntity>> {
    const table = this.table(collection);
    const baseRevision = typeof base === "number" ? base : base.meta.revision;
    const result = await this.#db.transaction("rw", [table, this.#db.searchDocuments, ...(collection === "applications" ? [this.#db.customResumes] : [])], async (): Promise<UpdateResult<AnyEntity>> => {
      const stored = await table.get(input.meta.id);
      if (!stored) {
        return { status: "not-found", entityId: input.meta.id };
      }
      if (stored.revision !== baseRevision ||
          (typeof base !== "number" && canonicalStringify(fromRow(stored)) !== canonicalStringify(base))) {
        const conflict: RevisionConflict = {
          entityType: collection,
          entityId: input.meta.id,
          expectedRevision: baseRevision,
          actualRevision: stored.revision,
          localUpdatedAt: stored.updatedAt,
          incomingUpdatedAt: input.meta.updatedAt,
          resolution: "pending",
        };
        return { status: "conflict", conflict };
      }
      const stamped: AnyEntity = {
        ...input,
        meta: {
          ...input.meta,
          createdAt: stored.createdAt,
          revision: baseRevision + 1,
          updatedAt: this.now(),
        },
      };
      this.validate(collection, stamped);
      await this.checkCustomApplicationReference(collection, stamped);
      await table.put(toRow(collection, stamped));
      await this.syncSearchDocument(collection, stamped);
      return { status: "ok", entity: stamped, revision: stamped.meta.revision };
    });
    if (result.status === "ok") {
      this.publishRevision({ collection, entity: result.entity });
    }
    return result;
  }

  async get<K extends EntityCollectionKey>(
    collection: K,
    id: string,
  ): Promise<CollectionEntityMap[K] | undefined> {
    const row = await this.table(collection).get(id);
    if (row && collection === "jds") await this.backfillJdSourceUrlHash(row);
    return row ? (fromRow(row) as CollectionEntityMap[K]) : undefined;
  }

  /**
   * M2 legacy repair: rows written before the top-level `sourceUrlHash`
   * mirror existed lack the field, so `whereEquals("jds", "sourceUrlHash")`
   * duplicate-URL lookups can never hit them. On every jds read path we
   * lazily persist the FNV-1a hash (no revision bump, no validation, no
   * broadcast; this is a storage-mirror repair, not a business edit).
   *
   * Concurrency (M5-FE-A03): the caller's `row` is a possibly STALE snapshot.
   * The write happens in a single rw transaction that re-reads the latest
   * row by id, recomputes the hash from the LATEST `sourceUrl`, and patches
   * ONLY the mirror field via `update` — a concurrent CAS edit by another
   * tab/gateway (title, rawText, revision, updatedAt, search index) can
   * never be overwritten by this backfill. Rows without a sourceUrl keep
   * the field missing, matching their write-time shape.
   */
  private async backfillJdSourceUrlHash(row: AnyRow): Promise<void> {
    const stale = row as Partial<JdEntityRow> & { id: string; sourceUrl?: string | null };
    if (typeof stale.sourceUrlHash === "string") return;
    await this.backfillBarrier?.();
    await this.#db.transaction("rw", this.#db.jds, async () => {
      const latest = (await this.#db.jds.get(stale.id)) as
        | (Partial<JdEntityRow> & { id: string; sourceUrl?: string | null })
        | undefined;
      if (!latest || typeof latest.sourceUrlHash === "string") return;
      const hash = jdSourceUrlHash({
        sourceUrl: typeof latest.sourceUrl === "string" ? latest.sourceUrl : null,
      });
      if (hash === "") return;
      await (this.#db.jds as Table<JdEntityRow, string>).update(latest.id, {
        sourceUrlHash: hash,
      });
    });
  }

  /**
   * Creates a new entity. The gateway stamps `revision = 1` and fresh
   * created/updated timestamps, validates against the frozen schema, and
   * refuses to overwrite an existing id.
   */
  async create<K extends EntityCollectionKey>(
    collection: K,
    input: CollectionEntityMap[K],
    undoHistory?: ResumeVersion[],
  ): Promise<CreateResult<CollectionEntityMap[K]>> {
    return (await this.createInternal(collection, input, undoHistory)) as CreateResult<CollectionEntityMap[K]>;
  }

  /**
   * Compare-and-swap update. A supplied entity also binds the comparison to
   * the exact stored snapshot. Backup recovery can restore a different row
   * with the same revision and timestamps.
   */
  async update<K extends EntityCollectionKey>(
    collection: K,
    input: CollectionEntityMap[K],
    base: number | CollectionEntityMap[K],
  ): Promise<UpdateResult<CollectionEntityMap[K]>> {
    return (await this.updateInternal(collection, input, base)) as UpdateResult<
      CollectionEntityMap[K]
    >;
  }

  /** Removes an entity by id; returns whether a row was deleted. */
  async remove(collection: EntityCollectionKey, id: string): Promise<boolean> {
    const table = this.table(collection);
    const history = this.#db.resumeVersions;
    const removed = await this.#db.transaction("rw", [table, this.#db.searchDocuments, this.#db.customResumes, this.#db.applications, ...(history ? [history] : [])], async () => {
      const existing = await table.get(id);
      if (!existing) return false;
      if (collection === "resumes" && await this.#db.customResumes.where("parentResumeId").equals(id).count() || collection === "customResumes" && (await this.#db.applications.toArray()).some(app => app.customResumeId === id)) throw new AssemblyTaskError("Review custom resume dependencies before deleting");
      await table.delete(id);
      await this.detachVersionRows(collection, id);
      await this.syncSearchDocument(collection, null, id);
      return true;
    });
    if (removed) {
      this.broadcaster.publish({ kind: "entity-removed", collection, entityId: id });
    }
    return removed;
  }

  /**
   * Graph-level atomic delete (M2-FE-A04; F07-AC06; M4-FE-B1 snapshot mode):
   * JD/resume detach, snapshot-detach or cascade delete as ONE all-or-nothing
   * Dexie transaction.
   *
   * - BEFORE any write, the target and every dependent are re-read inside the
   *   transaction and checked: existence, exact revision (CAS), and — in
   *   detach/snapshot mode — that the FK still references the target. Any
   *   mismatch aborts the transaction and returns `{ status: "conflict" }`;
   *   no row and no search document is touched.
   * - snapshot mode additionally writes a `deleted: true` entry into
   *   Application.linkedAssetSnapshots for dependents on snapshotSupported
   *   edges (F10-AC07), replacing any prior entry for the same asset, before
   *   nulling the FK — all inside the same transaction.
   * - All entity writes and their search-document syncs commit together;
   *   a validation failure or an injected/IO error mid-flight rolls the whole
   *   graph back (no partial detach, no half-deleted subtree).
   * - On success the undo payload covers the COMPLETE graph operation:
   *   every pre-change dependent plus the target, so a session undo can
   *   restore the exact prior world (including pre-snapshot
   *   linkedAssetSnapshots).
   * - Broadcasts (entity-revision / entity-removed) are emitted only after a
   *   successful commit, never for a rolled-back attempt.
   */
  async deleteEntityGraph(input: DeleteEntityGraphInput): Promise<DeleteEntityGraphResult> {
    const detachLike = input.mode === "detach" || input.mode === "snapshot";
    const direct = input.dependents ?? [];
    const transitive = input.mode === "delete" ? (input.transitiveDependents ?? []) : [];
    const involved = new Set<EntityCollectionKey>([input.target.collection]);
    for (const spec of [...direct, ...transitive]) involved.add(spec.collection);
    if (input.target.collection === "resumes" || input.target.collection === "customResumes" || involved.has("customResumes")) {
      involved.add("customResumes"); involved.add("applications");
    }
    const tables = [
      ...[...involved].map((key) => this.#db.table(key)),
      this.#db.searchDocuments,
      ...(this.#db.resumeVersions ? [this.#db.resumeVersions] : []),
    ];
    const updates: PendingNotice[] = [];
    const removals: { collection: EntityCollectionKey; entityId: string }[] = [];

    try {
      const undo = await this.#db.transaction(
        "rw",
        tables,
        async (): Promise<GraphDeleteUndoEntry[]> => {
          const nowStamp = this.now();
          const abort = (
            collection: EntityCollectionKey,
            entityId: string,
            expectedRevision: number,
            stored: AnyRow | undefined,
          ): never => {
            throw new GraphDeleteAbort({
              entityType: collection,
              entityId,
              expectedRevision,
              actualRevision: stored?.revision ?? 0,
              localUpdatedAt: stored?.updatedAt ?? "",
              incomingUpdatedAt: "",
              resolution: "pending",
            });
          };

          // Phase 1 — verify everything BEFORE any write.
          const targetRow = await this.table(input.target.collection).get(input.target.entityId);
          if (!targetRow || targetRow.revision !== input.target.expectedRevision) {
            abort(
              input.target.collection,
              input.target.entityId,
              input.target.expectedRevision,
              targetRow,
            );
          }
          const rows = new Map<string, AnyRow>([
            [`${input.target.collection}:${input.target.entityId}`, targetRow!],
          ]);
          // New Custom edges must be completely represented in the user's
          // deletion plan, including dependencies created after it was shown.
          const verifyCustomDependents = async (collection: "resumes" | "customResumes", id: string) => {
            const related = collection === "resumes" ? (await this.#db.customResumes.where("parentResumeId").equals(id).toArray()).map(row => ({ collection: "customResumes" as const, row, via: "parentResumeId" }))
              : (await this.#db.applications.toArray()).filter(app => app.customResumeId === id).map(row => ({ collection: "applications" as const, row, via: "customResumeId" }));
            for (const dependent of related) {
              const spec = [...direct, ...transitive].find(item => item.collection === dependent.collection && item.entityId === dependent.row.id);
              if (!spec || spec.expectedRevision !== dependent.row.revision || detachLike && spec.via !== dependent.via) throw new AssemblyTaskError("Custom dependency deletion plan changed or is incomplete");
              if (collection === "resumes" && detachLike) throw new AssemblyTaskError("Custom parent is required; cancel or explicitly delete its dependents");
            }
          };
          if (input.target.collection === "resumes" || input.target.collection === "customResumes") await verifyCustomDependents(input.target.collection, input.target.entityId);
          if (input.mode === "delete") for (const spec of [...direct, ...transitive]) if (spec.collection === "customResumes") await verifyCustomDependents("customResumes", spec.entityId);
          for (const spec of [...direct, ...transitive]) {
            const row = await this.table(spec.collection).get(spec.entityId);
            if (!row || row.revision !== spec.expectedRevision) {
              abort(spec.collection, spec.entityId, spec.expectedRevision, row);
            }
            if (detachLike) {
              // Detach/snapshot requires a known FK field that still references the target.
              if (!spec.via || (row as unknown as Record<string, unknown>)[spec.via] !== input.target.entityId) {
                abort(spec.collection, spec.entityId, spec.expectedRevision, row);
              }
            }
            rows.set(`${spec.collection}:${spec.entityId}`, row!);
          }

          if (input.expectedVersions) {
            const removed = detachLike ? [input.target] : [input.target, ...direct, ...transitive];
            const keys = new Set(removed.map(owner => historyOwnerKey({ collection: owner.collection, id: owner.entityId })));
            const versions = (await this.listAllResumeVersions()).filter(version => keys.has(historyOwnerKey(version.owner)));
            const byId = (a: ResumeVersion, b: ResumeVersion) => a.meta.id.localeCompare(b.meta.id);
            if (canonicalStringify(versions.sort(byId)) !== canonicalStringify([...input.expectedVersions].sort(byId))) {
              throw new ResumeHistoryError("changed", "待删除简历的历史已变化。请重新确认删除范围。");
            }
          }

          // Phase 2 — writes (all inside this same transaction).
          const undo: GraphDeleteUndoEntry[] = [];
          const rowOf = (spec: { collection: EntityCollectionKey; entityId: string }): AnyRow =>
            rows.get(`${spec.collection}:${spec.entityId}`)!;
          const targetEntity = fromRow(targetRow!);

          if (detachLike) {
            for (const spec of direct) {
              const entity = fromRow(rowOf(spec));
              undo.push({ collection: spec.collection, entity });
              // Snapshot mode: on snapshotSupported edges, capture the deleted
              // target's key facts into Application.linkedAssetSnapshots
              // (deduped by assetId, contract cap 2) before nulling the FK.
              let linkedAssetSnapshots: LinkedAssetSnapshotEntry[] | null = null;
              if (
                input.mode === "snapshot" &&
                spec.via !== null &&
                isSnapshotEdge(spec.collection, input.target.collection, spec.via)
              ) {
                const snapshot = buildLinkedAssetSnapshot(
                  input.target.collection,
                  targetEntity,
                  nowStamp,
                );
                if (snapshot) {
                  const existing = (
                    (entity as unknown as Record<string, unknown>).linkedAssetSnapshots ?? []
                  ) as LinkedAssetSnapshotEntry[];
                  linkedAssetSnapshots = [
                    ...existing.filter((entry) => entry.assetId !== snapshot.assetId),
                    snapshot,
                    // cap 2（冻结契约）：淘汰最旧条目，刚写入的快照必须保留。
                  ].slice(-2);
                }
              }
              const stamped: AnyEntity = {
                ...entity,
                [spec.via!]: null,
                ...(linkedAssetSnapshots ? { linkedAssetSnapshots } : {}),
                ...(input.target.collection === "customResumes" && spec.collection === "applications" && spec.via === "customResumeId" ? { customResumeSnapshot: retainCustomSnapshot(entity, targetEntity, nowStamp) } : {}),
                meta: {
                  ...entity.meta,
                  ...(input.target.collection === "customResumes" && spec.collection === "applications" ? { schemaVersion: "2.1.0" } : {}),
                  revision: spec.expectedRevision + 1,
                  updatedAt: nowStamp,
                },
              } as AnyEntity;
              this.validate(spec.collection, stamped);
              await this.table(spec.collection).put(toRow(spec.collection, stamped));
              await this.syncSearchDocument(spec.collection, stamped);
              updates.push({ collection: spec.collection, entity: stamped });
            }
          } else {
            // Deepest first: transitive dependents, then direct, then target.
            for (const spec of [...transitive, ...direct]) {
              const entity = fromRow(rowOf(spec));
              const versions = await this.detachVersionRows(spec.collection, spec.entityId);
              undo.push({ collection: spec.collection, entity, ...(versions.length ? { versions } : {}) });
              await this.table(spec.collection).delete(spec.entityId);
              await this.syncSearchDocument(spec.collection, null, spec.entityId);
              removals.push({ collection: spec.collection, entityId: spec.entityId });
            }
          }

          const versions = await this.detachVersionRows(input.target.collection, input.target.entityId);
          undo.push({ collection: input.target.collection, entity: targetEntity, ...(versions.length ? { versions } : {}) });
          await this.table(input.target.collection).delete(input.target.entityId);
          await this.syncSearchDocument(input.target.collection, null, input.target.entityId);
          removals.push({ collection: input.target.collection, entityId: input.target.entityId });

          // Test-only fault injection: a throw here aborts the transaction,
          // rolling back every write above (same semantics as restoreEntities).
          await input.hooks?.beforeCommit?.();
          return undo;
        },
      );
      for (const notice of updates) this.publishRevision(notice);
      for (const removal of removals) {
        this.broadcaster.publish({
          kind: "entity-removed",
          collection: removal.collection,
          entityId: removal.entityId,
        });
      }
      return { status: "ok", undo };
    } catch (error) {
      if (error instanceof GraphDeleteAbort) {
        return { status: "conflict", conflict: error.conflict };
      }
      throw error;
    }
  }

  async list<K extends EntityCollectionKey>(
    collection: K,
  ): Promise<CollectionEntityMap[K][]> {
    const rows = await this.table(collection).toArray();
    if (collection === "jds") {
      for (const row of rows) await this.backfillJdSourceUrlHash(row);
    }
    return rows.map((row) => fromRow(row) as CollectionEntityMap[K]);
  }

  /** Equality query on any declared index of the collection's store. */
  async whereEquals<K extends EntityCollectionKey>(
    collection: K,
    index: string,
    value: string,
  ): Promise<CollectionEntityMap[K][]> {
    const rows = await this.table(collection).where(index).equals(value).toArray();
    if (collection === "jds") {
      for (const row of rows) await this.backfillJdSourceUrlHash(row);
    }
    return rows.map((row) => fromRow(row) as CollectionEntityMap[K]);
  }

  async count(collection: EntityCollectionKey): Promise<number> {
    return this.table(collection).count();
  }

  /**
   * Wipes every business store in a single transaction and broadcasts a
   * data-cleared event so other tabs drop their in-memory state (TRD §5.4).
   */
  async clearAll(): Promise<void> {
    abortAssemblySaves(this.#generation.legacy.name);
    abortAssemblySaves(this.#generation.target.name);
    await this.#generation.clear();
    this.broadcaster.publish({ kind: "data-cleared", scope: "business" });
  }

  /** Low-level meta access (schemaVersion, lastBackupAt, searchIndexVersion). */
  async getMeta(key: string): Promise<unknown> {
    const row = await this.#db.meta.get(key);
    return row?.value;
  }

  async setMeta(key: string, value: unknown): Promise<void> {
    await this.#db.meta.put({ key, value });
  }

  // ---------------------------------------------------------------------
  // taskStates (TRD §7.1: 表单草稿/长任务, persistent until done/discarded/expired)
  // ---------------------------------------------------------------------

  private nextTaskStamp(previous?: string): string {
    const now = this.now();
    return previous && now <= previous ? new Date(Date.parse(previous) + 1).toISOString() : now;
  }

  private checkTask(task: AssemblyTaskPayload, expectedUpdatedAt: string): void {
    if (task.updatedAt !== expectedUpdatedAt) throw new TaskStateConflictError(task.taskId, expectedUpdatedAt, task.updatedAt);
    if (task.expiresAt <= this.now()) throw new AssemblyTaskError("Assembly task expired");
    if (task.stage === "completed" || task.stage === "cancelled") throw new AssemblyTaskError("Assembly task is terminal");
  }

  private publishTask(task: AssemblyTaskPayload): void {
    this.broadcaster.publish({ kind: "taskstate-revision", taskKind: "assemblyTask", taskId: task.taskId, updatedAt: task.updatedAt });
  }

  async createAssemblyDraft(input: Pick<AssemblyDraft, "name"> & Partial<Pick<AssemblyDraft, "expiresAt">> = {}): Promise<AssemblyTaskPayload> {
    const task: AssemblyTaskPayload = { taskId: crypto.randomUUID(), resultId: crypto.randomUUID(), snapshotId: crypto.randomUUID(), inputRevision: 0, stage: "draft", name: input.name ?? "", method: "facts", updatedAt: this.now(), expiresAt: input.expiresAt ?? new Date(Date.parse(this.now()) + 86400000).toISOString() };
    await this.#db.taskStates.add(assemblyRow(task)); this.publishTask(task); return structuredClone(task);
  }

  async getAssemblyTask(taskId: string): Promise<AssemblyTaskPayload | undefined> {
    const row = await this.#db.taskStates.get(taskId);
    return row ? assemblyPayload(row) : undefined;
  }

  /** Active mothers only; archived assets are never silently selected. */
  async listAssemblySources(): Promise<CollectionEntityMap["resumes"][]> {
    return (await this.list("resumes")).filter(source => source.meta.archivedAt === null);
  }

  async configureAssemblyTask(taskId: string, input: AssemblyTaskPatch, expectedUpdatedAt: string): Promise<AssemblyTaskPayload> {
    const patch = structuredClone(input);
    // Abort before enqueueing the task transaction: otherwise it would wait
    // behind a saving transaction and arrive after the unwanted asset commits.
    abortAssemblySaves(this.#db.name, taskId);
    const task = await this.#db.transaction("rw", [this.#db.taskStates, this.#db.resumes], async () => {
      const current = assemblyPayload(await this.#db.taskStates.get(taskId)); this.checkTask(current, expectedUpdatedAt);
      const next: AssemblyTaskPayload = { ...current, stage: "draft", inputRevision: current.inputRevision + 1, snapshotId: crypto.randomUUID(), updatedAt: this.nextTaskStamp(current.updatedAt) };
      delete next.validatedResult; delete next.commit; delete next.error; delete next.cancelledAt;
      if (next.request) next.request.status = "invalidated";
      for (const field of ["name", "language", "direction", "method"] as const) {
        if (Object.hasOwn(patch, field)) Object.assign(next, { [field]: patch[field] });
      }
      if (patch.sourceResumeId !== undefined) {
        const row = await this.#db.resumes.get(patch.sourceResumeId);
        if (!row || row.meta.archivedAt !== null) throw new AssemblyTaskError("Source mother is missing or archived");
        const source = fromRow(row as AnyRow) as Resume;
        this.validate("resumes", source);
        checkAssemblySchema("ResumeContent", source.content); checkAssemblySchema("ResumePresentation", source.presentation);
        if (source.meta.schemaVersion !== "2.0.0" && source.meta.schemaVersion !== "2.1.0") throw new AssemblyTaskError("Unsupported source version");
        next.source = { resumeId: source.meta.id, sourceResumeVersion: source.meta.revision, sourceSchemaVersion: source.meta.schemaVersion };
        next.sourceContentSnapshot = structuredClone(source.content); next.sourcePresentationSnapshot = structuredClone(source.presentation);
        next.language = patch.language ?? source.language; next.sourceRevisionDecision = "unchanged";
        // Changing mothers requires a fresh deliberate selection.
        delete next.selection; delete next.selectedContentSnapshot; delete next.presentation;
      }
      const selected = patch.selectedItems ?? next.selection?.items.map(item => item.locator) ?? [];
      const includeSummary = patch.includeSummary ?? next.selection?.includeSummary ?? false;
      if (next.sourceContentSnapshot && next.sourcePresentationSnapshot) {
        if (selected.length) {
          const assembled = assembleResume({ sourceContent: next.sourceContentSnapshot, sourcePresentation: next.sourcePresentationSnapshot, selectedItems: selected, includeSummary, validator: assemblySchema });
          next.selection = structuredClone(assembled.selection); next.selectedContentSnapshot = structuredClone(assembled.sourceContentSnapshot); next.presentation = structuredClone(assembled.presentation);
        } else {
          next.selection = { items: [], includeSummary }; delete next.selectedContentSnapshot; delete next.presentation;
        }
      } else if (selected.length) throw new AssemblyTaskError("Select a mother before selecting cards");
      await this.#db.taskStates.put(assemblyRow(next)); return next;
    });
    this.publishTask(task); return structuredClone(task);
  }

  /** The revision confirmed by the user is supplied again at commit and read in its TX. */
  async confirmAssemblySource(taskId: string, decision: NonNullable<AssemblyDraft["sourceRevisionDecision"]>, expectedUpdatedAt: string): Promise<AssemblyTaskPayload> {
    abortAssemblySaves(this.#db.name, taskId);
    const task = await this.#db.transaction("rw", this.#db.taskStates, async () => {
      const current = assemblyPayload(await this.#db.taskStates.get(taskId)); this.checkTask(current, expectedUpdatedAt);
      const next = { ...current, sourceRevisionDecision: decision, updatedAt: this.nextTaskStamp(current.updatedAt) };
      await this.#db.taskStates.put(assemblyRow(next)); return next;
    });
    this.publishTask(task); return structuredClone(task);
  }

  async startAssemblyRequest(taskId: string, input: Pick<NonNullable<AssemblyDraft["request"]>, "requestId" | "retryOfRequestId" | "requestSnapshot">, expectedUpdatedAt: string): Promise<AssemblyTaskPayload> {
    const identity = structuredClone(input);
    const task = await this.#db.transaction("rw", this.#db.taskStates, async () => {
      const current = assemblyPayload(await this.#db.taskStates.get(taskId)); this.checkTask(current, expectedUpdatedAt);
      if (!current.source || !current.sourceContentSnapshot || !current.sourcePresentationSnapshot || !current.selection?.items.length || !current.direction || current.method !== "direction-ai") throw new AssemblyTaskError("Incomplete AI inputs");
      const request = identity.requestSnapshot;
      if (request.mode !== "rewrite") throw new AssemblyTaskError("Expected rewrite request");
      const targets = [...request.input.allowedTargets]; let index = 0;
      const reconstructed = prepareAssemblyRewrite({ sourceContent: current.sourceContentSnapshot, sourcePresentation: current.sourcePresentationSnapshot, selectedItems: current.selection.items.map(item => item.locator), includeSummary: current.selection.includeSummary, validator: assemblySchema,
        request: { ...request, input: { assemblyTaskId: current.taskId, resultId: current.resultId, inputRevision: current.inputRevision, snapshotId: current.snapshotId, source: current.source, direction: current.direction } }, newTargetId: () => targets[index++]?.targetId ?? crypto.randomUUID() });
      if (canonicalStringify(reconstructed) !== canonicalStringify(request)) throw new AssemblyTaskError("Request differs from authorized snapshot");
      if (current.request?.requestId === identity.requestId || identity.retryOfRequestId !== null && identity.retryOfRequestId !== current.request?.requestId) throw new AssemblyTaskError("Invalid retry request identity");
      const next: AssemblyTaskPayload = { ...current, name: current.name?.trim(), stage: "generating", updatedAt: this.nextTaskStamp(current.updatedAt), request: { ...identity, inputRevision: current.inputRevision, snapshotId: current.snapshotId, startedAt: this.now(), status: "active" } };
      delete next.validatedResult; delete next.commit;
      await this.#db.taskStates.put(assemblyRow(next)); return next;
    });
    this.publishTask(task); return structuredClone(task);
  }

  /** Full Task3 validation precedes saving; partial/raw/unverified AI is never persisted. */
  async validateAssemblyTask(taskId: string, expectedUpdatedAt: string, input: { response?: AssemblyRewriteResult; creationMeta?: BuildCustomResumeInput["creationMeta"]; requestId?: string } = {}): Promise<AssemblyTaskPayload> {
    const resultInput = structuredClone(input);
    const current = assemblyPayload(await this.#db.taskStates.get(taskId)); this.checkTask(current, expectedUpdatedAt);
    if (!current.source || !current.sourceContentSnapshot || !current.sourcePresentationSnapshot || !current.selection?.items.length || !current.selectedContentSnapshot || !current.name?.trim() || !current.language) throw new AssemblyTaskError("Incomplete assembly inputs");
    const hash = await snapshotHash(current.selectedContentSnapshot);
    const ai = current.method === "direction-ai";
    const request = current.request;
    if (ai && (!request || request.status !== "active" || request.inputRevision !== current.inputRevision || request.snapshotId !== current.snapshotId || resultInput.requestId !== request.requestId || !resultInput.response || resultInput.creationMeta?.method !== "direction-ai" || resultInput.creationMeta.requestId !== request.requestId)) throw new AssemblyTaskError("Missing or stale validated AI exchange");
    if (!ai && (resultInput.response || resultInput.creationMeta?.method === "direction-ai")) throw new AssemblyTaskError("AI exchange cannot masquerade as facts");
    const built = buildCustomResume({ sourceContent: current.sourceContentSnapshot, sourcePresentation: current.sourcePresentationSnapshot, selectedItems: current.selection.items.map(item => item.locator), includeSummary: current.selection.includeSummary, validator: assemblySchema, source: current.source, name: current.name.trim(), language: current.language, assemblyTaskId: current.taskId, resultId: current.resultId, now: this.now(), direction: current.direction,
      creationMeta: resultInput.creationMeta ?? { method: "facts", generatedAt: this.now(), authorizedAt: this.now() }, hashSnapshot: () => hash,
      ...(ai ? { rewrite: { request: request!.requestSnapshot as AssemblyRewriteRequest, result: resultInput.response! } } : {}) });
    const task = await this.#db.transaction("rw", this.#db.taskStates, async () => {
      const latest = assemblyPayload(await this.#db.taskStates.get(taskId)); this.checkTask(latest, expectedUpdatedAt);
      const next: AssemblyTaskPayload = { ...latest, name: built.customResume.name, stage: "saving", updatedAt: this.nextTaskStamp(latest.updatedAt), validatedResult: structuredClone(built.customResume) };
      if (ai) next.request = { ...latest.request!, status: "completed" };
      await this.#db.taskStates.put(assemblyRow(next)); return next;
    });
    this.publishTask(task); return structuredClone(task);
  }

  async cancelAssemblyTask(taskId: string, expectedUpdatedAt: string): Promise<AssemblyTaskPayload> {
    abortAssemblySaves(this.#db.name, taskId);
    const task = await this.#db.transaction("rw", this.#db.taskStates, async () => {
      const current = assemblyPayload(await this.#db.taskStates.get(taskId)); this.checkTask(current, expectedUpdatedAt);
      const next: AssemblyTaskPayload = { ...current, stage: "cancelled", cancelledAt: this.now(), updatedAt: this.nextTaskStamp(current.updatedAt) };
      if (next.request) next.request.status = "cancelled";
      await this.#db.taskStates.put(assemblyRow(next)); return next;
    });
    this.publishTask(task); return structuredClone(task);
  }

  async commitAssemblyTask(input: AssemblyCommitInput): Promise<{ status: "created" | "completed"; entityId: string }> {
    const { signal, hooks, ...identity } = input;
    const captured = structuredClone(identity);
    let transaction: Transaction | undefined; let cancelled = false;
    let rejectAbort!: (reason: Error) => void;
    const aborted = new Promise<never>((_, reject) => { rejectAbort = reject; });
    // A handled rejection is also used when cancellation happens before a hook awaits it.
    void aborted.catch(() => undefined);
    const abort = () => { cancelled = true; transaction?.abort(); rejectAbort(new DOMException("Assembly save aborted", "AbortError")); };
    const key = saveKey(this.#db.name, captured.taskId);
    const callbacks = assemblySaves.get(key) ?? new Set<() => void>(); callbacks.add(abort); assemblySaves.set(key, callbacks);
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort();
    const live = () => { if (cancelled) throw new DOMException("Assembly save aborted", "AbortError"); };
    // Dexie.waitFor dispatches through live IDB requests. After tx.abort()
    // those requests stop, so also race OUTSIDE waitFor to release the async
    // transaction scope promptly. The inner race releases its keepalive work.
    const wait = <T>(work: Promise<T>) => Promise.race([Dexie.waitFor(Promise.race([work, aborted])), aborted]);
    let saved: CollectionEntityMap["customResumes"] | undefined; let completed: AssemblyTaskPayload | undefined;
    try {
      live();
      const result = await this.#db.transaction("rw", [this.#db.resumes, this.#db.customResumes, this.#db.searchDocuments, this.#db.taskStates], async tx => {
        transaction = tx; live();
        const task = assemblyPayload(await this.#db.taskStates.get(captured.taskId));
        for (const field of ["resultId", "snapshotId", "inputRevision"] as const) if (task[field] !== captured[field]) throw new AssemblyTaskError("Stale assembly commit identity");
        if (task.method === "direction-ai" && captured.requestId !== task.request?.requestId) throw new AssemblyTaskError("Stale AI request identity");
        const existing = await this.#db.customResumes.get(task.resultId);
        if (task.stage === "completed") {
          if (!task.commit || task.commit.resultId !== task.resultId || task.commit.inputRevision !== task.inputRevision || !existing || existing.assemblyTaskId !== task.taskId || existing.resultId !== task.resultId) throw new AssemblyTaskError("Completed task identity is inconsistent");
          return { status: "completed", entityId: task.resultId } as const;
        }
        this.checkTask(task, captured.expectedUpdatedAt);
        if (task.stage !== "saving" || !task.validatedResult || !task.source || !task.sourceContentSnapshot || !task.sourcePresentationSnapshot || !task.selection || !task.selectedContentSnapshot || existing) throw new AssemblyTaskError("Task has no complete validated result");
        if (task.method === "direction-ai" && (!task.request || task.request.status !== "completed" || captured.requestId !== task.request.requestId || task.request.inputRevision !== task.inputRevision || task.request.snapshotId !== task.snapshotId)) throw new AssemblyTaskError("Stale AI request");
        // Source existence, archive state and the revision the user confirmed
        // are read HERE, never from a pretransaction cached mother.
        const source = await this.#db.resumes.get(task.source.resumeId);
        if (!source || source.meta.archivedAt !== null || source.meta.revision !== captured.confirmedSourceRevision || task.sourceRevisionDecision === "reload-required" || task.sourceRevisionDecision === "unchanged" && source.meta.revision !== task.source.sourceResumeVersion) throw new AssemblyTaskError("Source changed, disappeared or was archived; confirm or reload");
        this.validate("resumes", fromRow(source as AnyRow));
        const original = assembleResume({ sourceContent: task.sourceContentSnapshot, sourcePresentation: task.sourcePresentationSnapshot, selectedItems: task.selection.items.map(item => item.locator), includeSummary: task.selection.includeSummary, validator: assemblySchema });
        const asset = task.validatedResult;
        checkAssemblySchema("CustomResume", asset);
        const hash = await wait(snapshotHash(original.sourceContentSnapshot)); live();
        if (asset.meta.id !== task.resultId || asset.resultId !== task.resultId || asset.assemblyTaskId !== task.taskId || asset.parentResumeId !== task.source.resumeId || asset.sourceResumeVersion !== task.source.sourceResumeVersion || asset.creationMeta.snapshotHash !== hash || canonicalStringify(asset.selection) !== canonicalStringify(original.selection) || canonicalStringify(asset.sourceContentSnapshot) !== canonicalStringify(original.sourceContentSnapshot) || canonicalStringify(task.selectedContentSnapshot) !== canonicalStringify(original.sourceContentSnapshot) || asset.creationMeta.method !== task.method || task.method === "facts" && canonicalStringify(asset.content) !== canonicalStringify(original.content)) throw new AssemblyTaskError("Validated result differs from captured assembly");
        if (asset.creationMeta.method === "direction-ai" && asset.creationMeta.requestId !== task.request?.requestId) throw new AssemblyTaskError("Validated result request differs");
        const now = this.now();
        saved = { ...structuredClone(asset), meta: { ...asset.meta, revision: 1, createdAt: now, updatedAt: now } };
        this.validate("customResumes", saved);
        await this.#db.customResumes.add(toRow("customResumes", saved) as EntityRow<CollectionEntityMap["customResumes"]>);
        if (hooks?.afterAssetWrite) await wait(Promise.resolve(hooks.afterAssetWrite())); live();
        await this.syncSearchDocument("customResumes", saved);
        completed = { ...task, stage: "completed", updatedAt: this.nextTaskStamp(task.updatedAt), commit: { commitId: crypto.randomUUID(), resultId: task.resultId, inputRevision: task.inputRevision, committedAt: now } };
        await this.#db.taskStates.put(assemblyRow(completed));
        if (hooks?.beforeCommit) await wait(Promise.resolve(hooks.beforeCommit())); live();
        if (task.expiresAt <= this.now()) throw new AssemblyTaskError("Assembly task expired before commit");
        return { status: "created", entityId: task.resultId } as const;
      });
      if (result.status === "created") { this.publishRevision({ collection: "customResumes", entity: saved! }); this.publishTask(completed!); }
      return result;
    } finally {
      signal?.removeEventListener("abort", abort); callbacks.delete(abort); if (!callbacks.size) assemblySaves.delete(key); transaction = undefined;
    }
  }

  /** Upserts a task state row; stamps updatedAt. Payload stays opaque. */
  async saveTaskState(
    row: Omit<TaskStateRow, "updatedAt"> & { updatedAt?: string },
  ): Promise<TaskStateRow> {
    const stamped: TaskStateRow = { ...row, updatedAt: row.updatedAt ?? this.now() };
    await this.#db.transaction("rw", this.#db.taskStates, async () => {
      if (row.kind === "assemblyTask" || (await this.#db.taskStates.get(row.id))?.kind === "assemblyTask") throw new AssemblyTaskError("Use the assembly task gateway");
      await this.#db.taskStates.put(stamped);
    });
    return stamped;
  }

  /**
   * Compare-and-swap variant for shared, long-lived task rows (F-R2-B04).
   * The write commits only when the row's current updatedAt equals
   * `expectedUpdatedAt` (null = the caller expects the row to not exist).
   * A mismatch throws TaskStateConflictError — concurrent tabs never
   * silently overwrite each other. On success the new stamp is strictly
   * greater than the previous one (millisecond collisions are bumped) and a
   * taskstate-revision broadcast tells other tabs to go read-only.
   */
  async saveTaskStateCAS(
    row: Omit<TaskStateRow, "updatedAt">,
    expectedUpdatedAt: string | null,
  ): Promise<TaskStateRow> {
    const stamped = row.kind === "wizardDraft" && expectedUpdatedAt === null
      ? await this.#insertWizardDraft(row)
      : await this.#updateTaskStateCAS(row, expectedUpdatedAt);
    this.broadcaster.publish({
      kind: "taskstate-revision",
      taskKind: stamped.kind,
      taskId: stamped.id,
      updatedAt: stamped.updatedAt,
    });
    return stamped;
  }

  // The unique key is the compare-and-swap on first use. Commit as soon
  // as the only request is queued so a reload cannot abort it while the
  // browser is waiting to dispatch its success event to the old page.
  async #insertWizardDraft(row: Omit<TaskStateRow, "updatedAt">): Promise<TaskStateRow> {
    const first: TaskStateRow = { ...row, updatedAt: this.now() };
    try {
      await this.#db.transaction("rw", this.#db.taskStates, (tx) => {
        const pending = this.#db.taskStates.add(first);
        if (!tx.parent) tx.idbtrans.commit?.();
        return pending;
      });
      return first;
    } catch (error) {
      if (!(error instanceof Dexie.ConstraintError)) throw error;
      // The failed insert cannot overwrite another tab. Read only to
      // report the latest conflict, even if the winner was since deleted.
      const winner = await this.#db.taskStates.get(row.id);
      if (winner?.kind === "assemblyTask") throw new AssemblyTaskError("Use the assembly task gateway");
      throw new TaskStateConflictError(row.id, null, winner?.updatedAt ?? null);
    }
  }

  async #updateTaskStateCAS(
    row: Omit<TaskStateRow, "updatedAt">,
    expectedUpdatedAt: string | null,
  ): Promise<TaskStateRow> {
    return this.#db.transaction("rw", this.#db.taskStates, async () => {
      const existing = await this.#db.taskStates.get(row.id);
      if (row.kind === "assemblyTask" || existing?.kind === "assemblyTask") throw new AssemblyTaskError("Use the assembly task gateway");
      const currentStamp = existing?.updatedAt ?? null;
      if (currentStamp !== expectedUpdatedAt) {
        throw new TaskStateConflictError(row.id, expectedUpdatedAt, currentStamp);
      }
      const nowStamp = this.now();
      const nextStamp =
        currentStamp !== null && nowStamp <= currentStamp
          ? new Date(Date.parse(currentStamp) + 1).toISOString()
          : nowStamp;
      const next: TaskStateRow = { ...row, updatedAt: nextStamp };
      await this.#db.taskStates.put(next);
      return next;
    });
  }

  /**
   * CAS delete of a task state row (F-R3-B02). The delete commits only when
   * the row's current updatedAt equals `expectedUpdatedAt` (null = the caller
   * expects the row to not exist); a mismatch throws TaskStateConflictError
   * and the row stays untouched. Returns true when a row was deleted, false
   * when the row was already gone (expected null). A successful delete
   * broadcasts taskstate-revision so other tabs drop the draft.
   */
  async deleteTaskStateCAS(id: string, expectedUpdatedAt: string | null): Promise<boolean> {
    abortAssemblySaves(this.#db.name, id);
    const deleted = await this.#db.transaction("rw", this.#db.taskStates, async () => {
      const existing = await this.#db.taskStates.get(id);
      const currentStamp = existing?.updatedAt ?? null;
      if (currentStamp !== expectedUpdatedAt) {
        throw new TaskStateConflictError(id, expectedUpdatedAt, currentStamp);
      }
      if (!existing) return null;
      await this.#db.taskStates.delete(id);
      return existing;
    });
    if (!deleted) return false;
    this.broadcaster.publish({
      kind: "taskstate-revision",
      taskKind: deleted.kind,
      taskId: id,
      updatedAt: this.now(),
    });
    return true;
  }

  /**
   * Atomic "create entity + commit draft task" for the wizard finish flow
   * (F-R3-B02): the entity insert, its search document and the task row's
   * transition to `committed` commit in ONE Dexie transaction, guarded by a
   * CAS check on the task row's updatedAt (`expectedUpdatedAt`, same
   * semantics as saveTaskStateCAS — null means the row must not exist).
   *
   * - stamp mismatch: throws TaskStateConflictError, nothing is written;
   * - entity id already exists: returns `{ status: "exists" }` and writes
   *   NOTHING (the task row keeps its draft status);
   * - otherwise the entity is stamped (revision 1, fresh timestamps),
   *   validated INSIDE the transaction (a validation failure rolls back both
   *   writes), inserted, indexed, and the task row is put as `committed` with
   *   a strictly increasing updatedAt (millisecond collisions bumped by 1ms).
   * Only a committed transaction broadcasts (entity-revision +
   * taskstate-revision).
   */
  async createEntityAndCommitTask<K extends EntityCollectionKey>(
    collection: K,
    input: CollectionEntityMap[K],
    task: Pick<TaskStateRow, "id" | "kind" | "payload" | "expiresAt">,
    expectedUpdatedAt: string | null,
    /**
     * Terminal status stamped on the task row (M3: MatchTask commits as
     * "completed"; wizard/AI drafts keep the historical "committed").
     */
    taskStatus: string = "committed",
    sources: readonly SourceRevisionExpectation[] = [],
  ): Promise<EntityCommitResult> {
    if (task.kind === "assemblyTask" || collection === "customResumes") throw new AssemblyTaskError("Use commitAssemblyTask");
    const stamped: AnyEntity = {
      ...input,
      meta: {
        ...input.meta,
        revision: 1,
        createdAt: this.now(),
        updatedAt: this.now(),
      },
    };
    const table = this.table(collection);
    const result = await this.#db.transaction(
      "rw",
      [table, this.#db.taskStates, this.#db.searchDocuments, ...sources.map(source => this.table(source.collection))],
      async () => {
        await this.checkSourceRevisions(sources);
        const existingTask = await this.#db.taskStates.get(task.id);
        if (existingTask?.kind === "assemblyTask") throw new AssemblyTaskError("Use commitAssemblyTask");
        const currentStamp = existingTask?.updatedAt ?? null;
        if (currentStamp !== expectedUpdatedAt) {
          throw new TaskStateConflictError(task.id, expectedUpdatedAt, currentStamp);
        }
        const existing = await table.get(stamped.meta.id);
        if (existing) {
          return { status: "exists", entityId: stamped.meta.id, committed: null } as const;
        }
        this.validate(collection, stamped);
        const nowStamp = this.now();
        const nextStamp =
          currentStamp !== null && nowStamp <= currentStamp
            ? new Date(Date.parse(currentStamp) + 1).toISOString()
            : nowStamp;
        const committed: TaskStateRow = { ...task, status: taskStatus, updatedAt: nextStamp };
        await table.add(toRow(collection, stamped));
        await this.syncSearchDocument(collection, stamped);
        await this.#db.taskStates.put(committed);
        return { status: "created", entityId: stamped.meta.id, committed } as const;
      },
    );
    if (result.status === "created" && result.committed) {
      this.publishRevision({ collection, entity: stamped });
      this.broadcaster.publish({
        kind: "taskstate-revision",
        taskKind: result.committed.kind,
        taskId: result.committed.id,
        updatedAt: result.committed.updatedAt,
      });
      return { status: "created", entityId: result.entityId };
    }
    return { status: "exists", entityId: result.entityId };
  }

  /**
   * Atomic "create MANY entities of one collection + commit task" (M4-C3,
   * API-09 question intake): all entity inserts, their search documents and
   * the task row's status advance commit in ONE Dexie transaction, guarded by
   * the same CAS check on the task row's updatedAt as createEntityAndCommitTask.
   *
   * All-or-nothing semantics:
   * - stamp mismatch: throws TaskStateConflictError, nothing is written;
   * - ANY entity id already exists: returns `{ status: "exists" }` naming the
   *   first duplicate and writes NOTHING (no entities, no task advance);
   * - every entity is stamped (revision 1, fresh timestamps) and validated
   *   INSIDE the transaction — one invalid entity rolls the whole batch back,
   *   so a crash or failure can never leave a half-imported set behind;
   * - hooks.beforeCommit is a test-only fault-injection point: a throw there
   *   aborts the transaction after all writes, proving zero persistence.
   * Only a committed transaction broadcasts (one entity-revision per entity +
   * taskstate-revision).
   */
  async createEntitiesAndCommitTask<K extends EntityCollectionKey>(
    collection: K,
    inputs: readonly CollectionEntityMap[K][],
    task: Pick<TaskStateRow, "id" | "kind" | "payload" | "expiresAt">,
    expectedUpdatedAt: string | null,
    taskStatus: string = "committed",
    hooks?: { beforeCommit?: () => void | Promise<void> },
  ): Promise<EntitiesCommitResult> {
    if (task.kind === "assemblyTask" || collection === "customResumes") throw new AssemblyTaskError("Use commitAssemblyTask");
    const nowStamp = this.now();
    const stampedList = inputs.map(
      (input) =>
        ({
          ...input,
          meta: { ...input.meta, revision: 1, createdAt: nowStamp, updatedAt: nowStamp },
        }) as AnyEntity,
    );
    const table = this.table(collection);
    const result = await this.#db.transaction(
      "rw",
      [table, this.#db.taskStates, this.#db.searchDocuments],
      async () => {
        const existingTask = await this.#db.taskStates.get(task.id);
        if (existingTask?.kind === "assemblyTask") throw new AssemblyTaskError("Use commitAssemblyTask");
        const currentStamp = existingTask?.updatedAt ?? null;
        if (currentStamp !== expectedUpdatedAt) {
          throw new TaskStateConflictError(task.id, expectedUpdatedAt, currentStamp);
        }
        // Duplicate check BEFORE any write: one existing id aborts the batch.
        for (const stamped of stampedList) {
          const existing = await table.get(stamped.meta.id);
          if (existing) {
            return { status: "exists", entityId: stamped.meta.id, committed: null } as const;
          }
        }
        const nextStamp =
          currentStamp !== null && nowStamp <= currentStamp
            ? new Date(Date.parse(currentStamp) + 1).toISOString()
            : nowStamp;
        const committed: TaskStateRow = { ...task, status: taskStatus, updatedAt: nextStamp };
        for (const stamped of stampedList) {
          this.validate(collection, stamped);
          await table.add(toRow(collection, stamped));
          await this.syncSearchDocument(collection, stamped);
        }
        await hooks?.beforeCommit?.();
        await this.#db.taskStates.put(committed);
        return {
          status: "created",
          entityIds: stampedList.map((entity) => entity.meta.id),
          committed,
        } as const;
      },
    );
    if (result.status === "created" && result.committed) {
      for (const stamped of stampedList) {
        this.publishRevision({ collection, entity: stamped });
      }
      this.broadcaster.publish({
        kind: "taskstate-revision",
        taskKind: result.committed.kind,
        taskId: result.committed.id,
        updatedAt: result.committed.updatedAt,
      });
      return { status: "created", entityIds: result.entityIds };
    }
    return { status: "exists", entityId: result.entityId };
  }

  /**
   * Atomic "create application + its created event" for F10 (投递创建即留痕):
   * the application row, the applicationEvents row and the search document
   * commit in ONE Dexie transaction. Both entities are stamped (revision 1,
   * fresh timestamps) and validated INSIDE the transaction — a validation
   * failure rolls back both rows. An existing application id returns
   * `{ status: "exists" }` and writes nothing. Only a committed transaction
   * broadcasts.
   */
  async createApplicationWithEvent(
    application: CollectionEntityMap["applications"],
    event: CollectionEntityMap["applicationEvents"],
    sources: readonly SourceRevisionExpectation[] = [],
  ): Promise<EntityCommitResult> {
    const nowStamp = this.now();
    const stampedApp = {
      ...application,
      meta: { ...application.meta, revision: 1, createdAt: nowStamp, updatedAt: nowStamp },
    } as AnyEntity;
    const stampedEvent = {
      ...event,
      meta: { ...event.meta, revision: 1, createdAt: nowStamp, updatedAt: nowStamp },
    } as AnyEntity;
    const appsTable = this.table("applications");
    const eventsTable = this.table("applicationEvents");
    const result = await this.#db.transaction(
      "rw",
      [appsTable, eventsTable, this.#db.searchDocuments, this.#db.customResumes, ...sources.map(source => this.table(source.collection))],
      async () => {
        await this.checkSourceRevisions(sources);
        const existing = await appsTable.get(stampedApp.meta.id);
        if (existing) {
          return { status: "exists", entityId: stampedApp.meta.id } as const;
        }
        this.validate("applications", stampedApp);
        await this.checkCustomApplicationReference("applications", stampedApp);
        this.validate("applicationEvents", stampedEvent);
        await appsTable.add(toRow("applications", stampedApp));
        await eventsTable.add(toRow("applicationEvents", stampedEvent));
        await this.syncSearchDocument("applications", stampedApp);
        return { status: "created", entityId: stampedApp.meta.id } as const;
      },
    );
    if (result.status === "created") {
      this.publishRevision({ collection: "applications", entity: stampedApp });
      this.publishRevision({ collection: "applicationEvents", entity: stampedEvent });
    }
    return result;
  }

  /**
   * Atomic "CAS update application + append timeline event" for F10 status
   * changes and event appends: the application CAS, the event insert and the
   * search-document sync commit in ONE Dexie transaction.
   *
   * - baseRevision mismatch returns the same conflict shape as `update` and
   *   writes NOTHING — the event row is not inserted either;
   * - a missing application returns `{ status: "not-found" }`, zero writes;
   * - on success the application is stamped revision+1, the event (when
   *   provided) is stamped revision 1, both validated inside the transaction.
   * Only a committed transaction broadcasts.
   */
  async updateApplicationWithEvent(
    application: CollectionEntityMap["applications"],
    baseRevision: number,
    event: CollectionEntityMap["applicationEvents"] | null,
  ): Promise<UpdateResult<CollectionEntityMap["applications"]>> {
    const appsTable = this.table("applications");
    const eventsTable = this.table("applicationEvents");
    const nowStamp = this.now();
    const stampedEvent =
      event === null
        ? null
        : ({
            ...event,
            meta: { ...event.meta, revision: 1, createdAt: nowStamp, updatedAt: nowStamp },
          } as AnyEntity);
    const result = await this.#db.transaction(
      "rw",
      [appsTable, eventsTable, this.#db.searchDocuments, this.#db.customResumes],
      async (): Promise<UpdateResult<AnyEntity>> => {
        const stored = await appsTable.get(application.meta.id);
        if (!stored) {
          return { status: "not-found", entityId: application.meta.id };
        }
        if (stored.revision !== baseRevision) {
          const conflict: RevisionConflict = {
            entityType: "applications",
            entityId: application.meta.id,
            expectedRevision: baseRevision,
            actualRevision: stored.revision,
            localUpdatedAt: stored.updatedAt,
            incomingUpdatedAt: application.meta.updatedAt,
            resolution: "pending",
          };
          return { status: "conflict", conflict };
        }
        const stamped: AnyEntity = {
          ...(application as AnyEntity),
          meta: {
            ...(application as AnyEntity).meta,
            createdAt: stored.createdAt,
            revision: baseRevision + 1,
            updatedAt: nowStamp,
          },
        };
        this.validate("applications", stamped);
        await this.checkCustomApplicationReference("applications", stamped);
        if (stampedEvent) this.validate("applicationEvents", stampedEvent);
        await appsTable.put(toRow("applications", stamped));
        if (stampedEvent) {
          await eventsTable.add(toRow("applicationEvents", stampedEvent));
        }
        await this.syncSearchDocument("applications", stamped);
        return { status: "ok", entity: stamped, revision: stamped.meta.revision };
      },
    );
    if (result.status === "ok") {
      this.publishRevision({ collection: "applications", entity: result.entity });
      if (stampedEvent) {
        this.publishRevision({ collection: "applicationEvents", entity: stampedEvent });
      }
    }
    return result as UpdateResult<CollectionEntityMap["applications"]>;
  }

  /**
   * Subscribes to cross-tab broadcasts (entity/taskState revisions,
   * data-cleared). Returns an unsubscribe function.
   */
  subscribeBroadcast(handler: BroadcastHandler): () => void {
    return this.broadcaster.subscribe(handler);
  }

  async getTaskState(id: string): Promise<TaskStateRow | undefined> {
    const row = await this.#db.taskStates.get(id);
    if (row?.kind === "assemblyTask") assemblyPayload(row);
    return row;
  }

  async listTaskStates(kind?: TaskStateRow["kind"]): Promise<TaskStateRow[]> {
    const rows = kind ? await this.#db.taskStates.where("kind").equals(kind).toArray() : await this.#db.taskStates.toArray();
    for (const row of rows) if (row.kind === "assemblyTask") assemblyPayload(row);
    return rows;
  }

  async deleteTaskState(id: string): Promise<boolean> {
    abortAssemblySaves(this.#db.name, id);
    const existing = await this.#db.taskStates.get(id);
    if (!existing) return false;
    await this.#db.taskStates.delete(id);
    return true;
  }

  /** Deletes expired rows; returns how many were purged. */
  async purgeExpiredTaskStates(now: string = this.now()): Promise<number> {
    const all = await this.#db.taskStates.toArray();
    const expired = all.filter((row) => row.expiresAt !== null && row.expiresAt < now);
    for (const row of expired) abortAssemblySaves(this.#db.name, row.id);
    if (expired.length === 0) return 0;
    await this.#db.taskStates.bulkDelete(expired.map((row) => row.id));
    return expired.length;
  }

  /**
   * Resumable tasks of a kind: not expired and not in a terminal status,
   * most recently updated first (TRD §7.2: refresh restores local state).
   */
  async getResumableTaskStates(kind: TaskStateRow["kind"], now: string = this.now()): Promise<TaskStateRow[]> {
    const TERMINAL = new Set(["committed", "cancelled", "failed", "expired", "completed"]);
    const rows = await this.listTaskStates(kind);
    return rows
      .filter((row) => !TERMINAL.has(row.status))
      .filter((row) => row.expiresAt === null || row.expiresAt > now)
      .sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  }

  // ---------------------------------------------------------------------
  // Local full-text search (searchDocuments store, TRD §5.2/§5.3)
  // ---------------------------------------------------------------------

  /**
   * Rebuilds the whole search index from the authoritative entities in one
   * transaction, then records SEARCH_INDEX_VERSION in meta. This is the
   * repair path for a corrupted or stale index.
   */
  async rebuildSearchIndex(): Promise<number> {
    const entityTables = ENTITY_COLLECTION_KEYS.map((key) => this.#db.table(key));
    const tables = [...entityTables, this.#db.searchDocuments, this.#db.meta];
    let documents = 0;
    await this.#db.transaction("rw", tables, async () => {
      await this.#db.searchDocuments.clear();
      for (const collection of ENTITY_COLLECTION_KEYS) {
        const rows = (await this.#db.table(collection).toArray()) as AnyRow[];
        for (const row of rows) {
          const entity = fromRow(row);
          const tokens = buildSearchTokens(collection, entity);
          if (tokens.length === 0) continue;
          await this.#db.searchDocuments.put({
            entityKey: `${collection}:${entity.meta.id}`,
            tokens,
            updatedAt: this.now(),
          });
          documents += 1;
        }
      }
      await this.#db.meta.put({ key: "searchIndexVersion", value: SEARCH_INDEX_VERSION });
    });
    return documents;
  }

  /**
   * Ensures the index matches the current tokenizer version; rebuilds when
   * meta.searchIndexVersion is missing or stale. Called lazily by search().
   */
  async ensureSearchIndex(): Promise<void> {
    const version = await this.getMeta("searchIndexVersion");
    if (version !== SEARCH_INDEX_VERSION) {
      await this.rebuildSearchIndex();
    }
  }

  /** One search hit: the entity plus the collection it lives in. */
  // (kept as a method result type, see SearchHit in types.ts)

  /**
   * Local full-text search over name/company/position/body tokens
   * (TRD §6.4). Every query token must prefix-match a document token.
   * Archived entities are excluded unless includeArchived is set.
   */
  async search(
    query: string,
    options: {
      collections?: readonly EntityCollectionKey[];
      includeArchived?: boolean;
      limit?: number;
    } = {},
  ): Promise<SearchHit[]> {
    const needles = queryTokens(query);
    if (needles.length === 0) return [];
    await this.ensureSearchIndex();

    // Intersect per-token prefix matches on the *tokens multi-value index.
    let candidateKeys: Set<string> | undefined;
    for (const needle of needles) {
      const rows = await this.#db.searchDocuments.where("tokens").startsWith(needle).toArray();
      const keys = new Set(rows.map((row) => row.entityKey));
      candidateKeys =
        candidateKeys === undefined
          ? keys
          : new Set([...candidateKeys].filter((key) => keys.has(key)));
      if (candidateKeys.size === 0) return [];
    }

    const allowed = options.collections ? new Set(options.collections) : undefined;
    const limit = options.limit ?? 100;
    const hits: SearchHit[] = [];
    for (const entityKey of candidateKeys ?? []) {
      const [collection, id] = entityKey.split(":") as [EntityCollectionKey, string];
      if (allowed && !allowed.has(collection)) continue;
      if (!ENTITY_COLLECTION_KEYS.includes(collection)) continue;
      const entity = await this.get(collection, id);
      if (!entity) continue;
      if (!options.includeArchived && entity.meta.archivedAt !== null) continue;
      hits.push({ collection, entity });
      if (hits.length >= limit) break;
    }
    return hits;
  }

  // ---------------------------------------------------------------------
  // Backup export/restore write path (TRD §5.5; F13)
  // ---------------------------------------------------------------------

  /** Reads all business collections from one consistent backup snapshot. */
  async exportEntities(): Promise<EntityCollection> {
    return this.#db.transaction("r", ENTITY_COLLECTION_KEYS.map(key => this.table(key)), () => this.readBusinessEntities());
  }

  private async readBusinessEntities(): Promise<EntityCollection> {
    const result = emptyEntityCollection();
    for (const key of ENTITY_COLLECTION_KEYS) (result[key] as BaseEntity[]) = (await this.table(key).toArray()).map(fromRow);
    return result;
  }

  async historyLibraryStatus(): Promise<{ enabled: boolean; canActivate: boolean; oldEntries: number }> {
    return { enabled: !!this.#db.resumeVersions, canActivate: this.#generation.canActivate, oldEntries: await this.#generation.priorLibraryCount() };
  }

  async activateResumeHistory(backup: Uint8Array): Promise<void> {
    const inspected = await inspectBackupPackage(backup);
    if (!inspected.valid || !inspected.manifest || inspected.manifest.schemaVersion !== "2.1.0") {
      throw new BackupInspectionError(inspected.issues.length ? inspected.issues : ["请选择已保存的 2.1 兼容备份。"]);
    }
    const normalized = emptyEntityCollection();
    for (const key of ENTITY_COLLECTION_KEYS) {
      (normalized[key] as BaseEntity[]) = [...(inspected.manifest.entities[key] ?? [])].sort((left, right) => left.meta.id < right.meta.id ? -1 : left.meta.id === right.meta.id ? 0 : 1);
    }
    const fingerprint = canonicalStringify(normalized);
    const activated = await this.#generation.activate(rows => {
      const business = Object.fromEntries(ENTITY_COLLECTION_KEYS.map(key => [key, (rows[key] as AnyRow[]).map(fromRow)]));
      if (canonicalStringify(business) !== fingerprint) {
        throw new HistoryLibraryError("backup-changed", "兼容备份与本机当前稿件有差异。请重新下载后再试。");
      }
    });
    if (activated) {
      abortAssemblySaves(this.#generation.legacy.name);
      this.broadcaster.publish({ kind: "history-enabled" });
    }
  }

  async exportPriorLibraryEntities(): Promise<EntityCollection> {
    const legacy = this.#generation.legacy;
    const keys = ENTITY_COLLECTION_KEYS.map(key => legacy.table<AnyRow, string>(key));
    return legacy.transaction("r", keys, async () => {
      const result = emptyEntityCollection();
      for (const table of keys) (result[table.name as EntityCollectionKey] as BaseEntity[]) = (await table.toArray()).map(fromRow);
      return result;
    });
  }

  async exportLibrarySnapshot(): Promise<{ entities: EntityCollection; versions: ResumeVersion[]; historyEnabled: boolean }> {
    const history = this.#db.resumeVersions;
    const tables = [...ENTITY_COLLECTION_KEYS.map(key => this.table(key)), ...(history ? [history] : [])];
    return this.#db.transaction("r", tables, async () => ({
      entities: await this.readBusinessEntities(), versions: await this.listAllResumeVersions(), historyEnabled: !!history,
    }));
  }

  async listAllResumeVersions(): Promise<ResumeVersion[]> {
    return await this.#db.resumeVersions?.toArray() ?? [];
  }

  async listResumeVersions(owner: ResumeVersionOwner): Promise<ResumeVersion[]> {
    const versions = await this.ownerVersions(owner.collection, owner.id)?.toArray() ?? [];
    return versions.sort((a, b) => b.meta.createdAt.localeCompare(a.meta.createdAt) || a.meta.id.localeCompare(b.meta.id));
  }

  private ownerVersions(collection: EntityCollectionKey, id: string) {
    return this.#db.resumeVersions?.where("[owner.collection+owner.id]").equals([collection, id]);
  }

  private async detachVersionRows(collection: EntityCollectionKey, id: string): Promise<ResumeVersion[]> {
    const rows = this.ownerVersions(collection, id);
    if (!rows) return [];
    const versions = await rows.toArray();
    if (versions.length) await rows.delete();
    return versions;
  }

  private requireHistory(): Table<ResumeVersion, string> {
    if (!this.#db.resumeVersions) throw new ResumeHistoryError("disabled", "请先启用新版资料库，再保存或恢复简历历史。");
    return this.#db.resumeVersions;
  }

  private async assertVersionOwner(owner: ResumeVersionOwner, expected: VersionedResume): Promise<VersionedResume> {
    const row = await this.table(owner.collection).get(owner.id);
    if (!row) throw new ResumeHistoryError("missing", "这份简历已被移除。请返回资产库确认。");
    const stored = fromRow(row) as VersionedResume;
    if (canonicalStringify(stored) !== canonicalStringify(expected)) {
      throw new ResumeHistoryError("changed", "当前稿已在另一处更新。请载入最新稿后再确认。");
    }
    return stored;
  }

  private async assertStoredVersion(history: Table<ResumeVersion, string>, owner: ResumeVersionOwner, expected: ResumeVersion): Promise<ResumeVersion> {
    const version = await history.get(expected.meta.id);
    if (!version || !isResumeVersion(version) || historyOwnerKey(version.owner) !== historyOwnerKey(owner)
      || canonicalStringify(version) !== canonicalStringify(expected)) {
      throw new ResumeHistoryError("changed", "这条历史记录已变化。请重新打开版本列表。");
    }
    return version;
  }

  async saveNamedResumeVersion(owner: ResumeVersionOwner, expected: VersionedResume, label: string): Promise<ResumeVersion> {
    const history = this.requireHistory();
    const version = await this.#db.transaction("rw", [history, ...ENTITY_COLLECTION_KEYS.map(key => this.table(key))], async () => {
      const current = await this.assertVersionOwner(owner, expected);
      const record = captureResumeVersion(owner, current, this.now(), label);
      checkHistoryCapacity(await this.readBusinessEntities(), [...await history.toArray(), record]);
      await history.add(record);
      return record;
    });
    this.broadcaster.publish({ kind: "resume-versions", owner });
    return version;
  }

  async restoreResumeVersion(owner: ResumeVersionOwner, expected: VersionedResume, chosen: ResumeVersion): Promise<VersionedResume> {
    const history = this.requireHistory();
    const candidate = await this.#db.transaction("rw", [history, this.#db.searchDocuments, ...ENTITY_COLLECTION_KEYS.map(key => this.table(key))], async () => {
      const current = await this.assertVersionOwner(owner, expected);
      const version = await this.assertStoredVersion(history, owner, chosen);
      const now = this.now();
      const recovered = {
        ...current, ...version.snapshot,
        ...(owner.collection === "resumes" ? { completeness: computeCompleteness(version.snapshot.content) } : {}),
        meta: { ...current.meta, updatedAt: now, revision: current.meta.revision + 1 },
      };
      this.validate(owner.collection, recovered);
      // The generated types for the three assets have distinct meta types.
      // Validation above checks the complete resulting entity in its own version.
      const validated = recovered as VersionedResume;
      const before = captureResumeVersion(owner, current, now);
      const entities = await this.readBusinessEntities();
      const business = entities[owner.collection] as VersionedResume[];
      business[business.findIndex(entity => entity.meta.id === owner.id)] = validated;
      checkHistoryCapacity(entities, [...await history.toArray(), before]);
      await history.add(before);
      await this.table(owner.collection).put(toRow(owner.collection, recovered));
      await this.syncSearchDocument(owner.collection, recovered);
      return validated;
    });
    this.publishRevision({ collection: owner.collection, entity: candidate });
    this.broadcaster.publish({ kind: "resume-versions", owner });
    return candidate;
  }

  async removeResumeVersion(owner: ResumeVersionOwner, expected: ResumeVersion): Promise<void> {
    const history = this.requireHistory();
    await this.#db.transaction("rw", history, async () => {
      const version = await this.assertStoredVersion(history, owner, expected);
      await history.delete(version.meta.id);
    });
    this.broadcaster.publish({ kind: "resume-versions", owner });
  }

  /** Capture just the selected resume and its live sources from one read snapshot. */
  async collectResumeFile(collection: ResumeFileCollection, id: string, draft?: BaseEntity): Promise<EntityCollection> {
    if (draft) {
      this.validate(collection, draft);
      if (draft.meta.id !== id) throw new Error("请重新选择要导出的简历。");
    }
    const entities = await this.#db.transaction("r", this.resumeFileTables(), async () => {
      const entity = draft ?? await this.readFileEntity(collection, id);
      if (!entity) throw new Error("找不到这份简历，请返回资产库重新选择。");
      const result = emptyEntityCollection();
      (result[collection] as BaseEntity[]).push(entity);
      if (collection !== "resumes") {
        const { parentResumeId } = result[collection][0]!;
        const parent = await this.readFileEntity("resumes", parentResumeId);
        if (!parent) throw new Error("找不到来源母版。请恢复母版后重新导出。");
        result.resumes.push(parent);
      }
      const variant = result.resumeVariants[0];
      if (variant) {
        const job = await this.readFileEntity("jds", variant.targetJdId);
        if (!job) throw new Error("找不到关联岗位。请恢复岗位后重新导出。");
        result.jds.push(job);
      }
      return result;
    });
    const scope = resumeFileCollection(entities);
    for (const key of new Set([scope, "resumes", "jds"] as const)) {
      for (const entity of entities[key]) this.validate(key, entity);
    }
    return entities;
  }

  private resumeFileTables() {
    return [...RESUME_FILE_COLLECTIONS, "jds" as const].map(collection => this.table(collection));
  }

  /** Preview reads must also skip the lazy JD-index repair performed by get(). */
  private async readFileEntity<K extends ResumeFileCollection | "jds">(collection: K, id: string): Promise<CollectionEntityMap[K] | undefined> {
    const row = await this.table(collection).get(id);
    return row ? fromRow(row) as CollectionEntityMap[K] : undefined;
  }

  private async hasResumeId(id: string): Promise<boolean> {
    for (const collection of RESUME_FILE_COLLECTIONS) {
      if (await this.table(collection).get(id)) return true;
    }
    return false;
  }

  private async resumeFileDependencyAction(collection: "resumes" | "jds", entity: BaseEntity): Promise<ResumeFileDependencyAction> {
    const existing = await this.readFileEntity(collection, entity.meta.id);
    if (existing) return canonicalStringify(existing) === canonicalStringify(entity) ? "reuse" : "copy";
    return collection === "resumes" && await this.hasResumeId(entity.meta.id) ? "copy" : "add";
  }

  private async readResumeFilePlan(entities: EntityCollection, collection: ResumeFileCollection): Promise<ResumeFileImportPlan> {
    const [primary] = entities[collection];
    const [parent] = entities.resumes;
    const [jd] = entities.jds;
    const parentAction = collection !== "resumes" && parent ? await this.resumeFileDependencyAction("resumes", parent) : null;
    const sharesParentId = parentAction !== null && parentAction !== "copy" && parent?.meta.id === primary!.meta.id;
    return {
      collection,
      primary: sharesParentId || await this.hasResumeId(primary!.meta.id) ? "copy" : "add",
      parent: parentAction,
      jd: jd ? await this.resumeFileDependencyAction("jds", jd) : null,
    };
  }

  async planResumeFileImport(entities: EntityCollection): Promise<ResumeFileImportPlan> {
    const collection = resumeFileCollection(entities);
    return this.#db.transaction("r", this.resumeFileTables(), async () => await this.readResumeFilePlan(entities, collection));
  }

  /** Add the reviewed graph and its search documents atomically. Existing rows are never replaced. */
  async importResumeFile(entities: EntityCollection, approved: ResumeFileImportPlan): Promise<string> {
    const incoming = structuredClone(entities);
    const collection = resumeFileCollection(incoming);
    const [primary] = incoming[collection];
    const [parent] = incoming.resumes;
    const [jd] = incoming.jds;
    this.validate(collection, primary!);
    if (collection !== "resumes" && parent) this.validate("resumes", parent);
    if (jd) this.validate("jds", jd);
    const notices: PendingNotice[] = [];
    const id = await this.#db.transaction("rw", [...this.resumeFileTables(), this.#db.searchDocuments], async () => {
      const plan = await this.readResumeFilePlan(incoming, collection);
      if (canonicalStringify(plan) !== canonicalStringify(approved)) {
        throw new RestorePlanExpiredError(["本地简历或来源已变化，请重新核对要导入的内容"]);
      }

      const add = async (key: ResumeFileCollection | "jds", entity: BaseEntity, action: ResumeFileDependencyAction) => {
        if (action === "reuse") return;
        if (action === "copy") {
          const newId = crypto.randomUUID();
          if (key !== "jds" && (newId === primary!.meta.id || await this.hasResumeId(newId))) throw new Error("生成的简历编号已存在，请重试。");
          entity.meta.id = newId;
        }
        this.validate(key, entity);
        await this.table(key).add(toRow(key, entity));
        await this.syncSearchDocument(key, entity);
        notices.push({ collection: key, entity });
      };

      if (plan.parent && parent) await add("resumes", parent, plan.parent);
      if (plan.jd && jd) await add("jds", jd, plan.jd);

      const variant = incoming.resumeVariants[0];
      const custom = incoming.customResumes[0];
      if (variant) {
        variant.parentResumeId = parent!.meta.id;
        variant.targetJdId = jd!.meta.id;
      }
      if (custom) custom.parentResumeId = parent!.meta.id;

      if (plan.primary === "copy") {
        const newId = crypto.randomUUID();
        if (await this.hasResumeId(newId)) throw new Error("生成的简历编号已存在，请重试。");
        const now = this.now();
        primary!.meta = { ...primary!.meta, id: newId, createdAt: now, updatedAt: now, revision: 1 };
        const suffix = "（导入副本）";
        primary!.name = Array.from(primary!.name ?? "简历").slice(0, 200 - suffix.length).join("") + suffix;
        if (custom) custom.resultId = newId;
      }
      await add(collection, primary!, "add");
      return primary!.meta.id;
    });
    for (const notice of notices) this.publishRevision(notice);
    return id;
  }

  /**
   * System-level restore write. Unlike user CRUD this preserves the incoming
   * ids, revisions and timestamps verbatim (backup identity must survive a
   * round trip, F13-AC01). Guarantees:
   * - every incoming entity passes contract validation BEFORE any write;
   * - merge conflicts are applied only via per-entity, per-revision approvals
   *   (RestorePlan.approvedConflicts); a missing, stale or leftover approval
   *   throws RestorePlanExpiredError INSIDE the transaction, so a plan that
   *   went out of date after the user confirmed it never persists a write
   *   (F-R3-B01);
   * - replace mode clears previous business data and writes the package in
   *   ONE transaction — a failure aborts and leaves old data intact
   *   (F13-AC05);
   * - search documents are rebuilt in the same transaction;
   * - the integrity verification (dependency graph + replace-mode counts)
   *   also runs INSIDE that transaction: any failure throws
   *   RestoreIntegrityError, aborting the transaction so entities, search
   *   index, taskStates and meta all keep their pre-restore state, and no
   *   success-style broadcast is emitted (integration review B-05).
   */
  async restoreEntities(
    entities: EntityCollection,
    plan: RestorePlan,
  ): Promise<RestoreWriteReport> {
    if (plan.mode === "replace") abortAssemblySaves(this.#db.name);
    for (const key of ENTITY_COLLECTION_KEYS) {
      for (const entity of entities[key]) {
        this.validate(key, entity as BaseEntity);
      }
    }

    const entityTables = ENTITY_COLLECTION_KEYS.map((key) => this.#db.table(key));
    const history = this.#db.resumeVersions;
    const incomingVersions = plan.versions ?? [];
    if (!history && incomingVersions.length) this.requireHistory();
    const historyIssues = verifyHistoryOwners(entities, incomingVersions);
    if (historyIssues.length) throw new RestoreIntegrityError(historyIssues);
    const tables = [...entityTables, this.#db.searchDocuments, this.#db.taskStates, this.#db.meta, ...(history ? [history] : [])];
    const report: RestoreWriteReport = {
      inserted: 0,
      overwritten: 0,
      skipped: 0,
      cleared: plan.mode === "replace",
    };
    const approved = plan.approvedConflicts ?? [];
    const consumed = new Set<ApprovedConflict>();

    await this.#db.transaction("rw", tables, async () => {
      const existingVersions = await history?.toArray() ?? [];
      if (plan.expectedHistoryFingerprint !== undefined && await Dexie.waitFor(snapshotHash(existingVersions)) !== plan.expectedHistoryFingerprint) {
        throw new RestorePlanExpiredError(["本机版本历史已变化，请重新检查备份"]);
      }
      if (history) report.history = { inserted: 0, skipped: 0, removed: plan.mode === "replace" ? existingVersions.length : 0 };
      if (plan.mode === "replace") {
        for (const table of entityTables) await table.clear();
        await history?.clear();
        await this.#db.searchDocuments.clear();
        // Stale task states would reference a deleted world; drop them.
        await this.#db.taskStates.clear();
      }
      for (const key of ENTITY_COLLECTION_KEYS) {
        const table = this.#db.table(key);
        for (const entity of entities[key]) {
          if (plan.mode === "merge") {
            const existing = await table.get(entity.meta.id);
            if (existing) {
              const approval = approved.find(
                (a) => a.collection === key && a.entityId === entity.meta.id,
              );
              const existingBody = canonicalStringify(fromRow(existing as AnyRow));
              const incomingBody = canonicalStringify(entity);
              // A conflict that disappears leaves its old approval unused.
              if (existingBody === incomingBody) {
                report.skipped += 1;
                continue;
              }
              if (
                !approval ||
                consumed.has(approval) ||
                approval.existingRevision !== (existing as AnyRow).revision ||
                approval.incomingRevision !== entity.meta.revision
              ) {
                throw new RestorePlanExpiredError([
                  `${key}/${entity.meta.id}：冲突已变化（本地 revision ${(existing as AnyRow).revision}，备份 revision ${entity.meta.revision}），无匹配的恢复决议`,
                ]);
              }
              // Keep the IDB transaction open while Web Crypto runs. Check the
              // exact two rows again here, after the external inspection.
              const [existingFingerprint, incomingFingerprint] = await Dexie.waitFor(Promise.all([
                sha256Hex(existingBody), sha256Hex(incomingBody),
              ]));
              if (existingFingerprint !== approval.existingFingerprint || incomingFingerprint !== approval.incomingFingerprint) {
                throw new RestorePlanExpiredError([`${key}/${entity.meta.id}：记录内容在确认后变化，请重新检查`]);
              }
              consumed.add(approval);
              if (approval.resolution === "keep-existing") {
                report.skipped += 1;
                continue;
              }
              report.overwritten += 1;
            } else {
              report.inserted += 1;
            }
          } else {
            report.inserted += 1;
          }
          await table.put(toRow(key, entity as AnyEntity));
          await this.syncSearchDocument(key, entity as AnyEntity);
        }
      }

      // In-transaction plan recheck: approvals never consumed correspond to
      // conflicts that vanished (or whose entity disappeared) after the user
      // confirmed — the plan is stale, abort everything.
      if (plan.mode === "merge") {
        const stale = approved.filter((a) => !consumed.has(a));
        if (stale.length > 0) {
          throw new RestorePlanExpiredError(
            stale.map(
              (a) => `${a.collection}/${a.entityId}：决议对应的冲突已不存在，恢复计划与当前状态不一致`,
            ),
          );
        }
      }

      if (history && report.history) {
        const existing = new Map((plan.mode === "merge" ? existingVersions : []).map(version => [version.meta.id, version]));
        const keepLocal = new Set(approved.filter(item => item.resolution === "keep-existing").map(item => historyOwnerKey({ collection: item.collection, id: item.entityId })));
        for (const version of incomingVersions) {
          const prior = existing.get(version.meta.id);
          if (prior && canonicalStringify(prior) !== canonicalStringify(version)) {
            throw new RestoreIntegrityError([`同一历史版本 ID 对应不同内容 ${version.meta.id}`]);
          }
          if (prior || keepLocal.has(historyOwnerKey(version.owner))) report.history.skipped += 1;
          else {
            await history.add(version);
            report.history.inserted += 1;
          }
        }
      }

      // In-transaction integrity verification: read back the just-written
      // world and check the dependency graph (and replace-mode counts).
      // Throwing here aborts the transaction — nothing above persists.
      const after = emptyEntityCollection();
      for (const key of ENTITY_COLLECTION_KEYS) {
        const rows = (await this.#db.table(key).toArray()) as AnyRow[];
        (after[key] as BaseEntity[]) = rows.map((row) => fromRow(row));
      }
      const integrityIssues: string[] = findDanglingReferences(after).map((d) => `dependency: ${d}`);
      if (history) {
        const allVersions = await history.toArray();
        integrityIssues.push(...verifyHistoryOwners(after, allVersions));
        if (report.history?.inserted) checkHistoryCapacity(after, allVersions);
      }
      if (plan.mode === "replace") {
        for (const key of ENTITY_COLLECTION_KEYS) {
          const expected = (entities[key] ?? []).length;
          if (after[key].length !== expected) {
            integrityIssues.push(
              `counts: ${key} expected ${expected} after replace, got ${after[key].length}`,
            );
          }
        }
      }
      if (integrityIssues.length > 0) {
        throw new RestoreIntegrityError(integrityIssues);
      }

      // Test-only fault injection point (index/quota/commit failures share
      // this exact abort path). Runs before the version marker so a throw
      // rolls back EVERYTHING including search documents and meta.
      await plan.hooks?.beforeCommit?.(report);

      await this.#db.meta.put({ key: "searchIndexVersion", value: SEARCH_INDEX_VERSION });
    });

    // Mass change: other tabs must drop in-memory state and reload. Only
    // reached after a successful commit — a rollback never broadcasts.
    this.broadcaster.publish({ kind: "data-cleared", scope: "business" });
    return report;
  }

  /** Closes the underlying database and broadcaster. */
  close(): void {
    abortAssemblySaves(this.#db.name);
    this.broadcaster.close();
    this.#generation.close();
  }
}

// Exhaustive list of the gateway's methods. Any new operation must choose
// whether it runs on the active library or controls the cutover itself.
const UNGUARDED_OPERATIONS = { activateResumeHistory: true, clearAll: true, close: true, subscribeBroadcast: true } as const;
const GUARDED_OPERATIONS = {
  get: true, create: true, update: true, remove: true, deleteEntityGraph: true, list: true, whereEquals: true,
  count: true, getMeta: true, setMeta: true, createAssemblyDraft: true, getAssemblyTask: true,
  listAssemblySources: true, configureAssemblyTask: true, confirmAssemblySource: true, startAssemblyRequest: true,
  validateAssemblyTask: true, cancelAssemblyTask: true, commitAssemblyTask: true, saveTaskState: true,
  saveTaskStateCAS: true, deleteTaskStateCAS: true, createEntityAndCommitTask: true, createEntitiesAndCommitTask: true,
  createApplicationWithEvent: true, updateApplicationWithEvent: true, getTaskState: true, listTaskStates: true,
  deleteTaskState: true, purgeExpiredTaskStates: true, getResumableTaskStates: true, rebuildSearchIndex: true,
  ensureSearchIndex: true, search: true, exportEntities: true, collectResumeFile: true, planResumeFileImport: true,
  importResumeFile: true, restoreEntities: true, historyLibraryStatus: true, exportPriorLibraryEntities: true,
  exportLibrarySnapshot: true, listAllResumeVersions: true, listResumeVersions: true, saveNamedResumeVersion: true,
  restoreResumeVersion: true, removeResumeVersion: true,
} satisfies Record<Exclude<keyof BusinessGateway, keyof typeof UNGUARDED_OPERATIONS>, true>;

export function createBusinessGateway(options: BusinessGatewayOptions = {}): BusinessGateway {
  return new BusinessGateway(options);
}
