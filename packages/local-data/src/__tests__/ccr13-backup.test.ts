import { afterEach, describe, expect, it } from "vitest";
import { strToU8, strFromU8, unzipSync, zipSync } from "fflate";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { validateCurrentSchema } from "@jdlens/contract-client";
import { canonicalStringify, linkApplicationCustomResume, ENTITY_COLLECTION_KEYS, findDanglingReferences } from "@jdlens/domain";
import { BusinessGateway } from "../gateways/business.js";
import { BusinessDatabase } from "../db/business.js";
import { exportBackupZip, inspectBackupPackage, inspectBackupZip, packBackupPackage, packHistoryBackupPackage, restoreBackupZip, sha256Hex } from "../backup.js";
import { original20 } from "./ccr13-fixtures.js";
import { FIXED_NOW, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];
function gateway(name = uniqueDbName("ccr13-backup")) { const g = new BusinessGateway({ name, now: () => FIXED_NOW }); gateways.push(g); return g; }
afterEach(() => { for (const g of gateways.splice(0)) g.close(); });
async function world(g: BusinessGateway) {
  const source: Resume = structuredClone(original20.entities.resumes[0]); await g.create("resumes", source);
  const task = await g.createAssemblyDraft({ name: "保全独立正文" });
  const selected = await g.configureAssemblyTask(task.taskId, { sourceResumeId: source.meta.id, selectedItems: [{ kind: "item", category: "work", itemId: source.content.work[3]!.itemId }], includeSummary: true, direction: { functionCategory: "技术", role: "工程师", industry: "合成行业" } }, task.updatedAt);
  const ready = await g.validateAssemblyTask(task.taskId, selected.updatedAt); await g.commitAssemblyTask({ taskId: task.taskId, resultId: task.resultId, snapshotId: ready.snapshotId, inputRevision: ready.inputRevision, expectedUpdatedAt: ready.updatedAt, confirmedSourceRevision: 1 });
  const asset = (await g.get("customResumes", task.resultId))!; const app = linkApplicationCustomResume(structuredClone(original20.entities.applications[0]), asset, FIXED_NOW); await g.create("applications", app);
  return g.exportEntities();
}
async function signed(files: Record<string, Uint8Array>, manifest: Record<string, unknown>) {
  const { checksum: _checksum, ...rest } = manifest; manifest.checksum = await sha256Hex(canonicalStringify(rest)); files["manifest.json"] = strToU8(canonicalStringify(manifest)); return zipSync(files);
}
function originalBytes() { const files: Record<string, Uint8Array> = { "manifest.json": strToU8(canonicalStringify(original20)) }; for (const [key, value] of Object.entries(original20.entities)) files[`entities/${key}.json`] = strToU8(canonicalStringify(value)); return zipSync(files); }
async function optional21() {
  const files = unzipSync(originalBytes()); const manifest = structuredClone(original20); manifest.schemaVersion = "2.1.0";
  const bytes = await signed(files, manifest); return { files, manifest, bytes };
}

