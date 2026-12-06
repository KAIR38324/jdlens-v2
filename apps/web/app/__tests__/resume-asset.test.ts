import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it } from "vitest";
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { createBusinessGateway, type BusinessGateway } from "@jdlens/local-data";
import type { CustomResume, Resume, ResumeVariant } from "@jdlens/contract-client/generated/current";
import { computeCompleteness, emptyResumeContent, CommandStack, createFieldUpdateCommand } from "@jdlens/domain";
import { loadResumeAsset, saveResumeAsset, createResumeAssetCopy, recordResumeAssetExport } from "../app/resumes/_lib/resume-asset";

const opened: BusinessGateway[] = [];
afterEach(() => { for (const gateway of opened.splice(0)) gateway.close(); });
function gateway() {
  const result = createBusinessGateway({ name: `asset-${crypto.randomUUID()}` });
  opened.push(result);
  return result;
}
function fixtures() {
  const custom = JSON.parse(readFileSync(new URL("../../../../packages/contracts/fixtures/v2.1/custom-facts.json", import.meta.url), "utf8")) as CustomResume;
  const content = emptyResumeContent();
  content.basics.fullName = "合成测试";
  const master: Resume = { meta: { ...custom.meta, id: custom.parentResumeId, schemaVersion: "2.0.0" }, name: "母版", language: "zh-CN", targetRoles: [], content, presentation: structuredClone(custom.presentation), completeness: computeCompleteness(content), warnings: [], lastCheckedAt: null, status: "active" };
  const variant: ResumeVariant = { meta: { ...master.meta, id: crypto.randomUUID() }, name: "岗位版", parentResumeId: master.meta.id, targetJdId: crypto.randomUUID(), content: structuredClone(custom.content), presentation: structuredClone(custom.presentation), generationMeta: { generatedAt: master.meta.createdAt, providerId: "kimi", model: "synthetic", promptVersion: "test-1", strategySummary: "合成", sourceResumeVersion: "1" }, acceptedChangeIds: [crypto.randomUUID()], rejectedChangeIds: [], versionLabel: "首版", exportHistory: [] };
  return { master, variant, custom };
}

