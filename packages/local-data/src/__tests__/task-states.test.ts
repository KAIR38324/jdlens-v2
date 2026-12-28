import { afterEach, describe, expect, it } from "vitest";
import { BusinessGateway } from "../gateways/business.js";
import type { LocalDataBroadcastMessage } from "../broadcast.js";
import { FIXED_NOW, makeResume, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];

function makeGateway(now: () => string = () => FIXED_NOW): BusinessGateway {
  const gateway = new BusinessGateway({ name: uniqueDbName("task-states"), now });
  gateways.push(gateway);
  return gateway;
}

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
});

describe("taskStates persistence", () => {
  it("saves and reads back a wizard draft task", async () => {
    const gateway = makeGateway();
    const saved = await gateway.saveTaskState({
      id: crypto.randomUUID(),
      kind: "wizardDraft",
      status: "draft",
      expiresAt: "2026-02-01T00:00:00.000Z",
      payload: { currentStep: 2, content: { basics: { fullName: "张三" } } },
    });
    expect(saved.updatedAt).toBe(FIXED_NOW);

    const loaded = await gateway.getTaskState(saved.id);
    expect(loaded?.kind).toBe("wizardDraft");
    expect((loaded?.payload as { currentStep: number }).currentStep).toBe(2);
  });

  it("upsert overwrites and refreshes updatedAt", async () => {
    let now = FIXED_NOW;
    const gateway = makeGateway(() => now);
    const id = crypto.randomUUID();
    await gateway.saveTaskState({ id, kind: "wizardDraft", status: "draft", expiresAt: null, payload: { step: 0 } });
    now = "2026-01-02T00:00:00.000Z";
    await gateway.saveTaskState({ id, kind: "wizardDraft", status: "draft", expiresAt: null, payload: { step: 3 } });
    const loaded = await gateway.getTaskState(id);
    expect((loaded?.payload as { step: number }).step).toBe(3);
    expect(loaded?.updatedAt).toBe("2026-01-02T00:00:00.000Z");
    expect(await gateway.listTaskStates("wizardDraft")).toHaveLength(1);
  });

  it("deleteTaskState removes the row and reports existence", async () => {
    const gateway = makeGateway();
    const id = crypto.randomUUID();
    await gateway.saveTaskState({ id, kind: "aiTask", status: "running", expiresAt: null, payload: {} });
    expect(await gateway.deleteTaskState(id)).toBe(true);
    expect(await gateway.deleteTaskState(id)).toBe(false);
  });

  it("purgeExpiredTaskStates only removes rows past expiresAt", async () => {
    const gateway = makeGateway();
    const expired = crypto.randomUUID();
    const future = crypto.randomUUID();
    const noExpiry = crypto.randomUUID();
    await gateway.saveTaskState({ id: expired, kind: "aiTask", status: "running", expiresAt: "2025-12-31T00:00:00.000Z", payload: {} });
    await gateway.saveTaskState({ id: future, kind: "aiTask", status: "running", expiresAt: "2026-03-01T00:00:00.000Z", payload: {} });
    await gateway.saveTaskState({ id: noExpiry, kind: "aiTask", status: "running", expiresAt: null, payload: {} });

    expect(await gateway.purgeExpiredTaskStates()).toBe(1);
    expect(await gateway.getTaskState(expired)).toBeUndefined();
    expect(await gateway.getTaskState(future)).toBeDefined();
    expect(await gateway.getTaskState(noExpiry)).toBeDefined();
    expect(await gateway.purgeExpiredTaskStates()).toBe(0);
  });
});

describe("getResumableTaskStates", () => {
  it("returns non-terminal, non-expired tasks, newest first", async () => {
    let now = FIXED_NOW;
    const gateway = makeGateway(() => now);
    const old = crypto.randomUUID();
    const fresh = crypto.randomUUID();
    const done = crypto.randomUUID();
    const expired = crypto.randomUUID();

    await gateway.saveTaskState({ id: old, kind: "wizardDraft", status: "draft", expiresAt: null, payload: {} });
    now = "2026-01-05T00:00:00.000Z";
    await gateway.saveTaskState({ id: fresh, kind: "wizardDraft", status: "draft", expiresAt: null, payload: {} });
    await gateway.saveTaskState({ id: done, kind: "wizardDraft", status: "committed", expiresAt: null, payload: {} });
    await gateway.saveTaskState({ id: expired, kind: "wizardDraft", status: "draft", expiresAt: "2026-01-02T00:00:00.000Z", payload: {} });

    const resumable = await gateway.getResumableTaskStates("wizardDraft", "2026-01-10T00:00:00.000Z");
    expect(resumable.map((row) => row.id)).toEqual([fresh, old]);
  });
});

