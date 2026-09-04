/**
 * M2-FE-A04 图级原子删除（F07-AC06）：JD 的 detach / 级联删除必须在一个
 * Dexie 事务内全有或全无 —— 任一存在性/revision/关系检查失败或中途写入
 * 抛错都整体回滚，所有实体与搜索索引保持原样；成功时 undo payload 覆盖
 * 完整图操作。
 */
import { afterEach, describe, expect, it } from "vitest";
import type { Application, ApplicationEvent, JD, Question } from "@jdlens/domain";
import {
  BusinessGateway,
  type DeleteEntityGraphResult,
  type GraphDeleteDependentSpec,
} from "../gateways/business.js";
import { FIXED_NOW, makeMeta, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];

function makeGateway(): BusinessGateway {
  const gateway = new BusinessGateway({ name: uniqueDbName("graph-delete"), now: () => FIXED_NOW });
  gateways.push(gateway);
  return gateway;
}

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
});

/** Minimal contract-valid JD (all 24 required fields). */
function makeJd(overrides: Record<string, unknown> = {}): JD {
  return {
    meta: makeMeta(),
    title: "图级删除目标岗位",
    company: "图级公司",
    location: null,
    sourceUrl: null,
    sourceType: "paste",
    employmentType: null,
    seniority: null,
    department: null,
    salaryRange: null,
    rawText: "图级删除测试正文。",
    responsibilities: [],
    requirements: [],
    preferredQualifications: [],
    hardSkills: [],
    softSkills: [],
    education: [],
    experienceYears: null,
    languageRequirements: [],
    keywords: [],
    evidence: [],
    parseStatus: "raw",
    confidence: 0,
    warnings: [],
    ...overrides,
  } as JD;
}

function makeApplication(jdId: string, position: string): Application {
  return {
    meta: makeMeta(),
    company: "图级公司",
    position,
    location: null,
    salary: null,
    source: null,
    url: null,
    jdId,
    resumeVariantId: null,
    linkedAssetSnapshots: [],
    status: "saved",
    appliedAt: null,
    nextStepAt: null,
    nextStepType: null,
    priority: "unknown",
    contactName: null,
    contactRole: null,
    contactInfo: null,
    notes: "",
    tags: [],
    customFields: {},
    events: [],
  } as unknown as Application;
}

function makeQuestion(jdId: string): Question {
  return {
    meta: makeMeta(),
    question: "图级测试问题",
    answerOutline: "要点",
    fullAnswer: "完整回答",
    category: "technical",
    tags: [],
    difficulty: "medium",
    mastery: "not-started",
    lastReviewedAt: null,
    source: "manual",
    jdId,
    mockInterviewSessionId: null,
  } as unknown as Question;
}

function makeApplicationEvent(applicationId: string): ApplicationEvent {
  return {
    meta: makeMeta(),
    applicationId,
    type: "note",
    occurredAt: FIXED_NOW,
    title: "图级事件",
    note: "内容",
    fromStatus: null,
    toStatus: null,
    source: "manual",
  } as unknown as ApplicationEvent;
}

interface SeededGraph {
  jd: JD;
  app1: Application;
  app2: Application;
  question: Question;
  event1: ApplicationEvent;
}

/** JD + 两个投递 + 一个面试题（直接依赖）+ 一个投递事件（间接依赖）。 */
async function seedGraph(gateway: BusinessGateway): Promise<SeededGraph> {
  const jd = (await gateway.create("jds", makeJd())) as { status: string; entity?: JD };
  const jdEntity = jd.entity!;
  const app1 = ((await gateway.create("applications", makeApplication(jdEntity.meta.id, "岗位甲"))) as { entity?: Application }).entity!;
  const app2 = ((await gateway.create("applications", makeApplication(jdEntity.meta.id, "岗位乙"))) as { entity?: Application }).entity!;
  const question = ((await gateway.create("questions", makeQuestion(jdEntity.meta.id))) as { entity?: Question }).entity!;
  const event1 = ((await gateway.create("applicationEvents", makeApplicationEvent(app1.meta.id))) as { entity?: ApplicationEvent }).entity!;
  return { jd: jdEntity, app1, app2, question, event1 };
}

function specOf(entity: { meta: { id: string; revision: number } }, collection: GraphDeleteDependentSpec["collection"], via: string | null = "jdId"): GraphDeleteDependentSpec {
  return { collection, entityId: entity.meta.id, expectedRevision: entity.meta.revision, via };
}

