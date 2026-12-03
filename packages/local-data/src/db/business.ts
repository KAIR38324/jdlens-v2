/**
 * `jdlens-business-v2` — business entities, tasks, views, activities and
 * search documents (TRD §5.1, M0-Frontend-Contract-Review §5.2). Backed up by
 * the (M1+) backup flow; provider keys never live here.
 *
 * The v1 store/index definition below is the frozen table from
 * M0-Frontend-Contract-Review §5.2 — do not edit without an approved CCR.
 */
import Dexie, { type PromiseExtended, type Table } from "dexie";
import type { ResumeVersion } from "@jdlens/contract-client/resume-history";
import type {
  CollectionEntityMap,
  EntityRow,
  MetaRow,
  SearchDocumentRow,
  TaskStateRow,
} from "../types.js";
import { applyMigrations, openWithMigrationCheckpoints, type ApplyMigrationsOptions, type Migration } from "../migrations.js";

export const BUSINESS_DB_NAME = "jdlens-business-v2";
export const BUSINESS_SCHEMA_VERSION = 2;

/**
 * Frozen v1 Dexie schema (M0-Frontend-Contract-Review §5.2 定稿表).
 * `id`-keyed stores index the EntityMeta mirrors the gateway maintains on the
 * row top level (see types.ts for the storage-model note).
 */
export const BUSINESS_SCHEMA_V1: Record<string, string> = {
  resumes: "id, updatedAt, archivedAt, language, *targetRoles",
  resumeVariants: "id, parentResumeId, targetJdId, updatedAt, archivedAt",
  jds: "id, updatedAt, company, title, parseStatus, sourceUrlHash",
  applications: "id, status, company, updatedAt, nextStepAt, archivedAt",
  applicationEvents: "id, [applicationId+occurredAt], type",
  questions: "id, jdId, category, mastery, updatedAt, *tags",
  selfIntroDrafts: "id, jdId, resumeId, updatedAt",
  mockInterviewSessions: "id, jdId, resumeId, applicationId, status, updatedAt",
  activities: "id, createdAt, type, entityId",
  viewConfigs: "id, scope, updatedAt",
  taskStates: "id, kind, status, updatedAt, expiresAt",
  searchDocuments: "entityKey, *tokens, updatedAt",
  meta: "key",
};

/** CCR-13 adds one store; all thirteen old definitions stay byte-for-byte. */
export const BUSINESS_SCHEMA_V2: Record<string, string> = {
  ...BUSINESS_SCHEMA_V1,
  customResumes: "id, parentResumeId, updatedAt, archivedAt, language",
};

/** Initial frozen schema followed by the CCR-13 additive migration. */
export const BUSINESS_MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    description: "v1 initial schema (13 stores, frozen index table)",
    stores: BUSINESS_SCHEMA_V1,
  },
  {
    version: 2,
    description: "CCR-13 custom resume store; preserve old entities and indexes",
    stores: BUSINESS_SCHEMA_V2,
  },
];

export interface BusinessDatabaseOptions extends ApplyMigrationsOptions {
  /** Override the database name (tests). */
  name?: string;
}

export const GENERATION_CONTROL_STORE = "generationControl";
const HISTORY_SCHEMA = {
  ...BUSINESS_SCHEMA_V2,
  resumeVersions: "meta.id, [owner.collection+owner.id], meta.createdAt",
  [GENERATION_CONTROL_STORE]: "key",
};

type EntityTable<K extends keyof CollectionEntityMap> = Table<
  EntityRow<CollectionEntityMap[K]>,
  string
>;

export class BusinessDatabase extends Dexie {
  resumes!: EntityTable<"resumes">;
  resumeVariants!: EntityTable<"resumeVariants">;
  customResumes!: EntityTable<"customResumes">;
  jds!: EntityTable<"jds">;
  applications!: EntityTable<"applications">;
  applicationEvents!: EntityTable<"applicationEvents">;
  questions!: EntityTable<"questions">;
  selfIntroDrafts!: EntityTable<"selfIntroDrafts">;
  mockInterviewSessions!: EntityTable<"mockInterviewSessions">;
  activities!: EntityTable<"activities">;
  viewConfigs!: EntityTable<"viewConfigs">;
  taskStates!: Table<TaskStateRow, string>;
  searchDocuments!: Table<SearchDocumentRow, string>;
  meta!: Table<MetaRow, string>;
  resumeVersions?: Table<ResumeVersion, string>;

  private readonly migrationOptions: ApplyMigrationsOptions;
  private readonly migrations: readonly Migration[];

  constructor(options: BusinessDatabaseOptions = {}, withHistory = false) {
    super(options.name ?? BUSINESS_DB_NAME);
    this.migrationOptions = options;
    // The opt-in target is a new physical database. It keeps the same copy of
    // the old business stores and adds its local-only history/control stores.
    this.migrations = withHistory ? [BUSINESS_MIGRATIONS[0]!, { ...BUSINESS_MIGRATIONS[1]!, stores: HISTORY_SCHEMA }] : BUSINESS_MIGRATIONS;
    applyMigrations(this, this.migrations, options);
  }

  /**
   * Two-phase open (TRD §5.5): persist recoverable "in-progress" checkpoints
   * in a committed transaction at the installed version BEFORE Dexie's
   * versionchange runs, then perform the atomic upgrade; on failure, mark the
   * checkpoints "failed" durably. Dexie's lazy auto-open also routes through
   * this override, so gateway consumers get the protocol either way.
   */
  override open(): PromiseExtended<Dexie> {
    // Dexie types open() as PromiseExtended<Dexie>; the two-phase wrapper is a
    // plain async flow, so the result is cast back at the boundary.
    return openWithMigrationCheckpoints(
      this.name,
      this.migrations,
      () => super.open(),
      this.migrationOptions,
    ).then(() => this) as PromiseExtended<Dexie>;
  }
}
