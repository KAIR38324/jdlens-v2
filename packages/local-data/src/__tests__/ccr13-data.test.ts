import Dexie from "dexie";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { canonicalStringify, LEGACY_ENTITY_COLLECTION_KEYS, findDanglingReferences } from "@jdlens/domain";
import { BusinessDatabase, BUSINESS_SCHEMA_V1 } from "../db/business.js";
import { BusinessGateway } from "../gateways/business.js";
import { inspectBackupPackage } from "../backup.js";
import { FIXED_NOW, uniqueDbName } from "./helpers.js";
import { legacyGraph } from "./ccr13-fixtures.js";
import { contractValidator } from "../validation.js";
import { migrationCheckpointKey, readMigrationCheckpoint, readSchemaVersion } from "../migrations.js";

const original = JSON.parse(readFileSync(new URL("../../../contracts/fixtures/v2.1/backup-original-2.0.json", import.meta.url), "utf8"));
const gateways: BusinessGateway[] = [];
const gateway = (name = uniqueDbName("ccr13")) => {
  const g = new BusinessGateway({ name, now: () => FIXED_NOW }); gateways.push(g); return g;
};
const mother = (): Resume => structuredClone(original.entities.resumes[0]);
afterEach(() => { for (const g of gateways.splice(0)) g.close(); });

