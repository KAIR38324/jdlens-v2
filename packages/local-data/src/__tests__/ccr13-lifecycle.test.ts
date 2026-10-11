import { afterEach, describe, expect, it, vi } from "vitest";
import type { Resume, ResumeComposeResult } from "@jdlens/contract-client/generated/current";
import { validateCurrentSchema } from "@jdlens/contract-client";
import { prepareAssemblyRewrite, linkApplicationCustomResume } from "@jdlens/domain";
import { BusinessGateway, type AssemblyTaskPayload } from "../gateways/business.js";
import { BusinessDatabase } from "../db/business.js";
import { original20 } from "./ccr13-fixtures.js";
import { FIXED_NOW, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];
function gateway(name = uniqueDbName("ccr13-lifecycle")) { const g = new BusinessGateway({ name, now: () => FIXED_NOW }); gateways.push(g); return g; }
afterEach(() => { for (const g of gateways.splice(0)) g.close(); vi.restoreAllMocks(); });
const source = (): Resume => structuredClone(original20.entities.resumes[0]);
async function selected(g: BusinessGateway, name = "独立资产") {
  const mother = source(); await g.create("resumes", mother);
  const draft = await g.createAssemblyDraft({ name });
  return g.configureAssemblyTask(draft.taskId, { sourceResumeId: mother.meta.id, selectedItems: [{ kind: "item", category: "work", itemId: mother.content.work[3]!.itemId }], includeSummary: true }, draft.updatedAt);
}
async function ready(g: BusinessGateway) { const task = await selected(g); return g.validateAssemblyTask(task.taskId, task.updatedAt); }
const commit = (task: AssemblyTaskPayload, revision = 1) => ({ taskId: task.taskId, resultId: task.resultId, inputRevision: task.inputRevision, snapshotId: task.snapshotId, expectedUpdatedAt: task.updatedAt, confirmedSourceRevision: revision });
function barrier() { let enter!: () => void; let release!: () => void; const entered = new Promise<void>(resolve => { enter = resolve; }); const blocked = new Promise<void>(resolve => { release = resolve; }); return { entered, release, hook: () => { enter(); return blocked; } }; }
const outcome = <T>(promise: Promise<T>) => promise.then(value => ({ value, error: undefined }), error => ({ value: undefined, error }));

