/**
 * Business gateway CRUD + monotonic revision behavior.
 */
import { afterEach, describe, expect, it } from "vitest";
import { BusinessGateway } from "../gateways/business.js";
import { FIXED_NOW, makeActivity, makeResume, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];

function makeGateway(): BusinessGateway {
  const gateway = new BusinessGateway({
    name: uniqueDbName("biz-crud"),
    now: () => FIXED_NOW,
  });
  gateways.push(gateway);
  return gateway;
}

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
});

describe("BusinessGateway CRUD", () => {
  it("creates, reads, lists and removes entities through the gateway", async () => {
    const gateway = makeGateway();
    const created = await gateway.create("resumes", makeResume());
    expect(created.status).toBe("created");
    if (created.status !== "created") return;

    const fetched = await gateway.get("resumes", created.entity.meta.id);
    expect(fetched?.meta.id).toBe(created.entity.meta.id);
    expect(fetched?.name).toBe("母版简历");
    // The stored row's meta mirror must not leak into returned entities.
    expect(fetched).not.toHaveProperty("revision");
    expect(fetched).not.toHaveProperty("updatedAt");

    const activity = makeActivity();
    const activityResult = await gateway.create("activities", activity);
    expect(activityResult.status).toBe("created");

    expect(await gateway.list("resumes")).toHaveLength(1);
    expect(await gateway.count("activities")).toBe(1);
    expect(await gateway.whereEquals("resumes", "language", "zh-CN")).toHaveLength(1);
    expect(await gateway.whereEquals("resumes", "language", "en-US")).toHaveLength(0);

    expect(await gateway.remove("resumes", created.entity.meta.id)).toBe(true);
    expect(await gateway.get("resumes", created.entity.meta.id)).toBeUndefined();
    expect(await gateway.remove("resumes", created.entity.meta.id)).toBe(false);
  });

  it("refuses to create over an existing id", async () => {
    const gateway = makeGateway();
    const resume = makeResume();
    const first = await gateway.create("resumes", resume);
    expect(first.status).toBe("created");
    const second = await gateway.create("resumes", resume);
    expect(second).toEqual({ status: "exists", entityId: resume.meta.id });
    expect(await gateway.count("resumes")).toBe(1);
  });

  it("keeps revision monotonically increasing across writes", async () => {
    const gateway = makeGateway();
    const created = await gateway.create("resumes", makeResume());
    if (created.status !== "created") throw new Error("create failed");
    expect(created.entity.meta.revision).toBe(1);

    const v2 = { ...created.entity, name: "第二版" };
    const r2 = await gateway.update("resumes", v2, 1);
    expect(r2.status).toBe("ok");
    if (r2.status !== "ok") return;
    expect(r2.revision).toBe(2);
    expect(r2.entity.meta.revision).toBe(2);

    const r3 = await gateway.update("resumes", { ...r2.entity, name: "第三版" }, 2);
    expect(r3.status).toBe("ok");
    if (r3.status !== "ok") return;
    expect(r3.revision).toBe(3);

    const stored = await gateway.get("resumes", created.entity.meta.id);
    expect(stored?.meta.revision).toBe(3);
    expect(stored?.name).toBe("第三版");
    // createdAt is preserved by CAS updates; updatedAt is restamped.
    expect(stored?.meta.createdAt).toBe(FIXED_NOW);
  });

  it("clearAll empties every store", async () => {
    const gateway = makeGateway();
    await gateway.create("resumes", makeResume());
    await gateway.create("activities", makeActivity());
    await gateway.setMeta("lastBackupAt", FIXED_NOW);
    await gateway.clearAll();
    expect(await gateway.count("resumes")).toBe(0);
    expect(await gateway.count("activities")).toBe(0);
    expect(await gateway.getMeta("lastBackupAt")).toBeUndefined();
  });
});
