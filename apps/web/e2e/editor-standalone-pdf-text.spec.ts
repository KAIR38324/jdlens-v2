import { expect, test } from "@playwright/test";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { writeFile } from "node:fs/promises";
import { mixedMaster } from "./resume-assembly-fixtures";
import { artifact, exportPdf, pdfText, rows, seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block" });

test("discards a PDF read when a same-revision restore changes the source during capture", async ({ page, context }, info) => {
  const asset = mixedMaster(true);
  asset.content.basics.summary = "RESTOREFORMER 原稿摘要";
  await seedMaster(page, asset);
  await page.goto("/app/resumes/" + asset.meta.id + "/preview");
  await page.getByRole("combobox", { name: "纸张", exact: true }).selectOption("Letter");
  await expect(page.getByRole("button", { name: "导出 PDF", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "版式检查", exact: true }).click();
  const panel = page.getByRole("complementary", { name: "布局检查", exact: true });
  await panel.getByRole("button", { name: "PDF 文字", exact: true }).click();
  const read = panel.getByRole("button", { name: "读取 PDF 文字", exact: true });
  const reading = panel.getByRole("region", { name: "已生成的 PDF 文字" });
  const other = await context.newPage();
  await other.goto("/app/resumes");
  await page.bringToFront();

  let unblock!: () => void;
  let requested!: () => void;
  const held = new Promise<void>(resolve => { unblock = resolve; });
  const fetching = new Promise<void>(resolve => { requested = resolve; });
  await page.route("**/fonts/pdf/metrics.json", async route => {
    requested();
    await held;
    await route.continue();
  });
  const restored = structuredClone(asset);
  restored.content.basics.fullName = "RESUMERESTORED 合成名字";
  restored.presentation.hiddenSections.push("summary");
  const notice = page.getByRole("group", { name: "预览更新", exact: true });
  try {
    await read.click();
    await fetching;
    // A separate connection restores a changed row without advancing its revision or timestamps.
    await other.evaluate(async (value) => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("jdlens-business-v2");
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction("resumes", "readwrite");
          tx.objectStore("resumes").put({ ...value, ...value.meta });
          tx.oncomplete = () => resolve();
          tx.onabort = () => reject(tx.error);
        });
      } finally { db.close(); }
    }, restored);
    await expect(notice).toHaveCount(0);
  } finally {
    unblock();
  }
  await expect(notice.getByRole("alert")).toContainText("本地稿件已更新", { timeout: 20_000 });
  await expect(reading).toHaveCount(0);
  await expect(read).toBeDisabled();
  await expect(page.getByRole("button", { name: "导出 PDF", exact: true })).toBeDisabled();
  await notice.getByRole("button", { name: "载入最新稿", exact: true }).click();
  await expect(page.getByRole("region", { name: "预览滚动区", exact: true })).toBeFocused();
  await expect(page.locator(".pp-sheets .resume-page").first()).toHaveAttribute("data-paper", "Letter");
  await read.click();
  await expect(reading).toContainText("RESUMERESTORED");
  await expect(reading).not.toContainText("RESTOREFORMER");
  const bytes = await exportPdf(page, info, "restored-preview-letter");
  expect(pdfText(bytes)).toBe((await reading.locator("pre").allTextContents()).join("\n"));
  expect((await rows<Resume>(page, "resumes"))[0]!.meta).toEqual(asset.meta);
});

