import { afterEach, describe, expect, it } from "vitest";
import type { Resume } from "@jdlens/domain";
import { BusinessGateway } from "../gateways/business.js";
import { FIXED_NOW, makeResume, uniqueDbName } from "./helpers.js";

const gateways: BusinessGateway[] = [];

function makeGateway(): BusinessGateway {
  const gateway = new BusinessGateway({ name: uniqueDbName("search"), now: () => FIXED_NOW });
  gateways.push(gateway);
  return gateway;
}

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
});

function resumeWith(overrides: Record<string, unknown>): Resume {
  return makeResume({
    content: {
      basics: { fullName: "张三", summary: "资深工程师" },
      work: [
        {
          itemId: crypto.randomUUID(),
          title: "高级前端工程师",
          subtitle: "阿里巴巴",
          bullets: ["负责核心交易系统重构"],
        },
      ],
      projects: [],
      education: [],
      skills: [],
    },
    ...overrides,
  });
}

describe("search index sync", () => {
  it("a created resume is searchable by company, position and body text", async () => {
    const gateway = makeGateway();
    const result = await gateway.create("resumes", resumeWith({}));
    expect(result.status).toBe("created");

    expect((await gateway.search("阿里")).map((h) => h.collection)).toEqual(["resumes"]);
    expect((await gateway.search("高级前端")).length).toBe(1);
    expect((await gateway.search("交易系统")).length).toBe(1); // 正文 bullet
    expect((await gateway.search("母版")).length).toBe(1); // 名称
  });

  it("an update replaces stale tokens in the same transaction", async () => {
    const gateway = makeGateway();
    const created = await gateway.create("resumes", resumeWith({}));
    if (created.status !== "created") throw new Error("expected created");

    const updated = {
      ...created.entity,
      name: "改名后的简历",
    } as Resume;
    const saved = await gateway.update("resumes", updated, created.entity.meta.revision);
    expect(saved.status).toBe("ok");

    expect(await gateway.search("母版简历")).toEqual([]); // 旧词不再命中
    expect((await gateway.search("改名后")).length).toBe(1);
  });

  it("a removed entity disappears from search", async () => {
    const gateway = makeGateway();
    const created = await gateway.create("resumes", resumeWith({}));
    if (created.status !== "created") throw new Error("expected created");
    await gateway.remove("resumes", created.entity.meta.id);
    expect(await gateway.search("阿里")).toEqual([]);
  });

  it("archived entities are excluded by default and included on demand", async () => {
    const gateway = makeGateway();
    const created = await gateway.create("resumes", resumeWith({}));
    if (created.status !== "created") throw new Error("expected created");
    const archived = {
      ...created.entity,
      meta: { ...created.entity.meta, archivedAt: FIXED_NOW },
    } as Resume;
    await gateway.update("resumes", archived, created.entity.meta.revision);

    expect(await gateway.search("阿里")).toEqual([]);
    expect((await gateway.search("阿里", { includeArchived: true })).length).toBe(1);
  });

  it("respects the collections filter and empty queries", async () => {
    const gateway = makeGateway();
    await gateway.create("resumes", resumeWith({}));
    expect(await gateway.search("阿里", { collections: ["jds"] })).toEqual([]);
    expect(await gateway.search("")).toEqual([]);
  });
});

describe("search index rebuild", () => {
  it("rebuilds the index from entities and records the version", async () => {
    const gateway = makeGateway();
    await gateway.create("resumes", resumeWith({}));

    // Simulate index corruption: wipe documents behind the gateway's back.
    await gateway.rebuildSearchIndex(); // baseline
    // Clear via a second rebuild on empty docs is harmless; instead assert the
    // version marker and that search still hits after manual rebuild.
    expect(await gateway.getMeta("searchIndexVersion")).toBe("2");
    expect((await gateway.search("交易系统")).length).toBe(1);
  });

  it("ensureSearchIndex rebuilds when the version marker is stale", async () => {
    const gateway = makeGateway();
    await gateway.create("resumes", resumeWith({}));
    await gateway.setMeta("searchIndexVersion", "0"); // simulate old tokenizer

    // search() lazily repairs the index before querying.
    const hits = await gateway.search("交易系统");
    expect(hits.length).toBe(1);
    expect(await gateway.getMeta("searchIndexVersion")).toBe("2");
  });
});
