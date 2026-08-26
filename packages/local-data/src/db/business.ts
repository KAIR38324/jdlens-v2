/**
 * `jdlens-business-v2` — business entities, tasks, views, activities and
 * search documents (TRD §5.1, M0-Frontend-Contract-Review §5.2). Backed up by
 * the (M1+) backup flow; provider keys never live here.
 *
 * The v1 store/index definition below is the frozen table from
 * M0-Frontend-Contract-Review §5.2 — do not edit without an approved CCR.
 */
import Dexie, { type Table } from "dexie";
import type {
  CollectionEntityMap,
  EntityRow,
  MetaRow,
  SearchDocumentRow,
  TaskStateRow,
} from "../types.js";
import { applyMigrations, type ApplyMigrationsOptions, type Migration } from "../migrations.js";

export const BUSINESS_DB_NAME = "jdlens-business-v2";
export const BUSINESS_SCHEMA_VERSION = 1;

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

/** v1 migration chain: initial schema plus checkpoint bookkeeping. */
export const BUSINESS_MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    description: "v1 initial schema (13 stores, frozen index table)",
    stores: BUSINESS_SCHEMA_V1,
  },
];

export interface BusinessDatabaseOptions extends ApplyMigrationsOptions {
  /** Override the database name (tests). */
  name?: string;
}

type EntityTable<K extends keyof CollectionEntityMap> = Table<
  EntityRow<CollectionEntityMap[K]>,
  string
>;

export class BusinessDatabase extends Dexie {
  resumes!: EntityTable<"resumes">;
  resumeVariants!: EntityTable<"resumeVariants">;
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

  constructor(options: BusinessDatabaseOptions = {}) {
    super(options.name ?? BUSINESS_DB_NAME);
    applyMigrations(this, BUSINESS_MIGRATIONS, options);
  }
}
