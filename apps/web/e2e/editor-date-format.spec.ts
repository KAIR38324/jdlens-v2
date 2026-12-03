import { expect, test, type Page } from "@playwright/test";
import type { CustomResume, Resume } from "@jdlens/contract-client/generated/current";
import { mixedMaster } from "./resume-assembly-fixtures";
import { enterAssembly, exportPdf, facts, pdfText, rows, seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block" });

const samples = {
  template: "2021.02 – 至今",
  numeric: "2021.02.15 – 至今",
  chinese: "2021年2月15日 – 至今",
  english: "Feb 15, 2021 – Present",
};

function dateMaster() {
  const master = mixedMaster(true);
  master.name = "虚构日期样稿";
  master.presentation.appearance = { density: "standard", legacyNote: "旧版样式参数" };
  Object.assign(master.content.work[0]!, { startDate: { year: 2021, month: 2, day: 15 }, endDate: null, current: true });
  Object.assign(master.content.work[1]!, { startDate: { year: 2018 }, endDate: { year: 2020, month: 12 } });
  return master;
}

function paperEntry(page: Page, id: string) {
  return page.locator(`.pp-sheets [data-paper-entry="${id}"]`);
}

function styles(page: Page) {
  return page.getByRole("complementary", { name: "样式快捷栏" });
}

test("trials keep the original dates, and applied A4 dates persist through undo, reload, proof and download", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = dateMaster();
  const entry = paperEntry(page, master.content.work[0]!.itemId);
  const older = paperEntry(page, master.content.work[1]!.itemId);
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${master.meta.id}/edit`);
  await expect(entry).toContainText(samples.template);
  await page.getByRole("button", { name: "样式", exact: true }).click();
  const inspector = styles(page);
  const date = inspector.getByRole("combobox", { name: "日期写法" });
  await expect(date).toHaveValue("");
  const current = async () => (await rows<Resume>(page, "resumes"))[0]!;
  const before = await current();

  await date.selectOption("numeric");
  await expect(entry).toContainText(samples.numeric);
  await date.selectOption("english");
  await expect(entry).toContainText(samples.english);
  expect(await current()).toEqual(before);
  await inspector.getByRole("button", { name: "取消试穿" }).click();
  await expect(entry).toContainText(samples.template);
  await expect(date).toHaveValue("");

  await date.selectOption("chinese");
  await expect(entry).toContainText(samples.chinese);
  await expect(older).toContainText("2018年 – 2020年12月");
  await date.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("date-style-desktop.png") });
  await inspector.getByRole("button", { name: "应用样式" }).click();
  await expect.poll(async () => (await current()).presentation.appearance.dateFormat).toBe("chinese");
  await inspector.getByRole("button", { name: "关闭样式快捷栏" }).click();
  await page.getByRole("button", { name: /撤销：应用样式/ }).click();
  await expect(entry).toContainText(samples.template);
  await expect.poll(async () => (await current()).presentation.appearance.dateFormat).toBeUndefined();
  await page.getByRole("button", { name: /重做：应用样式/ }).click();
  await expect.poll(async () => (await current()).presentation.appearance.dateFormat).toBe("chinese");
  await page.reload();
  await expect(entry).toContainText(samples.chinese);
  expect((await current()).content).toEqual(master.content);

  await page.getByRole("button", { name: "打开导出校样" }).click();
  const proof = page.getByRole("complementary", { name: "导出校样" });
  await proof.getByRole("button", { name: "读取 PDF 文字" }).click();
  const reading = proof.getByRole("region", { name: "已生成的 PDF 文字" });
  await expect(reading).toContainText(samples.chinese);
  await expect(reading).toContainText("2018年 – 2020年12月");
  await proof.getByRole("button", { name: "关闭导出校样" }).click();
  const bytes = await exportPdf(page, info, "chinese-dates-a4");
  expect(bytes.toString("latin1")).toContain("/MediaBox [0 0 595.28 841.89]");
  const text = pdfText(bytes);
  expect(text).toContain(samples.chinese);
  expect(text).toContain("2018年 – 2020年12月");

  await page.getByRole("button", { name: "样式", exact: true }).click();
  await expect(date).toHaveValue("chinese");
  await inspector.getByRole("button", { name: "恢复模板样式" }).click();
  await expect(entry).toContainText(samples.template);
  await inspector.getByRole("button", { name: "应用样式" }).click();
  await expect.poll(async () => (await current()).presentation.appearance).toEqual({ legacyNote: "旧版样式参数" });
  expect((await current()).content).toEqual(master.content);
});

test("editing a restored exact date leaves a valid year-only date when its month is cleared", async ({ page }) => {
  const master = dateMaster();
  master.content.work[0]!.startDate = { year: 1960, month: 2, day: 29 };
  master.presentation.appearance.dateFormat = "chinese";
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${master.meta.id}/edit`);
  const entry = paperEntry(page, master.content.work[0]!.itemId);
  await expect(entry).toContainText("1960年2月29日");
  await entry.getByText(master.content.work[0]!.title, { exact: false }).first().click();
  const year = page.getByRole("combobox", { name: "开始时间", exact: true });
  const month = page.getByRole("combobox", { name: "开始时间月份", exact: true });
  await expect(year).toHaveValue("1960");
  await expect(month).toHaveValue("2");
  await month.selectOption("");
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.content.work[0]?.startDate).toEqual({ year: 1960 });
  await page.reload();
  await expect(entry).toContainText("1960年 – 至今");
  await expect(entry).not.toContainText("29日");
});

