// @vitest-environment jsdom
/**
 * 正式模板质量矩阵（F06）。
 *
 * 语料为最小化内联 ResumeContent（与冻结 fixtures 结构对应）：
 *   standard / long / english / mixed / empty。
 *
 * 覆盖：
 * - 注册表完整性：正式 ID 唯一、元信息完整、六类场景全覆盖、默认模板；
 * - 旧 ID 兼容映射：六个 template-* 确定性映射、未知 ID 安全回退、存储值不被改写；
 * - 全部模板 × 5 语料：渲染不抛错、空字段不产生空壳标题、用户文本字段守恒
 *   （姓名/头衔/总结/联系/条目标题/副标题/bullets/keywords 全部可见，禁止
 *   「模板不支持所以不渲染」的静默丢失）；
 * - 语义等价：切换模板时 RenderModel 正文与 base 逐字段一致（模板只改表现）；
 * - 阅读顺序：单栏低风险模板 DOM 顺序 = 语义顺序；
 * - 派生数据诚实性：领御统计带来自真实字段、没有的数据不显示；
 *   增长看板无 % 指标时横带隐藏；同衡单一语言内容诚实降级单栏、双语内容
 *   只分区不翻译。
 *
 * 灰度打印的实际视觉层级与真实 PDF 文本提取顺序需人工/e2e 证据，见交付报告。
 */
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  ResumeContent,
  ResumePresentation,
} from "@jdlens/contract-client/generated";
import { buildRenderModel } from "../app/_lib/render/model";
import {
  containsCJK,
  firstNumberFragment,
  formatDateRangeEn,
  percentFragment,
  splitBilingual,
} from "../app/_lib/render/lang";
import { planBilingualTwin } from "../app/_components/templates/BilingualTwinTemplate";
import { ResumePaper } from "../app/_components/ResumePaper";
import {
  DEFAULT_TEMPLATE_ID,
  LEGACY_TEMPLATE_MAP,
  TEMPLATES,
  atsRiskNotice,
  getTemplate,
  isLegacyTemplateId,
  isOfficialTemplateId,
  resolveTemplateId,
  templateMetaLine,
} from "../app/_lib/templates";

afterEach(cleanup);

/** TEMPLATE-CATALOG.md 一览表的权威口径（名称/栏数/ATS 风险）。 */
const CATALOG: Array<{ id: string; name: string; columns: 1 | 2; atsRisk: string }> = [
  { id: "inkline-ats", name: "墨线 ATS", columns: 1, atsRisk: "low" },
  { id: "classic-balance", name: "衡仪经典", columns: 1, atsRisk: "low" },
  { id: "han-elegant", name: "雅正文韵", columns: 1, atsRisk: "low" },
  { id: "stack-ledger", name: "技档清单", columns: 2, atsRisk: "low" },
  { id: "arch-blueprint", name: "架构图谱", columns: 2, atsRisk: "low" },
  { id: "lead-vista", name: "领御", columns: 1, atsRisk: "low" },
  { id: "consult-narrative", name: "析策", columns: 1, atsRisk: "low" },
  { id: "product-case", name: "产品案", columns: 2, atsRisk: "low" },
  { id: "growth-pulse", name: "增长看板", columns: 1, atsRisk: "low" },
  { id: "sales-compass", name: "业绩罗盘", columns: 2, atsRisk: "low" },
  { id: "campus-origin", name: "启程", columns: 1, atsRisk: "low" },
  { id: "scholar-record", name: "学术志", columns: 1, atsRisk: "low" },
  { id: "global-english", name: "寰文", columns: 1, atsRisk: "low" },
  { id: "bilingual-twin", name: "同衡", columns: 2, atsRisk: "medium" },
  { id: "portfolio-folio", name: "作品辑", columns: 1, atsRisk: "medium" },
  { id: "qingjian-apply", name: "网申单栏", columns: 1, atsRisk: "low" },
  { id: "campus-jade", name: "校招实习", columns: 1, atsRisk: "low" },
  { id: "career-chronicle", name: "社招时间轴", columns: 1, atsRisk: "medium" },
  { id: "engineering-dossier", name: "研发技术", columns: 1, atsRisk: "low" },
  { id: "impact-brief", name: "项目成果", columns: 1, atsRisk: "low" },
  { id: "designer-portfolio", name: "作品集式简历（白底）", columns: 2, atsRisk: "medium" },
  { id: "designer-portfolio-clay", name: "作品集式简历（陶土配色）", columns: 2, atsRisk: "medium" },
];

