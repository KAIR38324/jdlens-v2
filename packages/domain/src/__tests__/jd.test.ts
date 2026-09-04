/**
 * F07 JD domain rules: URL normalization/hash,正文相似度, entity builders,
 * analysis diff/apply with the source=user protection guard (F07-AC01..AC05).
 */
import { describe, expect, it } from "vitest";
import type {
  JdAnalysisFieldEvidence,
  JdAnalysisResult,
  JdFetchResult,
  JdFieldEvidence,
} from "@jdlens/contract-client/generated";
import {
  JD_TEXT_SIMILARITY_THRESHOLD,
  analysisToFieldEvidence,
  applyJdAnalysis,
  buildConfirmedFields,
  buildJdFromFetch,
  buildJdFromManual,
  buildJdFromPaste,
  diffJdAnalysis,
  fieldSource,
  flattenAnalysisFields,
  hashJdUrl,
  isFetchableUrl,
  isUserEditedField,
  jdSourceUrlHash,
  jdTextSimilarity,
  normalizeJdUrl,
  replaceFieldEvidence,
  userEditedEvidence,
} from "../jd.js";

const NOW = "2026-08-14T08:00:00.000Z";
const META = { id: "11111111-1111-4111-8111-111111111111", now: NOW };

function analysisEntry(overrides: Partial<JdAnalysisFieldEvidence>): JdAnalysisFieldEvidence {
  return {
    fieldPath: "/title",
    value: "后端工程师",
    confidence: 0.9,
    source: "extracted",
    evidenceText: "后端工程师",
    evidenceRange: { start: 0, end: 5, unit: "unicodeCodePoint" },
    unavailable: false,
    ...overrides,
  };
}

function analysisResult(overrides: Partial<JdAnalysisResult> = {}): JdAnalysisResult {
  return {
    title: analysisEntry({ fieldPath: "/title", value: "高级后端工程师" }),
    company: analysisEntry({ fieldPath: "/company", value: "合成公司" }),
    responsibilities: [
      analysisEntry({ fieldPath: "/responsibilities/0", value: "开发可靠服务" }),
    ],
    requirements: [analysisEntry({ fieldPath: "/requirements/0", value: "熟悉 TypeScript" })],
    preferredQualifications: [],
    hardSkills: [analysisEntry({ fieldPath: "/hardSkills/0", value: "TypeScript" })],
    softSkills: [],
    education: [],
    experienceYears: analysisEntry({
      fieldPath: "/experienceYears",
      value: { minimumYears: 3, maximumYears: null, rawText: "3 年以上" },
    }),
    languageRequirements: [],
    keywords: [analysisEntry({ fieldPath: "/keywords/0", value: "TypeScript" })],
    warnings: [],
    ...overrides,
  };
}

describe("normalizeJdUrl", () => {
  it("lowercases scheme/host and strips default ports and fragments", () => {
    expect(normalizeJdUrl("HTTPS://Example.COM:443/jobs/1#apply")).toBe("https://example.com/jobs/1");
    expect(normalizeJdUrl("http://Example.com:80/jobs/1")).toBe("http://example.com/jobs/1");
  });

  it("strips trailing slashes but keeps the root path", () => {
    expect(normalizeJdUrl("https://example.com/jobs/42///")).toBe("https://example.com/jobs/42");
    expect(normalizeJdUrl("https://example.com")).toBe("https://example.com/");
  });

  it("drops utm_* and known tracking params, keeps and sorts the rest", () => {
    expect(
      normalizeJdUrl("https://example.com/j?utm_source=feed&positionId=9&utm_campaign=x&b=2&a=1"),
    ).toBe("https://example.com/j?a=1&b=2&positionId=9");
  });

  it("rejects non-http(s) schemes and unparseable input", () => {
    expect(normalizeJdUrl("ftp://example.com/jobs/1")).toBeNull();
    expect(normalizeJdUrl("file:///etc/passwd")).toBeNull();
    expect(normalizeJdUrl("not a url")).toBeNull();
    expect(isFetchableUrl("https://example.com/j")).toBe(true);
    expect(isFetchableUrl("ftp://example.com")).toBe(false);
  });
});