test.describe("touch date style", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("uses the chosen dates on both sides of a bilingual derived Letter resume", async ({ page }, info) => {
    const master = dateMaster();
    master.presentation.templateId = "bilingual-twin";
    await seedMaster(page, master);
    await enterAssembly(page, master, "虚构日期定制稿");
    const derived = await facts(page);
    await page.goto(`/app/resumes/${derived.meta.id}/edit`);
    await page.getByRole("button", { name: "样式", exact: true }).tap();
    const inspector = styles(page);
    const date = inspector.getByRole("combobox", { name: "日期写法" });
    await expect(date).toBeVisible();
    await date.selectOption("english");
    await inspector.getByRole("combobox", { name: "纸张", exact: true }).selectOption("Letter");
    await page.getByRole("button", { name: "展开纸面", exact: true }).tap();
    const entry = paperEntry(page, derived.content.work[0]!.itemId);
    await expect(entry.getByText(samples.english, { exact: true })).toHaveCount(2);
    await expect(page.locator('.pp-sheets [data-page="1"]')).toBeInViewport({ ratio: 0.95 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.screenshot({ path: info.outputPath("date-style-mobile.png") });
    await page.getByRole("button", { name: "收起纸面", exact: true }).tap();
    await inspector.getByRole("button", { name: "应用样式" }).tap();
    const current = async () => (await rows<CustomResume>(page, "customResumes"))[0]!;
    await expect.poll(async () => (await current()).presentation).toMatchObject({ paper: "Letter", appearance: { dateFormat: "english" } });
    await inspector.getByRole("button", { name: "关闭样式快捷栏" }).tap();
    await page.reload();
    await page.getByRole("button", { name: "预览", exact: true }).tap();
    await expect(entry.getByText(samples.english, { exact: true })).toHaveCount(2);
    const bytes = await exportPdf(page, info, "bilingual-dates-letter");
    expect(bytes.toString("latin1")).toContain("/MediaBox [0 0 612 792]");
    expect(pdfText(bytes).split(samples.english)).toHaveLength(3);
    expect((await current()).sourceContentSnapshot).toEqual(derived.sourceContentSnapshot);
    expect((await current()).content).toEqual(derived.content);
    expect((await rows<Resume>(page, "resumes"))[0]).toMatchObject({
      meta: master.meta, content: master.content, presentation: master.presentation,
    });
  });
});
