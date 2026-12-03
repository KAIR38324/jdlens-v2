import { afterEach, describe, expect, it } from "vitest";
import { emptyEntityCollection } from "@jdlens/domain";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { inspectBackupPackage, packBackupPackage } from "../backup.js";
import { BusinessGateway, RestorePlanExpiredError } from "../gateways/business.js";
import { legacyGraph, original20 } from "./ccr13-fixtures.js";
import { FIXED_NOW, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];
function openGateway(name = uniqueDbName("resume-file")) {
  const gateway = new BusinessGateway({ name, now: () => FIXED_NOW });
  gateways.push(gateway);
  return gateway;
}
afterEach(() => { for (const gateway of gateways.splice(0)) gateway.close(); });

describe("editable resume files", () => {
  it("exports only the selected old variant and its required live sources", async () => {
    const source = openGateway();
    const world = legacyGraph();
    await source.restoreEntities(world, { mode: "replace" });
    const variant = world.resumeVariants[0]!;
    const entities = await source.collectResumeFile("resumeVariants", variant.meta.id);
    expect(entities).toEqual({
      ...emptyEntityCollection(), resumes: world.resumes, resumeVariants: world.resumeVariants, jds: world.jds,
    });
    const { bytes } = await packBackupPackage(entities, { appVersion: "test", now: FIXED_NOW });
    const checked = await inspectBackupPackage(bytes);
    expect(checked.valid, checked.issues.join(", ")).toBe(true);
    expect(checked.manifest?.entities).toEqual(entities);
    expect(await source.getMeta("lastBackupAt")).toBeUndefined();
  });

  it("exports the current editor draft with an exact collection scope", async () => {
    const source = openGateway();
    const world = legacyGraph();
    await source.restoreEntities(world, { mode: "replace" });
    const original: Resume = original20.entities.resumes[0];
    const draft = {
      ...original, content: { ...original.content, basics: { ...original.content.basics, fullName: "尚未保存的新名字" } },
    };
    const entities = await source.collectResumeFile("resumes", original.meta.id, draft);
    expect(entities).toEqual({ ...emptyEntityCollection(), resumes: [draft] });
    expect(await source.get("resumes", original.meta.id)).toEqual(world.resumes[0]);
  });

  it("adds the file's dependency copies under new IDs and leaves the original graph intact", async () => {
    const target = openGateway();
    const incoming = legacyGraph();
    const entities = {
      ...emptyEntityCollection(), resumes: incoming.resumes, resumeVariants: incoming.resumeVariants, jds: incoming.jds,
    };
    const local = structuredClone(incoming);
    local.resumes[0]!.name = "接收方现有母版";
    local.jds[0]!.title = "接收方现有岗位";
    await target.restoreEntities(local, { mode: "replace" });
    const plan = await target.planResumeFileImport(entities);
    expect(plan).toEqual({ collection: "resumeVariants", primary: "copy", parent: "copy", jd: "copy" });
    expect(await target.exportEntities()).toEqual(local);
    const id = await target.importResumeFile(entities, plan);
    const variant = (await target.get("resumeVariants", id))!;
    expect(variant.parentResumeId).not.toBe(incoming.resumes[0]!.meta.id);
    expect(variant.targetJdId).not.toBe(incoming.jds[0]!.meta.id);
    expect(await target.get("resumes", variant.parentResumeId)).toEqual({
      ...entities.resumes[0], meta: { ...entities.resumes[0]!.meta, id: variant.parentResumeId },
    });
    expect(await target.get("jds", variant.targetJdId)).toEqual({
      ...entities.jds[0], meta: { ...entities.jds[0]!.meta, id: variant.targetJdId },
    });
    expect(await target.get("resumeVariants", incoming.resumeVariants[0]!.meta.id)).toEqual(local.resumeVariants[0]);
    expect(await target.get("resumes", local.resumes[0]!.meta.id)).toEqual(local.resumes[0]);
    expect(await target.get("jds", local.jds[0]!.meta.id)).toEqual(local.jds[0]);
    expect(await target.list("applications")).toEqual(local.applications);
    expect(await target.list("applicationEvents")).toEqual(local.applicationEvents);
    expect((await target.search("导入副本", { collections: ["resumeVariants"] })).map(hit => hit.entity.meta.id)).toEqual([id]);
  });

  it("rejects a concurrent change to a planned reusable source and refuses a full graph", async () => {
    const name = uniqueDbName("resume-file-race");
    const target = openGateway(name);
    const other = openGateway(name);
    const world = legacyGraph();
    const parent = world.resumes[0]!;
    await target.restoreEntities({ ...emptyEntityCollection(), resumes: [parent] }, { mode: "merge" });
    const entities = {
      ...emptyEntityCollection(), resumes: world.resumes, resumeVariants: world.resumeVariants, jds: world.jds,
    };
    const plan = await target.planResumeFileImport(entities);
    expect(plan.parent).toBe("reuse");
    expect(await other.update("resumes", { ...parent, name: "另一标签页的更改" }, parent.meta.revision)).toMatchObject({ status: "ok" });
    const before = await target.exportEntities();
    await expect(target.importResumeFile(entities, plan)).rejects.toBeInstanceOf(RestorePlanExpiredError);
    await expect(target.planResumeFileImport(world)).rejects.toThrow();
    await expect(target.importResumeFile(world, plan)).rejects.toThrow();
    expect(await target.exportEntities()).toEqual(before);
  });
});
