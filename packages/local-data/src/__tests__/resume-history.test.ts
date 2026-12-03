import { afterEach, expect, test } from "vitest";
import Dexie from "dexie";
import { readFileSync } from "node:fs";
import type { EntityCollection } from "@jdlens/domain";
import type { Resume, ResumeVariant, CustomResume } from "@jdlens/contract-client/generated/current";
import {
  BusinessGateway, historyOwnerKey, inspectBackupZip, packBackupPackage, packHistoryBackupPackage,
  restoreBackupZip, type VersionedResume,
} from "../index.js";
import { BusinessDatabase } from "../db/business.js";
import { FIXED_NOW, uniqueDbName } from "./helpers.js";
import { legacyGraph } from "./ccr13-fixtures.js";

const fixture = JSON.parse(readFileSync(new URL("../../../contracts/fixtures/v2.1/backup-mixed.json", import.meta.url), "utf8")).entities as EntityCollection;
const original = legacyGraph();
const mixed = { ...fixture, jds: original.jds, resumeVariants: [{ ...original.resumeVariants[0]!, parentResumeId: fixture.resumes[0]!.meta.id }] };
const gateways: BusinessGateway[] = [];
const databases: string[] = [];
const options = { appVersion: "test" };
let pending: Promise<unknown> = Promise.resolve();
const locks = { request: (_name: string, _options: LockOptions, callback: () => unknown) => {
  const result = pending.then(callback);
  pending = result.catch(() => undefined);
  return result;
} } as Pick<LockManager, "request">;

afterEach(async () => {
  gateways.splice(0).forEach(gateway => gateway.close());
  for (const name of databases.splice(0)) {
    await Dexie.delete(`${name}-h22`);
    await Dexie.delete(name);
  }
});

function open(name = uniqueDbName("history")) {
  if (!databases.includes(name)) databases.push(name);
  const gateway = new BusinessGateway({ name, generationLocks: locks, now: () => FIXED_NOW });
  gateways.push(gateway);
  return { gateway, name };
}

async function enable(gateway: BusinessGateway) {
  const { bytes } = await packBackupPackage(await gateway.exportEntities(), options);
  return gateway.activateResumeHistory(bytes);
}

test("activates only after matching a verified 2.1 archive and isolates an old clear", async () => {
  const { gateway, name } = open();
  await gateway.restoreEntities(mixed, { mode: "replace" });
  const task = await gateway.createAssemblyDraft({ name: "切换中的草稿" });
  const { bytes } = await packBackupPackage(await gateway.exportEntities(), options);
  const prior = (await gateway.get("resumes", mixed.resumes[0]!.meta.id)) as Resume;
  const changed = { ...prior, name: "导出后更新" };
  await gateway.update("resumes", changed, prior);
  await expect(gateway.activateResumeHistory(bytes)).rejects.toThrow(/本机当前稿件有差异/);
  expect(await gateway.historyLibraryStatus()).toMatchObject({ enabled: false });
  expect(await Dexie.exists(`${name}-h22`)).toBe(false);

  await enable(gateway);
  const peer = open(name).gateway;
  expect(await peer.historyLibraryStatus()).toMatchObject({ enabled: true });
  expect((await peer.get("resumes", prior.meta.id))?.name).toBe(changed.name);
  expect((await peer.getAssemblyTask(task.taskId))?.name).toBe(task.name);
  const old = new BusinessDatabase({ name });
  try {
    await old.open();
    expect(await old.resumes.count()).toBe(0);
    await old.meta.clear();
    expect((await peer.get("resumes", prior.meta.id))?.name).toBe(changed.name);
    await old.resumes.put({ ...prior, ...prior.meta });
    expect((await peer.historyLibraryStatus()).oldEntries).toBe(1);
    expect((await peer.exportPriorLibraryEntities()).resumes[0]?.name).toBe(prior.name);
    await peer.clearAll();
    expect(await old.resumes.count()).toBe(0);
    expect(await peer.count("resumes")).toBe(0);
    expect(await peer.getAssemblyTask(task.taskId)).toBeUndefined();
  } finally { old.close(); }
});

