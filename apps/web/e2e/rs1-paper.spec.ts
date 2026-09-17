import { expect, test, type Page } from "@playwright/test";

/**
 * RS1 纸张与排版底座 E2E（真实浏览器，Chromium）。
 *
 * 质量矩阵：空/短简历始终整页、长简历无丢条目且分页自然、A4/Letter 实际
 * 尺寸、英文/中英混排、长链接提示与阻断、空字段、密度切换不丢内容、
 * 页码与纸张数一致、缩放只改观察尺寸。
 *
 * 证据：失败时自动截图；通过的矩阵用例在 test-results/rs1-artifacts 留图。
 */

const RESUME_ID = "99999999-9999-4999-8999-999999999999";

interface Entry {
  itemId: string;
  title: string;
  subtitle: string;
  startDate: { year: number; month: number };
  endDate: { year: number; month: number } | null;
  current: boolean;
  bullets: string[];
  keywords: string[];
  details: Record<string, never>;
}

function entry(n: number, title: string, subtitle: string, bullets: string[]): Entry {
  return {
    itemId: `99999999-9999-4999-8999-99999999${String(n).padStart(4, "0")}`,
    title,
    subtitle,
    startDate: { year: 2019, month: 1 },
    endDate: n % 2 === 0 ? { year: 2023, month: 12 } : null,
    current: n % 2 !== 0,
    bullets,
    keywords: ["React", "TypeScript"],
    details: {},
  };
}

const LONG_BULLETS = [
  "主导电商中台前端架构升级，将首屏 LCP 从 4.2s 降至 1.8s，大促转化率提升 6.3%",
  "设计并落地跨 5 条业务线的设计系统「星衡 UI」，组件复用率达 78%，需求交付周期缩短 30%",
  "带领 6 人小组建立渲染性能基线与回归门禁，线上性能类告警下降 65%",
  "搭建基于 Vite 与 Rspack 的构建体系，冷启动时间由 90s 优化至 12s",
  "推动组件单元测试覆盖率从 12% 提升至 70%，发布回滚率下降 45%",
];

interface SeedOptions {
  paper?: "A4" | "Letter";
  templateId?: string;
  fullName?: string;
  summary?: string;
  email?: string | null;
  phone?: string | null;
  links?: { label: string; url: string }[];
  workCount?: number;
  bullets?: string[];
}

async function seedResume(page: Page, opts: SeedOptions = {}) {
  await page.goto("/app/resumes");
  // 应用加载后会有一次客户端规范化导航，等其稳定后再写库
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(400);
  await page.evaluate(
    async ({ resumeId, o }) => {
      const now = new Date().toISOString();
      const work = Array.from({ length: o.workCount ?? 1 }, (_, i) =>
        ({
          itemId: `99999999-9999-4999-8999-99999999${String(i + 1).padStart(4, "0")}`,
          title: `高级前端工程师-${i + 1}`,
          subtitle: `杭州星衡网络科技有限公司-${i + 1}`,
          startDate: { year: 2019 + i, month: 1 },
          endDate: null,
          current: true,
          bullets: o.bullets ?? ["负责核心业务模块开发。"],
          keywords: ["React", "TypeScript"],
          details: {},
        }),
      );
      const entity = {
        meta: { id: resumeId, schemaVersion: "2.0.0", revision: 1, createdAt: now, updatedAt: now, archivedAt: null },
        name: "RS1 纸张合成简历",
        language: "zh-CN",
        targetRoles: ["高级前端工程师"],
        content: {
          basics: {
            fullName: o.fullName ?? "测试用户",
            headline: "高级前端工程师",
            email: o.email === undefined ? "synthetic@example.invalid" : o.email,
            phone: o.phone === undefined ? "13800000000" : o.phone,
            location: "上海",
            summary: o.summary ?? "专注前端工程与性能优化。",
            links: o.links ?? [],
          },
          targetRoles: ["高级前端工程师"],
          work,
          projects: [{
            itemId: "99999999-9999-4999-8999-999999999090",
            title: "星衡数据可视化平台",
            subtitle: "公司核心项目",
            startDate: { year: 2020, month: 3 },
            endDate: null,
            current: true,
            bullets: ["低代码报表搭建器，沉淀 60+ 图表组件。"],
            keywords: ["低代码"],
            details: {},
          }],
          education: [{
            itemId: "99999999-9999-4999-8999-999999999091",
            title: "浙江大学",
            subtitle: "软件工程 · 硕士",
            startDate: { year: 2013, month: 9 },
            endDate: { year: 2016, month: 6 },
            current: false,
            bullets: [],
            keywords: [],
            details: {},
          }],
          skills: [{
            itemId: "99999999-9999-4999-8999-999999999092",
            title: "前端工程",
            subtitle: "",
            startDate: { year: 2020, month: 1 },
            endDate: null,
            current: true,
            bullets: ["React", "TypeScript", "Next.js"],
            keywords: [],
            details: {},
          }],
          certifications: [],
          awards: [],
          languages: [],
          customSections: [],
        },
        presentation: {
          templateId: o.templateId ?? "template-ats",
          paper: o.paper ?? "A4",
          appearance: {},
          sectionOrder: ["work", "projects", "education", "skills"],
          hiddenSections: [],
        },
        completeness: 0.8,
        warnings: [],
        lastCheckedAt: now,
        status: "active",
      };
      const deadline = Date.now() + 15000;
      for (;;) {
        const status = await new Promise<"done" | "retry">((resolve, reject) => {
          const open = indexedDB.open("jdlens-business-v2");
          open.onsuccess = () => {
            const db = open.result;
            if (!db.objectStoreNames.contains("resumes")) { db.close(); resolve("retry"); return; }
            // 落库形状与 gateway.toRow 一致：meta 字段扁平到顶层（含主键 id）
            const row = { ...entity, ...entity.meta } as Record<string, unknown>;
            const tx = db.transaction("resumes", "readwrite");
            tx.objectStore("resumes").put(row);
            tx.oncomplete = () => { db.close(); resolve("done"); };
            tx.onerror = () => { db.close(); reject(tx.error); };
          };
          open.onerror = () => reject(open.error);
          open.onblocked = () => resolve("retry");
        });
        if (status === "done") return;
        if (Date.now() > deadline) throw new Error("resumes store never appeared");
        await new Promise((r) => setTimeout(r, 100));
      }
    },
    { resumeId: RESUME_ID, o: opts },
  );
}

