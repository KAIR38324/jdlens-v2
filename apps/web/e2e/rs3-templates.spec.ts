import { openEditorDesign } from "./editor-chrome";
import { expect, test, type Page } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import {
  createMasterViaWizard,
  expectNoHorizontalOverflow,
  watchConsoleErrors,
} from "./helpers";

/**
 * RS3 十五套正式模板：生产渲染证据矩阵。
 *
 * 覆盖（RS3 提示词 §7）：
 * - 每模板真实生产路径（编辑器预览/只读预览共用渲染）标准整页截图（屏幕 +
 *   打印媒体仿真）；
 * - 十五模板 A4/Letter 与双栏长文分页；
 * - 密度三档（自动/舒展/标准/紧凑）切换不丢字；
 * - 同衡双语镜像：真实双语内容两页、续页双栏同时延展（无单侧大块空白）；
 * - 作品辑项目卡片网格跨页保持两列、无横向溢出；
 * - PDF 真实导出路径：A4/Letter 尺寸、文本可提取、字段与预览一致。
 *
 * 截图为 disposable 测试产物，写入 git-ignored 的 test-results/rs3-artifacts/。
 */

const OUTPUT_DIR = "test-results/rs3-artifacts";

const ALL_TEMPLATE_IDS = [
  "inkline-ats",
  "classic-balance",
  "han-elegant",
  "stack-ledger",
  "arch-blueprint",
  "lead-vista",
  "consult-narrative",
  "product-case",
  "growth-pulse",
  "sales-compass",
  "campus-origin",
  "scholar-record",
  "global-english",
  "bilingual-twin",
  "portfolio-folio",
] as const;

async function shotPaper(page: Page, name: string, index = 0) {
  await mkdir(OUTPUT_DIR, { recursive: true });
  const paper = page.locator(".pp-sheets .resume-page").nth(index);
  // Later sheets sit below the viewport; print media removes the preview chrome
  // that would otherwise cover the top of a scrolled element screenshot.
  if (index > 0) await page.emulateMedia({ media: "print" });
  try {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      try {
        await paper.screenshot({ path: `${OUTPUT_DIR}/${name}.png` });
        return;
      } catch (error) {
        // Density measurement can replace a paper node while Playwright waits for stability.
        if (!(error instanceof Error) || !error.message.includes("not attached") || attempt === 4) throw error;
        await page.waitForTimeout(200);
      }
    }
  } finally {
    if (index > 0) await page.emulateMedia({ media: "screen" });
  }
}

/** 直灌任意 content/presentation 的母版（同衡双语、作品辑长项目等场景）。 */
async function seedResume(
  page: Page,
  id: string,
  name: string,
  content: Record<string, unknown>,
  presentation: Record<string, unknown>,
) {
  await page.goto("/app");
  await page.evaluate(
    async ({ resumeId, resumeName, data, pres }) => {
      const now = new Date().toISOString();
      const entity = {
        meta: {
          id: resumeId,
          schemaVersion: "2.0.0",
          revision: 1,
          createdAt: now,
          updatedAt: now,
          archivedAt: null,
        },
        name: resumeName,
        language: "zh-CN",
        targetRoles: ["高级前端工程师"],
        content: data,
        presentation: pres,
        completeness: 0.8,
        warnings: [],
        lastCheckedAt: null,
        status: "active",
      };
      const row = { ...entity, ...entity.meta };
      const deadline = Date.now() + 15000;
      for (;;) {
        const status = await new Promise<"done" | "retry">((resolve, reject) => {
          const request = indexedDB.open("jdlens-business-v2");
          request.onsuccess = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains("resumes")) {
              db.close();
              resolve("retry");
              return;
            }
            const tx = db.transaction("resumes", "readwrite");
            tx.objectStore("resumes").put(row);
            tx.oncomplete = () => {
              db.close();
              resolve("done");
            };
            tx.onerror = () => {
              db.close();
              reject(tx.error);
            };
          };
          request.onerror = () => reject(request.error);
          request.onblocked = () => resolve("retry");
        });
        if (status === "done") return;
        if (Date.now() > deadline) throw new Error("resumes store never appeared");
        await new Promise((r) => setTimeout(r, 100));
      }
    },
    { resumeId: id, resumeName: name, data: content, pres: presentation },
  );
}

