// @vitest-environment jsdom
/**
 * F06 质量矩阵自动化（M2）：四个新模板 × 语料矩阵。
 *
 * 语料为最小化内联 ResumeContent，结构对应冻结语料 fixtures：
 *   zhSingle / zhMulti  ↔ packages/contracts/fixtures/v2/common/zh-tech-resume.json
 *                         （多页版为同结构扩展：5+ 段经历、长 bullets）
 *   zhCampus            ↔ fixtures/v2/common/zh-campus-resume.json（校招结构）
 *   en                  ↔ fixtures/v2/common/en-resume.json
 *   mixed               ↔ fixtures/v2/common/mixed-resume.json（中英混合字段）
 *   longFields          ↔ F05-AC05 长公司名/长链接/长文本场景（合成极值）
 *   empty               ↔ 空字段降级场景（仅姓名）
 * （web 包未依赖 @jdlens/contracts，故内联；fixture 一致性由下方
 *   “注册表与冻结 fixture 逐字段一致” 用例直接读 JSON 断言。）
 *
 * 无法自动证明、需人工证据的部分：灰度打印的实际视觉层级、真实 PDF 文本
 * 提取顺序（本文件以 DOM 顺序近似，真实提取顺序取决于 PDF 渲染器）。
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  ResumeContent,
  ResumePresentation,
} from "@jdlens/contract-client/generated";
import { buildLayoutFlow } from "@jdlens/domain";
import { buildRenderModel } from "../app/_lib/render/model";
import { ResumePaper } from "../app/_components/ResumePaper";
import { TEMPLATES, getTemplate } from "../app/_lib/templates";

afterEach(cleanup);

const NEW_TEMPLATE_IDS = [
  "template-consulting",
  "template-campus-academic",
  "template-creative-product",
  "template-international-bilingual",
] as const;

type Entry = ResumeContent["work"][number];

let seq = 0;
function entry(partial: Partial<Entry> & { title: string }): Entry {
  seq += 1;
  return {
    itemId: `item-${seq}`,
    subtitle: "",
    startDate: null,
    endDate: null,
    current: false,
    bullets: [],
    keywords: [],
    details: {},
    ...partial,
  };
}

function baseContent(): ResumeContent {
  return {
    basics: {
      fullName: "林示例",
      headline: "后端工程师",
      email: "synthetic@example.invalid",
      phone: null,
      location: "上海",
      summary: "专注于可靠的服务端工程。",
      links: [],
    },
    targetRoles: ["后端工程师"],
    work: [],
    projects: [],
    education: [],
    skills: [],
    certifications: [],
    awards: [],
    languages: [],
    customSections: [],
  };
}

function makePresentation(templateId: string, paper: "A4" | "Letter"): ResumePresentation {
  return {
    templateId,
    paper,
    appearance: {},
    sectionOrder: ["work", "projects", "education", "skills", "certifications", "awards", "languages"],
    hiddenSections: [],
  };
}

/** 中文单页（对应 zh-tech-resume.json 结构，字段值拉开以便顺序断言）。 */
function zhSingleContent(): ResumeContent {
  const content = baseContent();
  content.work.push(
    entry({
      title: "示例科技有限公司",
      subtitle: "后端工程师",
      startDate: { year: 2023, month: 1 },
      current: true,
      bullets: ["将批处理耗时从 30 分钟降至 12 分钟"],
      keywords: ["TypeScript", "Node.js"],
    }),
  );
  content.education.push(
    entry({ title: "示例大学", subtitle: "计算机科学", startDate: { year: 2019, month: 9 }, endDate: { year: 2023, month: 6 } }),
  );
  content.skills.push(entry({ title: "工程技能", bullets: ["TypeScript", "Node.js"] }));
  return content;
}

/** 中文多页：6 段工作 + 3 个项目（每条多 bullets），分页估算应超过一页。 */
function zhMultiContent(): ResumeContent {
  const content = zhSingleContent();
  for (let i = 2; i <= 6; i += 1) {
    content.work.push(
      entry({
        title: `第${i}段经历公司`,
        subtitle: "高级工程师",
        startDate: { year: 2015 + i, month: 3 },
        endDate: { year: 2017 + i, month: 12 },
        bullets: [
          `负责第 ${i} 个核心系统的架构设计与落地，覆盖订单、清算与对账三个域，建立灰度发布与回滚预案`,
          `推动第 ${i} 次可观测性改造，接入指标、日志与链路追踪，平均故障定位时间显著下降`,
          `指导 ${i + 2} 名工程师完成方案评审与拆解，建立周会机制与决策记录`,
          `沉淀第 ${i} 套架构决策记录与故障复盘模板，推广至全部门并持续迭代`,
        ],
      }),
    );
  }
  for (let i = 1; i <= 3; i += 1) {
    content.projects.push(
      entry({
        title: `开源项目 ${i}`,
        subtitle: "核心维护者",
        bullets: [
          `设计并实现第 ${i} 个插件机制，支持运行时热加载与沙箱隔离`,
          `重写文档站与示例，显著降低新贡献者的上手成本`,
          `建立版本管理与变更日志规范，发布流程全自动化`,
        ],
      }),
    );
  }
  return content;
}