describe("hashJdUrl / jdSourceUrlHash", () => {
  it("is deterministic and normalization-insensitive", () => {
    const a = hashJdUrl(normalizeJdUrl("https://Example.com/jobs/1/?utm_source=x")!);
    const b = hashJdUrl(normalizeJdUrl("https://example.com/jobs/1")!);
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{8}$/);
  });

  it("distinct urls hash differently; missing url yields the empty sentinel", () => {
    const a = hashJdUrl(normalizeJdUrl("https://example.com/jobs/1")!);
    const b = hashJdUrl(normalizeJdUrl("https://example.com/jobs/2")!);
    expect(a).not.toBe(b);
    expect(jdSourceUrlHash({ sourceUrl: null })).toBe("");
    expect(jdSourceUrlHash({ sourceUrl: "https://Example.com/Jobs/1?utm_medium=m" })).toBe(
      hashJdUrl("https://example.com/Jobs/1"),
    );
  });
});

describe("jdTextSimilarity", () => {
  const body =
    "负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验，参与核心交易系统重构。";

  it("scores near-verbatim reposts above the threshold", () => {
    const repost = `${body}  期待你的加入！`;
    const score = jdTextSimilarity(body, repost);
    expect(score).toBeGreaterThanOrEqual(JD_TEXT_SIMILARITY_THRESHOLD);
  });

  it("scores different roles below the threshold", () => {
    const other = "负责市场推广活动策划，要求熟悉品牌传播与数据分析，统筹线上线下渠道。";
    expect(jdTextSimilarity(body, other)).toBeLessThan(JD_TEXT_SIMILARITY_THRESHOLD);
  });

  it("handles empty inputs honestly", () => {
    expect(jdTextSimilarity("", "")).toBe(1);
    expect(jdTextSimilarity(body, "")).toBe(0);
  });
});

describe("buildJdFromPaste", () => {
  it("saves without AI: parseStatus=raw, sourceType=paste, defaults filled", () => {
    const jd = buildJdFromPaste({ ...META, rawText: "  岗位正文  " });
    expect(jd.parseStatus).toBe("raw");
    expect(jd.sourceType).toBe("paste");
    expect(jd.sourceUrl).toBeNull();
    expect(jd.rawText).toBe("岗位正文");
    expect(jd.title).toBe("未命名岗位");
    expect(jd.company).toBe("未填写公司");
    expect(jd.confidence).toBe(0);
    expect(jd.evidence).toEqual([]);
  });

  it("records user-supplied title/company as source=user evidence", () => {
    const jd = buildJdFromPaste({ ...META, rawText: "正文", title: "后端工程师", company: "合成公司" });
    expect(jd.title).toBe("后端工程师");
    expect(isUserEditedField(jd.evidence, "title")).toBe(true);
    expect(fieldSource(jd.evidence, "company")).toBe("user");
  });
});

describe("buildJdFromFetch", () => {
  const fetchResult: JdFetchResult = {
    requestedUrl: "https://jobs.example.invalid/p/1",
    finalUrl: "https://jobs.example.invalid/p/1",
    canonicalUrl: "https://jobs.example.invalid/positions/1",
    titleCandidates: ["后端工程师"],
    text: "负责 Node.js 服务开发。",
    contentType: "text/html",
    fetchedAt: NOW,
    redirectCount: 0,
    warnings: [],
  };

  it("prefers canonicalUrl and carries fetch warnings; still parseStatus=raw", () => {
    const jd = buildJdFromFetch({ ...META, result: fetchResult, title: "后端工程师", company: "合成公司" });
    expect(jd.sourceType).toBe("url");
    expect(jd.sourceUrl).toBe("https://jobs.example.invalid/positions/1");
    expect(jd.parseStatus).toBe("raw");
    expect(jdSourceUrlHash(jd)).not.toBe("");
  });

  it("falls back to finalUrl when canonicalUrl is null", () => {
    const jd = buildJdFromFetch({
      ...META,
      result: { ...fetchResult, canonicalUrl: null },
      title: "后端工程师",
    });
    expect(jd.sourceUrl).toBe("https://jobs.example.invalid/p/1");
  });
});

