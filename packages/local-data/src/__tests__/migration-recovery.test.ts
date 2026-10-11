/**
 * Failure-injection test for the two-phase recoverable migration checkpoint
 * protocol (M0-Frontend-Contract-Review §5.5).
 *
 * Scenario: an old-version database with recognizable data is upgraded by a
 * migration that deliberately throws. The upgrade transaction must roll back
 * atomically (old version + old data intact), while the phase-1 checkpoint —
 * committed BEFORE the versionchange — must still be readable at the old
 * version and marked "failed". A retry with a fixed migration must then
 * succeed cleanly.
 */
import { describe, expect, it } from "vitest";
import Dexie from "dexie";
import {
  applyMigrations,
  openWithMigrationCheckpoints,
  readMigrationCheckpoint,
  readSchemaVersion,
  type Migration,
} from "../migrations.js";
import { FIXED_NOW, uniqueDbName } from "./helpers.js";

const STORES = { meta: "key", items: "id" };

const V1: Migration = { version: 1, description: "initial", stores: STORES };

function failingV2(): Migration {
  return {
    version: 2,
    description: "rename label -> title (broken)",
    stores: STORES,
    migrate: () => {
      throw new Error("injected migration failure");
    },
  };
}

function fixedV2(): Migration {
  return {
    version: 2,
    description: "rename label -> title",
    stores: STORES,
    migrate: async (tx) => {
      const items = tx.table("items");
      const rows = (await items.toArray()) as Record<string, unknown>[];
      for (const row of rows) {
        row["title"] = row["label"];
        delete row["label"];
        await items.put(row);
      }
    },
  };
}

describe("migration failure recovery", () => {
  it("rolls back atomically, keeps a readable failed checkpoint, and retries safely", async () => {
    const name = uniqueDbName("migration-recovery");

    // 1. Old-version database with recognizable data.
    const v1 = new Dexie(name);
    applyMigrations(v1, [V1]);
    await v1.open();
    await v1.table("items").put({ id: "a", label: "old" });
    v1.close();

    // 2. Two-phase upgrade attempt whose migration throws.
    const attempt = new Dexie(name);
    applyMigrations(attempt, [V1, failingV2()]);
    await expect(
      openWithMigrationCheckpoints(name, [V1, failingV2()], () => attempt.open(), {
        now: () => FIXED_NOW,
      }),
    ).rejects.toThrow("injected migration failure");

    // 3. Reopen at the OLD version: version and business data untouched.
    const probe = new Dexie(name);
    await probe.open();
    try {
      expect(probe.verno).toBe(1);
      expect(await readSchemaVersion(probe)).toBe(1);
      const row = (await probe.table("items").get("a")) as Record<string, unknown>;
      expect(row).toEqual({ id: "a", label: "old" });

      // The failed checkpoint survived the rollback and is readable here.
      const checkpoint = await readMigrationCheckpoint(probe, 2);
      expect(checkpoint).toMatchObject({
        schemaVersion: 2,
        fromVersion: 1,
        completedAt: null,
        status: "failed",
      });
      expect(checkpoint?.error).toContain("injected migration failure");
    } finally {
      probe.close();
    }

    // 4. Safe retry with a fixed migration completes cleanly.
    const retry = new Dexie(name);
    const migrations = [V1, fixedV2()];
    applyMigrations(retry, migrations, { now: () => FIXED_NOW });
    await openWithMigrationCheckpoints(name, migrations, () => retry.open(), {
      now: () => FIXED_NOW,
    });
    try {
      expect(retry.verno).toBe(2);
      expect(await readSchemaVersion(retry)).toBe(2);
      const migrated = (await retry.table("items").get("a")) as Record<string, unknown>;
      expect(migrated["title"]).toBe("old");
      expect(migrated).not.toHaveProperty("label");
      const checkpoint = await readMigrationCheckpoint(retry, 2);
      expect(checkpoint).toMatchObject({
        schemaVersion: 2,
        fromVersion: 1,
        status: "completed",
        completedAt: FIXED_NOW,
      });
    } finally {
      retry.close();
    }
  });

  it("BusinessDatabase.open() runs the two-phase protocol automatically", async () => {
    const { BusinessDatabase } = await import("../db/business.js");
    const name = uniqueDbName("biz-two-phase");
    const db = new BusinessDatabase({ name, now: () => FIXED_NOW });
    await db.open();
    try {
      // Fresh install: born at the latest v2 with its completed checkpoint.
      expect(await readSchemaVersion(db)).toBe(2);
      const checkpoint = await readMigrationCheckpoint(db, 2);
      expect(checkpoint).toMatchObject({ schemaVersion: 2, fromVersion: 0, status: "completed" });
    } finally {
      db.close();
    }
  });
});
