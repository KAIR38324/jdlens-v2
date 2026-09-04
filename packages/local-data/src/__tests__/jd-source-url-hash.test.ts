/**
 * F07 sourceUrlHash storage contract: the frozen v1 `jds` index
 * ("id, updatedAt, company, title, parseStatus, sourceUrlHash") only works
 * if rows carry the hash at the TOP level. These tests prove the gateway
 * writes it (computed from the normalized sourceUrl), keeps it in sync on
 * update, strips it on read, and serves whereEquals duplicate lookups.
 */
import { afterEach, describe, expect, it } from "vitest";
import { hashJdUrl, jdSourceUrlHash, normalizeJdUrl, type JD } from "@jdlens/domain";
import { BusinessGateway } from "../gateways/business.js";
import { FIXED_NOW, makeMeta, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];

function makeGateway(): BusinessGateway {
  const gateway = new BusinessGateway({ name: uniqueDbName("jd-hash"), now: () => FIXED_NOW });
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
    title: "后端工程师",
    company: "合成公司",
    location: null,
    sourceUrl: null,
    sourceType: "paste",
    employmentType: null,
    seniority: null,
    department: null,
    salaryRange: null,
    rawText: "负责 Node.js 服务开发。",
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

describe("jds sourceUrlHash row mirror", () => {
  it("writes the hash of the normalized sourceUrl at the row top level", async () => {
    const gateway = makeGateway();
    const sourceUrl = "https://Example.com/jobs/42/?utm_source=feed";
    const created = await gateway.create("jds", makeJd({ sourceUrl, sourceType: "url" }));
    expect(created.status).toBe("created");

    const expected = hashJdUrl(normalizeJdUrl(sourceUrl)!);
    const hits = await gateway.whereEquals("jds", "sourceUrlHash", expected);
    expect(hits.map((jd) => jd.meta.id)).toEqual([created.entity.meta.id]);

    // The entity read back is the pure contract shape (hash stripped).
    const stored = await gateway.get("jds", created.entity.meta.id);
    expect(stored).not.toBeNull();
    expect("sourceUrlHash" in (stored as unknown as Record<string, unknown>)).toBe(false);
  });

  it("rows without sourceUrl get the empty-string sentinel", async () => {
    const gateway = makeGateway();
    const created = await gateway.create("jds", makeJd({}));
    if (created.status !== "created") throw new Error("expected created");
    const hits = await gateway.whereEquals("jds", "sourceUrlHash", "");
    expect(hits.map((jd) => jd.meta.id)).toContain(created.entity.meta.id);
  });

  it("an update recomputes the hash when sourceUrl changes", async () => {
    const gateway = makeGateway();
    const created = await gateway.create("jds", makeJd({}));
    if (created.status !== "created") throw new Error("expected created");

    const nextUrl = "https://jobs.example.invalid/positions/7";
    const updated = { ...created.entity, sourceUrl: nextUrl, sourceType: "url" } as JD;
    const saved = await gateway.update("jds", updated, created.entity.meta.revision);
    expect(saved.status).toBe("ok");

    expect(await gateway.whereEquals("jds", "sourceUrlHash", "")).toEqual([]);
    const hits = await gateway.whereEquals("jds", "sourceUrlHash", jdSourceUrlHash({ sourceUrl: nextUrl }));
    expect(hits.map((jd) => jd.meta.id)).toEqual([created.entity.meta.id]);
  });

  it("normalized duplicates share one hash (tracking params/case/trailing slash)", async () => {
    const gateway = makeGateway();
    const a = await gateway.create(
      "jds",
      makeJd({ sourceUrl: "https://example.com/jobs/1?utm_campaign=x", sourceType: "url" }),
    );
    const b = await gateway.create(
      "jds",
      makeJd({ sourceUrl: "https://EXAMPLE.com/jobs/1/", sourceType: "url" }),
    );
    if (a.status !== "created" || b.status !== "created") throw new Error("expected created");

    const hits = await gateway.whereEquals(
      "jds",
      "sourceUrlHash",
      hashJdUrl("https://example.com/jobs/1"),
    );
    expect(hits.map((jd) => jd.meta.id).sort()).toEqual(
      [a.entity.meta.id, b.entity.meta.id].sort(),
    );
  });

  it("jds entities stay searchable after the row-shape change (title/company/rawText)", async () => {
    const gateway = makeGateway();
    await gateway.create("jds", makeJd({ rawText: "参与核心交易系统重构。" }));
    expect((await gateway.search("后端工程师", { collections: ["jds"] })).length).toBe(1);
    expect((await gateway.search("交易系统", { collections: ["jds"] })).length).toBe(1);
  });
});