describe("buildJdFromManual", () => {
  it("marks every populated field as source=user and stays parseStatus=raw", () => {
    const jd = buildJdFromManual({
      ...META,
      title: "前端工程师",
      company: "合成公司",
      rawText: "手工录入的岗位正文。",
      location: "上海",
      employmentType: "全职",
      seniority: "中级",
      department: "平台组",
      salaryRange: { minimum: 20, maximum: 35, currency: "CNY", period: "month" },
      responsibilities: ["组件库建设", ""],
      hardSkills: ["React", "TypeScript"],
      experienceYears: { minimumYears: 2, maximumYears: 5, rawText: "2-5 年" },
    });
    expect(jd.sourceType).toBe("manual");
    expect(jd.parseStatus).toBe("raw");
    expect(jd.location).toBe("上海");
    expect(jd.responsibilities).toEqual(["组件库建设"]); // empty lines dropped
    expect(isUserEditedField(jd.evidence, "hardSkills")).toBe(true);
    expect(isUserEditedField(jd.evidence, "salaryRange")).toBe(true);
    expect(isUserEditedField(jd.evidence, "experienceYears")).toBe(true);
    // One evidence entry per list item (item-level pinpointing survives).
    expect(jd.evidence.filter((e) => e.fieldPath.startsWith("/hardSkills/")).length).toBe(2);
  });
});

describe("analysis evidence projection", () => {
  it("analysisToFieldEvidence passes sources through and defaults optionals", () => {
    const converted = analysisToFieldEvidence([
      analysisEntry({ source: "inferred", evidenceText: undefined, evidenceRange: undefined }),
    ]);
    expect(converted[0]).toMatchObject({
      source: "inferred",
      evidenceText: null,
      evidenceRange: null,
      unavailable: false,
    });
  });

  it("flattenAnalysisFields covers scalars, arrays and experienceYears in stable order", () => {
    const flat = flattenAnalysisFields(analysisResult());
    expect(flat.map((e) => e.fieldPath)).toEqual([
      "/title",
      "/company",
      "/responsibilities/0",
      "/requirements/0",
      "/hardSkills/0",
      "/experienceYears",
      "/keywords/0",
    ]);
  });
});

describe("diffJdAnalysis", () => {
  it("flags changed fields and protects source=user fields (F07-AC05)", () => {
    const jd = buildJdFromPaste({ ...META, rawText: "正文", title: "我改过的标题" });
    const diffs = diffJdAnalysis(jd, analysisResult());
    const byField = new Map(diffs.map((d) => [d.field, d]));

    const title = byField.get("title")!;
    expect(title.protectedUserEdit).toBe(true);
    expect(title.currentSource).toBe("user");
    expect(title.changed).toBe(true); // "我改过的标题" vs "高级后端工程师"

    const hardSkills = byField.get("hardSkills")!;
    expect(hardSkills.protectedUserEdit).toBe(false);
    expect(hardSkills.candidateValue).toEqual(["TypeScript"]);
    expect(hardSkills.changed).toBe(true);

    const softSkills = byField.get("softSkills")!;
    expect(softSkills.candidateUnavailable).toBe(true); // empty candidate array
  });
});

describe("applyJdAnalysis", () => {
  it("never overwrites user fields even when adopted; adopted fields replace value+evidence", () => {
    const jd = buildJdFromPaste({ ...META, rawText: "正文", title: "我的标题", company: "我的公司" });
    const result = analysisResult();
    const next = applyJdAnalysis(jd, result, [
      "/title", // user-protected: must be ignored
      "/company", // user-protected: must be ignored
      "/hardSkills",
      "/requirements",
      "/experienceYears",
      "/keywords",
    ]);

    expect(next.title).toBe("我的标题");
    expect(next.company).toBe("我的公司");
    expect(next.hardSkills).toEqual(["TypeScript"]);
    expect(next.requirements).toEqual(["熟悉 TypeScript"]);
    expect(next.experienceYears).toEqual({ minimumYears: 3, maximumYears: null, rawText: "3 年以上" });

    // Evidence: user entries kept for title/company; adopted fields re-sourced.
    expect(isUserEditedField(next.evidence, "title")).toBe(true);
    const skillEvidence = next.evidence.find((e) => e.fieldPath === "/hardSkills/0")!;
    expect(skillEvidence.source).toBe("extracted");
    expect(skillEvidence.evidenceText).toBe("后端工程师");
    expect(next.parseStatus).toBe("analyzed");
    expect(next.confidence).toBeGreaterThan(0);
  });

  it("marks parseStatus=partial when the analysis had unavailable fields", () => {
    const jd = buildJdFromPaste({ ...META, rawText: "正文" });
    const result = analysisResult({
      experienceYears: analysisEntry({
        fieldPath: "/experienceYears",
        source: "unavailable",
        unavailable: true,
        value: undefined,
      }),
    });
    const next = applyJdAnalysis(jd, result, ["/title", "/company"]);
    expect(next.parseStatus).toBe("partial");
  });

  it("returns the JD unchanged (no status/confidence rewrite) when nothing was applied", () => {
    const jd = buildJdFromPaste({ ...META, rawText: "正文", title: "我的标题" });
    const result = analysisResult();
    const next = applyJdAnalysis(jd, result, ["/title"]); // only the protected field
    expect(next.parseStatus).toBe("raw");
    expect(next.title).toBe("我的标题");
    expect(next.confidence).toBe(0);
  });
});