const ALL_IDS = CATALOG.map((entry) => entry.id);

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

/** 标准中文语料（单页量级）。 */
function standardContent(): ResumeContent {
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
  content.projects.push(
    entry({
      title: "内部工具平台",
      subtitle: "Owner 负责人",
      bullets: ["设计并交付插件机制，覆盖率提升 40%"],
      keywords: ["插件机制"],
    }),
  );
  content.education.push(
    entry({ title: "示例大学", subtitle: "计算机科学", startDate: { year: 2019, month: 9 }, endDate: { year: 2023, month: 6 } }),
  );
  content.skills.push(entry({ title: "工程技能", bullets: ["TypeScript", "Node.js"], keywords: ["分布式事务"] }));
  (content.languages ??= []).push(entry({ title: "英语", subtitle: "流利" }));
  return content;
}

/** 长内容：5+ 段经历多 bullets（两页量级）。 */
function longContent(): ResumeContent {
  const content = standardContent();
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
        ],
      }),
    );
  }
  for (let i = 1; i <= 4; i += 1) {
    content.projects.push(
      entry({
        title: `开源项目 ${i}`,
        subtitle: "核心维护者",
        bullets: [`设计并实现第 ${i} 个插件机制，支持运行时热加载与沙箱隔离`],
        keywords: [`plugin-${i}`],
      }),
    );
  }
  return content;
}

/** 英文语料。 */
function englishContent(): ResumeContent {
  const content = baseContent();
  content.basics.fullName = "Alex Example";
  content.basics.headline = "Backend Engineer";
  content.basics.summary = "Reliable server-side engineering with contract-first APIs.";
  content.work = [
    entry({
      title: "Example Tech Co., Ltd.",
      subtitle: "Backend Engineer",
      startDate: { year: 2021, month: 4 },
      current: true,
      bullets: ["Cut batch processing time from 30 minutes to 12 minutes."],
      keywords: ["TypeScript", "Node.js"],
    }),
  ];
  content.education = [entry({ title: "Example University", subtitle: "B.Sc. Computer Science" })];
  content.skills = [entry({ title: "Engineering Skills", bullets: ["TypeScript", "Node.js"] })];
  return content;
}

/** 中英混合语料（同衡双语镜像的主场景）。 */
function mixedContent(): ResumeContent {
  const content = standardContent();
  content.basics.fullName = "林知远 Alex Lin";
  content.basics.headline = "高级前端工程师 Senior Frontend Engineer";
  content.basics.summary =
    "八年大型前端团队经验。Eight years leading large frontend teams with measurable delivery outcomes.";
  content.work = [
    entry({
      title: "示例科技有限公司 Example Technology Co., Ltd.",
      subtitle: "高级前端工程师 Senior Frontend Engineer",
      startDate: { year: 2021, month: 4 },
      current: true,
      bullets: [
        "主导设计系统重建，研发效率提升 60%。Led the design-system rebuild, lifting R&D efficiency by 60%.",
        "负责跨端渲染架构。Owned the cross-platform rendering architecture.",
      ],
      keywords: ["TypeScript", "设计系统"],
    }),
  ];
  return content;
}

/** 空字段语料：仅姓名。 */
function emptyContent(): ResumeContent {
  const content = baseContent();
  content.basics.headline = undefined;
  content.basics.summary = "";
  content.basics.email = null;
  content.basics.location = null;
  return content;
}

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

/** 收集语料中所有用户文本字段（不含日期——日期是派生展示，允许 locale 重排；
 * 不含 targetRoles——求职意向不是各模板统一渲染的正文字段，仅启程/业绩罗盘展示）。 */
