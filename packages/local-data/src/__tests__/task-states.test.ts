import { afterEach, describe, expect, it } from "vitest";
import { BusinessGateway } from "../gateways/business.js";
import { FIXED_NOW, uniqueDbName } from "./helpers.js";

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