for (const sample of [
  { paper: "A4", template: "arch-blueprint", density: "relaxed", viewport: { width: 1440, height: 900 }, touch: false },
  { paper: "Letter", template: "stack-ledger", density: "compact", viewport: { width: 390, height: 844 }, touch: true },
] as const) {
  test.describe(`standalone PDF text on ${sample.paper}`, () => {
    test.use({ viewport: sample.viewport, isMobile: sample.touch, hasTouch: sample.touch });

    test("reads the current temporary two-column layout and matches the downloaded PDF", async ({ page }, info) => {
      test.setTimeout(90_000);
      const asset = mixedMaster(true);
      asset.presentation.templateId = "inkline-ats";
      asset.presentation.paper = "A4";
      asset.presentation.appearance = { density: "standard" };
      asset.content.work[0]!.title = "PROOFMAIN 项目交付";
      asset.content.skills[0]!.title = "PROOFRAIL 交付工具";
      await seedMaster(page, asset);
      const url = `/app/resumes/${asset.meta.id}/preview`;
      await page.goto(url);
      const paper = page.getByRole("combobox", { name: "纸张", exact: true });
      const template = page.getByRole("combobox", { name: "模板预览", exact: true });
      const density = page.getByRole("combobox", { name: "密度", exact: true });
      const settings = page.getByRole("button", { name: "纸面设置", exact: true });
      const exportButton = page.getByRole("button", { name: "导出 PDF", exact: true });
      if (sample.touch) await settings.tap();
      await template.selectOption(sample.template);
      await paper.selectOption("Letter");
      await density.selectOption("compact");
      await expect(page.locator('.pp-sheets [data-paper-lane="sidebar"]').first()).toBeAttached();
      await expect(exportButton).toBeEnabled();
      const check = page.getByRole("button", { name: "版式检查", exact: true });
      if (sample.touch) await check.tap();
      else await check.press("Enter");
      const panel = page.getByRole("complementary", { name: "布局检查" });
      const showText = panel.getByRole("button", { name: "PDF 文字", exact: true });
      await expect(showText).toBeVisible();
      if (sample.touch) await showText.tap();
      else await showText.press("Enter");
      const read = panel.getByRole("button", { name: "读取 PDF 文字", exact: true });
      const reading = panel.getByRole("region", { name: "已生成的 PDF 文字" });
      const pdfPages = reading.locator("pre");
      const before = (await rows<Resume>(page, "resumes"))[0]!;
      let downloads = 0;
      page.on("download", () => { downloads++; });
      if (sample.touch) {
        await page.setViewportSize({ width: 320, height: 844 });
        await expect(read).toBeInViewport({ ratio: 1 });
        await expect(exportButton).toBeInViewport({ ratio: 1 });
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
        await page.setViewportSize(sample.viewport);
        await read.tap();
      } else {
        let release!: () => void;
        let requested!: () => void;
        const wait = new Promise<void>(resolve => { release = resolve; });
        const started = new Promise<void>(resolve => { requested = resolve; });
        await page.route("**/fonts/pdf/metrics.json", async route => {
          requested();
          await wait;
          await route.continue();
        });
        try {
          await read.press("Enter");
          await started;
          await paper.selectOption(sample.paper);
          await density.selectOption(sample.density);
          await expect(exportButton).toBeEnabled();
          await expect(reading).toHaveCount(0);
          await expect(read).toBeEnabled();
          await read.press("Enter");
          await expect(panel.getByRole("button", { name: "正在读取…" })).toBeDisabled();
        } finally {
          release();
        }
      }
      await expect(reading).toContainText("PROOFMAIN");
      await expect(reading).toContainText("PROOFRAIL");
      if (!sample.touch) await expect(reading).toBeFocused();
      const pageCount = await page.locator(".pp-sheets .resume-page").count();
      expect(pageCount).toBeGreaterThan(1);
      await expect(pdfPages).toHaveCount(pageCount);
      await expect(page.locator(".pp-sheets .resume-page").first()).toHaveAttribute("data-paper", sample.paper);
      await expect(page.locator(".pp-root")).toHaveAttribute("data-density", sample.density);
      expect((await rows<Resume>(page, "resumes"))[0]).toEqual(before);
      expect(downloads).toBe(0);
      const inspected = await pdfPages.allTextContents();
      await artifact(page, info, "standalone-pdf-reading");
      const issues = panel.getByRole("button", { name: "版式问题", exact: true });
      if (sample.touch) await issues.tap();
      else await issues.press("Enter");
      await expect(reading).toHaveCount(0);
      if (sample.touch) {
        await showText.tap();
        expect(await pdfPages.allTextContents()).toEqual(inspected);
        const paperTrigger = reading.getByRole("button", { name: "看第 2 页纸面", exact: true });
        await paperTrigger.scrollIntoViewIfNeeded();
        const readingOffset = await panel.evaluate(element => element.scrollTop);
        expect(readingOffset).toBeGreaterThan(0);
        await paperTrigger.tap();
        await expect(panel).toHaveCount(0);
        await expect(page.getByRole("region", { name: "预览滚动区" })).toBeFocused();
        await expect(page.getByTestId("page-indicator")).toContainText("第 2 /");
        await page.getByRole("button", { name: "返回 PDF 文字", exact: true }).tap();
        await expect(paperTrigger).toBeFocused();
        await expect.poll(() => panel.evaluate(element => element.scrollTop)).toBe(readingOffset);
        expect(await pdfPages.allTextContents()).toEqual(inspected);
        await paperTrigger.tap();
        await settings.tap();
        await density.selectOption("standard");
        await expect(page.getByRole("button", { name: "返回 PDF 文字", exact: true })).toHaveCount(0);
        await check.tap();
        await expect(reading).toHaveCount(0);
        await expect(read).toBeEnabled();
        await settings.tap();
        await density.selectOption(sample.density);
        await check.tap();
        await expect(reading).toBeVisible();
        expect(await pdfPages.allTextContents()).toEqual(inspected);
        await check.tap();
      }
      const bytes = await exportPdf(page, info, `standalone-proof-${sample.paper}`);
      expect(pdfText(bytes)).toBe(inspected.join("\n"));
      expect(bytes.toString("latin1")).toContain(sample.paper === "A4" ? "/MediaBox [0 0 595.28 841.89]" : "/MediaBox [0 0 612 792]");
      expect((await rows<Resume>(page, "resumes"))[0]!.presentation).toEqual(asset.presentation);
      expect(downloads).toBe(1);
      await expect(page).toHaveURL(new RegExp(`${url}$`));
      await writeFile(info.outputPath("inspected-pdf-pages.json"), JSON.stringify({
        paper: sample.paper, template: sample.template, density: sample.density,
        viewport: sample.viewport, staleReadTested: !sample.touch,
        textByPage: inspected,
      }, null, 2));
    });
  });
}
