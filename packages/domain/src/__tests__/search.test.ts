import { describe, expect, it } from "vitest";
import {
  buildSearchTokens,
  documentMatches,
  queryTokens,
  tokenize,
} from "../search.js";

describe("tokenize", () => {
  it("splits latin text into lowercase word tokens", () => {
    expect(tokenize("Senior TypeScript Engineer")).toEqual(["senior", "typescript", "engineer"]);
  });

  it("tokenizes CJK text into bigrams", () => {
    expect(tokenize("阿里巴巴")).toEqual(["阿里", "里巴", "巴巴"]);
  });

  it("keeps single CJK characters as single tokens", () => {
    expect(tokenize("张 三")).toEqual(["张", "三"]);
  });

  it("drops length-1 latin fragments", () => {
    expect(tokenize("C++ 开发")).toEqual(["开发"]);
  });

  it("handles mixed text and dedupes", () => {
    const tokens = tokenize("React react 前端前端");
    expect(tokens).toContain("react");
    expect(tokens.filter((t) => t === "前端")).toHaveLength(1);
  });

  it("returns [] for empty input", () => {
    expect(tokenize("")).toEqual([]);
  });
});

describe("documentMatches", () => {
  const doc = tokenize("阿里巴巴 高级前端工程师 TypeScript");

  it("matches every query token by prefix", () => {
    expect(documentMatches(doc, "阿里")).toBe(true);
    expect(documentMatches(doc, "type")).toBe(true);
    expect(documentMatches(doc, "阿里 type")).toBe(true);
  });

  it("single CJK char matches a bigram prefix", () => {
    expect(documentMatches(doc, "阿")).toBe(true);
  });

  it("rejects when any query token misses", () => {
    expect(documentMatches(doc, "阿里 java")).toBe(false);
  });

  it("empty query matches nothing", () => {
    expect(documentMatches(doc, "")).toBe(false);
  });
});

describe("buildSearchTokens", () => {
  const resume = {
    name: "母版简历",
    targetRoles: ["前端工程师"],
    content: {
      basics: { fullName: "张三", summary: "五年经验" },
      work: [
        {
          itemId: "1",
          title: "高级前端工程师",
          subtitle: "阿里巴巴",
          bullets: ["负责核心交易系统"],
        },
      ],
      projects: [],
      education: [],
      skills: [{ itemId: "2", title: "TypeScript", bullets: [] }],
    },
  };

  it("covers name, target roles, company, position and body", () => {
    const tokens = buildSearchTokens("resumes", resume);
    expect(documentMatches(tokens, "母版")).toBe(true);
    expect(documentMatches(tokens, "阿里")).toBe(true); // 公司
    expect(documentMatches(tokens, "高级前端")).toBe(true); // 岗位
    expect(documentMatches(tokens, "交易系统")).toBe(true); // 正文 bullet
    expect(documentMatches(tokens, "typescript")).toBe(true); // 技能
  });

  it("covers JD title/company/rawText", () => {
    const tokens = buildSearchTokens("jds", {
      title: "前端工程师",
      company: "字节跳动",
      rawText: "负责 Web 性能优化",
    });
    expect(documentMatches(tokens, "字节")).toBe(true);
    expect(documentMatches(tokens, "性能")).toBe(true);
  });

  it("covers application company/position/notes", () => {
    const tokens = buildSearchTokens("applications", {
      company: "美团",
      position: "前端",
      notes: "猎头推荐",
    });
    expect(documentMatches(tokens, "美团")).toBe(true);
    expect(documentMatches(tokens, "猎头")).toBe(true);
  });

  it("returns [] for non-searchable collections", () => {
    expect(buildSearchTokens("viewConfigs", { scope: "x" })).toEqual([]);
  });

  it("queryTokens shares the tokenizer", () => {
    expect(queryTokens("阿里巴巴")).toEqual(tokenize("阿里巴巴"));
  });
});