async function sheetCount(page: Page): Promise<number> {
  return page.locator(".pp-sheets .resume-page").count();
}

/** 纸张物理尺寸（布局事实，transform 缩放不影响 computed style）。 */
async function expectSheetSize(sheet: ReturnType<Page["locator"]>, heightPx: number, widthPx: number) {
  await expect
    .poll(async () => {
      const size = await sheet.evaluate(
        (el, target) => {
          const cs = getComputedStyle(el);
          return (
            Math.abs(parseFloat(cs.height) - target.h) <= 2 &&
            Math.abs(parseFloat(cs.width) - target.w) <= 2
          );
        },
        { h: heightPx, w: widthPx },
      );
      return size;
    })
    .toBe(true);
}

const SHEET_ARTIFACTS = "test-results/rs1-artifacts";

test.describe("RS1 纸张与分页", () => {
  test("短简历：恰好一张完整 A4 纸张（高度固定，内容不足也不裁短）", async ({ page }) => {
    await seedResume(page, { summary: "短内容。", workCount: 1 });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await expect(page.locator(".pp-sheets .resume-page")).toHaveCount(1);
    const sheet = page.locator(".pp-sheets .resume-page").first();
    // 布局事实（不随缩放改变）：纸张物理尺寸 A4 297×210mm @96dpi
    await expectSheetSize(sheet, 1123, 794);
    await expect(page.getByTestId("page-indicator")).toHaveText("第 1 / 1 页");
    await page.screenshot({ path: `${SHEET_ARTIFACTS}/short-single-page.png`, fullPage: false });
  });

  test("空联系方式：整页仍渲染且布局检查给出 missing-contact 提示", async ({ page }) => {
    await seedResume(page, { email: null, phone: null });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await expect(page.locator(".pp-sheets .resume-page")).toHaveCount(1);
    await expect(page.getByText("missing-contact")).toBeVisible();
  });

  test("长简历：真实多页、条目零丢失、页码与纸张数一致、翻页同步", async ({ page }) => {
    await seedResume(page, { workCount: 8, bullets: LONG_BULLETS });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    const sheets = page.locator(".pp-sheets .resume-page");
    await expect.poll(async () => sheets.count(), { timeout: 10000 }).toBeGreaterThanOrEqual(2);

    // 条目零丢失：全部 8 条标题都出现在某页文本中
    const text = await page.locator(".pp-sheets").innerText();
    for (let i = 1; i <= 8; i++) {
      expect(text).toContain(`高级前端工程师-${i}`);
    }
    // 页码与纸张数一致（杜绝 1/1 却报第 2 页问题）
    const count = await sheets.count();
    await expect(page.getByTestId("page-indicator")).toHaveText(`第 1 / ${count} 页`);
    // 下一页：按钮滚动 + 指示器同步
    await page.getByRole("button", { name: "下一页" }).click();
    await expect(page.getByTestId("page-indicator")).toHaveText(`第 2 / ${count} 页`);
    await page.getByRole("button", { name: "上一页" }).click();
    await expect(page.getByTestId("page-indicator")).toHaveText(`第 1 / ${count} 页`);
    await page.screenshot({ path: `${SHEET_ARTIFACTS}/long-multi-page.png`, fullPage: true });
  });

  test("A4 与 Letter 纸张尺寸正确", async ({ page }) => {
    await seedResume(page, {});
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    const sheet = page.locator(".pp-sheets .resume-page").first();
    await expectSheetSize(sheet, 1123, 794); // A4 297mm @96dpi
    await page.getByLabel("纸张").selectOption("Letter");
    await expectSheetSize(sheet, 1056, 816); // Letter 279.4mm
  });

  test("中英混排与超长链接：提示与阻断、导出门禁一致", async ({ page }) => {
    await seedResume(page, {
      fullName: "林 Test",
      summary: "中文 summary with English mixed content for RS1 排版验证。",
      links: [{ label: "GitHub", url: `https://github.com/${"a".repeat(80)}/repo` }],
    });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await expect(page.getByText("long-link")).toBeVisible();
    await expect(page.getByRole("button", { name: "导出 PDF" })).toBeEnabled();

    // 不可折行的超长 token → 横向溢出阻断 → 导出禁用（问题与页码同源）
    await seedResume(page, {
      bullets: [`这是一个包含链接 https://example.com/${"x".repeat(200)} 的条目`],
    });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await expect(page.getByRole("button", { name: "导出 PDF" })).toBeDisabled();
    await expect(page.getByText(/阻断问题待处理/)).toBeVisible();
  });

  test("密度切换：字号与页边距变化但正文一字不丢", async ({ page }) => {
    await seedResume(page, { workCount: 6, bullets: LONG_BULLETS });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await page.getByLabel("密度").selectOption("compact");
    const compactFont = await page.locator(".pp-sheets .resume-page").first().evaluate((el) => el.style.fontSize);
    await page.getByLabel("密度").selectOption("relaxed");
    const relaxedFont = await page.locator(".pp-sheets .resume-page").first().evaluate((el) => el.style.fontSize);
    expect(compactFont).not.toBe(relaxedFont);
    const text = await page.locator(".pp-sheets").innerText();
    for (let i = 1; i <= 6; i++) expect(text).toContain(`高级前端工程师-${i}`);
    await page.screenshot({ path: `${SHEET_ARTIFACTS}/density-relaxed.png`, fullPage: true });
  });

  test("缩放只改观察尺寸：实际大小 vs 适宽，纸张布局盒不变", async ({ page }) => {
    await seedResume(page, { workCount: 3 });
    await page.goto(`/app/resumes/${RESUME_ID}/preview`);
    await page.getByRole("button", { name: "实际大小" }).click();
    const transformActual = await page.locator(".resume-zoom").first().evaluate((el) => getComputedStyle(el).transform);
    expect(transformActual).toContain("matrix(1, 0, 0, 1, 0, 0)");
    await page.getByRole("button", { name: "适宽" }).click();
    // 适宽下 transform 非单位矩阵，但纸张物理尺寸（布局事实）不变
    const transformFit = await page.locator(".resume-zoom").first().evaluate((el) => getComputedStyle(el).transform);
    expect(transformFit).not.toContain("matrix(1, 0, 0, 1, 0, 0)");
    await expectSheetSize(page.locator(".pp-sheets .resume-page").first(), 1123, 794);
  });

  test("编辑器右侧同步真实纸张（非 flow 假纸张）", async ({ page }) => {
    await seedResume(page, { workCount: 8, bullets: LONG_BULLETS });
    await page.goto(`/app/resumes/${RESUME_ID}/edit`);
    await expect.poll(async () => page.locator(".pp-sheets .resume-page").count(), { timeout: 10000 }).toBeGreaterThanOrEqual(2);
    await expect(page.getByTestId("editor-preview-pages")).toContainText("共");
  });
});
