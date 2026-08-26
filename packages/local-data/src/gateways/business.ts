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
import type { Table } from "dexie";
import type { BaseEntity } from "@jdlens/domain";
import { ENTITY_COLLECTION_KEYS } from "@jdlens/domain";
import type { EntityCollectionKey } from "@jdlens/domain";
import { BusinessDatabase, type BusinessDatabaseOptions } from "../db/business.js";
import {
  createRevisionBroadcaster,
  type RevisionBroadcaster,
} from "../broadcast.js";
import {
  EntityValidationError,
  resolveValidator,
  type EntityValidator,
} from "../validation.js";
import type {
  CollectionEntityMap,
  CreateResult,
  EntityRow,
  RevisionConflict,
  UpdateResult,
} from "../types.js";

export interface BusinessGatewayOptions extends BusinessDatabaseOptions {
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
}

type AnyEntity = CollectionEntityMap[EntityCollectionKey];
type AnyRow = EntityRow<AnyEntity>;

function toRow(entity: AnyEntity): AnyRow {
  return { ...entity, ...entity.meta };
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
  private readonly validator: EntityValidator | null;
  private readonly broadcaster: RevisionBroadcaster;
  private readonly now: () => string;

  constructor(options: BusinessGatewayOptions = {}) {
    const { validator, broadcaster, now, ...dbOptions } = options;
    this.#db = new BusinessDatabase(dbOptions);
    this.validator = resolveValidator(validator);
    this.broadcaster = broadcaster ?? createRevisionBroadcaster();
    this.now = now ?? (() => new Date().toISOString());
  }

  private table(collection: EntityCollectionKey): Table<AnyRow, string> {
    return this.#db.table(collection) as Table<AnyRow, string>;
  }

  private validate(collection: EntityCollectionKey, entity: BaseEntity): void {
    if (!this.validator) return;
    const issues = this.validator(collection, entity);
    if (issues.length > 0) {
      throw new EntityValidationError(collection, entity.meta.id, issues);
    }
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
    const result = await this.#db.transaction("rw", table, async () => {
      const existing = await table.get(stamped.meta.id);
      if (existing) {
        return { status: "exists", entityId: stamped.meta.id } as const;
      }
      await table.add(toRow(stamped));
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
    baseRevision: number,
  ): Promise<UpdateResult<AnyEntity>> {
    const table = this.table(collection);
    const result = await this.#db.transaction("rw", table, async (): Promise<UpdateResult<AnyEntity>> => {
      const stored = await table.get(input.meta.id);
      if (!stored) {
        return { status: "not-found", entityId: input.meta.id };
      }
      if (stored.revision !== baseRevision) {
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
      await table.put(toRow(stamped));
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
    return row ? (fromRow(row) as CollectionEntityMap[K]) : undefined;
  }

  /**
   * Creates a new entity. The gateway stamps `revision = 1` and fresh
   * created/updated timestamps, validates against the frozen schema, and
   * refuses to overwrite an existing id.
   */
  async create<K extends EntityCollectionKey>(
    collection: K,
    input: CollectionEntityMap[K],
  ): Promise<CreateResult<CollectionEntityMap[K]>> {
    return (await this.createInternal(collection, input)) as CreateResult<CollectionEntityMap[K]>;
  }

  /**
   * Compare-and-swap update. `baseRevision` must equal the stored revision;
   * otherwise a conflict describing expected vs actual revision is returned
   * and the stored row is left untouched (no silent last-write-wins).
   */
  async update<K extends EntityCollectionKey>(
    collection: K,
    input: CollectionEntityMap[K],
    baseRevision: number,
  ): Promise<UpdateResult<CollectionEntityMap[K]>> {
    return (await this.updateInternal(collection, input, baseRevision)) as UpdateResult<
      CollectionEntityMap[K]
    >;
  }

  /** Removes an entity by id; returns whether a row was deleted. */
  async remove(collection: EntityCollectionKey, id: string): Promise<boolean> {
    const table = this.table(collection);
    const removed = await this.#db.transaction("rw", table, async () => {
      const existing = await table.get(id);
      if (!existing) return false;
      await table.delete(id);
      return true;
    });
    if (removed) {
      this.broadcaster.publish({ kind: "entity-removed", collection, entityId: id });
    }
    return removed;
  }

  async list<K extends EntityCollectionKey>(
    collection: K,
  ): Promise<CollectionEntityMap[K][]> {
    const rows = await this.table(collection).toArray();
    return rows.map((row) => fromRow(row) as CollectionEntityMap[K]);
  }

  /** Equality query on any declared index of the collection's store. */
  async whereEquals<K extends EntityCollectionKey>(
    collection: K,
    index: string,
    value: string,
  ): Promise<CollectionEntityMap[K][]> {
    const rows = await this.table(collection).where(index).equals(value).toArray();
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
    const tables = [
      ...ENTITY_COLLECTION_KEYS.map((key) => this.#db.table(key)),
      this.#db.taskStates,
      this.#db.searchDocuments,
      this.#db.meta,
    ];
    await this.#db.transaction("rw", tables, async () => {
      for (const table of tables) {
        await table.clear();
      }
    });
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

  /** Closes the underlying database and broadcaster. */
  close(): void {
    this.broadcaster.close();
    this.#db.close();
  }
}

export function createBusinessGateway(options: BusinessGatewayOptions = {}): BusinessGateway {
  return new BusinessGateway(options);
}
