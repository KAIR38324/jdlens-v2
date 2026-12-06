import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { readFile } from "node:fs/promises";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { mixedMaster } from "./resume-assembly-fixtures";
import { artifact, holdResumeWrites, pdfText, rows, seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block" });

const saveStatus = (page: Page) => page.getByRole("status", { name: "本地保存状态" });
const paper = (page: Page) => page.locator(".pp-sheets .resume-page").first();

async function openPdfDialog(page: Page, expectedPaper: string) {
  await page.getByRole("button", { name: "导出 PDF", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "导出 PDF", exact: true });
  await expect(dialog.getByRole("button", { name: /^(开始导出|已知晓，继续导出)$/ })).toBeEnabled();
  const count = await page.locator(".pp-sheets .resume-page").count();
  await expect(dialog.getByText(`${expectedPaper} · ${count} 页`, { exact: true })).toBeVisible();
  return dialog;
}

async function downloadPaper(page: Page, info: TestInfo, name: string, expectedPaper: string) {
  const dialog = await openPdfDialog(page, expectedPaper);
  const download = page.waitForEvent("download", { timeout: 15000 });
  await dialog.getByRole("button", { name: /^(开始导出|已知晓，继续导出)$/ }).click();
  const file = await download;
  const path = info.outputPath(`${name}.pdf`);
  await file.saveAs(path);
  await info.attach(name, { path, contentType: "application/pdf" });
  await expect(dialog).toBeHidden();
  return readFile(path);
}

test("independent preview waits for the latest draft before downloading the chosen paper", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const asset = mixedMaster(true);
  const editorPath = `/app/resumes/${asset.meta.id}/edit`;
  const previewPath = `/app/resumes/${asset.meta.id}/preview`;
  await seedMaster(page, asset);
  await page.goto(editorPath);

  await page.getByRole("button", { name: "模板", exact: true }).click();
  await page.getByRole("button", { name: "试穿技档清单", exact: true }).click();
  await page.getByRole("button", { name: "样式", exact: true }).click();
  await page.getByRole("combobox", { name: "纸张", exact: true }).selectOption("Letter");
  await page.getByRole("button", { name: "应用样式", exact: true }).click();
  await page.getByRole("button", { name: "关闭样式快捷栏", exact: true }).click();
  await expect(saveStatus(page)).toHaveText("已保存");
  await expect(paper(page)).toHaveAttribute("data-paper", "Letter");

  const dialogs: string[] = [];
  page.on("dialog", async dialog => {
    dialogs.push(dialog.message());
    await dialog.accept();
  });
  const release = await holdResumeWrites(page);

  const summary = page.getByRole("textbox", { name: "个人总结", exact: true });
  try {
    await summary.fill("Delivery First 本轮第一处修改。");
    await expect(saveStatus(page)).toHaveText("保存中");
    await page.getByRole("link", { name: "独立预览", exact: true }).click();
    expect(dialogs, "独立预览应保留草稿并等待保存").toEqual([]);
    await expect(page).toHaveURL(new RegExp(`${editorPath}$`));
    await expect(saveStatus(page)).toHaveText("保存后打开预览…");
    await summary.fill("Delivery Latest 本轮最后一处修改。");
  } finally {
    await release();
  }

  await expect(page).toHaveURL(new RegExp(`${previewPath}$`));
  const sheets = page.locator(".pp-sheets");
  await expect(sheets).toContainText("Delivery Latest");
  await expect(sheets).not.toContainText("Delivery First");
  await expect(paper(page)).toHaveAttribute("data-paper", "Letter");
  await expect(page.getByRole("combobox", { name: "模板预览" })).toHaveValue("stack-ledger");
  const letter = await downloadPaper(page, info, "saved-trial-letter", "技档清单 · Letter");
  expect(pdfText(letter).replace(/\n/g, "")).toContain("Delivery Latest");
  expect(pdfText(letter)).not.toContain("Delivery First");
  expect(letter.toString("latin1")).toMatch(/\/MediaBox \[0 0 612 792\]/u);

  await page.getByRole("combobox", { name: "纸张", exact: true }).selectOption("A4");
  await page.getByRole("combobox", { name: "密度", exact: true }).selectOption("compact");
  await expect(paper(page)).toHaveAttribute("data-paper", "A4");
  await expect(page.locator(".pp-root")).toHaveAttribute("data-density", "compact");
  await expect(page.getByText("临时预览 · 纸张 A4 · 密度 紧凑", { exact: false })).toBeVisible();
  await artifact(page, info, "temporary-a4-delivery");
  const a4 = await downloadPaper(page, info, "temporary-preview-a4", "技档清单 · A4");
  expect(pdfText(a4).replace(/\n/g, "")).toContain("Delivery Latest");
  expect(Number(a4.toString("latin1").match(/\/MediaBox \[0 0 ([\d.]+)/u)?.[1])).toBeCloseTo(595.28, 0);

  await page.getByRole("link", { name: /返回编辑/ }).click();
  await expect(summary).toHaveValue("Delivery Latest 本轮最后一处修改。");
  await expect(paper(page)).toHaveAttribute("data-paper", "Letter");
  const stored = (await rows<Resume>(page, "resumes"))[0]!;
  expect(stored.presentation.paper).toBe("Letter");
  expect(stored.presentation.templateId).toBe("stack-ledger");
  expect(stored.presentation.appearance["density"]).not.toBe("compact");
  await openPdfDialog(page, "技档清单 · Letter");
});

test.describe("on a touch viewport", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("failed preview save stays in the editor and a second tap opens the recovered draft", async ({ page }, info) => {
    const asset = mixedMaster();
    const editorPath = `/app/resumes/${asset.meta.id}/edit`;
    const previewPath = `/app/resumes/${asset.meta.id}/preview`;
    const text = "Mobile Recovery 手机保存失败后可重试。";
    await seedMaster(page, asset);
    await page.goto(editorPath);
    const summary = page.getByRole("textbox", { name: "个人总结", exact: true });
    await expect(summary).toHaveValue(asset.content.basics.summary ?? "");

    await page.evaluate(expected => {
      const originalPut = IDBObjectStore.prototype.put;
      Reflect.set(window, "restoreDeliverySave", () => { IDBObjectStore.prototype.put = originalPut; });
      IDBObjectStore.prototype.put = function (...args: Parameters<IDBObjectStore["put"]>) {
        if (this.name === "resumes" && args[0]?.content?.basics?.summary === expected) {
          throw new DOMException("synthetic preview save failure", "QuotaExceededError");
        }
        return originalPut.apply(this, args);
      };
    }, text);
    const dialogs: string[] = [];
    page.on("dialog", async dialog => {
      dialogs.push(dialog.message());
      await dialog.dismiss();
    });
    const views = page.getByRole("group", { name: "简历工作区视图" });
    const showEditor = views.getByRole("button", { name: "编辑", exact: true });
    const showPaper = views.getByRole("button", { name: "预览", exact: true });
    const preview = page.getByRole("link", { name: "独立预览", exact: true });
    const release = await holdResumeWrites(page);
    try {
      try {
        await summary.fill(text);
        await showPaper.tap();
        await preview.tap();
        await expect(saveStatus(page)).toHaveText("保存后打开预览…");
      } finally {
        await release();
      }
      await expect(saveStatus(page)).toHaveText("保存失败，草稿仍在");
      await expect(page).toHaveURL(new RegExp(`${editorPath}$`));
      await showEditor.tap();
      await expect(summary).toHaveValue(text);
      expect((await rows<Resume>(page, "resumes"))[0]?.content.basics.summary).toBe(asset.content.basics.summary);
      await artifact(page, info, "mobile-save-failed");
    } finally {
      await page.evaluate(() => Reflect.get(window, "restoreDeliverySave")?.());
    }
    await showPaper.tap();
    await preview.tap();
    await expect(page).toHaveURL(new RegExp(`${previewPath}$`));
    const viewport = page.getByRole("region", { name: "预览滚动区", exact: true });
    await expect(viewport.locator(".pp-sheets")).toContainText(text);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
    await expect.poll(() => viewport.evaluate(region => {
      const sheet = region.querySelector(".pp-sheets .resume-page");
      if (!sheet) return false;
      const pageBounds = sheet.getBoundingClientRect();
      const visibleArea = region.getBoundingClientRect();
      return pageBounds.top >= visibleArea.top && pageBounds.bottom <= visibleArea.bottom + 1 &&
        pageBounds.left >= 0 && pageBounds.right <= window.innerWidth &&
        pageBounds.bottom <= window.innerHeight;
    })).toBe(true);
    const checkLayout = page.getByRole("button", { name: "版式检查", exact: true });
    await checkLayout.tap({ timeout: 5000 });
    await expect(page.getByRole("complementary", { name: "布局检查" })).toBeVisible();
    await checkLayout.tap({ timeout: 5000 });
    expect((await rows<Resume>(page, "resumes"))[0]?.content.basics.summary).toBe(text);
    expect(dialogs).toEqual([]);
    const a4 = await downloadPaper(page, info, "mobile-recovered-a4", "墨线 ATS · A4");
    expect(pdfText(a4).replace(/\n/g, "")).toContain("Mobile Recovery");
    await artifact(page, info, "mobile-preview-recovered");

    await page.setViewportSize({ width: 320, height: 640 });
    await expect.poll(() => viewport.evaluate(region => {
      const sheet = region.querySelector(".pp-sheets .resume-page");
      const navigation = document.querySelector(".jd-app-sidebar");
      if (!sheet || !navigation) return false;
      const paper = sheet.getBoundingClientRect();
      const stage = region.getBoundingClientRect();
      return paper.top >= stage.top && paper.bottom <= Math.min(stage.bottom, navigation.getBoundingClientRect().top) + 1;
    })).toBe(true);
    await expect(page.getByRole("button", { name: "导出 PDF", exact: true })).toBeInViewport();
    await expect(checkLayout).toBeInViewport();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    const settings = page.getByRole("button", { name: "纸面设置", exact: true });
    const paper = page.getByRole("combobox", { name: "纸张", exact: true });
    await expect(settings).toHaveAttribute("aria-expanded", "false");
    await expect(paper).toBeHidden();
    await settings.tap();
    await expect(paper).toHaveValue("A4");
    await paper.press("Escape");
    await expect(paper).toBeHidden();
    await expect(settings).toBeFocused();
    await settings.tap();
    await viewport.tap({ position: { x: 12, y: 410 } });
    await expect(settings).toHaveAttribute("aria-expanded", "false");
    await page.getByRole("link", { name: /返回编辑/ }).tap();
    await expect(summary).toHaveValue(text);
  });
});