/** 英文语料（对应 en-resume.json）。 */
function enContent(): ResumeContent {
  const content = baseContent();
  content.basics.fullName = "Alex Example";
  content.basics.headline = "Backend Engineer";
  content.basics.location = "Shanghai";
  content.basics.summary = "Reliable server-side engineering with contract-first APIs.";
  content.work = [
    entry({
      title: "Example Tech Co., Ltd.",
      subtitle: "Backend Engineer",
      startDate: { year: 2023, month: 1 },
      current: true,
      bullets: ["Cut batch processing time from 30 minutes to 12 minutes."],
      keywords: ["TypeScript", "Node.js"],
    }),
  ];
  content.education = [entry({ title: "Example University", subtitle: "B.Sc. Computer Science" })];
  content.skills = [entry({ title: "Engineering Skills", bullets: ["TypeScript", "Node.js"] })];
  return content;
}

/** 中英混合语料（对应 mixed-resume.json）。 */
function mixedContent(): ResumeContent {
  const content = zhSingleContent();
  content.basics.summary =
    "三年服务端经验。Experienced in observability-driven development and contract-first API design.";
  content.projects = [
    entry({
      title: "Internal Tooling Platform 内部工具平台",
      subtitle: "Owner 负责人",
      bullets: ["设计并交付插件机制。Designed the plugin mechanism end-to-end."],
    }),
  ];
  return content;
}

/** 超长字段极值：长公司名、长链接、500+ 字符 bullet。 */
function longFieldsContent(): ResumeContent {
  const content = baseContent();
  const longCompany = "一家名称特别特别长的跨国科技集团有限责任公司（华东区研发中心）";
  const longUrl = "https://portfolio.example.invalid/" + "averylongpathsegment/".repeat(8);
  const longBullet =
    "主导横跨五个团队的结算链路重构：统一订单、支付、清算、对账与账务域的数据口径，引入幂等写入、可回放事件日志与灰度切流机制，使大促期间的资金差错率下降两个数量级，并把月度对账人力从六人天压缩到半天；同时沉淀了架构决策记录与故障复盘模板，推广至全部门使用。".repeat(
      2,
    );
  content.basics.links = [{ label: "作品集", url: longUrl }];
  content.work = [
    entry({
      title: longCompany,
      subtitle: "资深后端工程师 / Tech Lead",
      startDate: { year: 2021, month: 4 },
      current: true,
      bullets: [longBullet],
      keywords: ["分布式事务", "灰度发布", "可观测性"],
    }),
  ];
  return { ...content, _long: { longCompany, longUrl, longBullet } } as ResumeContent & {
    _long: { longCompany: string; longUrl: string; longBullet: string };
  };
}

/** 空字段语料：仅姓名，无 headline/summary/任何条目。 */
function emptyContent(): ResumeContent {
  const content = baseContent();
  content.basics.headline = undefined;
  content.basics.summary = "";
  content.basics.email = null;
  content.basics.location = null;
  return content;
}

const NEW_TEMPLATES = NEW_TEMPLATE_IDS.map((id) => {
  const template = getTemplate(id);
  if (!template) throw new Error(`registry missing ${id}`);
  return template;
});

function renderPaper(content: ResumeContent, templateId: string, paper: "A4" | "Letter") {
  const model = buildRenderModel(content, makePresentation(templateId, paper));
  return { model, ...render(<ResumePaper model={model} />) };
}

function textOf(container: HTMLElement): string {
  return (container.textContent ?? "").replace(/\s+/g, "");
}

/** 断言片段按给定顺序出现在 DOM 文本中（DOM 顺序 = 语义顺序）。 */
function expectOrder(container: HTMLElement, fragments: string[]) {
  const text = textOf(container);
  let cursor = -1;
  for (const fragment of fragments) {
    const index = text.indexOf(fragment.replace(/\s+/g, ""));
    expect(index, `片段 "${fragment.slice(0, 20)}…" 应出现在 DOM 中`).toBeGreaterThan(-1);
    expect(index, `片段 "${fragment.slice(0, 20)}…" 的顺序应晚于前一片段`).toBeGreaterThan(cursor);
    cursor = index;
  }
}