describe("CCR13 assembly lifecycle and real transactions", () => {
  it("captures full mother and selected original independently, keeps empty selection draft, invalidates revisions without changing IDs", async () => {
    const g = gateway(); const task = await selected(g);
    expect(task.sourceContentSnapshot?.work).toHaveLength(4); expect(task.selectedContentSnapshot?.work).toHaveLength(1);
    const cloned = structuredClone(task); cloned.selectedContentSnapshot!.work[0]!.title = "outside mutation";
    expect((await g.getAssemblyTask(task.taskId))?.selectedContentSnapshot).toEqual(task.selectedContentSnapshot);
    expect(task.sourceContentSnapshot!.work[3]!.title).not.toBe("outside mutation");
    const empty = await g.configureAssemblyTask(task.taskId, { selectedItems: [] }, task.updatedAt);
    expect(empty.selection?.items).toEqual([]); expect(empty.selectedContentSnapshot).toBeUndefined(); expect(empty.stage).toBe("draft");
    expect(empty.taskId).toBe(task.taskId); expect(empty.resultId).toBe(task.resultId); expect(empty.inputRevision).toBe(task.inputRevision + 1); expect(empty.snapshotId).not.toBe(task.snapshotId);
    await expect(g.validateAssemblyTask(empty.taskId, empty.updatedAt)).rejects.toThrow("Incomplete");
  });

  it.each(["afterAssetWrite", "beforeCommit"] as const)("rolls back every write at %s and retains the complete retryable draft", async phase => {
    const g = gateway(); const task = await ready(g);
    await expect(g.commitAssemblyTask({ ...commit(task), hooks: { [phase]: () => { throw new Error("post-write fault"); } } })).rejects.toThrow("post-write fault");
    expect(await g.count("customResumes")).toBe(0); expect(await g.search("独立资产", { collections: ["customResumes"] })).toEqual([]);
    expect(await g.getAssemblyTask(task.taskId)).toEqual(task);
    expect((await g.commitAssemblyTask(commit(task))).status).toBe("created");
  });

  it("rolls back a quota failure without losing the validated result", async () => {
    const g = gateway(); const task = await ready(g);
    await expect(g.commitAssemblyTask({ ...commit(task), hooks: { beforeCommit: () => { throw new DOMException("synthetic quota", "QuotaExceededError"); } } })).rejects.toThrow("synthetic quota");
    expect(await g.count("customResumes")).toBe(0); expect((await g.getAssemblyTask(task.taskId))?.validatedResult).toEqual(task.validatedResult);
    expect((await g.commitAssemblyTask(commit(task))).status).toBe("created");
  });

  it.each(["signal", "input", "cancel", "clear"] as const)("%s aborts an already writing Dexie transaction before it finishes", async action => {
    const name = uniqueDbName("ccr13-abort"); const g = gateway(name); const other = gateway(name); const task = await ready(g);
    const hold = barrier(); const controller = new AbortController(); const remove = vi.spyOn(controller.signal, "removeEventListener");
    const saving = outcome(g.commitAssemblyTask({ ...commit(task), signal: controller.signal, hooks: { beforeCommit: hold.hook } }));
    await hold.entered;
    try {
      if (action === "signal") controller.abort();
      if (action === "input") await other.configureAssemblyTask(task.taskId, { name: "新输入" }, task.updatedAt);
      if (action === "cancel") await other.cancelAssemblyTask(task.taskId, task.updatedAt);
      if (action === "clear") await other.clearAll();
      expect((await saving).error).toBeDefined(); expect(await g.count("customResumes")).toBe(0);
      expect(await g.search("独立资产", { collections: ["customResumes"] })).toEqual([]);
      if (action === "signal") expect(await g.getAssemblyTask(task.taskId)).toEqual(task);
      if (action === "input") expect((await g.getAssemblyTask(task.taskId))?.inputRevision).toBe(task.inputRevision + 1);
      if (action === "cancel") expect((await g.getAssemblyTask(task.taskId))?.stage).toBe("cancelled");
      if (action === "clear") { expect(await g.getAssemblyTask(task.taskId)).toBeUndefined(); expect(await g.count("resumes")).toBe(0); }
      expect(remove).toHaveBeenCalledWith("abort", expect.any(Function));
    } finally { hold.release(); }
    if (action !== "signal") await expect(g.commitAssemblyTask(commit(task))).rejects.toThrow();
  });

  it("completed retries return the stable ID without rewriting later human edits or regressing task state", async () => {
    const name = uniqueDbName("ccr13-refresh"); const g = gateway(name); const task = await ready(g); await g.commitAssemblyTask(commit(task));
    const asset = (await g.get("customResumes", task.resultId))!; asset.content.basics.summary = "人工新增完整正文";
    await g.update("customResumes", asset, 1); const completed = await g.getAssemblyTask(task.taskId);
    const refreshed = gateway(name); expect(await refreshed.commitAssemblyTask(commit(task))).toEqual({ status: "completed", entityId: task.resultId });
    expect((await g.get("customResumes", task.resultId))?.content.basics.summary).toBe("人工新增完整正文");
    expect((await g.get("customResumes", task.resultId))?.meta.revision).toBe(2); expect(await g.getAssemblyTask(task.taskId)).toEqual(completed);
    await expect(g.configureAssemblyTask(task.taskId, { name: "late" }, completed!.updatedAt)).rejects.toThrow("terminal");
    await expect(g.saveTaskState({ id: task.taskId, kind: "wizardDraft", status: "draft", expiresAt: null, payload: {} })).rejects.toThrow("assembly task gateway");
  });

  it("two independent tasks with the same name produce two separate assets", async () => {
    const g = gateway(); const first = await ready(g); const second = await ready(g);
    await Promise.all([g.commitAssemblyTask(commit(first)), g.commitAssemblyTask(commit(second))]);
    expect(await g.count("customResumes")).toBe(2); expect(first.resultId).not.toBe(second.resultId);
  });

  it("rejects stale source and explicit reload decision, permits confirmed captured original, never mixes newer body", async () => {
    const g = gateway(); const task = await ready(g); const mother = (await g.get("resumes", task.source!.resumeId))! as Resume;
    mother.content.work[3]!.title = "changed mother"; await g.update("resumes", mother, 1);
    await expect(g.commitAssemblyTask(commit(task, 2))).rejects.toThrow("Source changed");
    const confirmed = await g.confirmAssemblySource(task.taskId, "use-captured", task.updatedAt);
    await expect(g.commitAssemblyTask(commit(confirmed, 1))).rejects.toThrow("Source changed");
    await g.commitAssemblyTask(commit(confirmed, 2)); expect((await g.get("customResumes", task.resultId))?.content.work[0]!.title).toBe(task.selectedContentSnapshot!.work[0]!.title);
    const reloadTask = await ready(g); const reload = await g.confirmAssemblySource(reloadTask.taskId, "reload-required", reloadTask.updatedAt);
    await expect(g.commitAssemblyTask(commit(reload, 2))).rejects.toThrow("Source changed");
    const recaptured = await g.configureAssemblyTask(reload.taskId, { sourceResumeId: mother.meta.id, selectedItems: [{ kind: "item", category: "work", itemId: mother.content.work[3]!.itemId }] }, reload.updatedAt);
    expect(recaptured.source!.sourceResumeVersion).toBe(2); expect(recaptured.selectedContentSnapshot!.work[0]!.title).toBe("changed mother");
  });

  it.each(["missing", "archived"] as const)("rejects a %s source inside saving transaction, retaining the draft", async state => {
    const g = gateway(); const task = await ready(g);
    if (state === "missing") await g.remove("resumes", task.source!.resumeId);
    else { const mother = (await g.get("resumes", task.source!.resumeId))!; mother.meta.archivedAt = FIXED_NOW; await g.update("resumes", mother, 1); }
    expect(await g.listAssemblySources()).toEqual([]);
    await expect(g.commitAssemblyTask(commit(task, state === "missing" ? 1 : 2))).rejects.toThrow("Source changed");
    expect(await g.count("customResumes")).toBe(0); expect(await g.getAssemblyTask(task.taskId)).toEqual(task);
  });

  it("retains source locking until TX commit and rejects a later source revision confirmation", async () => {
    const g = gateway(); const task = await ready(g); const hold = barrier(); const saving = g.commitAssemblyTask({ ...commit(task), hooks: { beforeCommit: hold.hook } });
    await hold.entered; const mother = source(); mother.meta.archivedAt = FIXED_NOW;
    const edit = g.update("resumes", mother, 1); hold.release(); await saving; expect((await edit).status).toBe("ok");
    expect(await g.count("customResumes")).toBe(1); expect((await g.get("customResumes", task.resultId))?.sourceContentSnapshot).toEqual(task.selectedContentSnapshot);
  });

  it("rebuilds a stale version 1 index, includes custom direction/content and respects archive/recovery", async () => {
    const name = uniqueDbName("ccr13-search1"); const g = gateway(name); const task = await ready(g); await g.commitAssemblyTask(commit(task));
    const db = new BusinessDatabase({ name }); await db.open(); await db.searchDocuments.clear(); await db.meta.put({ key: "searchIndexVersion", value: "1" }); db.close();
    expect((await g.search("独立资产", { collections: ["customResumes"] })).length).toBe(1); expect(await g.getMeta("searchIndexVersion")).toBe("2");
    const asset = (await g.get("customResumes", task.resultId))!; asset.direction = { functionCategory: "销售", role: "客户经理", industry: "新能源" }; await g.update("customResumes", asset, 1);
    expect((await g.search("新能源", { collections: ["customResumes"] })).length).toBe(1);
    asset.meta.archivedAt = FIXED_NOW; await g.update("customResumes", asset, 2);
    expect(await g.search("独立资产", { collections: ["customResumes"] })).toEqual([]); expect((await g.search("独立资产", { includeArchived: true })).length).toBe(1);
    asset.meta.archivedAt = null; await g.update("customResumes", asset, 3); expect((await g.search("独立资产", { collections: ["customResumes"] })).length).toBe(1);
  });

  it("keeps a full formal application snapshot on custom deletion and supports exact graph undo", async () => {
    const g = gateway(); const task = await ready(g); await g.commitAssemblyTask(commit(task)); const asset = (await g.get("customResumes", task.resultId))!;
    const app = linkApplicationCustomResume(structuredClone(original20.entities.applications[0]), asset, FIXED_NOW); await g.create("applications", app);
    await expect(g.remove("customResumes", asset.meta.id)).rejects.toThrow("dependencies"); await expect(g.remove("resumes", task.source!.resumeId)).rejects.toThrow("dependencies");
    const deleted = await g.deleteEntityGraph({ target: { collection: "customResumes", entityId: asset.meta.id, expectedRevision: 1 }, mode: "snapshot", dependents: [{ collection: "applications", entityId: app.meta.id, expectedRevision: 1, via: "customResumeId" }] });
    expect(deleted.status).toBe("ok"); const retained = (await g.get("applications", app.meta.id))!;
    expect(retained.customResumeId).toBeNull(); expect(retained.meta.schemaVersion).toBe("2.1.0"); expect(retained.customResumeSnapshot?.resume).toEqual(asset); expect(retained.customResumeSnapshot?.deleted).toBe(true); expect(retained.linkedAssetSnapshots).toEqual(app.linkedAssetSnapshots);
    expect(await g.search("独立资产", { collections: ["customResumes"] })).toEqual([]);
    if (deleted.status === "ok") { const entities = await g.exportEntities(); for (const entry of deleted.undo) { const list = entities[entry.collection] as { meta: { id: string } }[]; const index = list.findIndex(entity => entity.meta.id === entry.entity.meta.id); if (index >= 0) list.splice(index, 1); list.push(entry.entity); } await g.restoreEntities(entities, { mode: "replace" }); }
    expect(await g.get("customResumes", asset.meta.id)).toEqual(asset); expect((await g.get("applications", app.meta.id))?.customResumeId).toBe(asset.meta.id);
  });

  it("enforces custom application version, live exclusive reference and source existence", async () => {
    const g = gateway(); const task = await ready(g); await g.commitAssemblyTask(commit(task)); const asset = (await g.get("customResumes", task.resultId))!;
    const old = structuredClone(original20.entities.applications[0]);
    await expect(g.create("applications", { ...old, customResumeId: asset.meta.id })).rejects.toThrow("2.1.0");
    const app = linkApplicationCustomResume(old, asset, FIXED_NOW); await expect(g.create("applications", { ...app, resumeVariantId: crypto.randomUUID() })).rejects.toThrow("mutually exclusive");
    await expect(g.create("applications", { ...app, customResumeId: crypto.randomUUID() })).rejects.toThrow("missing");
    expect(await g.count("applications")).toBe(0);
  });

  it("binds complete AI result/request IDs, invalidates changed input and rejects truncated or unverified exchange", async () => {
    const g = gateway(); let task = await selected(g); task = await g.configureAssemblyTask(task.taskId, { method: "direction-ai", direction: { functionCategory: "技术研发", role: "后端工程师" } }, task.updatedAt);
    const request = prepareAssemblyRewrite({ sourceContent: task.sourceContentSnapshot!, sourcePresentation: task.sourcePresentationSnapshot!, selectedItems: task.selection!.items.map(item => item.locator), includeSummary: task.selection!.includeSummary, validator: (title, value) => { const result = validateCurrentSchema(title, value); return result; }, request: { mode: "rewrite", provider: { providerId: "kimi", model: "synthetic" }, outputLanguage: "zh-CN", promptVersion: "resume-compose/1.0.0", input: { assemblyTaskId: task.taskId, resultId: task.resultId, inputRevision: task.inputRevision, snapshotId: task.snapshotId, source: task.source!, direction: task.direction! } }, newTargetId: () => crypto.randomUUID() });
    const requestId = crypto.randomUUID(); const running = await g.startAssemblyRequest(task.taskId, { requestId, retryOfRequestId: null, requestSnapshot: request }, task.updatedAt);
    const response: Extract<ResumeComposeResult, { mode: "rewrite" }> = { mode: "rewrite", assemblyTaskId: task.taskId, resultId: task.resultId, inputRevision: task.inputRevision, snapshotId: task.snapshotId, proposals: [], missingQuestions: [], rejectedE4Count: 0, warnings: [] };
    const creationMeta = { method: "direction-ai" as const, generatedAt: FIXED_NOW, authorizedAt: FIXED_NOW, requestId, providerId: "kimi", model: "synthetic", promptVersion: "resume-compose/1.0.0" };
    await expect(g.validateAssemblyTask(task.taskId, running.updatedAt, { requestId, creationMeta, response: { ...response, warnings: undefined } as unknown as typeof response })).rejects.toThrow();
    await expect(g.validateAssemblyTask(task.taskId, running.updatedAt, { requestId: crypto.randomUUID(), creationMeta, response })).rejects.toThrow("stale");
    expect(await g.count("customResumes")).toBe(0); expect((await g.getAssemblyTask(task.taskId))?.stage).toBe("generating");
    const readyTask = await g.validateAssemblyTask(task.taskId, running.updatedAt, { requestId, creationMeta, response });
    // A separate task exercises the complete E2 path through actual persistence.
    let ai = await selected(g); ai = await g.configureAssemblyTask(ai.taskId, { method: "direction-ai", direction: task.direction }, ai.updatedAt);
    const aiRequest = prepareAssemblyRewrite({ sourceContent: ai.sourceContentSnapshot!, sourcePresentation: ai.sourcePresentationSnapshot!, selectedItems: ai.selection!.items.map(item => item.locator), includeSummary: ai.selection!.includeSummary, validator: validateCurrentSchema, request: { ...request, input: { assemblyTaskId: ai.taskId, resultId: ai.resultId, inputRevision: ai.inputRevision, snapshotId: ai.snapshotId, source: ai.source!, direction: ai.direction! } }, newTargetId: () => crypto.randomUUID() });
    const aiId = crypto.randomUUID(); const active = await g.startAssemblyRequest(ai.taskId, { requestId: aiId, retryOfRequestId: null, requestSnapshot: aiRequest }, ai.updatedAt);
    const target = aiRequest.input.allowedTargets.find(target => target.mapping.locator.kind === "item")!;
    const successful = { ...response, assemblyTaskId: ai.taskId, resultId: ai.resultId, snapshotId: ai.snapshotId, inputRevision: ai.inputRevision, proposals: [{ proposalId: crypto.randomUUID(), targetId: target.targetId, mapping: target.mapping, originalText: target.originalText, suggestedText: "优化批处理，将耗时从 30 分钟降至 12 分钟。", reason: "合成正式E2", evidenceRefs: [{ entityType: "resume" as const, entityId: ai.source!.resumeId, itemId: target.mapping.locator.kind === "item" ? target.mapping.locator.itemId : null, fieldPath: target.mapping.snapshotFieldPath, quote: target.originalText }], evidenceLevel: "E2" as const }] };
    const validated = await g.validateAssemblyTask(ai.taskId, active.updatedAt, { requestId: aiId, creationMeta: { ...creationMeta, requestId: aiId }, response: successful });
    await g.commitAssemblyTask({ ...commit(validated), requestId: aiId });
    expect((await g.get("customResumes", ai.resultId))?.content.work[0]!.bullets[0]).toBe(successful.proposals[0]!.suggestedText);
    expect((await g.get("customResumes", ai.resultId))?.sourceContentSnapshot.work[0]!.bullets[0]).toBe(target.originalText);
    await expect(g.commitAssemblyTask({ ...commit(validated), requestId: requestId })).rejects.toThrow("Stale AI");
    const retryId = crypto.randomUUID(); const retry = await g.startAssemblyRequest(task.taskId, { requestId: retryId, retryOfRequestId: requestId, requestSnapshot: request }, readyTask.updatedAt);
    await expect(g.validateAssemblyTask(task.taskId, retry.updatedAt, { requestId, creationMeta, response })).rejects.toThrow("stale");
    const retryReady = await g.validateAssemblyTask(task.taskId, retry.updatedAt, { requestId: retryId, creationMeta: { ...creationMeta, requestId: retryId }, response });
    expect(retryReady.resultId).toBe(readyTask.resultId); expect(retryReady.inputRevision).toBe(readyTask.inputRevision); expect(retryReady.snapshotId).toBe(readyTask.snapshotId);
    const changed = await g.configureAssemblyTask(task.taskId, { direction: { functionCategory: "技术研发", role: "平台工程师" } }, retryReady.updatedAt);
    expect(changed.request?.status).toBe("invalidated"); expect(changed.validatedResult).toBeUndefined();
    await expect(g.commitAssemblyTask({ ...commit(readyTask), requestId })).rejects.toThrow("Stale");
  });

  it("refuses an expired task before or during saving and leaves no partial asset/index", async () => {
    let now = FIXED_NOW; const g = new BusinessGateway({ name: uniqueDbName("ccr13-expiry"), now: () => now }); gateways.push(g);
    const expired = await g.createAssemblyDraft({ expiresAt: FIXED_NOW }); await expect(g.validateAssemblyTask(expired.taskId, expired.updatedAt)).rejects.toThrow("expired");
    const task = await ready(g); const hold = barrier(); const saving = outcome(g.commitAssemblyTask({ ...commit(task), hooks: { beforeCommit: hold.hook } }));
    await hold.entered; now = "2026-01-03T00:00:00.000Z"; hold.release(); expect((await saving).error).toBeDefined(); expect(await g.count("customResumes")).toBe(0); expect(await g.getAssemblyTask(task.taskId)).toEqual(task);
  });

  it("requires a complete explicit parent deletion plan and retains historical application content after later custom edits", async () => {
    const g = gateway(); const task = await ready(g); await g.commitAssemblyTask(commit(task)); const asset = (await g.get("customResumes", task.resultId))!;
    const app = linkApplicationCustomResume(structuredClone(original20.entities.applications[0]), asset, FIXED_NOW); await g.create("applications", app);
    const parent = { collection: "resumes" as const, entityId: task.source!.resumeId, expectedRevision: 1 };
    const dependent = { collection: "customResumes" as const, entityId: task.resultId, expectedRevision: 1, via: "parentResumeId" };
    await expect(g.deleteEntityGraph({ target: parent, mode: "delete" })).rejects.toThrow("incomplete");
    await expect(g.deleteEntityGraph({ target: parent, mode: "snapshot", dependents: [dependent] })).rejects.toThrow("parent is required");
    await expect(g.deleteEntityGraph({ target: parent, mode: "delete", dependents: [dependent] })).rejects.toThrow("incomplete");
    asset.content.basics.summary = "later edited live body"; await g.update("customResumes", asset, 1);
    await g.deleteEntityGraph({ target: { collection: "customResumes", entityId: task.resultId, expectedRevision: 2 }, mode: "detach", dependents: [{ collection: "applications", entityId: app.meta.id, expectedRevision: 1, via: "customResumeId" }] });
    expect((await g.get("applications", app.meta.id))?.customResumeSnapshot?.resume).toEqual(app.customResumeSnapshot!.resume);
    expect((await g.get("applications", app.meta.id))?.customResumeSnapshot?.deleted).toBe(true);
  });

  it("deletes a parent with explicitly confirmed Custom and delivery dependents atomically, and returns their exact undo", async () => {
    const g = gateway(); const task = await ready(g); await g.commitAssemblyTask(commit(task)); const asset = (await g.get("customResumes", task.resultId))!;
    const app = linkApplicationCustomResume(structuredClone(original20.entities.applications[0]), asset, FIXED_NOW); await g.create("applications", app);
    const before = await g.exportEntities();
    const result = await g.deleteEntityGraph({ target: { collection: "resumes", entityId: task.source!.resumeId, expectedRevision: 1 }, mode: "delete", dependents: [{ collection: "customResumes", entityId: asset.meta.id, expectedRevision: 1, via: "parentResumeId" }], transitiveDependents: [{ collection: "applications", entityId: app.meta.id, expectedRevision: 1, via: null }] });
    expect(result.status).toBe("ok"); expect(await g.count("resumes")).toBe(0); expect(await g.count("customResumes")).toBe(0); expect(await g.count("applications")).toBe(0); expect(await g.search("独立资产")).toEqual([]);
    if (result.status === "ok") { expect(result.undo).toHaveLength(3); for (const entry of result.undo) expect(before[entry.collection]).toContainEqual(entry.entity); }
    await g.restoreEntities(before, { mode: "replace" }); expect(await g.exportEntities()).toEqual(before);
  });
});
