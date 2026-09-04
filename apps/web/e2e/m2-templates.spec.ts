import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import {
  createMasterViaWizard,
  expectNoHorizontalOverflow,
  watchConsoleErrors,
} from "./helpers";

/**
 * M2 F06 六模板体系走查。
 *
 * 截图是 disposable 测试产物：普通运行写入 git-ignored 的
 * `test-results/visual/`；只有显式录制时才刷新受评审的证据目录：
 *
 *   RECORD_EVIDENCE=1 pnpm exec playwright test e2e/m2-templates.spec.ts
 *
 * 与 M1 机制一致（见 e2e/visual-a11y.spec.ts 头部注释）。
 *
 * 覆盖：六模板逐一切换且正文不变（预览关键片段 + IndexedDB 内容快照对比）、
 * 切换可撤销、选择器展示场景/语言/密度/ATS 风险说明、creative-product 的
 * atsRisk=medium 如实提示、不支持纸张的禁用态、打印媒体仿真截图、三视口
 * 截图。灰度打印的真实视觉效果以打印仿真截图为线索，仍需人工复核。
 */
const EVIDENCE_DIR = "../../docs/prd-v2/evidence/m2-frontend";
const OUTPUT_DIR = process.env.RECORD_EVIDENCE === "1" ? EVIDENCE_DIR : "test-results/visual";

