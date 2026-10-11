import { readFileSync } from "node:fs";
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBusinessGateway, type BusinessGateway } from "@jdlens/local-data";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { AssemblyRunner, visibleAssemblyItems } from "../app/resumes/assemble/_lib/assembly-runner";
import { assemblySource } from "../app/resumes/assemble/_lib/assembly-source";

const opened: BusinessGateway[] = [];
afterEach(() => { for (const db of opened.splice(0)) db.close(); vi.restoreAllMocks(); });
function mother(): Resume {
  return JSON.parse(readFileSync("../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", "utf8")) as Resume;
}
async function setup(wrap?: (db: BusinessGateway) => BusinessGateway) {
  const db = createBusinessGateway({ name: `assembly-runner-${crypto.randomUUID()}` }); opened.push(db);
  const source = mother(); await db.create("resumes", source);
  const runner = await AssemblyRunner.open(wrap?.(db) ?? db);
  await runner.update({ name: " 同名版本 ", sourceResumeId: source.meta.id, selectedItems: [{ kind: "item", category: "work", itemId: source.content.work[0]!.itemId }], includeSummary: true });
  return { db, source, runner };
}
function proxy(db: BusinessGateway, key: string, fn: unknown): BusinessGateway {
  return new Proxy(db, { get(target, prop) { if (prop === key) return fn; const value = Reflect.get(target, prop); return typeof value === "function" ? value.bind(target) : value; } });
}
function barrier() { let release!: () => void; let enter!: () => void; const entered = new Promise<void>(r => { enter = r; }); const waiting = new Promise<void>(r => { release = r; }); return { entered, release, hook: () => { enter(); return waiting; } }; }

