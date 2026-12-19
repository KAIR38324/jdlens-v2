import { expect, test, type Locator, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import {
  expectNoHorizontalOverflow,
  seedAiProvider,
  watchConsoleErrors,
} from "./helpers";

/**
 * M2 视觉与无障碍走查（F03 导入 / F07 JD / F12 设置）。
 *
 * 截图是 disposable 测试产物：普通运行写入 git-ignored 的
 * `test-results/visual/`；只有显式录制时才刷新受评审的证据目录：
 *
 *   RECORD_EVIDENCE=1 pnpm exec playwright test e2e/m2-visual.spec.ts
 *
 * 与 M1 机制一致（见 e2e/visual-a11y.spec.ts 头部注释）。
 *
 * 覆盖：/app/resumes/import 初始态、/app/jds 列表（含一条真实粘贴创建的
 * JD）、/app/jds/new 粘贴 tab、/app/jds/[id] 详情、/app/settings 已配置列表
 * 态的三视口截图 + axe（仅 critical/serious）+ 横向溢出断言；设置页对话框
 * 焦点进入 / Esc 归还；各页键盘 Tab 可达主操作且焦点可见。
 */
const EVIDENCE_DIR = "../../docs/prd-v2/evidence/m2-frontend";
const OUTPUT_DIR = process.env.RECORD_EVIDENCE === "1" ? EVIDENCE_DIR : "test-results/visual";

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

/** 通过粘贴入口创建一个 JD 并落在详情页，返回其 id（与 e2e/m2-jd.spec.ts 同路径）。 */
async function createJdViaPaste(
  page: Page,
  input: { rawText: string; title?: string; company?: string },
): Promise<string> {
  await page.goto("/app/jds/new?tab=paste");
  await page.getByLabel(/岗位正文/).fill(input.rawText);
  if (input.title) await page.getByLabel("岗位标题").fill(input.title);
  if (input.company) await page.getByLabel("公司").fill(input.company);
  await page.getByRole("button", { name: "保存 JD" }).click();
  // 详情页 id 是 UUID；/[^/]+/ 会误匹配创建页 /app/jds/new 本身，导致等待提前返回。
  await page.waitForURL(/\/app\/jds\/(?!new)[^/?]+$/);
  const match = page.url().match(/\/app\/jds\/([^/?]+)/);
  expect(match).toBeTruthy();
  return match![1]!;
}

/** 反复按 Tab 直到目标获得焦点，并断言焦点指示可见（键盘焦点走 :focus-visible）。 */
async function expectTabReaches(
  page: Page,
  target: Locator,
  label: string,
  maxPresses = 40,
) {
  for (let i = 0; i < maxPresses; i++) {
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) {
      const outline = await target.evaluate((el) => getComputedStyle(el).outlineStyle);
      expect(outline, `${label}: 键盘焦点应有可见指示`).not.toBe("none");
      return;
    }
    await page.keyboard.press("Tab");
  }
  await expect(target, `${label}: Tab 应能到达主操作`).toBeFocused();
}