const VIEWPORTS = [
  { name: "390x844", width: 390, height: 844 },
  { name: "1280x800", width: 1280, height: 800 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

const ALL_TEMPLATE_IDS = [
  "template-ats",
  "template-engineering",
  "template-consulting",
  "template-campus-academic",
  "template-creative-product",
  "template-international-bilingual",
] as const;

/** 模板不支持纸张时的禁用态预期（与冻结 fixture supportedPaper 一致）。 */
const PAPER_DISABLED: Record<string, { A4: boolean; Letter: boolean }> = {
  "template-ats": { A4: false, Letter: false },
  "template-engineering": { A4: false, Letter: true },
  "template-consulting": { A4: false, Letter: true },
  "template-campus-academic": { A4: false, Letter: true },
  "template-creative-product": { A4: false, Letter: false },
  "template-international-bilingual": { A4: true, Letter: false },
};

async function shot(page: Page, name: string) {
  await mkdir(OUTPUT_DIR, { recursive: true });
  await page.screenshot({ path: `${OUTPUT_DIR}/${name}.png`, fullPage: true });
}

/** 读取简历正文快照（IndexedDB resumes 存根的 content 字段）。 */
async function readResumeContent(page: Page, id: string): Promise<unknown> {
  return page.evaluate(async (resumeId) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction("resumes", "readonly");
        const request = tx.objectStore("resumes").get(resumeId);
        request.onsuccess = () =>
          resolve((request.result as { content: unknown } | undefined)?.content ?? null);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }, id);
}

test.describe("F06 M2 六模板体系", () => {
  test("六模板逐一切换：正文不变、可预览、可撤销", async ({ page }) => {
    test.setTimeout(120_000);
    const consoleWatch = watchConsoleErrors(page);
    const id = await createMasterViaWizard(page, {
      name: "F06 模板矩阵母版",
      fullName: "模板测试用户",
      summary: "用于验证六模板切换的中文总结。English mixed summary for bilingual templates.",
    });
    await page.goto(`/app/resumes/${id}/edit`);
    await expect(page.getByLabel("简历名称")).toBeVisible();

    const contentBefore = await readResumeContent(page, id);
    expect(contentBefore).toBeTruthy();

    const templateSelect = page.getByRole("combobox", { name: "模板", exact: true });
    const preview = page.getByRole("region", { name: "实时预览滚动区" });
    // 新母版初始模板即列表首项 template-ats：先切到另一模板，
    // 保证循环第一步的「撤销后不等于当前值」断言有可回退的不同值
    await templateSelect.selectOption("template-engineering");
    await expect(templateSelect).toHaveValue("template-engineering");
    // 关键正文字段：任何模板下都必须完整呈现（正文不变的可观察证据）
    const fragments = ["模板测试用户", "示例大学", "TypeScript"];

    for (const templateId of ALL_TEMPLATE_IDS) {
      await templateSelect.selectOption(templateId);
      await expect(templateSelect).toHaveValue(templateId);
      for (const fragment of fragments) {
        await expect(preview, `${templateId} 下应呈现「${fragment}」`).toContainText(fragment);
      }
      // 撤销一步：模板选择回退，正文仍不变（命令模型 createTemplateCommand）
      await page.getByRole("button", { name: /^撤销/ }).click();
      await expect(templateSelect).not.toHaveValue(templateId);
      // 再次切换到目标模板，进入下一个循环
      await templateSelect.selectOption(templateId);
      await expect(templateSelect).toHaveValue(templateId);
    }

    // 全部切换后，IndexedDB 中的正文与初始快照逐字节一致
    const contentAfter = await readResumeContent(page, id);
    expect(JSON.stringify(contentAfter)).toBe(JSON.stringify(contentBefore));
    expect(consoleWatch.errors).toEqual([]);
  });

  test("模板选择器如实展示场景/语言/密度/ATS 风险", async ({ page }) => {
    const consoleWatch = watchConsoleErrors(page);
    const id = await createMasterViaWizard(page, { name: "F06 选择器母版" });
    await page.goto(`/app/resumes/${id}/edit`);

    const meta = page.getByTestId("template-meta");
    await expect(meta).toContainText("ATS 极简");
    await expect(meta).toContainText("密度");
    await expect(meta).toContainText("ATS 低风险");

    const templateSelect = page.getByRole("combobox", { name: "模板", exact: true });
    // creative-product：atsRisk=medium，选择器与提示条必须如实警示
    await templateSelect.selectOption("template-creative-product");
    await expect(meta).toContainText("产品创意");
    await expect(meta).toContainText("ATS 风险中等");
    await expect(page.getByText("ATS 提示")).toBeVisible();

    // international-bilingual：仅 Letter，提示语言与纸张
    await templateSelect.selectOption("template-international-bilingual");
    await expect(meta).toContainText("国际双语");
    await expect(meta).toContainText("Letter");
    expect(consoleWatch.errors).toEqual([]);
  });

  test("向导初始模板卡片展示六模板与 meta 说明", async ({ page }) => {
    await page.goto("/app/resumes/new");
    const radios = page.getByRole("radio", { name: /template|克制单栏|研发双栏/ });
    await expect(radios).toHaveCount(ALL_TEMPLATE_IDS.length);
    // creative-product 卡片含 ATS 中等风险提示
    await expect(
      page.getByText("该模板版式较自由，文本提取顺序可能与视觉顺序不同", { exact: false }),
    ).toBeVisible();
  });

  test("不支持纸张的选择器禁用态", async ({ page }) => {
    const consoleWatch = watchConsoleErrors(page);
    const id = await createMasterViaWizard(page, { name: "F06 纸张母版" });
    await page.goto(`/app/resumes/${id}/edit`);

    const templateSelect = page.getByRole("combobox", { name: "模板", exact: true });
    const paperA4 = page.locator('select[aria-label="纸张"] option[value="A4"]');
    const paperLetter = page.locator('select[aria-label="纸张"] option[value="Letter"]');

    for (const [templateId, disabled] of Object.entries(PAPER_DISABLED)) {
      await templateSelect.selectOption(templateId);
      if (disabled.A4) await expect(paperA4, `${templateId} 应禁用 A4`).toBeDisabled();
      else await expect(paperA4, `${templateId} 不应禁用 A4`).toBeEnabled();
      if (disabled.Letter) await expect(paperLetter, `${templateId} 应禁用 Letter`).toBeDisabled();
      else await expect(paperLetter, `${templateId} 不应禁用 Letter`).toBeEnabled();
    }
    expect(consoleWatch.errors).toEqual([]);
  });

  test("六模板预览：打印媒体仿真 + 三视口截图", async ({ page }) => {
    test.setTimeout(180_000);
    const consoleWatch = watchConsoleErrors(page);
    const id = await createMasterViaWizard(page, {
      name: "F06 截图母版",
      summary:
        "中文长文本：负责过订单与清结算系统的前端架构，关注可观测性、灰度发布与回滚预案。English mixed: observability-driven development, contract-first APIs.",
    });

    await page.goto(`/app/resumes/${id}/preview`);
    await expect(page.getByRole("button", { name: "导出 PDF" })).toBeVisible();
    const previewTemplate = page.getByRole("combobox", { name: "模板预览" });

    for (const templateId of ALL_TEMPLATE_IDS) {
      await previewTemplate.selectOption(templateId);
      await expect(previewTemplate).toHaveValue(templateId);
      await expect(page.getByRole("region", { name: "预览滚动区" })).toContainText("测试用户");

      // 打印媒体仿真截图（灰度真实层级需人工复核此图）
      await page.emulateMedia({ media: "print", colorScheme: "light" });
      await shot(page, `m2-template-${templateId}-print`);
      await page.emulateMedia({ media: "screen" });

      for (const viewport of VIEWPORTS) {
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        await expectNoHorizontalOverflow(page);
        await shot(page, `m2-template-${templateId}-${viewport.name}`);
      }
    }
    expect(consoleWatch.errors).toEqual([]);
  });
});