/** 全量现状快照：实体（含 revision 与 FK）+ 搜索命中，用于“保持原样”断言。 */
async function snapshotWorld(gateway: BusinessGateway) {
  const collections = ["jds", "applications", "questions", "applicationEvents"] as const;
  const world: Record<string, unknown[]> = {};
  for (const collection of collections) {
    world[collection] = (await gateway.list(collection)).map((entity) => JSON.parse(JSON.stringify(entity)));
  }
  const searches = {
    jd: (await gateway.search("图级删除目标岗位")).map((hit) => hit.entity.meta.id).sort(),
    app1: (await gateway.search("岗位甲")).map((hit) => hit.entity.meta.id).sort(),
    app2: (await gateway.search("岗位乙")).map((hit) => hit.entity.meta.id).sort(),
    question: (await gateway.search("图级测试问题")).map((hit) => hit.entity.meta.id).sort(),
  };
  return { world, searches };
}

describe("deleteEntityGraph（M2-FE-A04 图级原子操作）", () => {
  it("detach：两个以上 dependent 一次解绑，JD 删除，undo 覆盖完整图", async () => {
    const gateway = makeGateway();
    const { jd, app1, app2, question } = await seedGraph(gateway);

    const result = await gateway.deleteEntityGraph({
      target: { collection: "jds", entityId: jd.meta.id, expectedRevision: jd.meta.revision },
      mode: "detach",
      dependents: [specOf(app1, "applications"), specOf(app2, "applications"), specOf(question, "questions")],
    });

    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    // undo 覆盖完整图：3 个 dependent 的解绑前快照 + JD 本身。
    expect(result.undo).toHaveLength(4);
    expect(result.undo.map((entry) => entry.collection).sort()).toEqual([
      "applications",
      "applications",
      "jds",
      "questions",
    ]);
    const undoApp1 = result.undo.find((entry) => entry.entity.meta.id === app1.meta.id);
    expect((undoApp1?.entity as unknown as Application).jdId).toBe(jd.meta.id);

    // dependent 保留且 FK 置空、revision 递增；JD 已删除。
    const after1 = (await gateway.get("applications", app1.meta.id))!;
    const after2 = (await gateway.get("applications", app2.meta.id))!;
    const afterQ = (await gateway.get("questions", question.meta.id))!;
    expect(after1.jdId).toBeNull();
    expect(after1.meta.revision).toBe(app1.meta.revision + 1);
    expect(after2.jdId).toBeNull();
    expect(afterQ.jdId).toBeNull();
    expect(await gateway.get("jds", jd.meta.id)).toBeUndefined();

    // 搜索索引同步：JD 不可搜，dependent 仍可搜。
    expect(await gateway.search("图级删除目标岗位")).toEqual([]);
    expect((await gateway.search("岗位甲")).map((hit) => hit.entity.meta.id)).toEqual([app1.meta.id]);
  });

  it("第二个 dependent revision 冲突：整体回滚，实体与搜索索引保持原样", async () => {
    const gateway = makeGateway();
    const { jd, app1, app2, question } = await seedGraph(gateway);
    const before = await snapshotWorld(gateway);

    // 计划之后另一个写入者改动了 app2（revision 前进）。
    const moved = { ...app2, notes: "别处已修改" } as Application;
    const bumped = await gateway.update("applications", moved, app2.meta.revision);
    expect(bumped.status).toBe("ok");

    const result = await gateway.deleteEntityGraph({
      target: { collection: "jds", entityId: jd.meta.id, expectedRevision: jd.meta.revision },
      mode: "detach",
      dependents: [specOf(app1, "applications"), specOf(app2, "applications"), specOf(question, "questions")],
    });

    expect(result.status).toBe("conflict");
    if (result.status !== "conflict") return;
    expect(result.conflict.entityId).toBe(app2.meta.id);
    expect(result.conflict.expectedRevision).toBe(app2.meta.revision);
    expect(result.conflict.actualRevision).toBe(app2.meta.revision + 1);

    // 全有或全无：app1 不得被提前解绑，JD 仍在，搜索索引不变。
    const after = await snapshotWorld(gateway);
    expect(after.world["jds"]).toEqual(before.world["jds"]);
    expect(after.world["questions"]).toEqual(before.world["questions"]);
    expect(after.world["applicationEvents"]).toEqual(before.world["applicationEvents"]);
    expect(after.searches).toEqual(before.searches);
    const afterApp1 = (await gateway.get("applications", app1.meta.id))!;
    expect(afterApp1.jdId).toBe(jd.meta.id);
    expect(afterApp1.meta.revision).toBe(app1.meta.revision);
    const afterApp2 = (await gateway.get("applications", app2.meta.id))!;
    expect(afterApp2.jdId).toBe(jd.meta.id);
    expect((afterApp2 as unknown as { notes: string }).notes).toBe("别处已修改");
  });

  it("delete 模式中途写入抛错：整体回滚（含搜索文档）", async () => {
    const gateway = makeGateway();
    const { jd, app1, app2, question, event1 } = await seedGraph(gateway);
    const before = await snapshotWorld(gateway);

    await expect(
      gateway.deleteEntityGraph({
        target: { collection: "jds", entityId: jd.meta.id, expectedRevision: jd.meta.revision },
        mode: "delete",
        dependents: [specOf(app1, "applications"), specOf(app2, "applications"), specOf(question, "questions")],
        transitiveDependents: [specOf(event1, "applicationEvents", null)],
        hooks: {
          beforeCommit: () => {
            throw new Error("注入的中途故障");
          },
        },
      }),
    ).rejects.toThrow("注入的中途故障");

    // 任何实体都未被删除，搜索索引保持原样。
    expect(await snapshotWorld(gateway)).toEqual(before);
  });

  it("JD 自身 revision 冲突：直接冲突返回，dependent 不受影响", async () => {
    const gateway = makeGateway();
    const { jd, app1 } = await seedGraph(gateway);
    const before = await snapshotWorld(gateway);

    const movedJd = { ...jd, title: "图级删除目标岗位改" } as JD;
    const bumped = await gateway.update("jds", movedJd, jd.meta.revision);
    expect(bumped.status).toBe("ok");

    const result: DeleteEntityGraphResult = await gateway.deleteEntityGraph({
      target: { collection: "jds", entityId: jd.meta.id, expectedRevision: jd.meta.revision },
      mode: "detach",
      dependents: [specOf(app1, "applications")],
    });
    expect(result.status).toBe("conflict");
    if (result.status !== "conflict") return;
    expect(result.conflict.entityType).toBe("jds");
    expect(result.conflict.entityId).toBe(jd.meta.id);

    const after = await snapshotWorld(gateway);
    // JD 保留冲突方的修改；dependent 完全未动。
    expect(((after.world["jds"] as JD[])[0]!).title).toBe("图级删除目标岗位改");
    expect(after.world["applications"]).toEqual(before.world["applications"]);
    expect(after.world["questions"]).toEqual(before.world["questions"]);
    expect(after.world["applicationEvents"]).toEqual(before.world["applicationEvents"]);
  });

  it("delete 模式：级联删除 transitive + direct + JD，undo 可重建完整图", async () => {
    const gateway = makeGateway();
    const { jd, app1, app2, question, event1 } = await seedGraph(gateway);

    const result = await gateway.deleteEntityGraph({
      target: { collection: "jds", entityId: jd.meta.id, expectedRevision: jd.meta.revision },
      mode: "delete",
      dependents: [specOf(app1, "applications"), specOf(app2, "applications"), specOf(question, "questions")],
      transitiveDependents: [specOf(event1, "applicationEvents", null)],
    });
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    // undo 覆盖完整图：4 个 dependent + JD。
    expect(result.undo).toHaveLength(5);

    // 全部删除，搜索索引同步清空。
    expect(await gateway.get("jds", jd.meta.id)).toBeUndefined();
    expect(await gateway.get("applications", app1.meta.id)).toBeUndefined();
    expect(await gateway.get("applications", app2.meta.id)).toBeUndefined();
    expect(await gateway.get("questions", question.meta.id)).toBeUndefined();
    expect(await gateway.get("applicationEvents", event1.meta.id)).toBeUndefined();
    expect(await gateway.search("图级删除目标岗位")).toEqual([]);
    expect(await gateway.search("岗位甲")).toEqual([]);

    // undo（与 UI 相同的重建顺序：先 JD，再 dependent）。
    const jdEntry = result.undo.find((entry) => entry.collection === "jds")!;
    await gateway.create("jds", jdEntry.entity as JD);
    for (const entry of result.undo) {
      if (entry.collection === "jds") continue;
      await gateway.create(entry.collection, entry.entity as never);
    }

    // 完整图恢复：id、FK 关系、可搜索性全部回来。
    const restoredJd = (await gateway.get("jds", jd.meta.id))!;
    expect(restoredJd.title).toBe("图级删除目标岗位");
    const restoredApp1 = (await gateway.get("applications", app1.meta.id))!;
    expect(restoredApp1.jdId).toBe(jd.meta.id);
    const restoredEvent = (await gateway.get("applicationEvents", event1.meta.id))!;
    expect(restoredEvent.applicationId).toBe(app1.meta.id);
    expect((await gateway.search("图级删除目标岗位")).map((hit) => hit.entity.meta.id)).toEqual([jd.meta.id]);
    expect((await gateway.search("图级测试问题")).map((hit) => hit.entity.meta.id)).toEqual([question.meta.id]);
  });
});