test.describe("M2 视觉与无障碍走查", () => {
  test("导入页初始（文件选择）态：三视口截图 + axe + 无横向溢出", async ({ page }) => {
    const consoleWatch = watchConsoleErrors(page);
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.goto("/app/resumes/import");
      await expect(
        page.getByRole("heading", { name: "导入简历", level: 1, exact: true }),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "选择文件" })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await axeScan(page, `import ${viewport.name}`);
      await shot(page, `m2-import-${viewport.name}`);
    }
    expect(consoleWatch.errors).toEqual([]);
  });

  test("JD 列表 / 创建页 / 详情页：三视口截图 + axe + 无横向溢出", async ({ page }) => {
    test.setTimeout(120_000);
    const consoleWatch = watchConsoleErrors(page);
    // 先经 UI 粘贴创建一份 JD（无 AI 路径），作为列表与详情的真实内容。
    const jdId = await createJdViaPaste(page, {
      rawText:
        "高级前端工程师 合成视觉公司 负责招聘平台前端架构，要求 TypeScript、React 与可访问性（WCAG）经验，能主导设计系统落地。English mixed: design tokens, contract-first APIs.",
      title: "高级前端工程师",
      company: "合成视觉公司",
    });

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });

      await page.goto("/app/jds");
      await expect(page.getByText("高级前端工程师")).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await axeScan(page, `jds-list ${viewport.name}`);
      await shot(page, `m2-jds-list-${viewport.name}`);

      await page.goto("/app/jds/new?tab=paste");
      await expect(page.getByLabel(/岗位正文/)).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await axeScan(page, `jds-new ${viewport.name}`);
      await shot(page, `m2-jds-new-${viewport.name}`);

      await page.goto(`/app/jds/${jdId}`);
      await expect(page.getByRole("heading", { name: "高级前端工程师" })).toBeVisible();
      await expect(page.getByRole("tab", { name: "原文" })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await axeScan(page, `jds-detail ${viewport.name}`);
      await shot(page, `m2-jds-detail-${viewport.name}`);
    }
    expect(consoleWatch.errors).toEqual([]);
  });

  test("设置页已配置列表态：三视口截图 + axe + 无横向溢出", async ({ page }) => {
    const consoleWatch = watchConsoleErrors(page);
    await page.goto("/app/settings");
    // seedAiProvider 需要页面已加载（IndexedDB 可用），seed 后刷新让列表读取配置。
    await seedAiProvider(page);
    await page.reload();
    // 侧栏 AI 状态徽标也含配置名：断言限定在配置列表内，消除 strict mode 冲突。
    const configList = page.getByRole("list", { name: "AI 配置列表" });
    await expect(configList.getByText(/E2E Mock Provider/)).toBeVisible();

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await expect(configList.getByText(/E2E Mock Provider/)).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await axeScan(page, `settings ${viewport.name}`);
      await shot(page, `m2-settings-${viewport.name}`);
    }
    expect(consoleWatch.errors).toEqual([]);
  });

  test("设置页对话框：焦点进入对话框，Esc 关闭后焦点归还触发按钮", async ({ page }) => {
    await page.goto("/app/settings");
    const trigger = page.getByRole("button", { name: "新增配置" });
    await expect(trigger).toBeVisible();

    await trigger.click();
    const dialog = page.getByRole("dialog", { name: "选择厂商" });
    await expect(dialog).toBeVisible();
    // 焦点进入对话框内部（首个可聚焦元素，即厂商预设按钮）。
    const focusInside = await dialog.evaluate((el) => el.contains(document.activeElement));
    expect(focusInside, "对话框打开后焦点应进入对话框内").toBe(true);

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger, "Esc 关闭后焦点应归还触发按钮").toBeFocused();
  });

  test("键盘：各 M2 页面 Tab 可达主操作且焦点可见", async ({ page }) => {
    test.setTimeout(120_000);
    // 导入页：主操作是「选择文件」。
    await page.goto("/app/resumes/import");
    await expect(page.getByRole("button", { name: "选择文件" })).toBeVisible();
    await expectTabReaches(page, page.getByRole("button", { name: "选择文件" }), "import 选择文件");

    // JD 创建页（粘贴 tab）：主操作是「保存 JD」。正文为空时按钮禁用（不可聚焦），
    // 先填正文再验证 Tab 可达 —— 禁用态本身是合法的，不放宽断言。
    await page.goto("/app/jds/new?tab=paste");
    await expect(page.getByLabel(/岗位正文/)).toBeVisible();
    await page.getByLabel(/岗位正文/).fill("键盘走查岗位 合成公司 负责前端开发。");
    await expectTabReaches(page, page.getByRole("button", { name: "保存 JD" }), "jds/new 保存 JD");

    // 直接沿用已填内容创建一份 JD，供列表与详情页键盘走查使用。
    await page.getByLabel("岗位标题").fill("键盘走查岗位");
    await page.getByRole("button", { name: "保存 JD" }).click();
    await page.waitForURL(/\/app\/jds\/(?!new)[^/?]+$/);

    // JD 详情页：主操作区是内容 tab（原文/画像/关联）。
    await expect(page.getByRole("tab", { name: "原文" })).toBeVisible();
    await expectTabReaches(page, page.getByRole("tab", { name: "原文" }), "jds detail 原文 tab");

    // JD 列表页：主操作是「新建 JD」。
    await page.goto("/app/jds");
    await expect(page.getByText("键盘走查岗位")).toBeVisible();
    await expectTabReaches(page, page.getByRole("link", { name: "新建 JD" }), "jds list 新建 JD");

    // 设置页：主操作是「新增配置」。
    await page.goto("/app/settings");
    await expect(page.getByRole("button", { name: "新增配置" })).toBeVisible();
    await expectTabReaches(page, page.getByRole("button", { name: "新增配置" }), "settings 新增配置");
  });
});
