import { openEditorDesign } from "./editor-chrome";
import { expect, test, type Page } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import type { CustomResume, Resume } from "@jdlens/contract-client/generated/current";
import { card, mixedMaster } from "./resume-assembly-fixtures";
import { enterAssembly, exportPdf, facts, pdfText, rows, seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block" });

function layouts(page: Page) {
  return page.locator(".pp-sheets [data-paper-columns]").evaluateAll(grids => grids.map(grid => {
    const main = grid.querySelector('[data-paper-lane="main"]')!.getBoundingClientRect();
    const sidebar = grid.querySelector('[data-paper-lane="sidebar"]')!.getBoundingClientRect();
    return {
      page: Number(grid.closest<HTMLElement>("[data-page]")?.dataset.page),
      side: sidebar.left < main.left ? "left" : "right",
      width: sidebar.width / grid.getBoundingClientRect().width * 100,
      nonOverlapping: sidebar.right <= main.left || main.right <= sidebar.left,
    };
  }));
}

function stylePanel(page: Page) {
  return page.getByRole("complementary", { name: "样式快捷栏" });
}

test("trials have the same column behavior on all six sidebar templates", async ({ page }, info) => {
  const original = mixedMaster();
  await seedMaster(page, original);
  await page.goto(`/app/resumes/${original.meta.id}/edit`);
  const style = stylePanel(page);
  const side = style.getByRole("combobox", { name: "侧栏位置", exact: true });
  const width = style.getByRole("combobox", { name: "侧栏宽度", exact: true });
  const names = ["技档清单", "架构图谱", "产品案", "业绩罗盘", "作品集式简历（白底）", "作品集式简历（陶土配色）"];
  const tested = [];
  for (const [index, name] of names.entries()) {
    await openEditorDesign(page, "模板");
    await style.getByRole("button", { name: `试穿${name}`, exact: true }).click();
    await openEditorDesign(page, "样式");
    const placement = index === 0 ? "right" : "left";
    const share = index % 2 === 0 ? 48 : 22;
    await side.selectOption(placement);
    await width.selectOption(String(share));
    await expect.poll(async () => {
      const trial = await layouts(page);
      return trial.length > 0 && trial.every(grid => grid.side === placement && Math.abs(grid.width - share) < 0.1 && grid.nonOverlapping);
    }).toBe(true);
    tested.push({ name, placement, share, layout: await layouts(page) });
  }
  await openEditorDesign(page, "模板");
  await style.getByRole("button", { name: "试穿同衡", exact: true }).click();
  await openEditorDesign(page, "样式");
  await expect(side).toHaveCount(0);
  await expect.poll(() => layouts(page)).toEqual([]);
  await openEditorDesign(page, "模板");
  await style.getByRole("button", { name: "试穿墨线 ATS", exact: true }).click();
  await openEditorDesign(page, "样式");
  await expect(side).toHaveCount(0);
  await openEditorDesign(page, "模板");
  await style.getByRole("button", { name: "试穿技档清单", exact: true }).click();
  await openEditorDesign(page, "样式");
  await expect(side).toHaveValue("left");
  await expect(width).toHaveValue("22");
  await style.getByRole("button", { name: "取消试穿", exact: true }).click();
  expect((await rows<Resume>(page, "resumes"))[0]?.presentation).toEqual(original.presentation);
  await writeFile(info.outputPath("six-sidebar-templates.json"), JSON.stringify(tested, null, 2));
});

test("mirrors and resizes the sidebar on every page, with cancel, undo and faithful Letter export", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const original = mixedMaster(true);
  original.presentation.templateId = "stack-ledger";
  original.presentation.appearance = { density: "standard", legacyNote: "保留由旧版写入的设置" };
  original.content.work[0]!.title = "MAINBRANCH";
  original.content.skills[0]!.title = "SIDEBRANCH";
  await seedMaster(page, original);
  await page.goto(`/app/resumes/${original.meta.id}/edit`);
  await openEditorDesign(page, "样式");
  const style = stylePanel(page);
  const side = style.getByRole("combobox", { name: "侧栏位置", exact: true });
  const width = style.getByRole("combobox", { name: "侧栏宽度", exact: true });
  await expect(side).toHaveValue("");
  await expect.poll(async () => (await layouts(page)).length).toBeGreaterThan(1);
  const before = await layouts(page);
  expect(before.every(grid => grid.side === "left" && Math.abs(grid.width - 31) < 0.1)).toBe(true);
  const beforeRecord = (await rows<Resume>(page, "resumes"))[0];

  await side.selectOption("right");
  await width.selectOption("42");
  await style.getByLabel("纸张", { exact: true }).selectOption("Letter");
  const preview = async () => (await layouts(page)).filter(grid => grid.side === "right" && Math.abs(grid.width - 42) < 0.1 && grid.nonOverlapping);
  await expect.poll(async () => (await preview()).length).toBeGreaterThan(1);
  expect(await preview()).toEqual(await layouts(page));
  await expect(style.getByTestId("trial-page-count")).toHaveText(/Letter · [2-9]\d* 页/);
  await page.screenshot({ path: info.outputPath("desktop-sidebar-trial.png") });
  expect((await rows<Resume>(page, "resumes"))[0]).toEqual(beforeRecord);
  await style.getByRole("button", { name: "取消试穿", exact: true }).click();
  await expect.poll(() => layouts(page)).toEqual(before);

  await side.selectOption("right");
  await width.selectOption("42");
  await style.getByLabel("纸张", { exact: true }).selectOption("Letter");
  const apply = style.getByRole("button", { name: "应用样式", exact: true });
  await expect(apply).toBeEnabled();
  await apply.click();
  const saved = async () => (await rows<Resume>(page, "resumes"))[0]!;
  await expect.poll(async () => (await saved()).presentation).toMatchObject({ paper: "Letter", appearance: { ...original.presentation.appearance, sidebarSide: "right", sidebarWidth: 42 } });
  await style.getByRole("button", { name: "关闭样式快捷栏", exact: true }).click();
  await page.getByRole("button", { name: /撤销：应用样式/ }).click();
  await expect.poll(async () => (await saved()).presentation).toEqual(original.presentation);
  await page.getByRole("button", { name: /重做：应用样式/ }).click();
  await expect.poll(async () => (await saved()).presentation.appearance.sidebarWidth).toBe(42);
  await page.reload();
  await expect.poll(async () => (await preview()).length).toBeGreaterThan(1);
  expect((await saved()).content).toEqual(original.content);
  const text = pdfText(await exportPdf(page, info, "sidebar-right-letter"));
  expect(text).toContain("MAINBRANCH");
  expect(text).toContain("SIDEBRANCH");
  expect(text.indexOf("SIDEBRANCH")).toBeLessThan(text.indexOf("MAINBRANCH"));
  await writeFile(info.outputPath("sidebar-layout.json"), JSON.stringify({ before, saved: await layouts(page) }, null, 2));
});

