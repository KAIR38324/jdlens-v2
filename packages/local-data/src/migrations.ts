/**
 * Dexie version-upgrade framework with genuinely recoverable checkpoints
 * (TRD §5.5, M0-Frontend-Contract-Review §5.5).
 *
 * Two-phase design — honest about IndexedDB transaction semantics:
 *
 *  Phase 1 (prepare): {@link prepareMigrationCheckpoints} opens the database
 *  at its CURRENTLY INSTALLED version (no versionchange) and writes an
 *  "in-progress" checkpoint row per pending migration into `meta`, in its own
 *  committed transaction. Because this write is independent of the later
 *  upgrade transaction, it survives an upgrade rollback.
 *
 *  Phase 2 (upgrade): the real `db.open()` runs Dexie's version-change
 *  transaction. The migration transform plus the checkpoint's "completed"
 *  flip plus the `meta.schemaVersion` bump commit or roll back TOGETHER, so
 *  entity data can never be half-upgraded. If the upgrade throws, the
 *  in-progress checkpoint from phase 1 is still on disk and is marked
 *  "failed" (again in its own committed transaction), so the next launch at
 *  the old version can see exactly which migration failed and retry safely.
 *
 * A checkpoint written INSIDE the upgrade transaction (the previous design)
 * would roll back together with the failed upgrade and could never be read
 * afterwards — that is why phase 1 exists as a separate transaction.
 *
 * Fresh installs: Dexie 4 skips upgrade callbacks and fires `populate`
 * instead, which records a completed checkpoint and the schema version.
 *
 * Known limitation (recorded, not hidden): a database created before the
 * `meta` store existed cannot hold a phase-1 checkpoint; its upgrades stay
 * atomic but leave no recoverable marker. All v2 databases have `meta` from
 * v1 onward, so this only concerns hypothetical pre-v2 databases.
 */
import Dexie from "dexie";
import type { Transaction } from "dexie";
import type { MetaRow } from "./types.js";

export interface MigrationCheckpoint {
  /** Target schema version of the migration. */
  schemaVersion: number;
  /** Version the upgrade started from (0 = fresh database). */
  fromVersion: number;
  startedAt: string;
  completedAt: string | null;
  status: "in-progress" | "completed" | "failed";
  /** Error message captured when status is "failed". */
  error?: string | null;
}

export interface Migration {
  /** Dexie version number this migration upgrades TO. */
  version: number;
  description: string;
  /** Dexie stores definition for this version. */
  stores: Record<string, string>;
  /**
   * Optional pure data transform, executed inside the upgrade transaction.
   * Must not touch anything outside `tx`. A throwing transform aborts the
   * whole upgrade transaction — data and the in-transaction checkpoint flip
   * roll back together; the phase-1 checkpoint survives.
   */
  migrate?: (tx: Transaction) => void | Promise<void>;
}

export interface ApplyMigrationsOptions {
  now?: () => string;
  /** Observability hook, invoked after a migration completes (used by tests). */
  onMigrationApplied?: (migration: Migration) => void;
}

