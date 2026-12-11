import { afterEach, describe, expect, it } from "vitest";
import { createApplication } from "@jdlens/domain";
import { BusinessGateway } from "../gateways/business.js";
import { FIXED_NOW, makeMeta, makeResume, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];
function makeGateway() {
  const gateway = new BusinessGateway({ name: uniqueDbName("crossflow-race"), now: () => FIXED_NOW, validator: null });
  gateways.push(gateway);
  return gateway;
}
afterEach(() => { while (gateways.length) gateways.pop()?.close(); });

describe("transactional source recheck", () => {
  it("rejects an application if its selected JD changed after the caller read it", async () => {
    const gateway = makeGateway();
    const jd = { meta: makeMeta(), title: "职位", company: "公司" };
    const created = await gateway.create("jds", jd as never);
    if (created.status !== "created") throw new Error("seed failed");
    const old = created.entity;
    await gateway.update("jds", { ...old, title: "新版职位" }, old.meta.revision);
    const { application, event } = createApplication({ company: "公司", position: "职位", jdId: old.meta.id }, FIXED_NOW);
    await expect(gateway.createApplicationWithEvent(application, event, [{ collection: "jds", id: old.meta.id, revision: old.meta.revision }])).rejects.toMatchObject({ name: "SourceRevisionConflictError" });
    expect(await gateway.count("applications")).toBe(0);
    expect(await gateway.count("applicationEvents")).toBe(0);
  });

  it("rejects a match commit if its selected resume changed after the caller read it", async () => {
    const gateway = makeGateway();
    const created = await gateway.create("resumes", makeResume());
    if (created.status !== "created") throw new Error("seed failed");
    const old = created.entity;
    const task = { id: crypto.randomUUID(), kind: "matchTask" as const, status: "review", expiresAt: null, payload: {} };
    const row = await gateway.saveTaskStateCAS(task, null);
    await gateway.update("resumes", { ...old, name: "新版母版" }, old.meta.revision);
    const variant = { meta: makeMeta(), name: "定向稿", content: old.content };
    await expect(gateway.createEntityAndCommitTask("resumeVariants", variant as never, task, row.updatedAt, "completed", [{ collection: "resumes", id: old.meta.id, revision: old.meta.revision }])).rejects.toMatchObject({ name: "SourceRevisionConflictError" });
    expect(await gateway.count("resumeVariants")).toBe(0);
    expect((await gateway.getTaskState(task.id))?.status).toBe("review");
  });

  it.each(["archived", "deleted"] as const)("rejects an application when the selected variant is %s", async (change) => {
    const gateway = makeGateway();
    const variant = { meta: makeMeta(), name: "定向稿", content: makeResume().content };
    const created = await gateway.create("resumeVariants", variant as never);
    if (created.status !== "created") throw new Error("seed failed");
    const old = created.entity;
    if (change === "archived") await gateway.update("resumeVariants", { ...old, meta: { ...old.meta, archivedAt: FIXED_NOW } }, old.meta.revision);
    else await gateway.remove("resumeVariants", old.meta.id);
    const { application, event } = createApplication({ company: "公司", position: "职位", resumeVariantId: old.meta.id }, FIXED_NOW);
    await expect(gateway.createApplicationWithEvent(application, event, [{ collection: "resumeVariants", id: old.meta.id, revision: old.meta.revision }])).rejects.toMatchObject({ name: "SourceRevisionConflictError", collection: "resumeVariants" });
    expect(await gateway.count("applications")).toBe(0);
    expect(await gateway.count("applicationEvents")).toBe(0);
  });

  it("commits both records when the selected source is unchanged", async () => {
    const gateway = makeGateway();
    const jd = { meta: makeMeta(), title: "职位", company: "公司" };
    const created = await gateway.create("jds", jd as never);
    if (created.status !== "created") throw new Error("seed failed");
    const { application, event } = createApplication({ company: "公司", position: "职位", jdId: created.entity.meta.id }, FIXED_NOW);
    const result = await gateway.createApplicationWithEvent(application, event, [{ collection: "jds", id: created.entity.meta.id, revision: created.entity.meta.revision }]);
    expect(result.status).toBe("created");
    expect(await gateway.count("applications")).toBe(1);
    expect(await gateway.count("applicationEvents")).toBe(1);
  });
});