describe("注册表与冻结 fixture 逐字段一致", () => {
  const FROZEN_FIELDS = [
    "id",
    "version",
    "name",
    "supportedLanguages",
    "scenarios",
    "supportedPaper",
    "rendererVersion",
    "designRationale",
    "columns",
    "density",
    "atsRisk",
  ] as const;

  for (const id of NEW_TEMPLATE_IDS) {
    it(`${id} 与 fixture 完全一致`, () => {
      const fixture = JSON.parse(
        readFileSync(
          // vitest 以 apps/web 为 cwd；import.meta.url 会被 vite 改写为 /@fs/ 形式
          resolve(process.cwd(), `../../packages/contracts/fixtures/v2/common/${id}.json`),
          "utf8",
        ),
      ) as Record<string, unknown>;
      const template = getTemplate(id);
      expect(template).toBeDefined();
      for (const field of FROZEN_FIELDS) {
        expect(template?.[field], `字段 ${field}`).toEqual(fixture[field]);
      }
    });
  }

  it("注册表覆盖六类场景且默认模板保持 template-ats", async () => {
    const { DEFAULT_TEMPLATE_ID } = await import("../app/_lib/templates");
    expect(DEFAULT_TEMPLATE_ID).toBe("template-ats");
    expect(TEMPLATES.map((t) => t.id)).toEqual([
      "template-ats",
      "template-engineering",
      "template-consulting",
      "template-campus-academic",
      "template-creative-product",
      "template-international-bilingual",
    ]);
    const scenarios = TEMPLATES.flatMap((t) => [...t.scenarios]);
    for (const scenario of [
      "ats",
      "engineering",
      "consulting",
      "campus-academic",
      "creative-product",
      "international-bilingual",
    ]) {
      expect(scenarios).toContain(scenario);
    }
  });
});

describe("四新模板 × 语料矩阵：渲染不抛错、关键字段按语义顺序出现", () => {
  const corpora = [
    { name: "中文单页", build: zhSingleContent },
    { name: "中文多页", build: zhMultiContent },
    { name: "英文", build: enContent },
    { name: "中英混合", build: mixedContent },
    { name: "超长字段", build: () => longFieldsContent() as ResumeContent },
    { name: "空字段", build: emptyContent },
  ] as const;

  for (const template of NEW_TEMPLATES) {
    for (const corpus of corpora) {
      it(`${template.id} × ${corpus.name}`, () => {
        const paper = template.supportedPaper[0] as "A4" | "Letter";
        const content = corpus.build();
        const { container, model } = renderPaper(content, template.id, paper);
        // 渲染不抛错且纸张元数据正确
        expect(container.querySelector("[data-paper]")?.getAttribute("data-paper")).toBe(paper);
        // 姓名始终呈现（空字段语料也有姓名）
        expect(textOf(container)).toContain(content.basics.fullName.replace(/\s+/g, ""));
        // 空字段语料：不产生任何空壳标题
        if (corpus.name === "空字段") {
          expect(container.querySelectorAll("h2").length).toBe(0);
          expect(textOf(container)).not.toContain("个人总结");
        } else {
          // 关键字段按出现即可（顺序断言见专门用例）
          const firstWork = content.work[0];
          if (firstWork) expect(textOf(container)).toContain(firstWork.title.replace(/\s+/g, ""));
          if (model.summary) {
            expect(textOf(container)).toContain(model.summary.replace(/\s+/g, ""));
          }
        }
      });
    }
  }
});

describe("阅读顺序（atsRisk=low 模板强制 DOM 顺序 = 语义顺序）", () => {
  it("consulting：题头 → 总结 → 模块按声明顺序", () => {
    const { container } = renderPaper(zhSingleContent(), "template-consulting", "A4");
    expectOrder(container, [
      "林示例",
      "后端工程师",
      "synthetic@example.invalid",
      "专注于可靠的服务端工程。",
      "示例科技有限公司",
      "将批处理耗时从 30 分钟降至 12 分钟",
      "示例大学",
      "工程技能",
    ]);
  });

  it("campus-academic：教育前置，其后才是工作与技能", () => {
    const { container } = renderPaper(zhSingleContent(), "template-campus-academic", "A4");
    expectOrder(container, [
      "林示例",
      "示例大学",
      "示例科技有限公司",
      "将批处理耗时从 30 分钟降至 12 分钟",
      "工程技能",
    ]);
  });

  it("international-bilingual：标题先于日期（日期栏仅视觉上靠左）", () => {
    const { container } = renderPaper(mixedContent(), "template-international-bilingual", "Letter");
    expectOrder(container, [
      "林示例",
      "synthetic@example.invalid",
      "三年服务端经验。",
      "示例科技有限公司",
      "将批处理耗时从 30 分钟降至 12 分钟",
      "2023.01",
      "Internal Tooling Platform 内部工具平台",
      "示例大学",
      "工程技能",
    ]);
  });

  it("creative-product（atsRisk=medium）：关键内容齐全但不断言严格顺序", () => {
    const { container } = renderPaper(mixedContent(), "template-creative-product", "A4");
    const text = textOf(container);
    expect(text).toContain("InternalToolingPlatform内部工具平台");
    expect(text).toContain("示例科技有限公司");
    expect(text).toContain("工程技能");
  });
});

