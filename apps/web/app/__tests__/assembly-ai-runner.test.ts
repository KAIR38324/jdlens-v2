import { readFileSync } from "node:fs";
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createBusinessGateway, type BusinessGateway } from "@jdlens/local-data";
import { createContractClient } from "@jdlens/contract-client";
import type { API13SuccessResponse, Resume, ResumeComposeRequest, ResumeComposeResult } from "@jdlens/contract-client/generated/current";
import { AssemblyRunner } from "../app/resumes/assemble/_lib/assembly-runner";

const opened: BusinessGateway[] = [];
afterEach(() => { opened.splice(0).forEach(db => db.close()); vi.restoreAllMocks(); });
const provider = { providerId: "custom" as const, model: "synthetic-model", baseUrl: "https://example.com/v1" };
function barrier() { let release!: () => void; let enter!: () => void; const entered = new Promise<void>(r => { enter = r; }); const waiting = new Promise<void>(r => { release = r; }); return { entered, release, hook: () => { enter(); return waiting; } }; }
function proxy(db: BusinessGateway, fn: BusinessGateway["commitAssemblyTask"]): BusinessGateway { return new Proxy(db, { get(target, key) { if (key === "commitAssemblyTask") return fn; const value = Reflect.get(target, key); return typeof value === "function" ? value.bind(target) : value; } }); }
async function setup(wrap?: (db: BusinessGateway) => BusinessGateway, multipleTargets = false) {
  const db = createBusinessGateway({ name: `assembly-ai-${crypto.randomUUID()}` }); opened.push(db);
  const source = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", "utf8")) as Resume;
  source.content.work = Array.from({ length: 4 }, (_, i) => ({ ...structuredClone(source.content.work[0]!), itemId: crypto.randomUUID(), title: `合成公司${i}`, bullets: [i === 3 ? "对接企业客户需求；使用 TypeScript 维护批处理。" : `未选原文${i}`] }));
  if (multipleTargets) source.content.work[3]!.bullets.push("记录维护日志。");
  await db.create("resumes", source);
  const runner = await AssemblyRunner.open(wrap?.(db) ?? db);
  await runner.update({ name: "独立版本", sourceResumeId: source.meta.id, selectedItems: [{ kind: "item", category: "work", itemId: source.content.work[3]!.itemId }], includeSummary: false, direction: { functionCategory: "技术研发", role: "工程师" } });
  return { db, runner, source };
}
function result(request: ResumeComposeRequest): ResumeComposeResult {
  const { assemblyTaskId, resultId, inputRevision, snapshotId } = request.input;
  const identity = { assemblyTaskId, resultId, inputRevision, snapshotId, warnings: [] };
  if (request.mode === "selection-suggestions") {
    const binding = request.input.availableItems[0]!;
    return { mode: request.mode, ...identity, suggestions: [{ suggestionId: crypto.randomUUID(), locator: binding.locator, reason: "此经历提供已存在的职责证据", evidenceRefs: [{ entityType: "resume", entityId: request.input.source.resumeId, itemId: binding.locator.itemId, fieldPath: `${binding.snapshotPath}/bullets/0`, quote: request.input.snapshot.work[0]!.bullets[0]! }] }] };
  }
  const target = request.input.allowedTargets[0]!;
  return { mode: request.mode, ...identity, rejectedE4Count: 0, missingQuestions: [], proposals: [{ proposalId: crypto.randomUUID(), targetId: target.targetId, mapping: target.mapping, originalText: target.originalText, suggestedText: request.input.direction.functionCategory === "销售 / 客户" ? "沟通企业客户需求；使用 TypeScript 维护批处理。" : "对接企业客户需求；用 TypeScript 进行批处理维护。", reason: "按方向组织原有职责", evidenceLevel: "E2", evidenceRefs: [{ entityType: "resume", entityId: request.input.source.resumeId, itemId: request.input.snapshot.work[0]!.itemId, fieldPath: target.mapping.snapshotFieldPath, quote: target.originalText }] }] };
}
function session(change?: (request: ResumeComposeRequest, payload: API13SuccessResponse) => Promise<unknown> | unknown) {
  const calls: { request: ResumeComposeRequest; requestId: string; signal: AbortSignal | null }[] = [];
  const client = createContractClient({ baseUrl: "https://api.example.com", getAuthToken: () => "synthetic-secret", fetchImpl: async (_url, init) => {
    const request = JSON.parse(init!.body as string) as ResumeComposeRequest; const requestId = new Headers(init!.headers).get("X-Request-Id")!;
    calls.push({ request, requestId, signal: init!.signal ?? null });
    const payload: API13SuccessResponse = { requestId, data: result(request), warnings: [], provider: provider.providerId, model: provider.model, promptVersion: "compose-test" };
    const changed = change ? await change(request, payload) : payload;
    return changed instanceof Response ? changed : new Response(JSON.stringify(changed), { headers: { "content-type": "application/json", "x-contract-version": "2.1.0" } });
  } });
  return { calls, session: { provider, client } };
}