test("narrow columns paginate long sidebar entries and expose their continuation on the paper", async ({ page }, info) => {
  const original = mixedMaster(true);
  original.presentation.templateId = "stack-ledger";
  original.presentation.appearance = { density: "standard", sidebarWidth: 22 };
  original.content.skills = Array.from({ length: 24 }, (_, index) => card(`RailSkill${index + 1}`, "", [
    "协调项目交接并复核现场资料，整理可回溯的阶段记录。",
    "按照计划跟踪每项现场问题及修正结果，向团队交付复核清单。",
  ]));
  await seedMaster(page, original);
  await page.goto(`/app/resumes/${original.meta.id}/edit`);
  const entries = page.locator('.pp-sheets [data-paper-lane="sidebar"] [data-paper-section="skills"] [data-paper-entry]');
  await expect(entries).toHaveCount(original.content.skills.length);
  const positions = await entries.evaluateAll(nodes => nodes.map(node => {
    const sheet = node.closest<HTMLElement>("[data-page]")!;
    const paper = sheet.getBoundingClientRect();
    const box = node.getBoundingClientRect();
    return { page: Number(sheet.dataset.page), fits: box.top >= paper.top && box.bottom <= paper.bottom };
  }));
  await writeFile(info.outputPath("sidebar-entry-pagination.json"), JSON.stringify(positions, null, 2));
  expect(new Set(positions.map(entry => entry.page)).size).toBeGreaterThan(1);
  expect(positions.every(entry => entry.fits)).toBe(true);
  await openEditorDesign(page, "样式");
  const style = stylePanel(page);
  await style.locator("summary").filter({ hasText: /^续页起点/ }).click();
  await expect(style.getByRole("list", { name: "续页起始内容" })).toContainText(/侧栏.*RailSkill/);
  await style.getByRole("button", { name: "关闭样式快捷栏", exact: true }).click();
  const pdf = pdfText(await exportPdf(page, info, "long-sidebar-a4"));
  for (const entry of original.content.skills) expect(pdf).toMatch(new RegExp(`\\b${entry.title}\\b`));
});