function userTextFragments(content: ResumeContent): string[] {
  const fragments: string[] = [
    content.basics.fullName,
    content.basics.headline ?? "",
    content.basics.summary,
    content.basics.email ?? "",
    content.basics.phone ?? "",
    content.basics.location ?? "",
    ...(content.basics.links ?? []).flatMap((link) => [link.label, link.url]),
  ];
  for (const section of [
    ...(content.work ?? []),
    ...(content.projects ?? []),
    ...(content.education ?? []),
    ...(content.skills ?? []),
    ...(content.certifications ?? []),
    ...(content.awards ?? []),
    ...(content.languages ?? []),
    ...(content.customSections ?? []).flatMap((custom) => custom.items ?? []),
  ]) {
    fragments.push(section.title, section.subtitle ?? "", ...(section.bullets ?? []), ...(section.keywords ?? []));
  }
  return fragments.filter((value) => value && value.trim().length > 0);
}

describe("正式模板注册表完整性", () => {
  it("收录完整、ID 唯一、与 TEMPLATE-CATALOG 口径一致", () => {
    expect(TEMPLATES).toHaveLength(CATALOG.length);
    const ids = TEMPLATES.map((template) => template.id);
    expect(new Set(ids).size).toBe(CATALOG.length);
    for (const expected of CATALOG) {
      const template = TEMPLATES.find((item) => item.id === expected.id);
      expect(template, expected.id).toBeDefined();
      expect(template!.name).toBe(expected.name);
      expect(template!.columns).toBe(expected.columns);
      expect(template!.atsRisk).toBe(expected.atsRisk);
    }
  });

  it("元信息完整：契约字段齐备且合法", () => {
    for (const template of TEMPLATES) {
      expect(template.id.length).toBeGreaterThan(0);
      expect(template.version.length).toBeGreaterThan(0);
      expect(template.name.length).toBeGreaterThan(0);
      expect(template.supportedLanguages.length).toBeGreaterThan(0);
      expect(template.scenarios.length).toBeGreaterThan(0);
      expect(template.supportedPaper).toEqual(["A4", "Letter"]);
      expect(template.rendererVersion).toBe("2.0.0");
      expect(template.designRationale.length).toBeGreaterThan(20);
      expect([1, 2]).toContain(template.columns);
      expect(["low", "medium", "high"]).toContain(template.density);
      expect(["low", "medium", "high"]).toContain(template.atsRisk);
      expect(template.fitNote.length).toBeGreaterThan(0);
    }
  });

  it("六类场景全覆盖且默认模板为墨线 ATS", () => {
    expect(DEFAULT_TEMPLATE_ID).toBe("inkline-ats");
    const scenarios = TEMPLATES.flatMap((template) => [...template.scenarios]);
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

  it("meta 行包含场景/语言/栏数/密度/纸张/ATS 风险", () => {
    const line = templateMetaLine(getTemplate("bilingual-twin")!);
    expect(line).toContain("国际双语");
    expect(line).toContain("双栏");
    expect(line).toContain("A4/Letter");
    expect(line).toContain("ATS 风险中等");
    expect(atsRiskNotice(getTemplate("bilingual-twin")!)).toBeTruthy();
    expect(atsRiskNotice(getTemplate("inkline-ats")!)).toBeNull();
  });

  it("名称不再出现 Synthetic 或旧占位名", () => {
    for (const template of TEMPLATES) {
      expect(template.name).not.toMatch(/synthetic/i);
      expect(template.fitNote).not.toMatch(/synthetic/i);
    }
  });
});

describe("旧 ID 兼容映射", () => {
  it("六个旧 ID 映射确定且目标均为正式模板", () => {
    expect(LEGACY_TEMPLATE_MAP).toEqual({
      "template-ats": "inkline-ats",
      "template-engineering": "stack-ledger",
      "template-consulting": "consult-narrative",
      "template-campus-academic": "campus-origin",
      "template-creative-product": "portfolio-folio",
      "template-international-bilingual": "bilingual-twin",
    });
    for (const [legacy, official] of Object.entries(LEGACY_TEMPLATE_MAP)) {
      expect(isLegacyTemplateId(legacy)).toBe(true);
      expect(isOfficialTemplateId(official)).toBe(true);
      expect(resolveTemplateId(legacy)).toBe(official);
      expect(getTemplate(legacy)!.id).toBe(official);
    }
  });

  it("正式 ID 原样解析；未知 ID 回退默认模板（不崩溃）", () => {
    expect(resolveTemplateId("inkline-ats")).toBe("inkline-ats");
    expect(resolveTemplateId("template-does-not-exist")).toBe(DEFAULT_TEMPLATE_ID);
    expect(getTemplate("template-does-not-exist")!.id).toBe(DEFAULT_TEMPLATE_ID);
    expect(isOfficialTemplateId("template-does-not-exist")).toBe(false);
  });

  it("旧 ID 渲染为映射模板且正文守恒、console 留可诊断信息", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const info = vi.spyOn(console, "info").mockImplementation(() => {});
    const content = standardContent();
    const { container } = renderPaper(content, "template-engineering", "A4");
    expect(textOf(container)).toContain("林示例");
    expect(textOf(container)).toContain("示例科技有限公司");
    for (const fragment of userTextFragments(content)) {
      expect(textOf(container)).toContain(fragment.replace(/\s+/g, ""));
    }
    expect(info).toHaveBeenCalledWith(expect.stringContaining("template-engineering"));
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
    info.mockRestore();
  });

  it("未知 ID 回退渲染并 console.warn", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container } = renderPaper(standardContent(), "template-unknown-xyz", "A4");
    expect(textOf(container)).toContain("林示例");
    expect(textOf(container)).toContain("示例科技有限公司");
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

/** 字符覆盖守恒：每个用户字符（忽略空白）在渲染结果中的数量不少于原文
 * （同衡双语镜像按脚本分区，逐字保留但不保证跨栏连续）。 */
function expectCharCoverage(container: HTMLElement, fragments: string[]) {
  const haystack = textOf(container);
  const need = new Map<string, number>();
  for (const fragment of fragments) {
    for (const ch of fragment.replace(/\s+/g, "")) {
      need.set(ch, (need.get(ch) ?? 0) + 1);
    }
  }
  const available = new Map<string, number>();
  for (const ch of haystack) available.set(ch, (available.get(ch) ?? 0) + 1);
  for (const [ch, count] of need) {
    expect(available.get(ch) ?? 0, `字符「${ch}」应被完整保留`).toBeGreaterThanOrEqual(count);
  }
}

describe("全部模板 × 语料矩阵：渲染安全与用户文本守恒", () => {
  const corpora = [
    { name: "standard", build: standardContent },
    { name: "long", build: longContent },
    { name: "english", build: englishContent },
    { name: "mixed", build: mixedContent },
    { name: "empty", build: emptyContent },
  ] as const;

  for (const template of TEMPLATES) {
    for (const corpus of corpora) {
      it(`${template.id} × ${corpus.name}`, () => {
        const content = corpus.build();
        const { container, model } = renderPaper(content, template.id, "A4");
        // 纸张元数据正确
        expect(container.querySelector("[data-paper]")?.getAttribute("data-paper")).toBe("A4");
        // 姓名始终呈现（空语料也有姓名）。同衡双语页眉以「·」连接拆分后的
        // 中文名与英文名（D1 设计），断言两个部分各自可见。
        if (template.id === "bilingual-twin") {
          const parts = splitBilingual(content.basics.fullName);
          for (const part of [parts.zh || content.basics.fullName, parts.en]) {
            if (part) expect(textOf(container)).toContain(part.replace(/\s+/g, ""));
          }
        } else {
          expect(textOf(container)).toContain(content.basics.fullName.replace(/\s+/g, ""));
        }
        if (corpus.name === "empty") {
          // 空字段：不产生任何空壳标题
          expect(container.querySelectorAll("h2").length).toBe(0);
          expect(textOf(container)).not.toContain("个人总结");
        } else {
          // 用户文本字段守恒：每个非空字段都必须可见（禁止静默丢失）。
          // 同衡双语镜像按脚本分区，混排语料用字符覆盖守恒；其余模板逐字段连续守恒。
          if (template.id === "bilingual-twin" && corpus.name === "mixed") {
            expectCharCoverage(container, userTextFragments(content));
          } else {
            for (const fragment of userTextFragments(content)) {
              expect(
                textOf(container),
                `${template.id} 应完整呈现「${fragment.slice(0, 24)}」`,
              ).toContain(fragment.replace(/\s+/g, ""));
            }
            if (model.summary) {
              expect(textOf(container)).toContain(model.summary.replace(/\s+/g, ""));
            }
          }
        }
      });
    }
  }

  it("全部模板支持 Letter 渲染", () => {
    const content = standardContent();
    for (const template of TEMPLATES) {
      const { container } = renderPaper(content, template.id, "Letter");
      expect(
        container.querySelector("[data-paper]")?.getAttribute("data-paper"),
        `${template.id} Letter`,
      ).toBe("Letter");
    }
  });

  it("超长字段（长公司名/长链接/长 bullet）全文呈现无截断", () => {
    const content = baseContent();
    const longCompany = "一家名称特别特别长的跨国科技集团有限责任公司（华东区研发中心）";
    const longUrl = "https://portfolio.example.invalid/" + "averylongpathsegment/".repeat(8);
    const longBullet =
      "主导横跨五个团队的结算链路重构：统一订单、支付、清算、对账与账务域的数据口径，引入幂等写入、可回放事件日志与灰度切流机制，使大促期间的资金差错率下降两个数量级。".repeat(2);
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
    for (const template of TEMPLATES) {
      const { container } = renderPaper(content, template.id, "A4");
      const text = textOf(container);
      expect(text).toContain(longCompany.replace(/\s+/g, ""));
      expect(text).toContain("作品集");
      expect(text).toContain(longUrl);
      expect(text).toContain(longBullet.replace(/\s+/g, ""));
    }
  });
});

describe("切换模板的语义等价（只改表现，不动正文）", () => {
  it("全部模板的 RenderModel 正文与 base 逐字段一致", () => {
    const content = longContent();
    const base = buildRenderModel(content, makePresentation("inkline-ats", "A4"));
    for (const id of ALL_IDS) {
      const model = buildRenderModel(content, makePresentation(id, "A4"));
      expect(model.sections, `${id} sections 等价`).toEqual(base.sections);
      expect(model.contact, `${id} contact 等价`).toEqual(base.contact);
      expect(model.summary, `${id} summary 等价`).toBe(base.summary);
      expect(model.fullName, `${id} fullName 等价`).toBe(base.fullName);
      expect(model.targetRoles, `${id} targetRoles 等价`).toEqual(base.targetRoles);
      expect(model.facts, `${id} facts 等价`).toEqual(base.facts);
    }
  });
});

describe.each(["designer-portfolio", "designer-portfolio-clay"])("%s 作品集与项目证据", templateId => {
  it("突出真实的作品链接及末条量化成果，原文只出现一次", () => {
    const content = standardContent();
    const url = "https://portfolio.example.invalid/designer";
    const result = "14 → 8 分钟　单次巡检用时中位数";
    content.basics.links = [{ label: "研究记录", url: "https://notes.example.invalid" }, { label: "作品集", url }];
    content.projects[0]!.bullets = ["观察 12 次现场巡检。", result];
    content.projects.push(entry({ title: "版本重做", bullets: ["支持 Vue 3。"] }));

    const { container } = renderPaper(content, templateId, "A4");
    expect((container.textContent ?? "").split(url)).toHaveLength(2);
    const results = container.querySelectorAll("[data-portfolio-result]");
    expect(results).toHaveLength(1);
    expect(results[0]?.textContent).toBe(result);
    expect(results[0]?.querySelector("strong")?.textContent).toBe("14 → 8");
    expect(textOf(container)).toContain("支持Vue3。");
    expectOrder(container, ["作品集", url, "研究记录", "代表项目", "内部工具平台", "工作经历", "教育经历"]);
  });

  it("隐藏项目且没有联系方式时，不产生联系方式块或空栏目", () => {
    const content = standardContent();
    content.basics.email = null;
    content.basics.location = null;
    const model = buildRenderModel(content, { ...makePresentation(templateId, "Letter"), hiddenSections: ["projects"] });
    const { container } = render(<ResumePaper model={model} />);
    expect(container.querySelectorAll("[data-resume-surface], [data-portfolio-result]")).toHaveLength(0);
    expect(textOf(container)).not.toContain("代表项目");
    expect(textOf(container)).not.toContain("联系方式");
  });
});

describe("阅读顺序（单栏低风险模板 DOM 顺序 = 语义顺序）", () => {
  it("作品辑、学术志、产品案保留用户保存的教育→工作→项目顺序", () => {
    const content = standardContent();
    const presentation = makePresentation("inkline-ats", "A4");
    presentation.sectionOrder = ["education", "work", "projects", "skills", "certifications", "awards", "languages"];
    for (const id of ["portfolio-folio", "scholar-record", "product-case"]) {
      const model = buildRenderModel(content, { ...presentation, templateId: id });
      const { container } = render(<ResumePaper model={model} />);
      expectOrder(container, ["示例大学", "示例科技有限公司", "内部工具平台"]);
      cleanup();
    }
  });
  it("inkline-ats：姓名 → 联系 → 总结 → 章节按序", () => {
    const { container } = renderPaper(standardContent(), "inkline-ats", "A4");
    expectOrder(container, [
      "林示例",
      "synthetic@example.invalid",
      "专注于可靠的服务端工程。",
      "工作经历",
      "示例科技有限公司",
      "将批处理耗时从 30 分钟降至 12 分钟",
      "项目经历",
      "内部工具平台",
      "教育经历",
      "示例大学",
      "技能",
      "工程技能",
      "语言",
      "英语",
    ]);
  });

  it("han-elegant：单栏 DOM 顺序稳定", () => {
    const { container } = renderPaper(standardContent(), "han-elegant", "A4");
    expectOrder(container, [
      "林示例",
      "专注于可靠的服务端工程。",
      "示例科技有限公司",
      "示例大学",
    ]);
  });

  it("consult-narrative：条目最后一条 bullet 作为结果仍按序出现", () => {
    const { container } = renderPaper(standardContent(), "consult-narrative", "A4");
    expectOrder(container, [
      "林示例",
      "专注于可靠的服务端工程。",
      "工作经历",
      "示例科技有限公司",
      "将批处理耗时从 30 分钟降至 12 分钟",
    ]);
  });
});

describe("派生数据的诚实性（不虚构、可追溯）", () => {
  it("从业年限使用最早开始至最晚结束，而非最长单段", () => {
    const content = baseContent();
    content.work = [
      entry({ title: "早期任职", startDate: { year: 2010, month: 1 }, endDate: { year: 2012, month: 12 } }),
      entry({ title: "后期任职", startDate: { year: 2015, month: 1 }, endDate: { year: 2021, month: 1 } }),
    ];
    expect(buildRenderModel(content, makePresentation("lead-vista", "A4")).facts.workYears).toBe(11);
  });
  it("隐藏栏目不泄露派生任职、项目和语言统计", () => {
    const presentation = makePresentation("lead-vista", "A4");
    presentation.hiddenSections = ["work", "projects", "languages"];
    const model = buildRenderModel(standardContent(), presentation);
    expect(model.facts).toEqual({ workYears: null, workCount: 0, projectCount: 0, languageCount: 0 });
    const { container } = render(<ResumePaper model={model} />);
    expect(container.textContent ?? "").not.toContain("领导力速览");
  });
  it("领御统计带：数字来自真实字段，空数据不显示", () => {
    const content = standardContent();
    content.work.push(
      entry({
        title: "早期公司",
        subtitle: "工程师",
        startDate: { year: 2016, month: 7 },
        endDate: { year: 2020, month: 12 },
        bullets: [],
      }),
    );
    const { container } = renderPaper(content, "lead-vista", "A4");
    const text = textOf(container);
    expect(text).toContain("年从业");
    expect(text).toContain("段任职");
    expect(text).toContain("个项目");
    expect(text).toContain("门语言");

    const empty = baseContent();
    const band = render(<ResumePaper model={buildRenderModel(empty, makePresentation("lead-vista", "A4"))} />);
    expect(band.container.textContent ?? "").not.toContain("领导力速览");
  });

  it("增长看板：无 % 指标时 KPI 横带隐藏", () => {
    const content = baseContent();
    content.work.push(entry({ title: "无指标公司", bullets: ["负责日常业务开发"] }));
    const { container } = renderPaper(content, "growth-pulse", "A4");
    expect(container.textContent ?? "").not.toContain("关键增长指标");
  });

  it("同衡：单一语言内容诚实降级为单栏（不造空栏、不翻译）", () => {
    const content = standardContent(); // 纯中文
    const { container } = renderPaper(content, "bilingual-twin", "A4");
    const text = textOf(container);
    // 中文内容完整保留
    expect(text).toContain("示例科技有限公司");
    expect(text).toContain("将批处理耗时从30分钟降至12分钟");
    // 不虚构英文译文
    expect(text).not.toContain("WorkExperience");
  });

  it("同衡：双语内容进入镜像模式，右栏只含真实英文部分", () => {
    const content = mixedContent();
    const model = buildRenderModel(content, makePresentation("bilingual-twin", "A4"));
    const plan = planBilingualTwin(model);
    expect(plan.bilingual).toBe(true);
    const { container } = renderPaper(content, "bilingual-twin", "A4");
    const text = textOf(container);
    expect(text).toContain("示例科技有限公司");
    expect(text).toContain("ExampleTechnologyCo.,Ltd.");
    expect(text).toContain("WorkExperience");
    // 右栏（镜像分区）绝不携带 CJK：分区不翻译，未提供的部分不虚构
    for (const section of plan.sections) {
      for (const entry of section.entries) {
        for (const field of [
          entry.en.title,
          entry.en.subtitle ?? "",
          ...entry.en.bullets,
          ...entry.en.keywords,
        ]) {
          expect(containsCJK(field), `en 栏不应含 CJK：${field.slice(0, 24)}`).toBe(false);
        }
      }
    }
    // 纯中文条目不产生任何「英文版」内容
    const projects = plan.sections.find((section) => section.sectionId === "projects")!;
    expect(
      projects.entries.every(
        (entry) => entry.en.bullets.length === 0 && entry.en.title.trim().length === 0,
      ),
    ).toBe(true);
  });
});

describe("语言工具（纯函数，可追溯）", () => {
  it("splitBilingual 只分区不翻译", () => {
    expect(splitBilingual("主导设计系统重建 Led the design system rebuild")).toEqual({
      zh: "主导设计系统重建",
      en: "Led the design system rebuild",
    });
    expect(splitBilingual("纯中文内容没有英文")).toEqual({ zh: "纯中文内容没有英文", en: "" });
    expect(splitBilingual("TypeScript Node.js 技能")).toEqual({
      zh: "技能",
      en: "TypeScript Node.js",
    });
  });

  it("percentFragment / firstNumberFragment 提取真实数字", () => {
    expect(percentFragment("研发效率提升 60%，覆盖全组")).toBe("60%");
    expect(percentFragment("没有百分比")).toBeNull();
    expect(firstNumberFragment("服务 4.2k 名用户，增长 30%")).toBe("4.2k");
    expect(firstNumberFragment("没有任何数字")).toBeNull();
  });

  it("formatDateRangeEn 输出 en-US 区间", () => {
    expect(
      formatDateRangeEn({ startDate: { year: 2021, month: 4 }, endDate: null, current: true }),
    ).toBe("Apr 2021 – Present");
    expect(
      formatDateRangeEn({ startDate: { year: 2019, month: 9 }, endDate: { year: 2023, month: 6 }, current: false }),
    ).toBe("Sep 2019 – Jun 2023");
  });
});

describe("寰文：英文简历使用 en-US 日期，中文内容不破版", () => {
  it("英文语料日期为 en-US 格式", () => {
    const { container } = renderPaper(englishContent(), "global-english", "A4");
    const text = textOf(container);
    expect(text).toContain("Apr2021–Present");
    expect(text).toContain("Profile");
  });

  it("中文语料保持中文日期且渲染完整", () => {
    const { container } = renderPaper(standardContent(), "global-english", "A4");
    const text = textOf(container);
    expect(text).toContain("2023.01");
    expect(text).toContain("示例科技有限公司");
  });
});