describe("超长字段完整呈现（无截断）", () => {
  for (const template of NEW_TEMPLATES) {
    it(`${template.id} 长公司名/长链接/长 bullet 全文出现`, () => {
      const paper = template.supportedPaper[0] as "A4" | "Letter";
      const content = longFieldsContent();
      const { _long } = content as ResumeContent & {
        _long: { longCompany: string; longUrl: string; longBullet: string };
      };
      const { container } = renderPaper(content, template.id, paper);
      const text = textOf(container);
      expect(text).toContain(_long.longCompany.replace(/\s+/g, ""));
      expect(text).toContain(`作品集:${_long.longUrl}`.replace(/\s+/g, ""));
      expect(text).toContain(_long.longBullet.replace(/\s+/g, ""));
    });
  }
});

describe("空字段优雅降级", () => {
  it("无 headline/联系方式/summary 时不渲染对应区块", () => {
    for (const template of NEW_TEMPLATES) {
      const paper = template.supportedPaper[0] as "A4" | "Letter";
      const { container } = renderPaper(emptyContent(), template.id, paper);
      expect(container.querySelectorAll("h2").length).toBe(0);
      expect(textOf(container)).not.toContain("个人总结");
      expect(textOf(container)).toContain("林示例");
    }
  });

  it("条目无 bullets/keywords 时不产生空列表", () => {
    const content = zhSingleContent();
    content.work[0]!.bullets = [];
    content.work[0]!.keywords = [];
    for (const template of NEW_TEMPLATES) {
      const paper = template.supportedPaper[0] as "A4" | "Letter";
      const { container } = renderPaper(content, template.id, paper);
      const workHeading = Array.from(container.querySelectorAll("h3")).find((h) =>
        (h.textContent ?? "").includes("示例科技有限公司"),
      );
      expect(workHeading).toBeTruthy();
      const item = workHeading!.closest("li")!;
      expect(item.querySelectorAll("ul").length).toBe(0);
    }
  });
});

describe("A4/Letter 纸张与分页元数据", () => {
  it("creative-product 双纸张：data-paper 与纸宽样式正确", () => {
    const content = zhSingleContent();
    const a4 = renderPaper(content, "template-creative-product", "A4");
    const letter = renderPaper(content, "template-creative-product", "Letter");
    expect(a4.container.querySelector("[data-paper]")?.getAttribute("data-paper")).toBe("A4");
    expect(letter.container.querySelector("[data-paper]")?.getAttribute("data-paper")).toBe("Letter");
    const a4Page = a4.container.querySelector("[data-paper]") as HTMLElement;
    const letterPage = letter.container.querySelector("[data-paper]") as HTMLElement;
    expect(a4Page.style.width).toBe("210mm");
    expect(letterPage.style.width).toBe("215.9mm");
  });

  it("单纸张模板的 supportedPaper 与 fixture 一致（选择器禁用态的依据）", () => {
    expect(getTemplate("template-consulting")?.supportedPaper).toEqual(["A4"]);
    expect(getTemplate("template-campus-academic")?.supportedPaper).toEqual(["A4"]);
    expect(getTemplate("template-international-bilingual")?.supportedPaper).toEqual(["Letter"]);
    expect(getTemplate("template-creative-product")?.supportedPaper).toEqual(["A4", "Letter"]);
  });

  it("中文多页语料：分页估算在 A4 与 Letter 下均 ≥ 2 页", () => {
    const content = zhMultiContent();
    const BASICS_LINES = 6; // 与 PreviewClient 的题头估算一致
    const LINES_PER_PAGE = { A4: 46, Letter: 44 }; // domain/layout.ts 默认值
    for (const paper of ["A4", "Letter"] as const) {
      const flow = buildLayoutFlow(content, makePresentation("template-creative-product", paper));
      const total = flow.reduce((sum, node) => sum + node.lines, BASICS_LINES);
      expect(Math.ceil(total / LINES_PER_PAGE[paper])).toBeGreaterThanOrEqual(2);
    }
  });
});

describe("未知 templateId 回退", () => {
  it("回退到 template-ats 渲染并 console.warn，不崩溃", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = renderPaper(zhSingleContent(), "template-does-not-exist", "A4");
    expect(textOf(container)).toContain("林示例");
    expect(textOf(container)).toContain("示例科技有限公司");
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});