describe("CCR13 local data red baseline", () => {
  it("upgrades a valid populated old graph without changing any entity ID, revision, body, relation or old index", async () => {
    const name = uniqueDbName("ccr13-valid-v1"); const graph = legacyGraph();
    for (const key of LEGACY_ENTITY_COLLECTION_KEYS) for (const entity of graph[key]) expect(contractValidator(key, entity), key).toEqual([]);
    expect(findDanglingReferences(graph)).toEqual([]);
    const old = new Dexie(name); old.version(1).stores(BUSINESS_SCHEMA_V1); await old.open();
    for (const key of LEGACY_ENTITY_COLLECTION_KEYS) for (const entity of graph[key]) await old.table(key).add({ ...entity, ...entity.meta });
    const checkpoint = { schemaVersion: 1, fromVersion: 0, status: "completed", startedAt: FIXED_NOW, completedAt: FIXED_NOW, error: null };
    await old.table("meta").put({ key: "schemaVersion", value: 1 }); await old.table("meta").put({ key: migrationCheckpointKey(1), value: checkpoint });
    const rows = Object.fromEntries(await Promise.all(old.tables.map(async table => [table.name, await table.toArray()]))); old.close();
    const failed = new BusinessDatabase({ name, now: () => FIXED_NOW, onMigrationApplied: () => { throw new Error("V2 upgrade fault"); } });
    await expect(failed.open()).rejects.toThrow("V2 upgrade fault"); failed.close();
    const probe = new Dexie(name); await probe.open();
    expect(probe.verno).toBe(1); expect(await readSchemaVersion(probe)).toBe(1); expect(probe.tables.map(t => t.name)).not.toContain("customResumes");
    for (const key of LEGACY_ENTITY_COLLECTION_KEYS) expect(await probe.table(key).toArray()).toEqual(rows[key]);
    expect((await readMigrationCheckpoint(probe, 2))?.status).toBe("failed"); probe.close();
    const upgraded = new BusinessDatabase({ name, now: () => FIXED_NOW }); await upgraded.open();
    try {
      expect(upgraded.verno).toBe(2); expect(await readSchemaVersion(upgraded)).toBe(2);
      for (const key of LEGACY_ENTITY_COLLECTION_KEYS) expect(await upgraded.table(key).toArray()).toEqual(rows[key]);
      expect(await upgraded.table("meta").get(migrationCheckpointKey(1))).toEqual({ key: migrationCheckpointKey(1), value: checkpoint });
      expect(await readMigrationCheckpoint(upgraded, 2)).toMatchObject({ schemaVersion: 2, fromVersion: 1, status: "completed" });
      expect((await upgraded.resumeVariants.where("parentResumeId").equals(graph.resumes[0]!.meta.id).toArray()).map(row => row.id)).toEqual([graph.resumeVariants[0]!.meta.id]);
      expect((await upgraded.applicationEvents.where("[applicationId+occurredAt]").equals([graph.applications[0]!.meta.id, FIXED_NOW]).toArray()).map(row => row.id)).toEqual([graph.applicationEvents[0]!.meta.id]);
    } finally { upgraded.close(); }
    const g = gateway(name); const restored = await g.exportEntities(); expect(restored).toEqual(graph); expect(findDanglingReferences(restored)).toEqual([]);
  });
  it("upgrades an actually populated V1 database, preserving all old rows and indexes", async () => {
    const name = uniqueDbName("ccr13-v1"); const v1 = new Dexie(name);
    v1.version(1).stores(BUSINESS_SCHEMA_V1); await v1.open();
    const before: Record<string, unknown[]> = {};
    for (const table of v1.tables) {
      const row = table.name === "meta" ? { key: "synthetic-original", value: { untouched: true } }
        : table.name === "searchDocuments" ? { entityKey: `resumes:${mother().meta.id}`, tokens: ["original"], updatedAt: FIXED_NOW }
          : table.name === "taskStates" ? { id: crypto.randomUUID(), kind: "wizardDraft", status: "draft", updatedAt: FIXED_NOW, expiresAt: null, payload: { retained: true } }
            : { ...mother(), ...mother().meta, oldCollection: table.name };
      await table.put(row); before[table.name] = await table.toArray();
    }
    const indexes = v1.tables.map(t => ({ name: t.name, keys: t.schema.indexes.map(i => i.src) })); v1.close();
    const upgraded = new BusinessDatabase({ name }); await upgraded.open();
    try {
      expect(upgraded.verno).toBe(2); expect(upgraded.tables.map(t => t.name)).toContain("customResumes");
      for (const [key, rows] of Object.entries(before)) expect(await upgraded.table(key).where(key === "meta" ? "key" : key === "searchDocuments" ? "entityKey" : "id").anyOf(rows.map(r => (r as Record<string, string>)[key === "meta" ? "key" : key === "searchDocuments" ? "entityKey" : "id"]!)).toArray()).toEqual(rows);
      for (const index of indexes) expect(upgraded.table(index.name).schema.indexes.map(i => i.src)).toEqual(index.keys);
    } finally { upgraded.close(); }
  });
  it("validates original 2.0 bytes before adding the new empty collection", async () => {
    const files: Record<string, Uint8Array> = { "manifest.json": strToU8(canonicalStringify(original)) };
    for (const [key, entities] of Object.entries(original.entities)) files[`entities/${key}.json`] = strToU8(canonicalStringify(entities));
    const checked = await inspectBackupPackage(zipSync(files));
    expect(checked.valid, checked.issues.join(";")).toBe(true);
    expect(checked.manifest?.entities.customResumes).toEqual([]);
  });
  it("persists incomplete generated drafts with stable task and result identities", async () => {
    const g = gateway(); const draft = await g.createAssemblyDraft({ name: "" });
    expect(draft.stage).toBe("draft"); expect(draft.resultId).toMatch(/^[\da-f-]{36}$/);
    expect((await g.getAssemblyTask(draft.taskId))?.resultId).toBe(draft.resultId);
  });
  it("commits one complete custom asset, index and terminal task for parallel clicks", async () => {
    const g = gateway(); const source = mother(); await g.create("resumes", source);
    const draft = await g.createAssemblyDraft({ name: " 独立版本 " });
    const captured = await g.configureAssemblyTask(draft.taskId, { sourceResumeId: source.meta.id, selectedItems: [{ kind: "item", category: "work", itemId: source.content.work[3]!.itemId }], includeSummary: true }, draft.updatedAt);
    const ready = await g.validateAssemblyTask(captured.taskId, captured.updatedAt);
    const input = { taskId: ready.taskId, resultId: ready.resultId, snapshotId: ready.snapshotId, inputRevision: ready.inputRevision, expectedUpdatedAt: ready.updatedAt, confirmedSourceRevision: 1 };
    const results = await Promise.all([g.commitAssemblyTask(input), g.commitAssemblyTask(input)]);
    expect(results.map(r => r.status).sort()).toEqual(["completed", "created"]);
    expect(await g.count("customResumes")).toBe(1);
    expect((await g.search("独立版本", { collections: ["customResumes"] })).length).toBe(1);
    expect((await g.getAssemblyTask(ready.taskId))?.stage).toBe("completed");
  });
});