/** Outcome of phase 1: which version is installed and which migrations pend. */
export interface MigrationPreparation {
  installedVersion: number;
  pending: readonly Migration[];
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

function defaultNow(): string {
  return new Date().toISOString();
}

/**
 * Opens the installed database WITHOUT any version declarations (dynamic
 * mode — no upgrade, no creation). Returns null when the database does not
 * exist yet. The caller must close the probe.
 */
async function openInstalledProbe(dbName: string): Promise<Dexie | null> {
  const exists = await Dexie.exists(dbName);
  if (!exists) return null;
  const probe = new Dexie(dbName);
  await probe.open();
  return probe;
}

/**
 * Phase 1: persists an "in-progress" checkpoint for every pending migration
 * BEFORE any versionchange upgrade is triggered, in a committed transaction
 * at the installed version.
 *
 * Returns null for a fresh install (nothing to upgrade; `populate` records
 * the completed checkpoint instead), otherwise the installed version and the
 * pending migrations so the caller can mark failures later.
 *
 * Idempotent and retry-safe: re-preparing after a failure simply refreshes
 * the checkpoint rows.
 */
export async function prepareMigrationCheckpoints(
  dbName: string,
  migrations: readonly Migration[],
  options: ApplyMigrationsOptions = {},
): Promise<MigrationPreparation | null> {
  const probe = await openInstalledProbe(dbName);
  if (!probe) return null;
  try {
    const installedVersion = probe.verno;
    const pending = migrations.filter((m) => m.version > installedVersion);
    if (pending.length === 0) return { installedVersion, pending };
    if (!probe.tables.some((t) => t.name === "meta")) {
      // No meta store at the installed version: cannot persist a checkpoint.
      // The upgrade remains atomic; there is simply no recoverable marker.
      return { installedVersion, pending };
    }
    const now = options.now ?? defaultNow;
    const meta = probe.table<MetaRow, string>("meta");
    await probe.transaction("rw", meta, async () => {
      for (const migration of pending) {
        await meta.put({
          key: migrationCheckpointKey(migration.version),
          value: {
            schemaVersion: migration.version,
            fromVersion: installedVersion,
            startedAt: now(),
            completedAt: null,
            status: "in-progress",
            error: null,
          } satisfies MigrationCheckpoint,
        });
      }
    });
    return { installedVersion, pending };
  } finally {
    probe.close();
  }
}

/**
 * Marks the given pending migrations as "failed" in a committed transaction
 * at the installed version. Migrations whose checkpoint already reads
 * "completed" (an earlier step in the chain succeeded before the failure)
 * are left untouched. Best-effort: never throws into the original failure.
 */
async function failMigrationCheckpoints(
  dbName: string,
  pending: readonly Migration[],
  error: unknown,
  options: ApplyMigrationsOptions = {},
): Promise<void> {
  const message = error instanceof Error ? error.message : String(error);
  try {
    const probe = await openInstalledProbe(dbName);
    if (!probe) return;
    try {
      if (!probe.tables.some((t) => t.name === "meta")) return;
      const now = options.now ?? defaultNow;
      const meta = probe.table<MetaRow, string>("meta");
      await probe.transaction("rw", meta, async () => {
        for (const migration of pending) {
          const key = migrationCheckpointKey(migration.version);
          const row = await meta.get(key);
          const previous = row?.value as MigrationCheckpoint | undefined;
          if (previous?.status === "completed") continue;
          await meta.put({
            key,
            value: {
              schemaVersion: migration.version,
              fromVersion: previous?.fromVersion ?? probe.verno,
              startedAt: previous?.startedAt ?? now(),
              completedAt: null,
              status: "failed",
              error: message,
            } satisfies MigrationCheckpoint,
          });
        }
      });
    } finally {
      probe.close();
    }
  } catch {
    // Checkpoint bookkeeping must never mask the real migration failure.
  }
}

/**
 * Runs the honest two-phase open: phase-1 checkpoints, then the atomic
 * upgrade (`open`), and on failure a durable "failed" checkpoint before the
 * original error propagates.
 *
 * `open` must invoke the underlying Dexie open (e.g. `() => super.open()` in
 * a subclass override); it is a parameter so subclasses can delegate without
 * recursing into their own override.
 */
export async function openWithMigrationCheckpoints(
  dbName: string,
  migrations: readonly Migration[],
  open: () => Promise<unknown>,
  options: ApplyMigrationsOptions = {},
): Promise<void> {
  const preparation = await prepareMigrationCheckpoints(dbName, migrations, options);
  try {
    await open();
  } catch (error) {
    if (preparation && preparation.pending.length > 0) {
      await failMigrationCheckpoints(dbName, preparation.pending, error, options);
    }
    throw error;
  }
}

/**
 * Registers the migration chain on a Dexie instance. Call before `db.open()`.
 * Migrations must be ordered by ascending version.
 *
 * Dexie 4 semantics: `upgrade` callbacks only run when an EXISTING database
 * is bumped to a newer version; on fresh creation Dexie jumps straight to the
 * final schema and fires `populate` instead. We therefore record the initial
 * checkpoint + schemaVersion in `populate` (fresh installs) and flip the
 * phase-1 checkpoint to "completed" inside `upgrade` (existing databases).
 *
 * Note: `applyMigrations` alone does NOT persist the recoverable phase-1
 * checkpoint — go through {@link openWithMigrationCheckpoints} (as
 * `BusinessDatabase.open` does) for the full two-phase protocol.
 */
export function applyMigrations(
  db: Dexie,
  migrations: readonly Migration[],
  options: ApplyMigrationsOptions = {},
): void {
  if (migrations.length === 0) return;
  const now = options.now ?? defaultNow;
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
          error: null,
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
        // The "in-progress" checkpoint was already durably committed in
        // phase 1. Everything below — data transform, schemaVersion bump,
        // checkpoint completion — shares one atomic transaction: either the
        // database is fully migrated or it is untouched at the old version.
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
            startedAt: now(),
            completedAt: now(),
            status: "completed",
            error: null,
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

/**
 * Reads a migration checkpoint, or undefined when never attempted. Works on a
 * database opened at ANY version (including a probe at the old version after
 * a failed upgrade), which is exactly the post-failure recovery path.
 */
export async function readMigrationCheckpoint(
  db: Dexie,
  version: number,
): Promise<MigrationCheckpoint | undefined> {
  const row = await db
    .table<MetaRow, string>("meta")
    .get(migrationCheckpointKey(version));
  return row?.value as MigrationCheckpoint | undefined;
}