function entry(itemNumber: number, partial: Record<string, unknown>): Record<string, unknown> {
  return {
    itemId: `55555555-5555-4555-8555-${String(itemNumber).padStart(12, "0")}`,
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

/** 真实双语语料（同衡主场景）：中英内容均为用户提供的事实文本。 */
function bilingualContent(): Record<string, unknown> {
  return {
    basics: {
      fullName: "林知远 Alex Lin",
      headline: "高级前端工程师 Senior Frontend Engineer",
      email: "alex.lin@example.invalid",
      phone: null,
      location: "上海 Shanghai",
      summary:
        "八年大型前端团队与架构经验，主导过多个核心产品的前端重建。Eight years of experience leading large frontend teams and architecture across core product rebuilds.",
      links: [],
    },
    targetRoles: ["高级前端工程师"],
    work: [
      entry(1, {
        title: "云帆科技 CloudSail Technology",
        subtitle: "高级前端工程师 Senior Frontend Engineer",
        startDate: { year: 2021, month: 4 },
        endDate: null,
        current: true,
        bullets: [
          "主导设计系统重建，研发效率提升 60%。Led the design-system rebuild, lifting R&D efficiency by 60%.",
          "负责跨端渲染架构与性能预算体系，首屏耗时降低 35%。Owned the cross-platform rendering architecture, cutting first paint by 35%.",
          "带领 8 人前端小组完成技术升级与知识沉淀。Led an 8-engineer frontend team through the platform migration.",
          "建立灰度发布与回滚预案，线上故障数下降 50%。Established canary release and rollback playbooks, halving production incidents.",
        ],
        keywords: ["TypeScript", "React"],
      }),
      entry(2, {
        title: "星河互联 GalaxyLink",
        subtitle: "前端工程师 Frontend Engineer",
        startDate: { year: 2018, month: 7 },
        endDate: { year: 2021, month: 3 },
        bullets: [
          "建设可视化搭建平台，页面交付周期缩短 70%。Built the visual page builder, cutting delivery time by 70%.",
          "推动单元测试落地，覆盖率从 12% 提升至 85%。Drove unit-test adoption from 12% to 85% coverage.",
          "重构构建链路，本地开发热更新提速 3 倍。Rebuilt the toolchain, tripling local hot-reload speed.",
        ],
        keywords: ["Vue", "Webpack"],
      }),
      entry(3, {
        title: "启明软件 Qiming Software",
        subtitle: "前端工程师 Frontend Engineer",
        startDate: { year: 2016, month: 7 },
        endDate: { year: 2018, month: 6 },
        bullets: [
          "负责企业级中后台前端开发与组件库维护。Developed enterprise admin consoles and maintained the component library.",
          "参与核心报表模块的性能优化，渲染耗时降低 40%。Optimized the core reporting module, reducing render time by 40%.",
        ],
        keywords: ["JavaScript"],
      }),
      ...Array.from({ length: 8 }, (_, i) =>
        entry(i + 4, {
          title: `双语交付团队 ${i + 1} Bilingual Delivery Team ${i + 1}`,
          subtitle: "前端技术负责人 Frontend Technical Lead",
          startDate: { year: 2015 - i, month: 1 },
          endDate: { year: 2015 - i, month: 12 },
          bullets: [
            `负责第 ${i + 1} 个业务系统的组件治理和接口契约，建立评审清单并记录每次交付结果。Owned components and API contracts for system ${i + 1}; logged delivery reviews.`,
            `协调设计、测试与研发团队完成多端适配，并将关键回归场景纳入发布前检查。Aligned design, QA and engineering on devices and release checks.`,
            `建立可观测指标、故障响应手册和回滚流程，持续跟踪上线后的用户反馈。Set metrics, incident and rollback plans; tracked user feedback.`,
            `整理技术决策和迁移记录，为后续团队保留可查证的实现依据。Recorded decisions and migration steps for the next team.`,
          ],
          keywords: ["TypeScript", "React"],
        }),
      ),
    ],
    projects: [
      entry(1001, {
        title: "开源组件库 open-ui-kit",
        subtitle: "核心维护者 Core Maintainer",
        bullets: [
          "维护开源组件库，周下载量 12k。Maintaining an open-source component library with 12k weekly downloads.",
        ],
        keywords: ["Open Source"],
      }),
    ],
    education: [
      entry(2001, {
        title: "华东师范大学 East China Normal University",
        subtitle: "软件工程 Software Engineering",
        startDate: { year: 2012, month: 9 },
        endDate: { year: 2016, month: 6 },
        bullets: [],
        keywords: [],
      }),
    ],
    skills: [
      entry(3001, { title: "技术栈 Stack", bullets: ["TypeScript", "React", "Node.js"], keywords: [] }),
    ],
    certifications: [],
    awards: [],
    languages: [entry(4001, { title: "中文", subtitle: "母语 Native" }), entry(4002, { title: "英语", subtitle: "流利 Fluent" })],
    customSections: [],
  };
}

const STANDARD_PRESENTATION = {
  templateId: "inkline-ats",
  paper: "A4",
  appearance: {},
  sectionOrder: ["work", "projects", "education", "skills", "certifications", "awards", "languages"],
  hiddenSections: [],
};

/** 作品辑长项目语料：16 个真实高度的项目卡片，验证两列网格跨页。 */
function portfolioContent(): Record<string, unknown> {
  const base = bilingualContent();
  return {
    ...base,
    basics: { ...base.basics as Record<string, unknown>, fullName: "作品测试用户", headline: "产品设计师" },
    work: (base.work as unknown[]).slice(0, 2),
    projects: Array.from({ length: 16 }, (_, i) =>
      entry(5000 + i, {
        title: `设计项目 ${i + 1}`,
        subtitle: "独立负责",
        bullets: [
          `完成第 ${i + 1} 个产品的用户访谈与问题归纳，记录目标用户、业务约束和设计取舍。`,
          `交付第 ${i + 1} 个产品的信息架构、交互原型和可复用组件规范。`,
          `与研发及测试协作验证响应式页面，整理上线问题和下一轮改进清单。`,
        ],
        keywords: [`tag-${i + 1}`],
      }),
    ),
  };
}

function longContent(): Record<string, unknown> {
  const base = bilingualContent();
  const longUrl = `https://portfolio.example.invalid/${"long-path-segment/".repeat(8)}`;
  return {
    ...base,
    basics: {
      ...base.basics as Record<string, unknown>,
      fullName: "长文压力用户 Long Form Candidate",
      links: [{ label: "作品集 Portfolio", url: longUrl }],
    },
    work: Array.from({ length: 12 }, (_, i) =>
      entry(6000 + i, {
        title: `压力经历 ${i + 1} 一家名称很长的跨国科技集团研发中心 Long International Technology Company`,
        subtitle: "高级工程师 Senior Engineer",
        bullets: [
          `负责第 ${i + 1} 个业务模块的需求分析、架构设计与版本交付，持续追踪用户反馈和异常指标。`,
          `与产品和测试合作建立回归清单，明确接口契约、上线检查和回滚步骤。`,
        ],
        keywords: ["TypeScript", "React"],
      }),
    ),
    projects: Array.from({ length: 8 }, (_, i) =>
      entry(7000 + i, {
        title: `压力项目 ${i + 1}`,
        subtitle: "负责人",
        bullets: [
          `完成第 ${i + 1} 个项目的技术方案、可访问性检查和交付复盘。`,
          `记录性能基线和兼容性结果，供团队后续维护。`,
        ],
        keywords: ["Web", "Design System"],
      }),
    ),
  };
}

async function expectPagesUnclipped(page: Page, scenario = "纸张几何"): Promise<void> {
  await expect.poll(async () => page.evaluate(() => {
    const sheets = Array.from(document.querySelectorAll(".pp-sheets .resume-page"));
    if (sheets.length === 0) return ["没有可见纸张"];
    return sheets.flatMap((sheet, index) => {
      const inner = sheet.querySelector("article") ?? sheet;
      const top = inner.getBoundingClientRect().top;
      const bottom = top + inner.clientHeight;
      return Array.from(inner.querySelectorAll("*"))
        .filter((el) => el.getBoundingClientRect().bottom > bottom + 1)
        .slice(0, 3)
        .map((el) => `page ${index + 1}: ${el.tagName}.${(el as HTMLElement).className} +${Math.round(el.getBoundingClientRect().bottom - bottom)}px`);
    });
  }), { message: scenario }).toEqual([]);
}

// ---------------------------------------------------------------------------
// PDF 文本/MediaBox 核对（与 m3-export 同一口径：CID==码点，Identity-H）
// ---------------------------------------------------------------------------

function extractTextRuns(bytes: Buffer): string {
  const ascii = bytes.toString("latin1");
  const parts: string[] = [];
  for (const match of ascii.matchAll(/<([0-9A-Fa-f]+)> Tj/g)) {
    const hex = match[1]!;
    let text = "";
    for (let i = 0; i < hex.length; i += 4) {
      text += String.fromCodePoint(parseInt(hex.slice(i, i + 4), 16));
    }
    parts.push(text);
  }
  return parts.join("\n");
}

function mediaBoxOf(bytes: Buffer): number[] | null {
  const match = bytes.toString("latin1").match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
  return match ? [parseFloat(match[1]!), parseFloat(match[2]!)] : null;
}

function pdfPageCount(bytes: Buffer): number {
  return [...bytes.toString("latin1").matchAll(/\/Type\s*\/Page\b/g)].length;
}

function pdfTextPosition(bytes: Buffer, value: string): [number, number] {
  const hex = Array.from(value).map((char) => char.codePointAt(0)!.toString(16).padStart(4, "0")).join("");
  const match = bytes.toString("latin1").match(new RegExp(`1 0 0 1 ([\\d.]+) ([\\d.]+) Tm <${hex}> Tj`));
  expect(match, `PDF 应保留可定位的文本：${value}`).not.toBeNull();
  return [Number(match![1]), Number(match![2])];
}

async function exportPdf(page: Page, confirmName: RegExp | string): Promise<Buffer> {
  await page.getByRole("button", { name: "导出 PDF" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const downloadPromise = page.waitForEvent("download", { timeout: 30000 });
  await dialog.getByRole("button", { name: confirmName }).click();
  const download = await downloadPromise;
  await mkdir("test-results/downloads", { recursive: true });
  const path = `test-results/downloads/${download.suggestedFilename()}`;
  await download.saveAs(path);
  return readFile(path);
}

test.describe("RS3 十五套模板：生产渲染证据矩阵", () => {
  test("十五模板标准整页截图：屏幕 + 打印媒体仿真（A4）", async ({ page }) => {
    test.setTimeout(600_000);
    const consoleWatch = watchConsoleErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    const id = await createMasterViaWizard(page, {
      name: "RS3 截图母版",
      summary:
        "中文长文本：负责过订单与清结算系统的前端架构，关注可观测性、灰度发布与回滚预案。English mixed: observability-driven development, contract-first APIs.",
    });
    await page.goto(`/app/resumes/${id}/preview`);
    await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();
    const previewTemplate = page.getByRole("combobox", { name: "模板预览" });
    const previewRegion = page.getByRole("region", { name: "预览滚动区" });

    for (const templateId of ALL_TEMPLATE_IDS) {
      await previewTemplate.selectOption(templateId);
      await expect(previewTemplate).toHaveValue(templateId);
      await expect(previewRegion).toContainText("测试用户");
      await expect(previewRegion).toContainText("TypeScript");

      await shotPaper(page, `rs3-${templateId}-a4-screen`);
      await page.emulateMedia({ media: "print", colorScheme: "light" });
      await shotPaper(page, `rs3-${templateId}-a4-print`);
      if (["stack-ledger", "sales-compass", "portfolio-folio"].includes(templateId)) {
        const gray = await page.addStyleTag({ content: ".resume-page { filter: grayscale(1) !important; }" });
        await shotPaper(page, `rs3-${templateId}-a4-grayscale-simulated`);
        await gray.evaluate((node) => node.parentNode?.removeChild(node));
      }
      await page.emulateMedia({ media: "screen" });
      await expectNoHorizontalOverflow(page);
    }
    expect(consoleWatch.errors).toEqual([]);
  });

  test("十五模板 Letter 纸张 + 代表模板密度三档不丢字", async ({ page }) => {
    test.setTimeout(300_000);
    const consoleWatch = watchConsoleErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    const id = await createMasterViaWizard(page, { name: "RS3 Letter 密度母版" });
    await page.goto(`/app/resumes/${id}/preview`);
    await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();
    const previewTemplate = page.getByRole("combobox", { name: "模板预览" });
    const paperSelect = page.getByRole("combobox", { name: "纸张" });
    const densitySelect = page.getByRole("combobox", { name: "密度" });
    const previewRegion = page.getByRole("region", { name: "预览滚动区" });
    const fragments = ["测试用户", "示例大学", "TypeScript"];

    for (const templateId of ALL_TEMPLATE_IDS) {
      await previewTemplate.selectOption(templateId);
      await paperSelect.selectOption("Letter");
      await expect(paperSelect).toHaveValue("Letter");
      for (const fragment of fragments) {
        await expect(previewRegion, `${templateId} Letter 应呈现「${fragment}」`).toContainText(fragment);
      }
      await shotPaper(page, `rs3-${templateId}-letter-screen`);
      await expectPagesUnclipped(page);
      await expectNoHorizontalOverflow(page);
    }
    await paperSelect.selectOption("A4");

    // 密度：单栏 + 双栏代表 × 手动三档，文字守恒
    for (const templateId of ["inkline-ats", "stack-ledger"] as const) {
      await previewTemplate.selectOption(templateId);
      for (const density of ["relaxed", "standard", "compact"] as const) {
        await densitySelect.selectOption(density);
        for (const fragment of fragments) {
          await expect(
            previewRegion,
            `${templateId} × ${density} 应呈现「${fragment}」`,
          ).toContainText(fragment);
        }
        await shotPaper(page, `rs3-${templateId}-density-${density}`);
      }
      await densitySelect.selectOption("auto");
    }
    expect(consoleWatch.errors).toEqual([]);
  });

  test("十五模板 A4/Letter 长文多页：条目守恒、长链接换行与零裁切", async ({ page }) => {
    test.setTimeout(600_000);
    const id = "55555555-5555-4555-8555-000000000003";
    await seedResume(page, id, "RS3 长文压力母版", longContent(), STANDARD_PRESENTATION);
    await page.goto(`/app/resumes/${id}/preview`);
    await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();
    const templateSelect = page.getByRole("combobox", { name: "模板预览" });
    const paperSelect = page.getByRole("combobox", { name: "纸张" });
    for (const paper of ["A4", "Letter"] as const) {
      await paperSelect.selectOption(paper);
      for (const templateId of ALL_TEMPLATE_IDS) {
        await templateSelect.selectOption(templateId);
        await expect.poll(async () => page.locator(".pp-sheets .resume-page").count()).toBeGreaterThanOrEqual(2);
        const text = await page.locator(".pp-sheets").innerText();
        for (let i = 1; i <= 12; i += 1) {
          expect(text.match(new RegExp(`压力经历 ${i} 一家`, "g"))?.length, `${templateId}/${paper} 工作 ${i}`).toBe(1);
        }
        for (let i = 1; i <= 8; i += 1) {
          expect(text.match(new RegExp(`压力项目 ${i}(?!\\d)`, "g"))?.length, `${templateId}/${paper} 项目 ${i}`).toBe(1);
        }
        await expectPagesUnclipped(page, `${templateId}/${paper}`);
        await expectNoHorizontalOverflow(page);
      }
    }
  });

  test("同衡双语镜像：多页自然分页，续页双栏同时延展（无单侧大块空白）", async ({ page }) => {
    test.setTimeout(120_000);
    const consoleWatch = watchConsoleErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    const id = "55555555-5555-4555-8555-000000000001";
    await seedResume(page, id, "RS3 同衡双语母版", bilingualContent(), {
      ...STANDARD_PRESENTATION,
      templateId: "bilingual-twin",
    });
    await page.goto(`/app/resumes/${id}/preview`);
    await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();

    // ATS 中风险提示在只读预览入口如实展示
    await expect(page.getByText("ATS 提示")).toBeVisible();
    await page.getByRole("combobox", { name: "密度" }).selectOption("standard");

    // 双语镜像：语料须自然溢出，不能用短语料的一页结果证明续页能力。
    const indicator = page.getByTestId("page-indicator");
    await expect.poll(async () => {
      const value = await indicator.textContent();
      return Number(value?.match(/\/ (\d+)/)?.[1] ?? 0);
    }).toBeGreaterThanOrEqual(2);

    // 两栏分区：中文事实在左、英文事实在右，同一数据不重复录入
    const previewRegion = page.getByRole("region", { name: "预览滚动区" });
    await expect(previewRegion).toContainText("云帆科技");
    await expect(previewRegion).toContainText("CloudSail Technology");
    await expect(previewRegion).toContainText("Work Experience");

    await shotPaper(page, "rs3-bilingual-twin-mixed-page1");

    // 每一续页都要有两栏正文，不能让较短语言提前结束并留下整栏空白。
    const pageBalances = await page.evaluate(() => {
      const sheets = Array.from(document.querySelectorAll(".resume-page"));
      return sheets.map((sheet) => {
        const grid = Array.from(sheet.querySelectorAll("div")).find((el) => {
          const style = getComputedStyle(el);
          return style.display.includes("grid") && el.children.length === 2;
        });
        if (!grid) return { left: 0, right: 0 };
        const cols = Array.from(grid.children) as HTMLElement[];
        const textLen = (el: HTMLElement) => (el.textContent ?? "").replace(/\s+/g, "").length;
        return { left: textLen(cols[0]!), right: textLen(cols[1]!) };
      });
    });
    expect(pageBalances.length).toBeGreaterThanOrEqual(2);
    for (const [index, balance] of pageBalances.entries()) {
      expect(balance.left, `第 ${index + 1} 页左栏应有正文`).toBeGreaterThan(20);
      expect(balance.right, `第 ${index + 1} 页右栏应有正文`).toBeGreaterThan(20);
    }
    await expectPagesUnclipped(page);

    // 翻到第 2 页截图（无头全页截图包含全部页，此处为显式页导航回归）
    await page.getByRole("button", { name: "下一页" }).click();
    await expect(indicator).toContainText("第 2 /");
    await shotPaper(page, "rs3-bilingual-twin-mixed-page2", 1);
    await expectNoHorizontalOverflow(page);
    expect(consoleWatch.errors).toEqual([]);
  });

  test("同衡单一语言内容诚实降级：不造空栏、不虚构译文", async ({ page }) => {
    test.setTimeout(120_000);
    const consoleWatch = watchConsoleErrors(page);
    const id = await createMasterViaWizard(page, {
      name: "RS3 同衡单语母版",
      fullName: "单语测试用户",
      summary: "纯中文内容，同衡应诚实降级为单栏渲染。",
    });
    await page.goto(`/app/resumes/${id}/edit`);
    await openEditorDesign(page, "模板");
    const styles = page.getByRole("complementary", { name: "样式快捷栏" });
    await styles.getByRole("button", { name: "试穿同衡", exact: true }).click();
    await expect(styles.getByTestId("trial-page-count")).toBeVisible();
    const preview = page.getByRole("region", { name: "实时预览滚动区" });
    await expect(preview).toContainText("单语测试用户");
    await expect(preview).toContainText("纯中文内容，同衡应诚实降级为单栏渲染。");
    await expect(preview).not.toContainText("Work Experience");
    await expect(preview.locator(".pp-sheets [data-synchronize-columns]")).toHaveCount(0);
    await styles.getByRole("button", { name: "应用样式", exact: true }).click();
    await expect(page.getByRole("status", { name: "本地保存状态" })).toHaveText("已保存");
    await page.goto(`/app/resumes/${id}/preview`);
    await expect(page.getByRole("combobox", { name: "模板预览", exact: true })).toHaveValue("bilingual-twin");
    await page.getByRole("combobox", { name: "密度" }).selectOption("standard");
    await expect(page.locator(".pp-sheets .resume-page").first()).toBeVisible();
    await page.waitForTimeout(700);
    await shotPaper(page, "rs3-bilingual-twin-zh-single-column");
    expect(consoleWatch.errors).toEqual([]);
  });

  test("作品辑项目卡片网格跨页保持两列，无横向溢出、不丢条目", async ({ page }) => {
    test.setTimeout(120_000);
    const consoleWatch = watchConsoleErrors(page);
    await page.setViewportSize({ width: 1280, height: 800 });
    const id = "55555555-5555-4555-8555-000000000002";
    await seedResume(page, id, "RS3 作品辑母版", portfolioContent(), {
      ...STANDARD_PRESENTATION,
      templateId: "portfolio-folio",
    });
    await page.goto(`/app/resumes/${id}/preview`);
    await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();

    const previewRegion = page.getByRole("region", { name: "预览滚动区" });
    // 16 个项目条目全部呈现（跨页不丢条目）
    for (let i = 1; i <= 16; i += 1) {
      await expect(previewRegion).toContainText(`设计项目 ${i}`);
    }
    // 跨页：卡片网格超过一页
    const indicator = page.getByTestId("page-indicator");
    const pageCountText = await indicator.textContent();
    expect(pageCountText).toMatch(/\/ [2-9]/);

    const projectPages = await page.evaluate(() => {
      return Array.from(document.querySelectorAll(".resume-page")).map((sheet) => {
        const grid = Array.from(sheet.querySelectorAll("ol")).find((ol) =>
          getComputedStyle(ol).display.includes("grid") && (ol.textContent ?? "").includes("设计项目"));
        if (!grid) return { count: 0, twoCols: false };
        const items = Array.from(grid.children) as HTMLElement[];
        const first = items[0]?.getBoundingClientRect();
        const second = items[1]?.getBoundingClientRect();
        return {
          count: items.length,
          twoCols: Boolean(first && second && Math.abs(first.top - second.top) < 2 && Math.abs(first.left - second.left) > 40),
        };
      });
    });
    expect(projectPages.filter((p) => p.count > 0).length, "项目卡片须真正跨页").toBeGreaterThanOrEqual(2);
    for (const [index, projectPage] of projectPages.entries()) {
      if (projectPage.count >= 2) expect(projectPage.twoCols, `第 ${index + 1} 页项目卡片应保留两列`).toBe(true);
    }
    await expectPagesUnclipped(page);

    await shotPaper(page, "rs3-portfolio-folio-grid");
    await shotPaper(page, "rs3-portfolio-folio-grid-page2", 1);
    await expectNoHorizontalOverflow(page);
    expect(consoleWatch.errors).toEqual([]);
  });

  test("PDF 真实导出：A4/Letter 尺寸正确、文本可提取、字段与预览一致", async ({ page }) => {
    test.setTimeout(180_000);
    const id = await createMasterViaWizard(page, {
      name: "RS3 PDF 母版",
      fullName: "PDF 测试用户",
      summary: "用于验证 PDF 导出文本提取的中文总结。",
    });

    // A4（墨线 ATS）
    await page.goto(`/app/resumes/${id}/preview`);
    await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();
    const a4Bytes = await exportPdf(page, /确认导出|导出/);
    const a4Text = extractTextRuns(a4Bytes);
    expect(a4Text).toContain("PDF 测试用户");
    expect(a4Text).toContain("示例大学");
    expect(a4Text).toContain("TypeScript");
    const a4Box = mediaBoxOf(a4Bytes);
    expect(a4Box).not.toBeNull();
    expect(a4Box![0]).toBeCloseTo(595.28, 0); // 210mm
    expect(a4Box![1]).toBeCloseTo(841.89, 0); // 297mm

    // Letter（技档清单，双栏代表；PDF 为统一排版引擎，语义内容与预览一致）
    const previewTemplate = page.getByRole("combobox", { name: "模板预览" });
    await previewTemplate.selectOption("stack-ledger");
    const paperSelect = page.getByRole("combobox", { name: "纸张" });
    await paperSelect.selectOption("Letter");
    await expect(paperSelect).toHaveValue("Letter");
    const letterBytes = await exportPdf(page, /确认导出|导出/);
    const letterText = extractTextRuns(letterBytes);
    expect(letterText).toContain("PDF 测试用户");
    expect(letterText).toContain("示例大学");
    const letterBox = mediaBoxOf(letterBytes);
    expect(letterBox![0]).toBeCloseTo(612, 0); // 215.9mm
    expect(letterBox![1]).toBeCloseTo(792, 0); // 279.4mm
  });

  test("同衡与作品辑多页真实 PDF：页数及首尾事实与预览一致", async ({ page }) => {
    test.setTimeout(180_000);
    const cases = [
      { id: "55555555-5555-4555-8555-000000000011", templateId: "bilingual-twin", content: bilingualContent(), first: "云帆科技", last: "Fluent" },
      { id: "55555555-5555-4555-8555-000000000012", templateId: "portfolio-folio", content: portfolioContent(), first: "设计项目 1", last: "设计项目 16" },
    ];
    for (const scenario of cases) {
      await seedResume(page, scenario.id, `RS3 ${scenario.templateId} PDF 母版`, scenario.content, {
        ...STANDARD_PRESENTATION,
        templateId: scenario.templateId,
      });
      await page.goto(`/app/resumes/${scenario.id}/preview`);
      await expect.poll(async () => page.locator(".pp-sheets .resume-page").count()).toBeGreaterThanOrEqual(2);
      const previewText = await page.locator(".pp-sheets").innerText();
      expect(previewText).toContain(scenario.first);
      expect(previewText).toContain(scenario.last);
      const pages = await page.locator(".pp-sheets .resume-page").count();
      const bytes = await exportPdf(page, /确认导出|导出/);
      const pdfText = extractTextRuns(bytes);
      expect(pdfPageCount(bytes), `${scenario.templateId} PDF 页数`).toBe(pages);
      expect(pdfText).toContain(scenario.first);
      expect(pdfText).toContain(scenario.last);
      if (scenario.templateId === "bilingual-twin") {
        const [zhX] = pdfTextPosition(bytes, "云帆科技");
        const [enX] = pdfTextPosition(bytes, "CloudSail Technology");
        expect(enX - zhX, "同衡 PDF 应保留左右镜像列").toBeGreaterThan(100);
      } else {
        const [firstX, firstY] = pdfTextPosition(bytes, "设计项目 1");
        const [secondX, secondY] = pdfTextPosition(bytes, "设计项目 2");
        expect(secondX - firstX, "作品辑 PDF 应保留并排项目卡").toBeGreaterThan(100);
        expect(Math.abs(secondY - firstY)).toBeLessThan(1);
        expect(bytes.toString("latin1")).toContain(" re S");
      }
    }
  });
});
