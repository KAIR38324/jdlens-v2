/**
 * Dexie version-upgrade framework with recoverable checkpoints (TRD §5.5,
 * M0-Frontend-Contract-Review §5.5).
 *
 * Migrations are described declaratively: each {@link Migration} carries its
 * target version, its stores definition, and an optional pure data transform.
 * The upgrade body runs inside Dexie's version-change transaction, so a
 * throwing migration rolls the whole upgrade back — no half-upgraded state.
 * On fresh installs Dexie 4 skips upgrade callbacks and fires `populate`
 * instead; {@link applyMigrations} covers both paths so `meta` always records
 * the schema version and a completed checkpoint.
 *
 * Before an upgrade's transform runs, a checkpoint row is written to the
 * `meta` store (status "in-progress"); after it succeeds the checkpoint is
 * completed and `meta.schemaVersion` is updated. Reopening the database at
 * the same version never re-runs a migration (Dexie only invokes upgraders
 * on version bumps, and `populate` only on creation).
 */
import type Dexie from "dexie";
import type { Transaction } from "dexie";
import type { MetaRow } from "./types.js";

export interface MigrationCheckpoint {
  /** Target schema version of the migration. */
  schemaVersion: number;
  /** Version the upgrade started from (0 = fresh database). */
  fromVersion: number;
  startedAt: string;
  completedAt: string | null;
  status: "in-progress" | "completed";
}

export interface Migration {
  /** Dexie version number this migration upgrades TO. */
  version: number;
  description: string;
  /** Dexie stores definition for this version. */
  stores: Record<string, string>;
  /**
   * Optional pure data transform, executed inside the upgrade transaction
   * after the checkpoint is written. Must not touch anything outside `tx`.
   */
  migrate?: (tx: Transaction) => void | Promise<void>;
}

export interface ApplyMigrationsOptions {
  now?: () => string;
  /** Observability hook, invoked after a migration completes (used by tests). */
  onMigrationApplied?: (migration: Migration) => void;
}

/** meta key holding the current schema version. */
export const META_SCHEMA_VERSION_KEY = "schemaVersion";

/** meta key for a migration's checkpoint row. */
export function migrationCheckpointKey(version: number): string {
  return `migration:checkpoint:v${version}`;
}

function metaTable(tx: Transaction) {
  return tx.table<MetaRow, string>("meta");
}

/**
 * Registers the migration chain on a Dexie instance. Call before `db.open()`.
 * Migrations must be ordered by ascending version.
 *
 * Dexie 4 semantics: `upgrade` callbacks only run when an EXISTING database
 * is bumped to a newer version; on fresh creation Dexie jumps straight to the
 * final schema and fires `populate` instead. We therefore record the initial
 * checkpoint + schemaVersion in `populate` (fresh installs) and per-migration
 * checkpoints in `upgrade` (existing databases). Either way, `meta` always
 * ends up with a schemaVersion and a completed checkpoint for the version
 * the database was brought to.
 */
export function applyMigrations(
  db: Dexie,
  migrations: readonly Migration[],
  options: ApplyMigrationsOptions = {},
): void {
  if (migrations.length === 0) return;
  const now = options.now ?? (() => new Date().toISOString());
  const latest = migrations[migrations.length - 1];
  if (!latest) return;

  // Fresh install: no data exists, so data transforms are no-ops by
  // definition; record that the database was born at the latest version.
  db.on("populate", (tx) => {
    const startedAt = now();
    void (async () => {
      await metaTable(tx).put({
        key: META_SCHEMA_VERSION_KEY,
        value: latest.version,
      });
      await metaTable(tx).put({
        key: migrationCheckpointKey(latest.version),
        value: {
          schemaVersion: latest.version,
          fromVersion: 0,
          startedAt,
          completedAt: now(),
          status: "completed",
        } satisfies MigrationCheckpoint,
      });
      options.onMigrationApplied?.(latest);
    })();
  });

  let fromVersion = 0;
  for (const migration of migrations) {
    const startedFrom = fromVersion;
    fromVersion = migration.version;
    db.version(migration.version)
      .stores(migration.stores)
      .upgrade(async (tx) => {
        const startedAt = now();
        // Recoverable checkpoint first: if the process dies mid-upgrade the
        // next open retries the same migration and can see the attempt.
        await metaTable(tx).put({
          key: migrationCheckpointKey(migration.version),
          value: {
            schemaVersion: migration.version,
            fromVersion: startedFrom,
            startedAt,
            completedAt: null,
            status: "in-progress",
          } satisfies MigrationCheckpoint,
        });
        if (migration.migrate) {
          await migration.migrate(tx);
        }
        await metaTable(tx).put({
          key: META_SCHEMA_VERSION_KEY,
          value: migration.version,
        });
        await metaTable(tx).put({
          key: migrationCheckpointKey(migration.version),
          value: {
            schemaVersion: migration.version,
            fromVersion: startedFrom,
            startedAt,
            completedAt: now(),
            status: "completed",
          } satisfies MigrationCheckpoint,
        });
        options.onMigrationApplied?.(migration);
      });
  }
}

/** Reads the recorded schema version (0 when the meta row is absent). */
export async function readSchemaVersion(db: Dexie): Promise<number> {
  const row = await db.table<MetaRow, string>("meta").get(META_SCHEMA_VERSION_KEY);
  return typeof row?.value === "number" ? row.value : 0;
}

/** Reads a migration checkpoint, or undefined when never attempted. */
export async function readMigrationCheckpoint(
  db: Dexie,
  version: number,
): Promise<MigrationCheckpoint | undefined> {
  const row = await db
    .table<MetaRow, string>("meta")
    .get(migrationCheckpointKey(version));
  return row?.value as MigrationCheckpoint | undefined;
}