describe("optional AI through real contract client, domain and transactional gateway", () => {
  it.each(["技术研发", "销售 / 客户"])("validates and automatically saves legitimate %s expression with work3→snapshot0 and zero mother writes", async functionCategory => {
    const { db, runner, source } = await setup(); await runner.update({ direction: { functionCategory, role: "目标岗位" } });
    const before = await db.get("resumes", source.meta.id); const ai = session(); const id = runner.snapshot.task.resultId;
    await Promise.all([runner.generateDirection(ai.session), runner.generateDirection(ai.session)]);
    expect(runner.snapshot.status).toBe("saved"); expect(ai.calls).toHaveLength(1);
    const request = ai.calls[0]!.request; expect(request.mode).toBe("rewrite");
    if (request.mode !== "rewrite") throw new Error("expected rewrite");
    expect(request.input.snapshot.work).toHaveLength(1); expect(request.input.allowedTargets[0]!.mapping).toMatchObject({ sourceFieldPath: "/work/3/bullets/0", snapshotFieldPath: "/work/0/bullets/0" });
    expect(JSON.stringify(request)).not.toContain("未选原文"); expect(request.input.resultId).toBe(id);
    const saved = (await db.get("customResumes", id))!; expect(saved.creationMeta.method).toBe("direction-ai"); expect(saved.creationMeta).toMatchObject({ requestId: ai.calls[0]!.requestId }); expect(saved.sourceContentSnapshot.work[0]).toEqual(source.content.work[3]); expect(saved.content.work[0]!.bullets[0]).not.toBe(source.content.work[3]!.bullets[0]);
    expect(await db.get("resumes", source.meta.id)).toEqual(before); expect(await db.count("customResumes")).toBe(1);
    await runner.generateDirection(ai.session); expect(ai.calls).toHaveLength(1);
  });
  it("suggestions use full captured facts, do not alter selection until explicit adoption, and can be ignored", async () => {
    const { runner, db } = await setup(); const selected = runner.snapshot.task.selection; const ai = session();
    await runner.getSuggestions(ai.session); expect(ai.calls[0]!.request.input.snapshot.work).toHaveLength(4); expect(runner.snapshot.task.selection).toEqual(selected); expect(runner.snapshot.suggestions).toHaveLength(1); expect(await db.count("customResumes")).toBe(0);
    runner.dismissSuggestions(); expect(runner.snapshot.task.selection).toEqual(selected);
    await runner.getSuggestions(ai.session); await runner.acceptSuggestions(); expect(runner.snapshot.task.selection!.items[0]!.locator.itemId).toBe(ai.calls[0]!.request.input.snapshot.work[0]!.itemId);
  });
  it.each(["unknown-locator", "bad-quote", "wrong-mode", "wrong-identity"])("rejects %s suggestions without checkbox mutation", async kind => {
    const { runner } = await setup(); const before = runner.snapshot.task.selection;
    const ai = session((_request, payload) => { const data = payload.data; if (data.mode !== "selection-suggestions") return payload; if (kind === "unknown-locator") data.suggestions[0]!.locator.itemId = crypto.randomUUID(); if (kind === "bad-quote") data.suggestions[0]!.evidenceRefs[0]!.quote = "无原文依据"; if (kind === "wrong-mode") return { ...payload, data: { ...data, mode: "rewrite" } }; if (kind === "wrong-identity") data.snapshotId = crypto.randomUUID(); return payload; });
    await runner.getSuggestions(ai.session); expect(runner.snapshot.status).toBe("failed"); expect(runner.snapshot.task.selection).toEqual(before); expect(runner.snapshot.suggestions).toEqual([]);
  });
  it.each(["fabrication", "wrong-mode", "truncated", "rate-limit", "offline"])("keeps input and offers factual recovery after %s, without automatic fallback", async kind => {
    const { runner, db } = await setup(); const ai = session((_request, payload) => { if (kind === "offline") throw new TypeError("synthetic network failure"); if (kind === "truncated") return new Response('{"requestId":', { headers: { "x-contract-version": "2.1.0", "content-type": "application/json" } }); if (kind === "rate-limit") return new Response(JSON.stringify({ requestId: payload.requestId, error: { code: "RATE_LIMITED", message: "synthetic quota", retryable: true } }), { status: 429, headers: { "x-contract-version": "2.1.0" } }); if (kind === "wrong-mode") return { ...payload, data: { ...payload.data, mode: "selection-suggestions" } }; if (payload.data.mode === "rewrite") payload.data.proposals[0]!.suggestedText += "签约销售总监，创造100万元销售收入。"; return payload; });
    await runner.generateDirection(ai.session); expect(runner.snapshot.status).toBe("failed"); expect(runner.snapshot.error).toBeTruthy(); expect(runner.snapshot.task.name).toBe("独立版本"); expect(runner.snapshot.task.selection!.items).toHaveLength(1); expect(await db.count("customResumes")).toBe(0);
    await runner.generateFacts(); expect(runner.snapshot.status).toBe("saved"); expect(ai.calls).toHaveLength(1); expect((await db.list("customResumes"))[0]!.creationMeta.method).toBe("facts");
  });
  it.each(["input", "cancel", "dispose", "next-run"])("invalidates a late ignored-AbortSignal response on %s", async action => {
    const { runner, db } = await setup(); const hold = barrier(); const ai = session(async (_request, payload) => { await hold.hook(); return payload; }); const work = runner.generateDirection(ai.session); await hold.entered;
    if (action === "input") await runner.update({ name: "新输入" }); if (action === "cancel") await runner.cancelRun(); if (action === "dispose") runner.dispose(); if (action === "next-run") await runner.getSuggestions(session().session);
    expect(ai.calls[0]!.signal!.aborted).toBe(true); hold.release(); await work; expect(await db.count("customResumes")).toBe(0); expect(runner.snapshot.status).not.toBe("saved"); if (action === "input") expect(runner.snapshot.task.name).toBe("新输入");
  });
  it("aborts the actual saving transaction synchronously on input and preserves current input", async () => {
    const hold = barrier(); const { runner, db } = await setup(db => proxy(db, input => db.commitAssemblyTask({ ...input, hooks: { beforeCommit: hold.hook } })));
    const ai = session(); const work = runner.generateDirection(ai.session); await hold.entered; const update = runner.update({ direction: { functionCategory: "销售 / 客户", role: "当前岗位" } }); expect(ai.calls[0]!.signal!.aborted).toBe(true); await update; hold.release(); await work;
    expect(await db.count("customResumes")).toBe(0); expect(runner.snapshot.task.direction!.role).toBe("当前岗位"); expect(runner.snapshot.status).not.toBe("saved");
  });
  it("retains validated draft after TX failure; save retry and recovered retry reuse exact request/result IDs with zero provider calls", async () => {
    let fail = true; const { runner, db } = await setup(db => proxy(db, input => fail ? Promise.reject(new Error("synthetic TX failure")) : db.commitAssemblyTask(input)));
    const ai = session(); await runner.generateDirection(ai.session); expect(runner.snapshot.status).toBe("failed"); const task = runner.snapshot.task; expect(task.validatedResult).toBeTruthy(); expect(await db.count("customResumes")).toBe(0);
    const recovered = await AssemblyRunner.open(db, task.taskId); expect(recovered.snapshot.status).not.toBe("saved"); expect(ai.calls).toHaveLength(1); fail = false; await recovered.retrySave(); expect(recovered.snapshot.status).toBe("saved"); expect(recovered.snapshot.task.request!.requestId).toBe(task.request!.requestId); expect(recovered.snapshot.task.resultId).toBe(task.resultId); expect(ai.calls).toHaveLength(1);
    const saved = (await db.get("customResumes", task.resultId))!; await db.update("customResumes", { ...saved, name: "已编辑结果" }, saved.meta.revision); await recovered.retrySave(); expect((await db.get("customResumes", task.resultId))!.name).toBe("已编辑结果"); expect(await db.count("customResumes")).toBe(1);
  });
  it("recovers interrupted generating tasks visibly without resurrecting a provider call", async () => {
    const { runner, db } = await setup(); const hold = barrier(); const ai = session(async (_r, payload) => { await hold.hook(); return payload; }); const work = runner.generateDirection(ai.session); await hold.entered;
    const recovered = await AssemblyRunner.open(db, runner.snapshot.task.taskId); expect(recovered.snapshot.error).toContain("中断"); expect(recovered.snapshot.status).toBe("failed"); expect(ai.calls).toHaveLength(1); runner.dispose(); hold.release(); await work;
  });
  it("rejects the whole rewrite batch when a later proposal fabricates a responsibility after a legitimate first proposal", async () => {
    const { runner, db } = await setup(undefined, true); const ai = session((request, payload) => {
      if (request.mode !== "rewrite" || payload.data.mode !== "rewrite") return payload;
      const target = request.input.allowedTargets[1]!;
      payload.data.proposals.push({ ...structuredClone(payload.data.proposals[0]!), targetId: target.targetId, mapping: target.mapping, originalText: target.originalText, proposalId: crypto.randomUUID(), suggestedText: "签约销售总监；创造100万元销售收入。", evidenceRefs: [{ entityType: "resume", entityId: request.input.source.resumeId, itemId: request.input.snapshot.work[0]!.itemId, fieldPath: target.mapping.snapshotFieldPath, quote: target.originalText }] }); return payload;
    });
    await runner.generateDirection(ai.session); expect(runner.snapshot.status).toBe("failed"); expect(await db.count("customResumes")).toBe(0); expect(runner.snapshot.task.validatedResult).toBeUndefined();
  });
  it.each(["cancel", "dispose"])("aborts an actual saving TX on %s without committing task or index", async action => {
    const hold = barrier(); const { runner, db } = await setup(db => proxy(db, input => db.commitAssemblyTask({ ...input, hooks: { beforeCommit: hold.hook } }))); const work = runner.generateDirection(session().session); await hold.entered;
    if (action === "cancel") await runner.cancelRun(); else runner.dispose(); hold.release(); await work; expect(await db.count("customResumes")).toBe(0); expect((await db.getAssemblyTask(runner.snapshot.task.taskId))!.stage).not.toBe("completed"); expect(await db.search("独立版本", { collections: ["customResumes"] })).toEqual([]);
  });
  it.each(["archive", "delete", "update"])("invalidates active results when captured source changes via %s", async action => {
    const { runner, db, source } = await setup(); const hold = barrier(); const ai = session(async (_r, payload) => { await hold.hook(); return payload; }); const work = runner.generateDirection(ai.session); await hold.entered;
    const current = (await db.get("resumes", source.meta.id))!;
    if (action === "delete") await db.remove("resumes", current.meta.id); else await db.update("resumes", action === "archive" ? { ...current, meta: { ...current.meta, archivedAt: new Date().toISOString() } } : { ...current, name: "更新母版" }, current.meta.revision);
    await runner.checkSource(); expect(ai.calls[0]!.signal!.aborted).toBe(true); hold.release(); await work; expect(await db.count("customResumes")).toBe(0); expect(runner.snapshot.status).not.toBe("saved"); expect(runner.snapshot.error).toBeTruthy();
  });
  it("removes an already displayed suggestion when a source update requires an explicit revision decision", async () => {
    const { runner, db, source } = await setup(); await runner.getSuggestions(session().session); expect(runner.snapshot.suggestions).toHaveLength(1);
    const current = (await db.get("resumes", source.meta.id))!; await db.update("resumes", { ...current, name: "来源更新" }, current.meta.revision); await runner.checkSource(); expect(runner.snapshot.status).toBe("source-changed"); expect(runner.snapshot.suggestions).toEqual([]);
  });
  it("explains an archived source before direction generation starts and sends no provider request", async () => {
    const { runner, db, source } = await setup(); const current = (await db.get("resumes", source.meta.id))!; await db.update("resumes", { ...current, meta: { ...current.meta, archivedAt: new Date().toISOString() } }, current.meta.revision); const ai = session(); await runner.generateDirection(ai.session); expect(runner.snapshot.error).toContain("归档"); expect(ai.calls).toHaveLength(0);
  });
  it("ignores a late availability check for the old mother after the user has selected another source", async () => {
    const hold = barrier(); let pause = false;
    const { runner, db, source } = await setup(db => new Proxy(db, { get(target, key) { if (key === "get") return async (...args: Parameters<BusinessGateway["get"]>) => { const value = await db.get(...args); if (pause && args[0] === "resumes") { pause = false; await hold.hook(); } return value; }; const value = Reflect.get(target, key); return typeof value === "function" ? value.bind(target) : value; } }));
    const second: Resume = { ...structuredClone(source), meta: { ...source.meta, id: crypto.randomUUID() }, name: "另一个母版" }; await db.create("resumes", second); const current = (await db.get("resumes", source.meta.id))!; await db.update("resumes", { ...current, meta: { ...current.meta, archivedAt: new Date().toISOString() } }, current.meta.revision);
    pause = true; const checking = runner.checkSource(); await hold.entered; await runner.update({ sourceResumeId: second.meta.id, selectedItems: [{ kind: "item", category: "work", itemId: second.content.work[0]!.itemId }] }); hold.release(); await checking;
    expect(runner.snapshot.status).toBe("draft-saved"); expect(runner.snapshot.error).toBeNull(); expect(runner.snapshot.task.source!.resumeId).toBe(second.meta.id);
  });
});