describe("public resume asset gateway adapter", () => {
  it("loads, edits, CAS saves and reopens each real collection; completeness belongs only to master", async () => {
    const db = gateway();
    const { master, variant, custom } = fixtures();
    await db.create("resumes", master);
    await db.create("resumeVariants", variant);
    await db.create("customResumes", custom);
    for (const [collection, entity] of [["resumes", master], ["resumeVariants", variant], ["customResumes", custom]] as const) {
      const loaded = await loadResumeAsset(db, entity.meta.id);
      expect(loaded?.collection).toBe(collection);
      expect(loaded).toBeTruthy();
      if (!loaded) throw new Error("missing");
      const stack = new CommandStack<typeof loaded.entity>();
      const draft = stack.execute(loaded.entity, createFieldUpdateCommand("/content/basics/summary", "人工编辑"));
      const result = await saveResumeAsset(db, loaded, draft);
      expect(result.status).toBe("ok");
      const reopened = await loadResumeAsset(db, entity.meta.id);
      expect(reopened?.entity.content.basics.summary).toBe("人工编辑");
      expect(reopened?.entity.meta.revision).toBe(2);
      if (collection === "resumes") expect(reopened?.entity).toHaveProperty("completeness", computeCompleteness(draft.content));
      else expect(reopened?.entity).not.toHaveProperty("completeness");
      if (loaded.kind === "variant") {
        if (reopened?.kind !== "variant") throw new Error("wrong reopened collection");
        for (const key of ["generationMeta", "acceptedChangeIds", "rejectedChangeIds", "versionLabel", "targetJdId", "parentResumeId", "exportHistory"] as const) expect(reopened.entity[key]).toEqual(loaded.entity[key]);
        expect((await recordResumeAssetExport(db, reopened, "2026-10-11T00:00:00.000Z"))?.status).toBe("ok");
        const exported = await loadResumeAsset(db, entity.meta.id);
        if (exported?.kind !== "variant") throw new Error("wrong exported collection");
        expect(exported.entity.exportHistory).toHaveLength(1);
      }
      if (loaded.kind === "master") expect(await recordResumeAssetExport(db, loaded, "2026-10-11T00:00:00.000Z")).toBeNull();
    }
  });

  it("separates two custom and a JD variant sharing a parent, retains provenance and performs zero sibling/source writes", async () => {
    const db = gateway();
    const { master, variant, custom } = fixtures();
    const other: CustomResume = structuredClone(custom);
    other.meta.id = other.resultId = crypto.randomUUID();
    other.assemblyTaskId = crypto.randomUUID();
    await db.create("resumes", master);
    await db.create("resumeVariants", variant);
    await db.create("customResumes", custom);
    await db.create("customResumes", other);
    const sourceBefore = await db.get("resumes", master.meta.id);
    const otherBefore = await db.get("customResumes", other.meta.id);
    const variantBefore = await db.get("resumeVariants", variant.meta.id);
    const loaded = (await loadResumeAsset(db, custom.meta.id))!;
    if (loaded.kind !== "custom") throw new Error("wrong collection");
    const original = structuredClone(loaded.entity);
    const draft = createFieldUpdateCommand<typeof loaded.entity>("/content/work/0/title", "人工改后的组织").apply(loaded.entity);
    expect((await saveResumeAsset(db, loaded, draft)).status).toBe("ok");
    const saved = await db.get("customResumes", custom.meta.id);
    for (const key of ["sourceContentSnapshot", "selection", "creationMeta", "direction", "sourceResumeVersion", "assemblyTaskId", "resultId"] as const) expect(saved?.[key]).toEqual(original[key]);
    expect(await db.get("resumes", master.meta.id)).toEqual(sourceBefore);
    expect(await db.get("customResumes", other.meta.id)).toEqual(otherBefore);
    expect(await db.get("resumeVariants", variant.meta.id)).toEqual(variantBefore);
    const copy = await createResumeAssetCopy(db, loaded, draft, crypto.randomUUID());
    expect(copy.status).toBe("created");
    if (copy.status === "created") {
      expect(copy.entity).toHaveProperty("parentResumeId", master.meta.id);
      expect(copy.entity).toHaveProperty("sourceContentSnapshot", original.sourceContentSnapshot);
    }
  });

  it("detects a competing write between fresh export read and CAS without replacing that write", async () => {
    const db = gateway();
    const { custom } = fixtures();
    await db.create("customResumes", custom);
    const loaded = (await loadResumeAsset(db, custom.meta.id))!;
    const racing = new Proxy(db, { get(target, key) {
      if (key === "update") return async (...args: Parameters<BusinessGateway["update"]>) => {
        const current = (await db.get("customResumes", custom.meta.id))!;
        await db.update("customResumes", { ...current, content: { ...current.content, basics: { ...current.content.basics, summary: "竞争写入的正文" } } }, current.meta.revision);
        return db.update(...args);
      };
      const value = Reflect.get(target, key);
      return typeof value === "function" ? value.bind(target) : value;
    } });
    expect((await recordResumeAssetExport(racing, loaded, "2026-10-11T00:00:00.000Z"))?.status).toBe("conflict");
    const saved = (await db.get("customResumes", custom.meta.id))!;
    expect(saved.content.basics.summary).toBe("竞争写入的正文");
    expect(saved.exportHistory).toEqual([]);
    expect(saved.sourceContentSnapshot).toEqual(custom.sourceContentSnapshot);
  });

  it("rejects a stale save after a backup restored different content with the same revision and timestamps", async () => {
    const db = gateway();
    const { master, custom } = fixtures();
    await db.create("resumes", master);
    await db.create("customResumes", custom);
    const opened = await loadResumeAsset(db, custom.meta.id);
    if (opened?.kind !== "custom") throw new Error("missing custom resume");

    const incoming = structuredClone(opened.entity);
    incoming.content.basics.summary = "恢复的正文";
    incoming.presentation.paper = "Letter";
    const backup = await db.exportEntities();
    await db.restoreEntities({ ...backup, customResumes: [incoming] }, { mode: "replace" });

    const draft = structuredClone(opened.entity);
    draft.content.basics.fullName = "旧标签的草稿";
    const result = await saveResumeAsset(db, opened, draft);
    expect({ status: result.status, stored: await db.get("customResumes", custom.meta.id) }).toEqual({ status: "conflict", stored: incoming });

    expect((await recordResumeAssetExport(db, opened, "2026-10-11T00:00:00.000Z"))?.status).toBe("conflict");
    const current = (await db.get("customResumes", custom.meta.id))!;
    expect(current.content).toEqual(incoming.content);
    expect(current.presentation).toEqual(incoming.presentation);
    expect(current.sourceContentSnapshot).toEqual(custom.sourceContentSnapshot);
    expect(current.exportHistory).toEqual(incoming.exportHistory);
  });

  it("rejects an obsolete paper source but accepts another export after a history-only revision change", async () => {
    const db = gateway();
    const { master, custom } = fixtures();
    await db.create("resumes", master);
    await db.create("customResumes", custom);
    const stale = (await loadResumeAsset(db, custom.meta.id))!;
    const winner = structuredClone(stale.entity);
    winner.name = "另一标签";
    expect((await saveResumeAsset(db, stale, winner)).status).toBe("ok");
    expect((await saveResumeAsset(db, stale, stale.entity)).status).toBe("conflict");
    expect((await recordResumeAssetExport(db, stale, "2026-10-11T00:00:00.000Z"))?.status).toBe("conflict");
    const latest = (await loadResumeAsset(db, custom.meta.id))!;
    expect(latest.entity).toMatchObject({ exportHistory: [] });
    expect((await recordResumeAssetExport(db, latest, "2026-10-11T00:00:00.000Z"))?.status).toBe("ok");
    expect((await recordResumeAssetExport(db, latest, "2026-10-11T00:01:00.000Z"))?.status).toBe("ok");
    const saved = await db.get("customResumes", custom.meta.id);
    expect(saved?.name).toBe("另一标签");
    expect(saved?.exportHistory).toEqual([
      { exportedAt: "2026-10-11T00:00:00.000Z", format: "pdf" },
      { exportedAt: "2026-10-11T00:01:00.000Z", format: "pdf" },
    ]);
    expect(await loadResumeAsset(db, crypto.randomUUID())).toBeNull();
    await db.remove("customResumes", custom.meta.id);
    expect((await saveResumeAsset(db, stale, stale.entity)).status).toBe("not-found");
    expect(await db.get("resumes", master.meta.id)).toBeTruthy();
  });
});
