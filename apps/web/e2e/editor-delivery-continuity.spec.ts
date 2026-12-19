import { openEditorDesign } from "./editor-chrome";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { readFile } from "node:fs/promises";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { mixedMaster } from "./resume-assembly-fixtures";
import { artifact, exportPdf, holdResumeWrites, pdfText, rows, seedMaster } from "./resume-assembly-helper";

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
  const confirm = dialog.getByRole("button", { name: /^(开始导出|已知晓，继续导出)$/ });
  // Capture in the click event itself, before React starts the PDF job.
  const [confirmed] = await Promise.all([
    dialog.evaluate(element => new Promise<{ label: string; pages: number; density: string | null }>(resolve => {
      element.addEventListener("click", () => resolve({
        label: element.textContent ?? "",
        pages: document.querySelectorAll(".pp-sheets .resume-page").length,
        density: document.querySelector(".pp-root")!.getAttribute("data-density"),
      }), { once: true, capture: true });
    })),
    confirm.click(),
  ]);
  const file = await download;
  const path = info.outputPath(`${name}.pdf`);
  await file.saveAs(path);
  await info.attach(name, { path, contentType: "application/pdf" });
  await expect(dialog).toBeHidden();
  const bytes = await readFile(path);
  expect(confirmed.label).toContain(expectedPaper + " · " + confirmed.pages + " 页");
  expect([...bytes.toString("latin1").matchAll(/\/Type\s*\/Page\b/g)]).toHaveLength(confirmed.pages);
  expect(await page.locator(".pp-sheets .resume-page").count()).toBe(confirmed.pages);
  expect(await page.locator(".pp-root").getAttribute("data-density")).toBe(confirmed.density);
  return bytes;
}

const proofPanel = (page: Page) => page.getByRole("complementary", { name: "导出校样", exact: true });
const proofText = (page: Page) => proofPanel(page).getByRole("region", { name: "已生成的 PDF 文字", exact: true });
const sourceNotice = (page: Page) => page.getByRole("group", { name: "稿件更新", exact: true });

test("an already open workbench withdraws its PDF after another tab saves a hidden summary", async ({ page, context }, info) => {
  const asset = mixedMaster(true);
  asset.presentation.paper = "Letter";
  asset.content.basics.summary = "WITHDRAWNFROMWORKBENCH 已撤回的虚构总结";
  await seedMaster(page, asset);
  const editor = `/app/resumes/${asset.meta.id}/edit`;
  await page.goto(editor);
  await page.getByRole("button", { name: "打开导出校样", exact: true }).click();
  await proofPanel(page).getByRole("button", { name: "读取 PDF 文字", exact: true }).click();
  await expect(proofText(page)).toContainText("WITHDRAWNFROMWORKBENCH");
  await page.getByRole("button", { name: "导出 PDF", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "导出 PDF", exact: true })).toBeVisible();
  const downloads: string[] = [];
  page.on("download", file => downloads.push(file.suggestedFilename()));

  const writer = await context.newPage();
  await writer.goto(editor);
  const latestName = "乔乔 WORKBENCH UPDATED";
  await writer.getByRole("textbox", { name: "姓名", exact: true }).fill(latestName);
  await writer.getByRole("button", { name: "隐藏「个人总结」模块", exact: true }).click();
  await expect.poll(async () => (await rows<Resume>(writer, "resumes"))[0]).toMatchObject({
    content: { basics: { fullName: latestName } }, presentation: { hiddenSections: expect.arrayContaining(["summary"]) },
  });
  // The storage event reaches the workbench even before switching focus back to it.
  const notice = sourceNotice(page);
  await expect(notice).toBeVisible();
  await expect(page.getByRole("status", { name: "纸面状态" })).toHaveText("纸面待更新");
  await expect(page.getByRole("dialog", { name: "导出 PDF", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "导出 PDF", exact: true })).toBeDisabled();
  await expect(proofText(page)).toHaveCount(0);
  expect(downloads).toHaveLength(0);
  await page.bringToFront();
  await notice.getByRole("button", { name: "载入最新稿", exact: true }).click();
  await expect(notice).toHaveCount(0);
  await expect(page.getByRole("status", { name: "纸面状态" })).toHaveText("纸面已更新");
  await expect(page.getByRole("button", { name: "打开导出校样", exact: true })).toBeFocused();
  await proofPanel(page).getByRole("button", { name: "读取 PDF 文字", exact: true }).click();
  await expect(proofText(page)).toContainText("WORKBENCH");
  await expect(proofText(page)).not.toContainText("WITHDRAWNFROMWORKBENCH");
  const inspected = (await proofText(page).locator("pre").allTextContents()).join("\n");
  const pdf = await exportPdf(page, info, "workbench-latest-letter");
  expect(pdfText(pdf)).toBe(inspected);
  expect(downloads).toHaveLength(1);
});

