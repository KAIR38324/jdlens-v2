/**
 * createEntitiesAndCommitTask（M4-C3，API-09 题目批量入库）：
 * 「创建同集合多个实体 + 提交任务」必须在一个 Dexie 事务内全有或全无 ——
 * CAS stamp 不匹配 / 任一实体 id 已存在 / 任一实体校验失败 / 提交前注入
 * 故障都整体回滚（无半个批次、无幽灵任务推进）；成功时每实体一条
 * entity-revision 广播加一条 taskstate-revision。
 */
import { afterEach, describe, expect, it } from "vitest";
import type { LocalDataBroadcastMessage } from "../broadcast.js";
import { BusinessGateway } from "../gateways/business.js";
import { FIXED_NOW, makeMeta, makeResume, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];

function spyGateway(options: { validator?: () => { path: string; keyword: string; message: string }[] } = {}) {
  const messages: LocalDataBroadcastMessage[] = [];
  const gateway = new BusinessGateway({
    name: uniqueDbName("entities-commit"),
    now: () => FIXED_NOW,
    broadcaster: {
      publish: (message) => {
        messages.push(message);
      },
      subscribe: () => () => {},
      close: () => {},
    },
    ...(options.validator ? { validator: options.validator } : {}),
  });
  gateways.push(gateway);
  return { gateway, messages };
}

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
});

function makeTask(id: string) {
  return { id, kind: "interviewQuestionIntake" as const, status: "in-progress", expiresAt: null, payload: { count: 3 } };
}

describe("createEntitiesAndCommitTask（M4-C3 多实体原子入库）", () => {
  it("批量创建并提交：全部实体 revision 1、可搜索、task committed、逐实体广播", async () => {
    const { gateway, messages } = spyGateway();
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);
    const resumes = [makeResume({ name: "批次-甲" }), makeResume({ name: "批次-乙" }), makeResume({ name: "批次-丙" })];
    messages.length = 0;

    const result = await gateway.createEntitiesAndCommitTask(
      "resumes",
      resumes,
      makeTask(taskId),
      draft.updatedAt,
    );
    expect(result).toEqual({ status: "created", entityIds: resumes.map((r) => r.meta.id) });

    for (const resume of resumes) {
      const stored = await gateway.get("resumes", resume.meta.id);
      expect(stored?.meta.revision).toBe(1);
    }
    expect((await gateway.search("批次-甲")).length).toBe(1);

    const row = await gateway.getTaskState(taskId);
    expect(row?.status).toBe("committed");
    expect(row!.updatedAt > draft.updatedAt).toBe(true);

    expect(messages).toEqual([
      ...resumes.map((resume) => ({
        kind: "entity-revision" as const,
        collection: "resumes",
        entityId: resume.meta.id,
        revision: 1,
        updatedAt: FIXED_NOW,
      })),
      { kind: "taskstate-revision" as const, taskKind: "interviewQuestionIntake", taskId, updatedAt: row!.updatedAt },
    ]);
  });

  it("stamp 不匹配抛 TaskStateConflictError：零写入、行原样、零广播", async () => {
    const { gateway, messages } = spyGateway();
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);
    const resumes = [makeResume(), makeResume()];
    messages.length = 0;

    await expect(
      gateway.createEntitiesAndCommitTask("resumes", resumes, makeTask(taskId), "2000-01-01T00:00:00.000Z"),
    ).rejects.toMatchObject({ name: "TaskStateConflictError", taskId });

    for (const resume of resumes) {
      expect(await gateway.get("resumes", resume.meta.id)).toBeUndefined();
    }
    const row = await gateway.getTaskState(taskId);
    expect(row?.status).toBe("in-progress");
    expect(row?.updatedAt).toBe(draft.updatedAt);
    expect(messages).toEqual([]);
  });

  it("批次中任一 id 已存在 → exists：整个批次零写入，task 行不变", async () => {
    const { gateway, messages } = spyGateway();
    const existing = makeResume({ name: "已存在" });
    await gateway.create("resumes", existing);
    const fresh = makeResume({ name: "新实体" });
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);
    messages.length = 0;

    const result = await gateway.createEntitiesAndCommitTask(
      "resumes",
      [fresh, existing],
      makeTask(taskId),
      draft.updatedAt,
    );
    expect(result).toEqual({ status: "exists", entityId: existing.meta.id });

    // 排在重复项之前的新实体也不能残留（全有或全无）。
    expect(await gateway.get("resumes", fresh.meta.id)).toBeUndefined();
    const row = await gateway.getTaskState(taskId);
    expect(row?.status).toBe("in-progress");
    expect(row?.updatedAt).toBe(draft.updatedAt);
    expect(messages).toEqual([]);
  });

  it("校验失败整体回滚：批次零持久化、行仍 in-progress、零广播", async () => {
    const { gateway, messages } = spyGateway({
      validator: () => [{ path: "/name", keyword: "injected", message: "injected write failure" }],
    });
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);
    const resumes = [makeResume(), makeResume()];
    messages.length = 0;

    await expect(
      gateway.createEntitiesAndCommitTask("resumes", resumes, makeTask(taskId), draft.updatedAt),
    ).rejects.toMatchObject({ name: "EntityValidationError" });

    for (const resume of resumes) {
      expect(await gateway.get("resumes", resume.meta.id)).toBeUndefined();
    }
    expect((await gateway.getTaskState(taskId))?.status).toBe("in-progress");
    expect(messages).toEqual([]);
  });

  it("beforeCommit 注入故障：全部实体写入后仍整体回滚，零持久化", async () => {
    const { gateway, messages } = spyGateway();
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);
    const resumes = [makeResume(), makeResume(), makeResume()];
    messages.length = 0;

    await expect(
      gateway.createEntitiesAndCommitTask("resumes", resumes, makeTask(taskId), draft.updatedAt, "committed", {
        beforeCommit: () => {
          throw new Error("injected crash after entity writes");
        },
      }),
    ).rejects.toThrow("injected crash after entity writes");

    for (const resume of resumes) {
      expect(await gateway.get("resumes", resume.meta.id)).toBeUndefined();
    }
    expect((await gateway.getTaskState(taskId))?.status).toBe("in-progress");
    expect((await gateway.search("母版简历")).length).toBe(0);
    expect(messages).toEqual([]);
  });

  it("空批次合法：仅推进 task 状态", async () => {
    const { gateway } = spyGateway();
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);

    const result = await gateway.createEntitiesAndCommitTask("resumes", [], makeTask(taskId), draft.updatedAt);
    expect(result).toEqual({ status: "created", entityIds: [] });
    expect((await gateway.getTaskState(taskId))?.status).toBe("committed");
  });

  it("makeMeta 辅助保持 schemaVersion/revision 由网关盖章", async () => {
    const { gateway } = spyGateway();
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);
    const resume = makeResume({ meta: makeMeta({ revision: 99 }) });

    await gateway.createEntitiesAndCommitTask("resumes", [resume], makeTask(taskId), draft.updatedAt);
    expect((await gateway.get("resumes", resume.meta.id))?.meta.revision).toBe(1);
  });
});