test.describe("touch sidebar controls", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("edits the portfolio sidebar on the paper while keeping original source and PDF in sync", async ({ page }, info) => {
    const source = mixedMaster();
    source.presentation.templateId = "designer-portfolio-clay";
    source.content.work[0]!.title = "PORTFOLIOMAIN";
    source.content.education[0]!.title = "PORTFOLIOSIDE";
    await seedMaster(page, source);
    await enterAssembly(page, source, "虚构作品集侧栏");
    const original = await facts(page);
    await page.goto(`/app/resumes/${original.meta.id}/edit`);
    await openEditorDesign(page, "样式", true);
    const style = stylePanel(page);
    const side = style.getByRole("combobox", { name: "侧栏位置", exact: true });
    await expect(side).toBeVisible();
    await side.selectOption("left");
    await style.getByRole("combobox", { name: "侧栏宽度", exact: true }).selectOption("32");
    await page.getByRole("button", { name: "展开纸面", exact: true }).tap();
    await expect.poll(async () => (await layouts(page)).some(grid => grid.side === "left" && Math.abs(grid.width - 32) < 0.1 && grid.nonOverlapping)).toBe(true);
    await expect(page.locator('.pp-sheets [data-page="1"]')).toBeInViewport({ ratio: 0.95 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.screenshot({ path: info.outputPath("mobile-sidebar-trial.png") });
    await page.getByRole("button", { name: "收起纸面", exact: true }).tap();
    await style.getByRole("button", { name: "应用样式", exact: true }).tap();
    await expect.poll(async () => (await rows<CustomResume>(page, "customResumes"))[0]?.presentation.appearance).toMatchObject({ sidebarSide: "left", sidebarWidth: 32 });
    await style.getByRole("button", { name: "关闭样式快捷栏", exact: true }).tap();
    await page.reload();
    await page.getByRole("button", { name: "预览", exact: true }).tap();
    await expect.poll(async () => (await layouts(page))[0]?.side).toBe("left");
    const text = pdfText(await exportPdf(page, info, "sidebar-left-a4"));
    expect(text).toContain("PORTFOLIOMAIN");
    expect(text).toContain("PORTFOLIOSIDE");
    expect(text.indexOf("PORTFOLIOMAIN")).toBeLessThan(text.indexOf("PORTFOLIOSIDE"));
    const derived = (await rows<CustomResume>(page, "customResumes"))[0]!;
    expect(derived.sourceContentSnapshot).toEqual(original.sourceContentSnapshot);
    expect(derived.content).toEqual(original.content);
    expect((await rows<Resume>(page, "resumes"))[0]).toMatchObject({ ...source });
  });
});
