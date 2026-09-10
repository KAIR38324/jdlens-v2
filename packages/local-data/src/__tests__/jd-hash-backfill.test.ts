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
