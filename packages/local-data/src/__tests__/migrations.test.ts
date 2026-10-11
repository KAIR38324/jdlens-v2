/**
 * Migration checkpoint behavior: v1 writes a completed checkpoint and the
 * schema version into meta; reopening the same version re-runs nothing.
 */
import { describe, expect, it, vi } from "vitest";
import Dexie from "dexie";
import { BusinessDatabase } from "../db/business.js";
import {
  applyMigrations,
  openWithMigrationCheckpoints,
  readMigrationCheckpoint,
  readSchemaVersion,
  type Migration,
} from "../migrations.js";
import { FIXED_NOW, uniqueDbName } from "./helpers.js";

describe("migration checkpoints", () => {
  it("records schemaVersion and a completed checkpoint on first open", async () => {
    const name = uniqueDbName("biz-migration");
    const onMigrationApplied = vi.fn();
    const db = new BusinessDatabase({ name, now: () => FIXED_NOW, onMigrationApplied });
    await db.open();
    try {
      expect(onMigrationApplied).toHaveBeenCalledTimes(1);
      expect(await readSchemaVersion(db)).toBe(2);
      const checkpoint = await readMigrationCheckpoint(db, 2);
      expect(checkpoint).toMatchObject({
        schemaVersion: 2,
        fromVersion: 0,
        startedAt: FIXED_NOW,
        completedAt: FIXED_NOW,
        status: "completed",
      });
    } finally {
      db.close();
    }
  });

  it("does not re-run migrations when reopening the same version", async () => {
    const name = uniqueDbName("biz-migration");
    const first = new BusinessDatabase({ name });
    await first.open();
    first.close();

    const onMigrationApplied = vi.fn();
    const second = new BusinessDatabase({ name, onMigrationApplied });
    await second.open();
    try {
      expect(onMigrationApplied).not.toHaveBeenCalled();
      expect(await readSchemaVersion(second)).toBe(2);
      const checkpoint = await readMigrationCheckpoint(second, 2);
      expect(checkpoint).toMatchObject({ schemaVersion: 2, fromVersion: 0, status: "completed" });
    } finally {
      second.close();
    }
  });

  it("runs upgrade migrations with checkpoints when bumping an existing database", async () => {
    const name = uniqueDbName("biz-upgrade");
    const v1 = new Dexie(name);
    applyMigrations(v1, [
      { version: 1, description: "initial", stores: { meta: "key", items: "id" } },
    ]);
    await v1.open();
    await v1.table("items").put({ id: "a", label: "old" });
    v1.close();

    const onMigrationApplied = vi.fn();
    const migrations: Migration[] = [
      { version: 1, description: "initial", stores: { meta: "key", items: "id" } },
      {
        version: 2,
        description: "rename label -> title",
        stores: { meta: "key", items: "id" },
        migrate: async (tx) => {
          const items = tx.table("items");
          const rows = (await items.toArray()) as Record<string, unknown>[];
          for (const row of rows) {
            row["title"] = row["label"];
            delete row["label"];
            await items.put(row);
          }
        },
      },
    ];
    const v2 = new Dexie(name);
    applyMigrations(v2, migrations, { now: () => FIXED_NOW, onMigrationApplied });
    await openWithMigrationCheckpoints(name, migrations, () => v2.open(), { now: () => FIXED_NOW });
    try {
      expect(onMigrationApplied).toHaveBeenCalledTimes(1);
      expect(onMigrationApplied.mock.calls[0]?.[0]).toMatchObject({ version: 2 });
      expect(await readSchemaVersion(v2)).toBe(2);
      const checkpoint = await readMigrationCheckpoint(v2, 2);
      expect(checkpoint).toMatchObject({
        schemaVersion: 2,
        fromVersion: 1,
        status: "completed",
      });
      const row = (await v2.table("items").get("a")) as Record<string, unknown>;
      expect(row["title"]).toBe("old");
      expect(row).not.toHaveProperty("label");
    } finally {
      v2.close();
    }
  });
});
