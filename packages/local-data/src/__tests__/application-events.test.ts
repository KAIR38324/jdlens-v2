/**
 * F10 事务助手：投递与其时间线事件必须在一个 Dexie 事务内原子提交 ——
 * CAS 冲突时零写入（事件行也不得插入），成功时嵌入副本与可查询事件行一致。
 */
import { afterEach, describe, expect, it } from "vitest";
import { appendApplicationEvent, changeApplicationStatus, createApplication } from "@jdlens/domain";
import type { Application, ApplicationEvent } from "@jdlens/domain";
import { BusinessGateway } from "../gateways/business.js";
import { FIXED_NOW, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];

function makeGateway(): BusinessGateway {
  const gateway = new BusinessGateway({ name: uniqueDbName("app-events"), now: () => FIXED_NOW });
  gateways.push(gateway);
  return gateway;
}

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
});

describe("createApplicationWithEvent", () => {
  it("inserts the application, the event row and the search document atomically", async () => {
    const gateway = makeGateway();
    const { application, event } = createApplication(
      { company: "原子公司", position: "后端工程师", notes: "事务创建" },
      FIXED_NOW,
    );
    const result = await gateway.createApplicationWithEvent(
      application,
      event,
    );
    expect(result).toEqual({ status: "created", entityId: application.meta.id });

    const storedApp = await gateway.get("applications", application.meta.id);
    expect(storedApp?.meta.revision).toBe(1);
    const storedEvents = await gateway.list("applicationEvents");
    expect(storedEvents).toHaveLength(1);
    expect(storedEvents[0]?.meta.id).toBe(event.meta.id);
    // 嵌入副本与可查询事件行一致。
    expect((storedApp as unknown as { events: { meta: { id: string } }[] }).events[0]?.meta.id).toBe(
      event.meta.id,
    );
    // 搜索文档同事务提交。
    const hits = await gateway.search("原子公司", { collections: ["applications"] });
    expect(hits.map((hit) => hit.entity.meta.id)).toEqual([application.meta.id]);
  });

  it("returns exists and writes nothing when the id is already taken", async () => {
    const gateway = makeGateway();
    const { application, event } = createApplication(
      { company: "幂等公司", position: "前端工程师" },
      FIXED_NOW,
    );
    await gateway.createApplicationWithEvent(application, event);
    const again = await gateway.createApplicationWithEvent(application, event);
    expect(again).toEqual({ status: "exists", entityId: application.meta.id });
    expect(await gateway.count("applications")).toBe(1);
    expect(await gateway.count("applicationEvents")).toBe(1);
  });
});

describe("updateApplicationWithEvent", () => {
  async function seed(gateway: BusinessGateway) {
    const { application, event } = createApplication(
      { company: "状态机公司", position: "测试工程师" },
      FIXED_NOW,
    );
    const created = await gateway.createApplicationWithEvent(application, event);
    if (created.status !== "created") throw new Error("seed failed");
    const stored = (await gateway.get("applications", application.meta.id))!;
    return stored;
  }

  it("commits the CAS update and the event insert in one transaction", async () => {
    const gateway = makeGateway();
    const stored = await seed(gateway);
    const change = changeApplicationStatus(
      stored as unknown as Parameters<typeof changeApplicationStatus>[0],
      "applied",
      FIXED_NOW,
    );
    if ("error" in change) throw new Error("unexpected");

    const result = await gateway.updateApplicationWithEvent(
      change.application as unknown as Application,
      stored.meta.revision,
      change.event as unknown as ApplicationEvent,
    );
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.revision).toBe(2);

    const after = await gateway.get("applications", stored.meta.id);
    expect(after?.meta.revision).toBe(2);
    expect(after?.status).toBe("applied");
    const events = await gateway.list("applicationEvents");
    expect(events).toHaveLength(2);
    // 嵌入副本与查询态事件行一致（同 id、同 from/to）。
    const embedded = (after as unknown as { events: ApplicationEvent[] }).events.at(-1)!;
    const row = events.find((entry) => entry.meta.id === embedded.meta.id)!;
    expect(row).toBeDefined();
    expect(row.type).toBe("status_changed");
    expect(row.fromStatus).toBe("saved");
    expect(row.toStatus).toBe("applied");
  });

  it("CAS conflict = zero writes: the event row is NOT inserted", async () => {
    const gateway = makeGateway();
    const stored = await seed(gateway);
    const change = changeApplicationStatus(
      stored as unknown as Parameters<typeof changeApplicationStatus>[0],
      "applied",
      FIXED_NOW,
    );
    if ("error" in change) throw new Error("unexpected");

    // 另一个写入者先把 revision 推到 2。
    const winner = await gateway.update("applications", { ...stored, notes: "先写" }, stored.meta.revision);
    expect(winner.status).toBe("ok");

    const stale = await gateway.updateApplicationWithEvent(
      change.application as unknown as Application,
      stored.meta.revision,
      change.event as unknown as ApplicationEvent,
    );
    expect(stale.status).toBe("conflict");
    if (stale.status !== "conflict") return;
    expect(stale.conflict).toMatchObject({
      entityType: "applications",
      expectedRevision: 1,
      actualRevision: 2,
      resolution: "pending",
    });

    // 零写入：应用保持胜利者数据，事件行没有插入。
    const after = await gateway.get("applications", stored.meta.id);
    expect(after?.notes).toBe("先写");
    expect(after?.status).toBe("saved");
    expect(await gateway.list("applicationEvents")).toHaveLength(1);
  });

  it("supports a bare CAS update without an event", async () => {
    const gateway = makeGateway();
    const stored = await seed(gateway);
    const appended = appendApplicationEvent(
      stored as unknown as Parameters<typeof appendApplicationEvent>[0],
      { type: "note", title: "补充备注" },
      FIXED_NOW,
    );
    const bare = await gateway.updateApplicationWithEvent(
      { ...(stored as unknown as Application), notes: "仅更新" },
      stored.meta.revision,
      null,
    );
    expect(bare.status).toBe("ok");
    expect(await gateway.list("applicationEvents")).toHaveLength(1);

    // 事件插入路径与 not-found。
    const ghost = { ...appended.application, meta: { ...appended.application.meta, id: crypto.randomUUID() } };
    const missing = await gateway.updateApplicationWithEvent(ghost as unknown as Application, 1, null);
    expect(missing.status).toBe("not-found");
  });
});
