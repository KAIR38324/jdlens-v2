/**
 * Duplicate-detection glue (F07-AC03): exact URL via sourceUrlHash index,
 * near-duplicate body via the domain Dice threshold, merge/copy ordering.
 */
import { describe, expect, it } from "vitest";
import type { JD } from "@jdlens/contract-client/generated";
import { jdSourceUrlHash } from "@jdlens/domain";
import type { BusinessGateway } from "@jdlens/local-data";
import { findJdDuplicates } from "../_lib/dedup";

function makeJd(overrides: Partial<JD> = {}): JD {
  return {
    meta: {
      id: crypto.randomUUID(),
      schemaVersion: "2.0.0",
      revision: 1,
      createdAt: "2026-08-14T08:00:00Z",
      updatedAt: "2026-08-14T08:00:00Z",
      archivedAt: null,
    },
    title: "后端工程师",
    company: "合成公司",
    location: null,
    sourceUrl: null,
    sourceType: "url",
    employmentType: null,
    seniority: null,
    department: null,
    salaryRange: null,
    rawText: "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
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

/** Minimal gateway stub: whereEquals/list are served from the given rows. */
function stubGateway(rows: JD[]): BusinessGateway {
  return {
    whereEquals: async (_collection: string, index: string, value: string) => {
      if (index !== "sourceUrlHash") return [];
      return rows.filter((jd) => jdSourceUrlHash(jd) === value);
    },
    list: async () => rows,
  } as unknown as BusinessGateway;
}

describe("findJdDuplicates", () => {
  it("matches an exact duplicate URL through the hash index", async () => {
    const existing = makeJd({ sourceUrl: "https://example.com/jobs/1?utm_source=feed" });
    const gateway = stubGateway([existing]);
    const matches = await findJdDuplicates(gateway, {
      sourceUrl: "https://EXAMPLE.com/jobs/1/",
      rawText: "完全不同的正文，不应触发相似度。",
    });
    expect(matches.length).toBe(1);
    expect(matches[0]!.reason).toBe("same-url");
    expect(matches[0]!.jd.meta.id).toBe(existing.meta.id);
  });

  it("matches a near-duplicate body above the threshold with its score", async () => {
    const existing = makeJd({
      rawText: "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。欢迎加入！",
    });
    const gateway = stubGateway([existing]);
    const matches = await findJdDuplicates(gateway, {
      rawText: "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
    });
    expect(matches.length).toBe(1);
    expect(matches[0]!.reason).toBe("similar-text");
    expect(matches[0]!.score).not.toBeNull();
    expect(matches[0]!.score!).toBeGreaterThanOrEqual(0.85);
  });

  it("ignores unrelated bodies and excludes the editing entity itself", async () => {
    const existing = makeJd({ rawText: "负责品牌传播与市场活动策划，统筹线上线下渠道投放。" });
    const self = makeJd({ rawText: "负责 Node.js 服务开发，要求 TypeScript。" });
    const gateway = stubGateway([existing, self]);
    const matches = await findJdDuplicates(
      gateway,
      { rawText: "负责 Node.js 服务开发，要求 TypeScript。" },
      self.meta.id,
    );
    expect(matches).toEqual([]);
  });

  it("orders same-url matches before similar-text matches", async () => {
    const urlMatch = makeJd({ sourceUrl: "https://example.com/jobs/9" });
    const textMatch = makeJd({
      rawText: "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
    });
    const gateway = stubGateway([textMatch, urlMatch]);
    const matches = await findJdDuplicates(gateway, {
      sourceUrl: "https://example.com/jobs/9",
      rawText: "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。",
    });
    expect(matches.map((m) => m.reason)).toEqual(["same-url", "similar-text"]);
  });
});