test("named history and restoration protect all three owners, paper, sources and the latest current revision", async () => {
  const { gateway } = open();
  await gateway.restoreEntities(mixed, { mode: "replace" });
  await enable(gateway);
  for (const collection of ["resumes", "resumeVariants", "customResumes"] as const) {
    const original = mixed[collection][0] as VersionedResume;
    expect(original).toBeDefined();
    const owner = { collection, id: original.meta.id };
    const named = await gateway.saveNamedResumeVersion(owner, original, " 首个版本 ");
    expect(named.label).toBe("首个版本");
    expect(named.snapshotSchemaVersion).toBe(original.meta.schemaVersion);
    const edited = { ...original, content: { ...original.content, basics: { ...original.content.basics, fullName: "恢复前的新改动" } }, presentation: { ...original.presentation, paper: "Letter" as const } };
    const update = await gateway.update(collection, edited as never, original as never);
    expect(update.status).toBe("ok");
    const saved = (await gateway.get(collection, owner.id)) as Resume | ResumeVariant | CustomResume;
    await expect(gateway.restoreResumeVersion(owner, original, named)).rejects.toThrow(/当前稿已在另一处更新/);
    const recovered = await gateway.restoreResumeVersion(owner, saved, named);
    expect(recovered).toMatchObject({ meta: { ...saved.meta, revision: saved.meta.revision + 1 }, content: original.content, presentation: original.presentation });
    if ("parentResumeId" in saved) expect(recovered).toMatchObject({ parentResumeId: saved.parentResumeId });
    const history = await gateway.listResumeVersions(owner);
    const before = history.find(version => version.kind === "before-restore")!;
    expect(before.snapshot).toEqual({ content: edited.content, presentation: edited.presentation });
    expect(history.map(version => version.meta.id)).toContain(named.meta.id);
    await gateway.removeResumeVersion(owner, named);
    await expect(gateway.restoreResumeVersion(owner, recovered, named)).rejects.toThrow(/历史记录已变化/);
  }
  expect((await gateway.exportLibrarySnapshot()).versions.length).toBe(3);
});

test("2.2 round-trips while compatibility archives keep the current draft and retain history during an old merge", async () => {
  const { gateway } = open();
  await gateway.restoreEntities(mixed, { mode: "replace" });
  const owner = { collection: "resumes", id: mixed.resumes[0]!.meta.id } as const;
  await enable(gateway);
  const resume = (await gateway.get("resumes", owner.id)) as Resume;
  const version = await gateway.saveNamedResumeVersion(owner, resume, "保留稿");
  const data = await gateway.exportLibrarySnapshot();
  const full = await packHistoryBackupPackage(data.entities, data.versions, options);
  const partial = await packBackupPackage(data.entities, options);
  const target = open().gateway;
  await expect(restoreBackupZip(target, full.bytes, { mode: "replace" })).rejects.toThrow(/先启用新版资料库/);
  await restoreBackupZip(target, partial.bytes, { mode: "replace" });
  await enable(target);
  expect((await restoreBackupZip(target, full.bytes, { mode: "merge" })).report.history?.inserted).toBe(1);
  expect((await restoreBackupZip(target, full.bytes, { mode: "merge" })).report.history?.skipped).toBe(1);
  await restoreBackupZip(target, partial.bytes, { mode: "merge" });
  expect(await target.listResumeVersions(owner)).toEqual([version]);
  const oldReview = await inspectBackupZip(partial.bytes, { gateway: target });
  expect(oldReview.history?.existing).toBe(1);
  await target.saveNamedResumeVersion(owner, resume, "核验后添加");
  await expect(restoreBackupZip(target, partial.bytes, { mode: "replace", expectedHistoryFingerprint: oldReview.history?.fingerprint })).rejects.toThrow(/版本历史已变化/);
  expect((await target.listResumeVersions(owner)).length).toBe(2);
});