describe("saveTaskStateCAS（F-R2-B04 跨标签草稿冲突）", () => {
  function makeRow(id: string, step: number) {
    return { id, kind: "wizardDraft" as const, status: "in-progress", expiresAt: null, payload: { step } };
  }

  it("首次创建（expected=null）成功并打时间戳", async () => {
    const gateway = makeGateway();
    const id = crypto.randomUUID();
    const stamped = await gateway.saveTaskStateCAS(makeRow(id, 0), null);
    expect(stamped.updatedAt).toBe(FIXED_NOW);
    expect((await gateway.getTaskState(id))?.payload).toEqual({ step: 0 });
  });

  it("expected 匹配时提交成功，且固定时钟下新时间戳严格递增", async () => {
    const gateway = makeGateway();
    const id = crypto.randomUUID();
    const first = await gateway.saveTaskStateCAS(makeRow(id, 0), null);
    const second = await gateway.saveTaskStateCAS(makeRow(id, 1), first.updatedAt);
    expect(second.updatedAt > first.updatedAt).toBe(true);
    expect((await gateway.getTaskState(id))?.payload).toEqual({ step: 1 });
  });

  it("expected 过期时抛 TaskStateConflictError，行内容保持原样", async () => {
    const gateway = makeGateway();
    const id = crypto.randomUUID();
    const first = await gateway.saveTaskStateCAS(makeRow(id, 0), null);
    await expect(gateway.saveTaskStateCAS(makeRow(id, 99), "2000-01-01T00:00:00.000Z")).rejects.toMatchObject({
      name: "TaskStateConflictError",
      taskId: id,
      expectedUpdatedAt: "2000-01-01T00:00:00.000Z",
      actualUpdatedAt: first.updatedAt,
    });
    const row = await gateway.getTaskState(id);
    expect(row?.payload).toEqual({ step: 0 });
    expect(row?.updatedAt).toBe(first.updatedAt);
  });

  it("行已存在但 expected=null 同样冲突（防重复创建）", async () => {
    const gateway = makeGateway();
    const id = crypto.randomUUID();
    await gateway.saveTaskStateCAS(makeRow(id, 0), null);
    await expect(gateway.saveTaskStateCAS(makeRow(id, 1), null)).rejects.toMatchObject({
      name: "TaskStateConflictError",
    });
    expect((await gateway.getTaskState(id))?.payload).toEqual({ step: 0 });
  });

  it("concurrent first edits keep one winner and report its revision to the other writer", async () => {
    const gateway = makeGateway();
    const id = crypto.randomUUID();
    const outcomes = await Promise.allSettled([1, 2].map(step => gateway.saveTaskStateCAS(makeRow(id, step), null)));
    const winners = outcomes.filter(result => result.status === "fulfilled");
    const losers = outcomes.filter(result => result.status === "rejected");
    expect(winners).toHaveLength(1);
    expect(losers).toHaveLength(1);
    const saved = winners[0]!.value;
    expect(await gateway.getTaskState(id)).toEqual(saved);
    expect(losers[0]!.reason).toMatchObject({
      name: "TaskStateConflictError", taskId: id, expectedUpdatedAt: null, actualUpdatedAt: saved.updatedAt,
    });
  });

  it("成功提交广播 taskstate-revision，冲突时不广播", async () => {
    const messages: { kind: string; taskId?: string }[] = [];
    const broadcaster = {
      publish: (message: { kind: string; taskId?: string }) => {
        messages.push(message);
      },
      subscribe: () => () => {},
      close: () => {},
    };
    const gateway = new BusinessGateway({
      name: uniqueDbName("task-states-cas"),
      now: () => FIXED_NOW,
      broadcaster,
    });
    gateways.push(gateway);
    const id = crypto.randomUUID();
    await gateway.saveTaskStateCAS(makeRow(id, 0), null);
    expect(messages).toEqual([{ kind: "taskstate-revision", taskKind: "wizardDraft", taskId: id, updatedAt: FIXED_NOW }]);
    await expect(gateway.saveTaskStateCAS(makeRow(id, 1), null)).rejects.toThrow();
    expect(messages).toHaveLength(1);
  });
});

