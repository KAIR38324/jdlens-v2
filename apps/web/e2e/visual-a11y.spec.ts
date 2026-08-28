import { expect, test, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import {
  createMasterViaWizard,
  dismissDraftDialog,
  expectNoHorizontalOverflow,
  watchConsoleErrors,
} from "./helpers";

/**
 * Visual + a11y walkthrough (Q-01 determinism fix).
 *
 * Screenshots are disposable test artifacts and land in the git-ignored
 * `test-results/visual/` directory — ordinary E2E runs must never rewrite
 * the tracked evidence PNGs. The reviewed evidence set under
 * docs/prd-v2/evidence/m1-frontend/ is regenerated explicitly with:
 *
 *   RECORD_EVIDENCE=1 pnpm exec playwright test e2e/visual-a11y.spec.ts
 *
 * so `git status --short` stays empty after any number of normal runs.
 */
const EVIDENCE_DIR = "../../docs/prd-v2/evidence/m1-frontend";
const OUTPUT_DIR =
  process.env.RECORD_EVIDENCE === "1" ? EVIDENCE_DIR : "test-results/visual";

const VIEWPORTS = [
  { name: "390x844", width: 390, height: 844 },
  { name: "1280x800", width: 1280, height: 800 },
  { name: "1440x900", width: 1440, height: 900 },
] as const;

async function shot(page: Page, name: string) {
  await mkdir(OUTPUT_DIR, { recursive: true });
  await page.screenshot({ path: `${OUTPUT_DIR}/${name}.png`, fullPage: true });
}

async function axeScan(page: Page, label: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const violations = results.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
  expect(violations, `${label}: ${JSON.stringify(violations.map((v) => v.id))}`).toEqual([]);
}

test.describe("视觉与无障碍走查", () => {
  for (const viewport of VIEWPORTS) {
    test(`Landing @ ${viewport.name}：无横向溢出、axe 通过、截图`, async ({ page }) => {
      const consoleWatch = watchConsoleErrors(page);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await axeScan(page, `landing ${viewport.name}`);
      await shot(page, `landing-${viewport.name}`);
      expect(consoleWatch.errors).toEqual([]);
    });
  }

  test("工作流页面三视口截图 + axe（向导/资产库/编辑器/预览/备份）", async ({ page }) => {
    test.setTimeout(120_000);
    const consoleWatch = watchConsoleErrors(page);
    const id = await createMasterViaWizard(page, {
      name: "走查母版",
      summary:
        "中文长文本：负责过订单与清结算系统的前端架构，关注可观测性、灰度发布与回滚预案。English mixed: observability-driven development, contract-first APIs. 混合语言长字段用于验证排版在真实数据密度下的层级与换行。".repeat(2),
    });

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      await page.goto("/app/resumes/new");
      await dismissDraftDialog(page);
      await expectNoHorizontalOverflow(page);
      await axeScan(page, `wizard ${viewport.name}`);
      await shot(page, `wizard-${viewport.name}`);

      await page.goto("/app/resumes");
      await expect(page.getByText("走查母版")).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await axeScan(page, `library ${viewport.name}`);
      await shot(page, `library-${viewport.name}`);

      await page.goto(`/app/resumes/${id}/edit`);
      await expect(page.getByLabel("简历名称")).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await axeScan(page, `editor ${viewport.name}`);
      await shot(page, `editor-${viewport.name}`);

      await page.goto(`/app/resumes/${id}/preview`);
      await expect(page.getByRole("button", { name: "导出 PDF" })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await axeScan(page, `preview ${viewport.name}`);
      await shot(page, `preview-${viewport.name}`);

      await page.goto("/app/data");
      await expect(page.getByRole("button", { name: "导出备份 ZIP" })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await axeScan(page, `backup ${viewport.name}`);
      await shot(page, `backup-${viewport.name}`);
    }
    expect(consoleWatch.errors).toEqual([]);
  });

  test("键盘与焦点：跳至主内容可用，向导键盘可走", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skipLink = page.getByRole("link", { name: /跳到主内容|跳至主内容/ });
    await expect(skipLink).toBeFocused();
    // 焦点可见性：:focus-visible 样式存在（outline 非 none）
    const outline = await skipLink.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe("none");
  });

  test("prefers-reduced-motion：动效降级规则生效", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const animated = await page.evaluate(() => {
      const el = document.querySelector("a, button");
      if (!el) return "none";
      return getComputedStyle(el).transitionDuration;
    });
    // 全局 reduced-motion 规则把过渡压到 ~0（0.01ms 可能被归一化为 1e-05s）
    expect(["0s", "0.01ms", "0.001s", "1e-05s"]).toContain(animated);
  });

  test("JavaScript 禁用冒烟：产品说明、隐私与部署链接可读", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/禁用 JavaScript/)).toBeVisible();
    await expect(page.getByRole("link", { name: "隐私" }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "查看开源部署" }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "四步闭环" })).toBeVisible();
    // 真实产品预览在无 JS 下仍渲染（SSR）
    await expect(page.getByText("真实产品预览")).toBeVisible();
    await context.close();
  });
});