describe("factual assembly runner through the public gateway", () => {
  it("recovers empty and incomplete drafts with stable identities; failed draft writes retain the patch for retry", async () => {
    const db = createBusinessGateway({ name: `assembly-empty-${crypto.randomUUID()}` }); opened.push(db);
    let fail = true;
    const wrapped = proxy(db, "configureAssemblyTask", (...args: Parameters<BusinessGateway["configureAssemblyTask"]>) => { if (fail) return Promise.reject(new Error("synthetic quota")); return db.configureAssemblyTask(...args); });
    const runner = await AssemblyRunner.open(wrapped); const id = runner.snapshot.task.taskId; const resultId = runner.snapshot.task.resultId;
    await runner.update({ name: "未完成" });
    expect(runner.snapshot.dirty).toBe(true); expect(runner.snapshot.error).toContain("synthetic quota");
    fail = false; await runner.retryDraft();
    expect(runner.snapshot.dirty).toBe(false);
    const resumed = await AssemblyRunner.open(db, id);
    expect(resumed.snapshot.task.name).toBe("未完成"); expect(resumed.snapshot.task.resultId).toBe(resultId); expect(resumed.snapshot.task.source).toBeUndefined();
  });

  it("saves exact selected originals and direction without fetch; repeated completion is one asset, a new same-name task creates another", async () => {
    const fetch = vi.spyOn(globalThis, "fetch"); const { db, source, runner } = await setup(); const before = await db.get("resumes", source.meta.id);
    await runner.update({ direction: { functionCategory: "技术研发", role: "工程师", industry: "互联网" } });
    await Promise.all([runner.generateFacts(), runner.generateFacts()]);
    const saved = (await db.get("customResumes", runner.snapshot.task.resultId))!;
    expect(saved.name).toBe("同名版本"); expect(saved.creationMeta.method).toBe("facts"); expect(saved.content.work).toEqual([source.content.work[0]]); expect(saved.content.basics).toEqual(source.content.basics);
    expect(saved.direction?.role).toBe("工程师"); expect(await db.count("customResumes")).toBe(1); expect(fetch).not.toHaveBeenCalled(); expect(await db.get("resumes", source.meta.id)).toEqual(before);
    const second = await AssemblyRunner.open(db); await second.update({ name: saved.name, sourceResumeId: source.meta.id, selectedItems: saved.selection.items.map(i => i.locator) }); await second.generateFacts();
    expect(await db.count("customResumes")).toBe(2); expect(second.snapshot.task.resultId).not.toBe(saved.meta.id);
  });

  it("keeps validated saving draft and visible failure; retry uses the same result ID", async () => {
    let fail = true; const { db, runner } = await setup(db => proxy(db, "commitAssemblyTask", (...args: Parameters<BusinessGateway["commitAssemblyTask"]>) => fail ? Promise.reject(new Error("synthetic transaction failure")) : db.commitAssemblyTask(...args)));
    const id = runner.snapshot.task.resultId; await runner.generateFacts();
    expect(runner.snapshot.status).toBe("failed"); expect(runner.snapshot.task.validatedResult).toBeTruthy(); expect(await db.count("customResumes")).toBe(0);
    fail = false; await runner.generateFacts(); expect(runner.snapshot.status).toBe("saved"); expect(runner.snapshot.task.resultId).toBe(id); expect(await db.count("customResumes")).toBe(1);
  });

  it.each(["input", "cancel", "dispose"] as const)("aborts an actual paused save on %s; a late transaction cannot create an asset or update newer UI", async action => {
    const hold = barrier(); const { db, runner } = await setup(db => proxy(db, "commitAssemblyTask", (input: Parameters<BusinessGateway["commitAssemblyTask"]>[0]) => db.commitAssemblyTask({ ...input, hooks: { beforeCommit: hold.hook } })));
    const run = runner.generateFacts(); await hold.entered; expect(runner.snapshot.status).toBe("saving"); expect(runner.snapshot.status).not.toBe("saved");
    if (action === "input") await runner.update({ name: "当前输入" });
    if (action === "cancel") await runner.cancelRun();
    if (action === "dispose") runner.dispose();
    hold.release(); await run;
    expect(await db.count("customResumes")).toBe(0); expect(runner.snapshot.status).not.toBe("saved");
    if (action === "input") expect(runner.snapshot.task.name).toBe("当前输入");
  });

  it("requires explicit source revision handling, continues the captured facts or reloads/reset selection, and refuses archived sources", async () => {
    const { db, runner, source } = await setup(); const original = runner.snapshot.task.sourceContentSnapshot;
    const live = assemblySource(await db.get("resumes", source.meta.id)); const changed: Resume = { ...live, name: "更新母版", content: { ...live.content, basics: { ...live.content.basics, summary: "新原文" } } }; await db.update("resumes", changed, live.meta.revision);
    await runner.generateFacts(); expect(runner.snapshot.status).toBe("source-changed"); expect(await db.count("customResumes")).toBe(0);
    await runner.useCapturedSource(); await runner.generateFacts(); expect((await db.get("customResumes", runner.snapshot.task.resultId))?.content.basics.summary).toBe(original?.basics.summary);
    const second = await AssemblyRunner.open(db); await second.update({ name: "重新选", sourceResumeId: source.meta.id, selectedItems: visibleAssemblyItems(source.content, source.presentation) });
    const current = assemblySource(await db.get("resumes", source.meta.id)); const again: Resume = { ...current, content: { ...current.content, basics: { ...current.content.basics, summary: "再次更新" } } }; await db.update("resumes", again, current.meta.revision);
    await second.reloadSource(); expect(second.snapshot.task.selection?.items).toHaveLength(0); expect(second.snapshot.task.sourceContentSnapshot?.basics.summary).toBe("再次更新");
    const latest = (await db.get("resumes", source.meta.id))!; await db.update("resumes", { ...latest, meta: { ...latest.meta, archivedAt: new Date().toISOString() } }, latest.meta.revision);
    await second.update({ selectedItems: [{ kind: "item", category: "work", itemId: source.content.work[0]!.itemId }] }); await second.generateFacts(); expect(second.snapshot.error).toContain("归档");
  });
});