test("merge reports histories on conflicting owners, skips them with the kept draft, and refuses colliding version IDs", async () => {
  const { gateway } = open();
  await gateway.restoreEntities(mixed, { mode: "replace" });
  await enable(gateway);
  const owner = { collection: "resumes", id: mixed.resumes[0]!.meta.id } as const;
  const resume = (await gateway.get("resumes", owner.id)) as Resume;
  const named = await gateway.saveNamedResumeVersion(owner, resume, "本机已有");
  const data = await gateway.exportLibrarySnapshot();
  const different = { ...named, meta: { ...named.meta, id: crypto.randomUUID() }, label: "备份稿" };
  const incoming = { ...data.entities, resumes: [{ ...resume, name: "备份里的不同稿" }] };
  const { bytes } = await packHistoryBackupPackage(incoming, [different], options);
  const review = await inspectBackupZip(bytes, { gateway });
  expect(review.history?.byConflict[historyOwnerKey(owner)]).toBe(1);
  const approved = review.conflicts.map(conflict => ({ ...conflict, resolution: "keep-existing" as const }));
  expect((await restoreBackupZip(gateway, bytes, { mode: "merge", approvedConflicts: approved })).report.history?.skipped).toBe(1);
  expect(await gateway.listResumeVersions(owner)).toEqual([named]);
  const collision = await packHistoryBackupPackage(data.entities, [{ ...named, label: "不同内容，同 ID" }], options);
  await expect(restoreBackupZip(gateway, collision.bytes, { mode: "merge" })).rejects.toThrow(/同一历史版本 ID/);
  expect(await gateway.listResumeVersions(owner)).toEqual([named]);
});

test("delete rechecks the disclosed versions and undo restores an asset together with its history", async () => {
  const { gateway } = open();
  await gateway.restoreEntities(mixed, { mode: "replace" });
  await enable(gateway);
  const owner = { collection: "customResumes", id: mixed.customResumes[0]!.meta.id } as const;
  const resume = (await gateway.get(owner.collection, owner.id)) as CustomResume;
  const named = await gateway.saveNamedResumeVersion(owner, resume, "先保存");
  const newer = await gateway.saveNamedResumeVersion(owner, resume, "删除确认期间保存");
  const application = mixed.applications[0]!;
  const deletionPlan = {
    target: { collection: owner.collection, entityId: owner.id, expectedRevision: resume.meta.revision },
    mode: "snapshot" as const,
    dependents: [{ collection: "applications" as const, entityId: application.meta.id, expectedRevision: application.meta.revision, via: "customResumeId" }],
  };
  await expect(gateway.deleteEntityGraph({ ...deletionPlan, expectedVersions: [named] })).rejects.toThrow(/历史已变化/);
  expect(await gateway.get(owner.collection, owner.id)).toMatchObject({ name: resume.name });
  const removed = await gateway.deleteEntityGraph({ ...deletionPlan, expectedVersions: [named, newer] });
  expect(removed.status).toBe("ok");
  expect(await gateway.listResumeVersions(owner)).toEqual([]);
  if (removed.status !== "ok") throw new Error("Missing deletion receipt");
  const undo = removed.undo.find(entry => entry.collection === owner.collection)!;
  await expect(gateway.create(owner.collection, resume, [named, named])).rejects.toThrow();
  expect(await gateway.get(owner.collection, owner.id)).toBeUndefined();
  expect(await gateway.listResumeVersions(owner)).toEqual([]);
  expect((await gateway.create(owner.collection, resume, undo.versions)).status).toBe("created");
  expect(await gateway.listResumeVersions(owner)).toEqual(expect.arrayContaining([named, newer]));
});

test("opening a new gateway completes a previously interrupted clear of both generations", async () => {
  const { gateway, name } = open();
  await gateway.restoreEntities(mixed, { mode: "replace" });
  await enable(gateway);
  const resume = (await gateway.get("resumes", mixed.resumes[0]!.meta.id)) as Resume;
  await gateway.saveNamedResumeVersion({ collection: "resumes", id: resume.meta.id }, resume, "清空前的版本");
  const old = new BusinessDatabase({ name });
  try {
    await old.open();
    await old.resumes.put({ ...resume, ...resume.meta, name: "旧版写入另一个稿" });
    const db = old.backendDB();
    // Simulate the state after recording erasure intent and before completing both clears.
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("generationControl", "readwrite");
      const store = tx.objectStore("generationControl");
      const read = store.get("active");
      read.onsuccess = () => { store.put({ ...read.result, state: "erasing" }); };
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    const peer = open(name).gateway;
    expect(await peer.count("resumes")).toBe(0);
    expect(await peer.listAllResumeVersions()).toEqual([]);
    expect(await old.resumes.count()).toBe(0);
    expect(await peer.historyLibraryStatus()).toMatchObject({ enabled: true, oldEntries: 0 });
  } finally { old.close(); }
});