describe("createEntityAndCommitTask / deleteTaskStateCAS（F-R3-B02 向导原子提交）", () => {
  function makeTask(id: string) {
    return { id, kind: "wizardDraft" as const, status: "in-progress", expiresAt: null, payload: { step: 3 } };
  }

  function spyGateway(): { gateway: BusinessGateway; messages: LocalDataBroadcastMessage[] } {
    const messages: LocalDataBroadcastMessage[] = [];
    const gateway = new BusinessGateway({
      name: uniqueDbName("task-commit"),
      now: () => FIXED_NOW,
      broadcaster: {
        publish: (message) => {
          messages.push(message);
        },
        subscribe: () => () => {},
        close: () => {},
      },
    });
    gateways.push(gateway);
    return { gateway, messages };
  }

  it("原子创建实体并提交草稿：task 行 committed、updatedAt 严格递增、双广播", async () => {
    const { gateway, messages } = spyGateway();
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);
    const resume = makeResume({ name: "向导完成的简历" });
    messages.length = 0;

    const result = await gateway.createEntityAndCommitTask(
      "resumes",
      resume,
      makeTask(taskId),
      draft.updatedAt,
    );
    expect(result).toEqual({ status: "created", entityId: resume.meta.id });

    const stored = await gateway.get("resumes", resume.meta.id);
    expect(stored?.meta.revision).toBe(1);
    expect(stored?.name).toBe("向导完成的简历");
    expect((await gateway.search("向导完成")).length).toBe(1);

    const row = await gateway.getTaskState(taskId);
    expect(row?.status).toBe("committed");
    expect(row!.updatedAt > draft.updatedAt).toBe(true);
    // committed is terminal: the draft is no longer resumable
    expect(await gateway.getResumableTaskStates("wizardDraft")).toEqual([]);

    expect(messages).toEqual([
      {
        kind: "entity-revision",
        collection: "resumes",
        entityId: resume.meta.id,
        revision: 1,
        updatedAt: FIXED_NOW,
      },
      { kind: "taskstate-revision", taskKind: "wizardDraft", taskId, updatedAt: row!.updatedAt },
    ]);
  });

  it("stamp 不匹配抛 TaskStateConflictError：整体 abort，无实体、行原样、零广播", async () => {
    const { gateway, messages } = spyGateway();
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);
    messages.length = 0;
    const resume = makeResume();

    await expect(
      gateway.createEntityAndCommitTask("resumes", resume, makeTask(taskId), "2000-01-01T00:00:00.000Z"),
    ).rejects.toMatchObject({ name: "TaskStateConflictError", taskId });

    expect(await gateway.get("resumes", resume.meta.id)).toBeUndefined();
    const row = await gateway.getTaskState(taskId);
    expect(row?.status).toBe("in-progress");
    expect(row?.updatedAt).toBe(draft.updatedAt);
    expect(messages).toEqual([]);
  });

  it("实体 id 已存在时返回 exists：不写任何东西，task 行不变 committed", async () => {
    const { gateway, messages } = spyGateway();
    const resume = makeResume();
    await gateway.create("resumes", resume); // pre-existing entity
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);
    messages.length = 0;

    const result = await gateway.createEntityAndCommitTask(
      "resumes",
      resume,
      makeTask(taskId),
      draft.updatedAt,
    );
    expect(result).toEqual({ status: "exists", entityId: resume.meta.id });

    const row = await gateway.getTaskState(taskId);
    expect(row?.status).toBe("in-progress");
    expect(row?.updatedAt).toBe(draft.updatedAt);
    expect(messages).toEqual([]);
  });

  it("注入 validator 失败时整体回滚：实体不存在、行仍 in-progress、零广播", async () => {
    const messages: LocalDataBroadcastMessage[] = [];
    const gateway = new BusinessGateway({
      name: uniqueDbName("task-commit"),
      now: () => FIXED_NOW,
      broadcaster: {
        publish: (message) => {
          messages.push(message);
        },
        subscribe: () => () => {},
        close: () => {},
      },
      validator: () => [{ path: "/name", keyword: "injected", message: "injected write failure" }],
    });
    gateways.push(gateway);
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);
    messages.length = 0;
    const resume = makeResume();

    await expect(
      gateway.createEntityAndCommitTask("resumes", resume, makeTask(taskId), draft.updatedAt),
    ).rejects.toMatchObject({ name: "EntityValidationError" });

    expect(await gateway.get("resumes", resume.meta.id)).toBeUndefined();
    const row = await gateway.getTaskState(taskId);
    expect(row?.status).toBe("in-progress");
    expect(row?.updatedAt).toBe(draft.updatedAt);
    expect(messages).toEqual([]);
  });

  it("deleteTaskStateCAS：stamp 匹配删除成功返回 true 并广播 taskstate-revision", async () => {
    const { gateway, messages } = spyGateway();
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);
    messages.length = 0;

    expect(await gateway.deleteTaskStateCAS(taskId, draft.updatedAt)).toBe(true);
    expect(await gateway.getTaskState(taskId)).toBeUndefined();
    expect(messages).toEqual([
      { kind: "taskstate-revision", taskKind: "wizardDraft", taskId, updatedAt: FIXED_NOW },
    ]);
  });

  it("deleteTaskStateCAS：stamp 不匹配抛 TaskStateConflictError，行保留", async () => {
    const { gateway, messages } = spyGateway();
    const taskId = crypto.randomUUID();
    const draft = await gateway.saveTaskStateCAS(makeTask(taskId), null);
    messages.length = 0;

    await expect(
      gateway.deleteTaskStateCAS(taskId, "2000-01-01T00:00:00.000Z"),
    ).rejects.toMatchObject({
      name: "TaskStateConflictError",
      taskId,
      actualUpdatedAt: draft.updatedAt,
    });
    expect((await gateway.getTaskState(taskId))?.updatedAt).toBe(draft.updatedAt);
    expect(messages).toEqual([]);
  });

  it("deleteTaskStateCAS：行不存在且 expected 为 null 时返回 false，不抛错不广播", async () => {
    const { gateway, messages } = spyGateway();
    expect(await gateway.deleteTaskStateCAS(crypto.randomUUID(), null)).toBe(false);
    expect(messages).toEqual([]);
  });
});
