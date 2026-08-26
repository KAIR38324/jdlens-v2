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
