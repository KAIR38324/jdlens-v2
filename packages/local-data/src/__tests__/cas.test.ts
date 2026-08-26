/**
 * Compare-and-swap semantics: baseRevision must match, conflicts never
 * overwrite stored data (TRD §5.3).
 */
import { afterEach, describe, expect, it } from "vitest";
import { BusinessGateway } from "../gateways/business.js";
import { FIXED_NOW, makeResume, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];

function makeGateway(): BusinessGateway {
  const gateway = new BusinessGateway({
    name: uniqueDbName("biz-cas"),
    now: () => FIXED_NOW,
  });
  gateways.push(gateway);
  return gateway;
}

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
});

describe("revision / CAS", () => {
  it("succeeds when baseRevision matches the stored revision", async () => {
    const gateway = makeGateway();
    const created = await gateway.create("resumes", makeResume());
    if (created.status !== "created") throw new Error("create failed");

    const result = await gateway.update(
      "resumes",
      { ...created.entity, name: "更新后的名字" },
      created.entity.meta.revision,
    );
    expect(result.status).toBe("ok");
    const stored = await gateway.get("resumes", created.entity.meta.id);
    expect(stored?.name).toBe("更新后的名字");
    expect(stored?.meta.revision).toBe(2);
  });

  it("returns a conflict and leaves data untouched on revision mismatch", async () => {
    const gateway = makeGateway();
    const created = await gateway.create("resumes", makeResume());
    if (created.status !== "created") throw new Error("create failed");
    const id = created.entity.meta.id;

    // First writer wins and bumps the revision to 2.
    const winner = await gateway.update("resumes", { ...created.entity, name: "胜利者" }, 1);
    expect(winner.status).toBe("ok");

    // Second writer still holds baseRevision 1 — stale.
    const stale = await gateway.update("resumes", { ...created.entity, name: "过期写入" }, 1);
    expect(stale.status).toBe("conflict");
    if (stale.status !== "conflict") return;
    expect(stale.conflict).toMatchObject({
      entityType: "resumes",
      entityId: id,
      expectedRevision: 1,
      actualRevision: 2,
      localUpdatedAt: FIXED_NOW,
      incomingUpdatedAt: FIXED_NOW,
      resolution: "pending",
    });

    // No silent last-write-wins: the winner's data is intact.
    const stored = await gateway.get("resumes", id);
    expect(stored?.name).toBe("胜利者");
    expect(stored?.meta.revision).toBe(2);
  });

  it("reports not-found for updates against a missing entity", async () => {
    const gateway = makeGateway();
    const ghost = makeResume();
    const result = await gateway.update("resumes", ghost, 0);
    expect(result).toEqual({ status: "not-found", entityId: ghost.meta.id });
  });
});
