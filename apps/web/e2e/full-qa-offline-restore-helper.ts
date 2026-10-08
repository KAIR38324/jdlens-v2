import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";
import { assertValid } from "@jdlens/contract-client";
import type { Application, ApplicationEvent } from "@jdlens/contract-client/generated";
import { emptyEntityCollection, type EntityCollection } from "@jdlens/domain";
import { packBackupPackage } from "@jdlens/local-data";
import { makeBaseGraph, makeInterviewGraph, putSeeds, readGraph } from "./full-qa-graph-roundtrip-seed";

// Actual schema-valid starting records only; UI commands and browser IDB
// transactions remain production paths. No generated API result is claimed.
export function makeOfflineGraph() {
  const base = makeBaseGraph();
  const now = new Date().toISOString();
  const meta = () => ({ id: randomUUID(), schemaVersion: "2.0.0" as const, revision: 1, createdAt: now, updatedAt: now, archivedAt: null });
  const specs = [
    ["离线目标甲", "applied"], ["离线目标乙", "applied"],
    ["离线目标待办", "saved"], ["其他合成公司", "applied"],
  ] as const;
  const events: ApplicationEvent[] = [];
  const applications = specs.map(([company, status]): Application => {
    const applicationMeta = meta();
    const event: ApplicationEvent = { meta: meta(), applicationId: applicationMeta.id, type: "created", occurredAt: now, title: "创建投递", note: "合成初始事件", fromStatus: null, toStatus: status, source: "manual" };
    const application: Application = {
      meta: applicationMeta, company, position: "合成平台岗位", location: null, salary: null, source: "synthetic-seed", url: null,
      jdId: base.jd.meta.id, resumeVariantId: base.variant.meta.id, linkedAssetSnapshots: [], status, appliedAt: now,
      nextStepAt: null, nextStepType: null, priority: "medium", contactName: null, contactRole: null, contactInfo: null,
      notes: "离线图谱合成备注", tags: ["synthetic"], customFields: {}, events: [event],
    };
    assertValid("ApplicationEvent", event); assertValid("Application", application);
    events.push(event); return application;
  });
  const interview = makeInterviewGraph(base, applications[0]!.meta.id);
  const entities: EntityCollection = {
    ...emptyEntityCollection(), resumes: [base.master], resumeVariants: [base.variant], jds: [base.jd],
    applications, applicationEvents: events, mockInterviewSessions: [interview.session], questions: [interview.question], selfIntroDrafts: [interview.intro],
  };
  return { base, applications, entities };
}

export async function seedOfflineGraph(page: Page) {
  await page.goto("/app/resumes");
  await expect(page.getByRole("heading", { name: "简历资产库" })).toBeVisible();
  const graph = makeOfflineGraph();
  await putSeeds(page, { ...graph.entities });
  // Use the real local-search gateway to create a populated index, rather
  // than a test mirror index. Its nonempty rows are checked by the caller.
  await page.reload();
  await page.getByRole("searchbox", { name: "搜索", exact: true }).fill("图谱");
  await expect(page.getByRole("heading", { name: graph.base.master.name, exact: true })).toBeVisible();
  await expect.poll(async () => (await readAllBusiness(page)).searchDocuments?.length ?? 0).toBeGreaterThan(0);
  await page.getByRole("searchbox", { name: "搜索", exact: true }).fill("");
  await readGraph(page);
  return graph;
}

export async function readAllBusiness(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
    try {
      const stores = [...db.objectStoreNames];
      return await new Promise<Record<string, unknown[]>>((resolve, reject) => {
        const transaction = db.transaction(stores, "readonly");
        const reads = stores.map((store) => [store, transaction.objectStore(store).getAll()] as const);
        transaction.oncomplete = () => resolve(Object.fromEntries(reads.map(([store, request]) => [store, request.result])));
        transaction.onerror = () => reject(transaction.error); transaction.onabort = () => reject(transaction.error);
      });
    } finally { db.close(); }
  });
}

export async function putRollbackSentinels(page: Page) {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction(["taskStates", "meta"], "readwrite");
        transaction.objectStore("taskStates").put({ id: "full-qa-rollback-task", kind: "importTask", status: "selected", payload: { syntheticSentinel: "OLD_TASK_KEEP" }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), expiresAt: null });
        transaction.objectStore("meta").put({ key: "fullQaRollbackSentinel", value: "OLD_META_KEEP" });
        transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error); transaction.onabort = () => reject(transaction.error);
      });
    } finally { db.close(); }
  });
}

export async function exportUiZip(page: Page) {
  await page.goto("/app/data");
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出备份 ZIP", exact: true }).click();
  return readFile((await (await pending).path())!);
}

export async function missingDependencyZip(entities: EntityCollection) {
  const incomplete = structuredClone(entities);
  incomplete.jds = [];
  // Production pure packer recomputes every entity SHA, counts, manifest
  // checksum and declared dependency check. Rejection must be dependency,
  // rather than an accidentally stale hash or malformed ZIP.
  return packBackupPackage(incomplete, { appVersion: "2.0.0-alpha.0", source: "synthetic-missing-dependency", now: "2026-10-09T00:00:00.000Z" });
}
