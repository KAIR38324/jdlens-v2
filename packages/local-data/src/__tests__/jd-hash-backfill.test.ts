/**
 * M2 遗留修复 backfillJdSourceUrlHash：顶层 `sourceUrlHash` 镜像字段出现之前
 * 写入的 jds 行缺少该字段，`whereEquals("jds","sourceUrlHash", …)` 的重复 URL
 * 查重永远命中不到它们。网关在 jds 读路径（get / list / whereEquals）惰性
 * 计算 FNV-1a 哈希并持久化 —— 这是存储镜像修复：不改业务内容、不 bump
 * revision、不广播。无 sourceUrl 的行保持缺字段。
 */
import { afterEach, describe, expect, it } from "vitest";
import { jdSourceUrlHash, type JD } from "@jdlens/domain";
import { BusinessDatabase } from "../db/business.js";
import { BusinessGateway } from "../gateways/business.js";
import { FIXED_NOW, makeMeta, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];
const dbs: BusinessDatabase[] = [];

function makeGateway(name: string): BusinessGateway {
  const gateway = new BusinessGateway({ name, now: () => FIXED_NOW });
  gateways.push(gateway);
  return gateway;
}

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
  while (dbs.length > 0) dbs.pop()?.close();
});

function makeJd(overrides: Record<string, unknown> = {}): JD {
  return {
    meta: makeMeta(),
    title: "遗留行岗位",
    company: "遗留公司",
    location: null,
    sourceUrl: null,
    sourceType: "paste",
    employmentType: null,
    seniority: null,
    department: null,
    salaryRange: null,
    rawText: "遗留行正文。",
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

/** 以「旧版写入器」的方式落一行：实体 + meta 平铺，但不带 sourceUrlHash。 */
async function seedLegacyJdRow(name: string, jd: JD): Promise<void> {
  const db = new BusinessDatabase({ name, now: () => FIXED_NOW });
  dbs.push(db);
  await db.open();
  const row = { ...jd, ...jd.meta } as Record<string, unknown>;
  delete row.sourceUrlHash;
  await db.jds.put(row as never);
}

describe("jds sourceUrlHash 读路径惰性回填", () => {
  it("get 回填后，重复 URL 查重（whereEquals sourceUrlHash）能命中遗留行", async () => {
    const name = uniqueDbName("jd-hash-backfill");
    const gateway = makeGateway(name);
    const jd = makeJd({ sourceUrl: "https://jobs.example.com/post/42?from=share" });
    await seedLegacyJdRow(name, jd);

    // 回填前：索引里根本没有这行。
    const hash = jdSourceUrlHash({ sourceUrl: jd.sourceUrl });
    expect(hash).not.toBe("");
    expect(await gateway.whereEquals("jds", "sourceUrlHash", hash)).toEqual([]);

    // get 触发回填；读出的实体不携带存储镜像字段，业务字段与 revision 原样。
    const read = await gateway.get("jds", jd.meta.id);
    expect(read?.title).toBe("遗留行岗位");
    expect(read?.meta.revision).toBe(jd.meta.revision);
    expect((read as unknown as Record<string, unknown>).sourceUrlHash).toBeUndefined();

    // 回填后：重复 URL 查重命中。
    const hits = await gateway.whereEquals("jds", "sourceUrlHash", hash);
    expect(hits.map((hit) => hit.meta.id)).toEqual([jd.meta.id]);
  });

  it("list 回填所有遗留行", async () => {
    const name = uniqueDbName("jd-hash-backfill-list");
    const gateway = makeGateway(name);
    const a = makeJd({ sourceUrl: "https://a.example.com/1" });
    const b = makeJd({ sourceUrl: "https://b.example.com/2" });
    await seedLegacyJdRow(name, a);
    await seedLegacyJdRow(name, b);

    await gateway.list("jds");
    const hitsA = await gateway.whereEquals("jds", "sourceUrlHash", jdSourceUrlHash({ sourceUrl: a.sourceUrl }));
    const hitsB = await gateway.whereEquals("jds", "sourceUrlHash", jdSourceUrlHash({ sourceUrl: b.sourceUrl }));
    expect(hitsA.map((hit) => hit.meta.id)).toEqual([a.meta.id]);
    expect(hitsB.map((hit) => hit.meta.id)).toEqual([b.meta.id]);
  });

  it("无 sourceUrl 的遗留行保持缺字段，不报错", async () => {
    const name = uniqueDbName("jd-hash-backfill-null");
    const gateway = makeGateway(name);
    const jd = makeJd({ sourceUrl: null });
    await seedLegacyJdRow(name, jd);

    const read = await gateway.get("jds", jd.meta.id);
    expect(read?.title).toBe("遗留行岗位");
    expect(await gateway.list("jds")).toHaveLength(1);
  });

  it("已有 sourceUrlHash 的行不被改写（读路径零副作用）", async () => {
    const name = uniqueDbName("jd-hash-backfill-keep");
    const gateway = makeGateway(name);
    const jd = makeJd({ sourceUrl: "https://keep.example.com/7" });
    await gateway.create("jds", jd);

    const before = await gateway.get("jds", jd.meta.id);
    await gateway.list("jds");
    const after = await gateway.get("jds", jd.meta.id);
    expect(after?.meta.revision).toBe(before?.meta.revision);
    expect(after?.meta.updatedAt).toBe(before?.meta.updatedAt);
  });
});

describe("回填并发安全（M5-FE-A03）", () => {
  /**
   * 受控交错：gatewayA 的 get 已读到旧快照并通过缺字段检查，barrier 挂起；
   * 此刻 gatewayB 完成一次正规 CAS 更新（revision+1）；随后放行 barrier，
   * 旧回填继续。最终行必须保留 B 的新版业务字段/revision/updatedAt，
   * 仅补上按最新 sourceUrl 计算的 hash。
   */
  it("旧快照回填不覆盖另一 gateway 的并发 CAS 更新", async () => {
    const name = uniqueDbName("jd-hash-backfill-race");
    const jd = makeJd({
      title: "旧标题",
      rawText: "旧正文。",
      sourceUrl: "https://race.example.com/1",
    });
    await seedLegacyJdRow(name, jd);

    let releaseBarrier!: () => void;
    let barrierEntered = false;
    const barrier = new Promise<void>((resolve) => (releaseBarrier = resolve));
    const gatewayA = new BusinessGateway({
      name,
      now: () => FIXED_NOW,
      backfillBarrier: async () => {
        barrierEntered = true;
        await barrier;
      },
    });
    gateways.push(gatewayA);
    const gatewayB = makeGateway(name);

    // A 读到旧快照后挂在 barrier；B 完成 CAS 更新。
    const readA = gatewayA.get("jds", jd.meta.id);
    await waitFor(() => barrierEntered);
    const updated = {
      ...jd,
      title: "新标题",
      rawText: "新正文：另一标签的并发编辑。",
      meta: { ...jd.meta },
    } as JD;
    const cas = await gatewayB.update("jds", updated, jd.meta.revision);
    expect(cas.status).toBe("ok");

    // 放行旧回填。
    releaseBarrier();
    const snapshotA = await readA;
    expect(snapshotA?.title).toBe("旧标题"); // A 的快照仍是旧值（读取时刻语义）

    const final = await gatewayB.get("jds", jd.meta.id);
    expect(final?.title).toBe("新标题");
    expect(final?.rawText).toBe("新正文：另一标签的并发编辑。");
    expect(final?.meta.revision).toBe(jd.meta.revision + 1);
    expect(final?.meta.updatedAt).toBe(FIXED_NOW);
    // hash 已按最新 sourceUrl 回填，重复 URL 查重可命中。
    const hits = await gatewayB.whereEquals(
      "jds",
      "sourceUrlHash",
      jdSourceUrlHash({ sourceUrl: "https://race.example.com/1" }),
    );
    expect(hits.map((hit) => hit.meta.id)).toEqual([jd.meta.id]);
  });

  it("并发更新改了 sourceUrl 时，hash 按最新值计算", async () => {
    const name = uniqueDbName("jd-hash-backfill-race-url");
    const jd = makeJd({ sourceUrl: "https://old.example.com/1" });
    await seedLegacyJdRow(name, jd);

    let releaseBarrier!: () => void;
    let barrierEntered = false;
    const barrier = new Promise<void>((resolve) => (releaseBarrier = resolve));
    const gatewayA = new BusinessGateway({
      name,
      now: () => FIXED_NOW,
      backfillBarrier: async () => {
        barrierEntered = true;
        await barrier;
      },
    });
    gateways.push(gatewayA);
    const gatewayB = makeGateway(name);

    const readA = gatewayA.get("jds", jd.meta.id);
    await waitFor(() => barrierEntered);
    const cas = await gatewayB.update(
      "jds",
      { ...jd, sourceUrl: "https://new.example.com/2" } as JD,
      jd.meta.revision,
    );
    expect(cas.status).toBe("ok");
    releaseBarrier();
    await readA;

    // 旧 URL 的 hash 查不到，新 URL 的 hash 命中。
    expect(
      await gatewayB.whereEquals(
        "jds",
        "sourceUrlHash",
        jdSourceUrlHash({ sourceUrl: "https://old.example.com/1" }),
      ),
    ).toEqual([]);
    const hits = await gatewayB.whereEquals(
      "jds",
      "sourceUrlHash",
      jdSourceUrlHash({ sourceUrl: "https://new.example.com/2" }),
    );
    expect(hits.map((hit) => hit.meta.id)).toEqual([jd.meta.id]);
  });
});

async function waitFor(condition: () => boolean): Promise<void> {
  for (let i = 0; i < 200; i += 1) {
    if (condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error("waitFor 超时：条件未满足");
}