describe("user edit evidence helpers", () => {
  it("userEditedEvidence emits per-item entries for arrays", () => {
    expect(userEditedEvidence("hardSkills", ["React", "Vue"])).toEqual([
      expect.objectContaining({ fieldPath: "/hardSkills/0", source: "user", value: "React" }),
      expect.objectContaining({ fieldPath: "/hardSkills/1", source: "user", value: "Vue" }),
    ]);
    expect(userEditedEvidence("title", "新标题")).toEqual([
      expect.objectContaining({ fieldPath: "/title", source: "user" }),
    ]);
  });

  it("replaceFieldEvidence swaps a field's entries without touching others", () => {
    const existing: JdFieldEvidence[] = [
      analysisEntry({ fieldPath: "/title", source: "extracted" }),
      analysisEntry({ fieldPath: "/hardSkills/0", source: "extracted" }),
    ];
    const next = replaceFieldEvidence(existing, "hardSkills", userEditedEvidence("hardSkills", ["Go"]));
    expect(next.map((e) => `${e.fieldPath}:${e.source}`)).toEqual([
      "/title:extracted",
      "/hardSkills/0:user",
    ]);
  });
});

describe("buildConfirmedFields（M2-FE-A03：冻结契约只表达标量）", () => {
  it("只发送标量 source=user 字段；数组/对象绝不 JSON 序列化伪装成标量", () => {
    const jd = buildJdFromManual({
      ...META,
      title: "前端工程师",
      company: "合成公司",
      rawText: "正文",
      hardSkills: ["React", "TypeScript"],
      responsibilities: ["负责前端架构"],
      experienceYears: { minimumYears: 3, maximumYears: 5, rawText: "3-5 年" },
    });
    const confirmed = buildConfirmedFields(jd);
    // 标量字段正常发送
    expect(confirmed.title).toBe("前端工程师");
    expect(confirmed.company).toBe("合成公司");
    // 数组/对象字段一律不发送（修复前：被 JSON.stringify 后触发后端 502）
    expect(confirmed.hardSkills).toBeUndefined();
    expect(confirmed.responsibilities).toBeUndefined();
    expect(confirmed.experienceYears).toBeUndefined();
    // 发送值全部是契约允许的 primitive
    for (const value of Object.values(confirmed)) {
      expect(["string", "number", "boolean"].includes(typeof value) || value === null).toBe(true);
    }
  });

  it("混合编辑：标量进入 confirmedFields，数组/对象由 source=user 保护兜底", () => {
    const jd = buildJdFromManual({
      ...META,
      title: "我的确认标题",
      company: "合成公司",
      rawText: "正文",
      hardSkills: ["用户确认的技能"],
      experienceYears: { minimumYears: 8, maximumYears: null, rawText: "8 年以上" },
    });
    const confirmed = buildConfirmedFields(jd);
    expect(confirmed).toEqual({ title: "我的确认标题", company: "合成公司" });
    // 数组/对象字段虽未发送，但 source=user 证据仍在，差异审核默认保护。
    expect(isUserEditedField(jd.evidence, "hardSkills")).toBe(true);
    expect(isUserEditedField(jd.evidence, "experienceYears")).toBe(true);
  });
});