test("a same-revision restore during workbench PDF capture preserves the subsequent local draft as a copy", async ({ page, context }, info) => {
  const original = mixedMaster(true);
  original.content.basics.summary = "WORKBENCH ORIGINAL 已撤回的虚构总结";
  await seedMaster(page, original);
  await page.goto(`/app/resumes/${original.meta.id}/edit`);
  await page.getByRole("button", { name: "打开导出校样", exact: true }).click();
  const read = proofPanel(page).getByRole("button", { name: "读取 PDF 文字", exact: true });
  const other = await context.newPage();
  await other.goto("/app/resumes");
  await page.bringToFront();
  let fetched!: () => void;
  let release!: () => void;
  const fetching = new Promise<void>(resolve => { fetched = resolve; });
  const hold = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/fonts/pdf/metrics.json", async route => {
    fetched();
    await hold;
    await route.continue();
  });
  const restored = structuredClone(original);
  restored.content.basics.fullName = "乔乔 RESTORE WINNER";
  restored.presentation.paper = "Letter";
  restored.presentation.templateId = "arch-blueprint";
  restored.presentation.hiddenSections.push("summary");
  try {
    await read.click();
    await fetching;
    // Change the saved paper without a revision bump or a browser notification.
    await seedMaster(other, restored);
    await expect(sourceNotice(page)).toHaveCount(0);
  } finally {
    release();
  }
  await expect(sourceNotice(page)).toBeVisible({ timeout: 20_000 });
  await expect(read).toBeDisabled();
  await expect(proofText(page)).toHaveCount(0);
  await page.getByRole("button", { name: "关闭导出校样", exact: true }).click();

  const formName = page.getByRole("textbox", { name: "姓名", exact: true });
  const local = "乔乔 LOCAL DRAFT";
  await formName.fill(local);
  const conflict = page.getByRole("dialog", { name: "保存冲突", exact: true });
  await conflict.getByRole("button", { name: "查看差异", exact: true }).click();
  await expect(conflict.getByRole("region", { name: "我的草稿", exact: true })).toContainText("LOCAL DRAFT");
  await expect(conflict.getByRole("region", { name: "存储版本", exact: true })).toContainText("RESTORE WINNER");
  await conflict.getByRole("button", { name: "保留我的副本并载入存储版本", exact: true }).click();
  await expect(formName).toHaveValue(restored.content.basics.fullName);
  const entries = await rows<Resume>(other, "resumes");
  expect(entries).toHaveLength(2);
  expect(entries.find(row => row.meta.id !== original.meta.id)?.content.basics.fullName).toBe(local);
  expect(entries.find(row => row.meta.id === original.meta.id)).toMatchObject({ ...restored });
  await expect(sourceNotice(page)).toHaveCount(0);
  const pdf = await downloadPaper(page, info, "workbench-restore-winner", "架构图谱 · Letter");
  const text = pdfText(pdf);
  expect(text).toContain("RESTORE WINNER");
  expect(text).not.toContain("WORKBENCH ORIGINAL");
  expect(text).not.toContain("LOCAL DRAFT");
});

test("independent preview waits for the latest draft before downloading the chosen paper", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const asset = mixedMaster(true);
  const editorPath = `/app/resumes/${asset.meta.id}/edit`;
  const previewPath = `/app/resumes/${asset.meta.id}/preview`;
  await seedMaster(page, asset);
  await page.goto(editorPath);

  await openEditorDesign(page, "模板");
  await page.getByRole("button", { name: "试穿技档清单", exact: true }).click();
  await openEditorDesign(page, "样式");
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
  const restored = await downloadPaper(page, info, "workbench-return-letter", "技档清单 · Letter");
  expect(pdfText(restored).replace(/\n/g, "")).toContain("Delivery Latest");
  expect(pdfText(restored)).not.toContain("Delivery First");
  expect(restored.toString("latin1")).toMatch(/\/MediaBox \[0 0 612 792\]/u);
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
    const views = page.getByRole("navigation", { name: "简历工作区视图" });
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