describe("CCR13 backup closed sets and restoration", () => {
  it.each(["2.1.0", "2.2.0"] as const)("checks detached application snapshot identity before offering %s restore", async version => {
    const source = gateway(); const entities = structuredClone(await world(source));
    const app = entities.applications[0]!;
    app.customResumeId = null; app.customResumeSnapshot!.deleted = true; entities.customResumes = [];
    const pack = async () => version === "2.1.0"
      ? packBackupPackage(entities, { appVersion: "snapshot-check", now: FIXED_NOW })
      : packHistoryBackupPackage(entities, [], { appVersion: "snapshot-check", now: FIXED_NOW });
    const good = await pack(); const target = gateway();
    const initial = await inspectBackupZip(good.bytes, { gateway: target });
    expect(initial.valid, initial.issues.join(";")).toBe(true);
    await restoreBackupZip(target, good.bytes, { mode: "replace" });
    expect((await target.get("applications", app.meta.id))?.customResumeSnapshot).toEqual(app.customResumeSnapshot);
    expect(await target.list("customResumes")).toEqual([]);
    for (const field of ["assetId", "resultId"] as const) {
      const snapshot = app.customResumeSnapshot!;
      const oldValue = field === "assetId" ? snapshot.assetId : snapshot.resume.resultId;
      if (field === "assetId") snapshot.assetId = crypto.randomUUID(); else snapshot.resume.resultId = crypto.randomUUID();
      const bad = await pack(); // Regenerates both entity-file SHA-256 and package checksum.
      const before = await target.exportEntities(); const tasks = await target.listTaskStates();
      const inspection = await inspectBackupZip(bad.bytes, { gateway: target });
      expect(inspection.valid).toBe(false);
      expect(inspection.issues.join(";")).toContain(`applications/${app.meta.id}/customResumeSnapshot`);
      expect(inspection.conflicts).toEqual([]);
      await expect(restoreBackupZip(target, bad.bytes, { mode: "replace" })).rejects.toThrow("Backup package failed inspection");
      expect(await target.exportEntities()).toEqual(before); expect(await target.listTaskStates()).toEqual(tasks);
      if (field === "assetId") snapshot.assetId = oldValue; else snapshot.resume.resultId = oldValue;
    }
  });

  it.each(["merge", "replace"] as const)("export → inspect → %s preserves complete Custom direction, originals and application references", async mode => {
    const g = gateway(); const entities = await world(g); const packed = await exportBackupZip(g, { appVersion: "ccr13-test", now: FIXED_NOW });
    expect(packed.manifest.schemaVersion).toBe("2.1.0"); expect(packed.manifest.entities.resumes[0]!.meta.schemaVersion).toBe("2.0.0"); expect(packed.manifest.entities.applications[0]!.meta.schemaVersion).toBe("2.1.0");
    const files = unzipSync(packed.bytes); expect(Object.keys(files).sort()).toEqual(["manifest.json", ...ENTITY_COLLECTION_KEYS.map(key => `entities/${key}.json`)].sort());
    expect(strFromU8(files["manifest.json"]!)).not.toContain("taskStates"); expect(Object.keys(packed.manifest.entities)).not.toContain("providerConfigs");
    const inspected = await inspectBackupPackage(packed.bytes); expect(inspected.valid, inspected.issues.join(";")).toBe(true); expect(inspected.manifest?.entities).toEqual(entities);
    const target = gateway(); await restoreBackupZip(target, packed.bytes, { mode }); expect(await target.exportEntities()).toEqual(entities); expect(findDanglingReferences(await target.exportEntities())).toEqual([]);
    expect(await target.listTaskStates()).toEqual([]); expect((await target.search("保全独立正文", { collections: ["customResumes"] })).length).toBe(1);
  });

  it("merges approved Custom conflicts and rejects a stale approval without altering the current world", async () => {
    const g = gateway(); await world(g); const packed = await exportBackupZip(g, { appVersion: "test" }); const target = gateway(); await restoreBackupZip(target, packed.bytes, { mode: "replace" });
    const asset = (await target.list("customResumes"))[0]!; asset.content.basics.summary = "manual newer"; await target.update("customResumes", asset, asset.meta.revision);
    const checked = await inspectBackupZip(packed.bytes, { gateway: target }); expect(checked.conflicts.map(c => c.collection)).toEqual(["customResumes"]);
    const approvals = checked.conflicts.map(conflict => ({ ...conflict, resolution: "use-incoming" as const }));
    await target.update("customResumes", asset, 2); const before = await target.exportEntities();
    await expect(restoreBackupZip(target, packed.bytes, { mode: "merge", approvedConflicts: approvals })).rejects.toThrow("过期"); expect(await target.exportEntities()).toEqual(before);
    const fresh = await inspectBackupZip(packed.bytes, { gateway: target }); await restoreBackupZip(target, packed.bytes, { mode: "merge", approvedConflicts: fresh.conflicts.map(conflict => ({ ...conflict, resolution: "use-incoming" })) }); expect(await target.exportEntities()).toEqual(packed.manifest.entities);
  });

  it.each(["unknown-package", "unknown-entity", "extra-file", "missing-file", "extra-count", "missing-count", "count", "hash", "checksum", "schema", "graph", "duplicate-id", "missing-live-custom"] as const)("rejects %s with zero writes even when a forged package checksum is recomputed", async failure => {
    const g = gateway(); await world(g); const packed = await exportBackupZip(g, { appVersion: "test" }); const files = unzipSync(packed.bytes); const manifest = JSON.parse(strFromU8(files["manifest.json"]!));
    if (failure === "unknown-package") manifest.schemaVersion = "2.2.0";
    if (failure === "unknown-entity") manifest.entities.resumes[0].meta.schemaVersion = "2.2.0";
    if (failure === "extra-file") files["entities/taskStates.json"] = strToU8("[]");
    if (failure === "missing-file") delete files["entities/customResumes.json"];
    if (failure === "extra-count") manifest.counts["fileSha256.taskStates"] = "0".repeat(64);
    if (failure === "missing-count") delete manifest.counts.customResumes;
    if (failure === "count") manifest.counts.customResumes = 42;
    if (failure === "hash") manifest.counts["fileSha256.customResumes"] = "0".repeat(64);
    if (failure === "schema") delete manifest.entities.customResumes[0].sourceContentSnapshot;
    if (failure === "graph") manifest.entities.customResumes[0].parentResumeId = crypto.randomUUID();
    if (failure === "duplicate-id") { manifest.entities.customResumes.push(structuredClone(manifest.entities.customResumes[0])); manifest.counts.customResumes = 2; }
    if (failure === "missing-live-custom") { delete manifest.entities.customResumes; delete manifest.counts.customResumes; delete manifest.counts["fileSha256.customResumes"]; delete files["entities/customResumes.json"]; }
    for (const key of ["resumes", "customResumes"]) if (failure !== "missing-file" && manifest.entities[key] && ["unknown-entity", "schema", "graph", "duplicate-id"].includes(failure)) { files[`entities/${key}.json`] = strToU8(canonicalStringify(manifest.entities[key])); manifest.counts[`fileSha256.${key}`] = await sha256Hex(files[`entities/${key}.json`]!); }
    const bytes = failure === "checksum" ? (manifest.checksum = "0".repeat(64), files["manifest.json"] = strToU8(canonicalStringify(manifest)), zipSync(files)) : await signed(files, manifest);
    const checked = await inspectBackupPackage(bytes); expect(checked.valid, failure).toBe(false);
    if (failure === "missing-live-custom") expect(checked.issues.some(issue => issue.startsWith("dependency:"))).toBe(true);
    const before = await g.exportEntities(); const tasks = await g.listTaskStates(); await expect(restoreBackupZip(g, bytes, { mode: "replace" })).rejects.toThrow();
    expect(await g.exportEntities()).toEqual(before); expect(await g.listTaskStates()).toEqual(tasks); expect((await g.search("保全独立正文", { collections: ["customResumes"] })).length).toBe(1);
  });

  it("checks original 2.0 checksums before normalization and restores its original entities verbatim", async () => {
    const bytes = originalBytes(); const valid = await inspectBackupPackage(bytes); expect(valid.valid).toBe(true); expect(valid.manifest?.entities.customResumes).toEqual([]); expect(valid.manifest?.checksum).toBe(original20.checksum);
    const target = gateway(); await restoreBackupZip(target, bytes, { mode: "replace" }); expect((await target.exportEntities()).resumes).toEqual(original20.entities.resumes);
    const files = unzipSync(bytes); const fake = structuredClone(original20); fake.entities.customResumes = []; const { checksum: _checksum, ...rest } = fake; fake.checksum = await sha256Hex(canonicalStringify(rest)); delete fake.entities.customResumes;
    files["manifest.json"] = strToU8(canonicalStringify(fake)); const bad = await inspectBackupPackage(zipSync(files)); expect(bad.valid).toBe(false); expect(bad.issues.join(";")).toContain("checksum mismatch");
  });

  it.each(["merge", "replace"] as const)("accepts optional-absent raw 2.1 only after its original signature checks and supports %s restore", async mode => {
    const { manifest, bytes } = await optional21(); const original = canonicalStringify(manifest);
    expect(validateCurrentSchema("BackupPackage", manifest).valid).toBe(true); expect(manifest.entities.customResumes).toBeUndefined();
    const checked = await inspectBackupPackage(bytes); expect(checked.valid, checked.issues.join(";")).toBe(true);
    expect(checked.manifest?.entities).toEqual({ ...original20.entities, customResumes: [] }); expect(checked.manifest?.checksum).toBe(manifest.checksum);
    expect(canonicalStringify(manifest)).toBe(original);
    const target = gateway(); await restoreBackupZip(target, bytes, { mode }); expect(await target.exportEntities()).toEqual({ ...original20.entities, customResumes: [] });
    const exported = await exportBackupZip(target, { appVersion: "test" }); expect(exported.manifest.entities.customResumes).toEqual([]); expect(exported.manifest.counts.customResumes).toBe(0);
    expect(Object.keys(unzipSync(exported.bytes)).sort()).toEqual(["manifest.json", ...ENTITY_COLLECTION_KEYS.map(key => `entities/${key}.json`)].sort());
  });

  it.each(["phantom-file", "phantom-count", "phantom-hash", "normalized-checksum", "missing-old-collection", "missing-old-file"] as const)("rejects optional-absent 2.1 %s without normalizing invalid raw data or writing", async failure => {
    const { manifest, files } = await optional21();
    if (failure === "phantom-file") files["entities/customResumes.json"] = strToU8("[]");
    if (failure === "phantom-count") manifest.counts.customResumes = 0;
    if (failure === "phantom-hash") manifest.counts["fileSha256.customResumes"] = await sha256Hex("[]");
    if (failure === "missing-old-collection") { delete manifest.entities.jds; delete manifest.counts.jds; delete manifest.counts["fileSha256.jds"]; delete files["entities/jds.json"]; }
    if (failure === "missing-old-file") delete files["entities/jds.json"];
    let bytes: Uint8Array;
    if (failure === "normalized-checksum") {
      const { checksum: _checksum, ...rest } = manifest; manifest.checksum = await sha256Hex(canonicalStringify({ ...rest, entities: { ...rest.entities, customResumes: [] } }));
      files["manifest.json"] = strToU8(canonicalStringify(manifest)); bytes = zipSync(files);
    } else bytes = await signed(files, manifest);
    const checked = await inspectBackupPackage(bytes); expect(checked.valid).toBe(false);
    if (checked.manifest) { expect(checked.manifest.entities.customResumes).toBeUndefined(); expect(checked.manifest.checksum).toBe(manifest.checksum); }
    if (failure === "normalized-checksum") expect(checked.issues.join(";")).toContain("checksum mismatch");
    const target = gateway(); await world(target); const before = await target.exportEntities(); const tasks = await target.listTaskStates();
    await expect(restoreBackupZip(target, bytes, { mode: "replace" })).rejects.toThrow(); expect(await target.exportEntities()).toEqual(before); expect(await target.listTaskStates()).toEqual(tasks);
  });

  it.each(["merge", "replace"] as const)("%s restore write/Quota fault keeps original entities, tasks, meta and search bytes intact", async mode => {
    const name = uniqueDbName("ccr13-restore-fault"); const target = gateway(name); await world(target); const before = await target.exportEntities();
    const db = new BusinessDatabase({ name }); await db.open(); const tables = ["taskStates", "searchDocuments", "meta"] as const; const rows = Object.fromEntries(await Promise.all(tables.map(async key => [key, await db.table(key).toArray()])));
    const incoming = structuredClone(before); incoming.customResumes[0]!.name = "incoming";
    const approval = {
      collection: "customResumes" as const, entityId: before.customResumes[0]!.meta.id,
      existingRevision: 1, incomingRevision: 1, resolution: "use-incoming" as const,
      existingFingerprint: await sha256Hex(canonicalStringify(before.customResumes[0])),
      incomingFingerprint: await sha256Hex(canonicalStringify(incoming.customResumes[0])),
    };
    await expect(target.restoreEntities(incoming, { mode, approvedConflicts: mode === "merge" ? [approval] : [], hooks: { beforeCommit: () => { throw new DOMException("restore quota", "QuotaExceededError"); } } })).rejects.toThrow("restore quota");
    expect(await target.exportEntities()).toEqual(before); for (const key of tables) expect(await db.table(key).toArray()).toEqual(rows[key]); db.close();
  });
});
