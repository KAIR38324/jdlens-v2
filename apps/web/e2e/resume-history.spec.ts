import { openEditorMenuAction, openEditorDesign } from "./editor-chrome";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { backupVersions, inspectBackupPackage } from "@jdlens/local-data";
import { inspect, restore } from "./resume-assembly-backup-helper";
import { mixedMaster } from "./resume-assembly-fixtures";
import { artifact, exportPdf, pdfText, rows, seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block" });

const historyDialog = (page: Page) => page.getByRole("dialog", { name: "版本历史", exact: true });
const editorName = (page: Page) => page.getByRole("textbox", { name: "姓名", exact: true });
const saved = (page: Page) => expect(page.getByRole("status", { name: "本地保存状态" })).toHaveText("已保存");

async function download(page: Page, button: Locator, file: string, info: TestInfo): Promise<Buffer> {
  const pending = page.waitForEvent("download");
  await button.click();
  const result = await pending;
  const path = info.outputPath(file);
  await result.saveAs(path);
  return readFile(path);
}

async function prepareActivation(page: Page, panel: Locator, info: TestInfo, file = "before-cutover.zip") {
  const bytes = await download(page, panel.getByRole("button", { name: "下载 2.1 兼容备份", exact: true }), file, info);
  const inspection = await inspectBackupPackage(bytes);
  expect(inspection.valid).toBe(true);
  expect(inspection.manifest?.schemaVersion).toBe("2.1.0");
  await panel.getByLabel("选择已保存的兼容备份 ZIP", { exact: true }).setInputFiles({ name: file, mimeType: "application/zip", buffer: bytes });
  return panel.getByRole("button", { name: "核验备份并启用", exact: true });
}

async function nameVersion(dialog: Locator, name: string) {
  await dialog.getByRole("textbox", { name: "版本名称" }).fill(name);
  await dialog.getByRole("button", { name: "保存当前版本", exact: true }).click();
  await expect(dialog.getByRole("button", { name: new RegExp(`^比较${name}`) })).toBeVisible();
}

test("stale history comparison reloads the same version and requires a new restore confirmation", async ({ page, context }, info) => {
  const resume = mixedMaster();
  resume.content.basics.fullName = "周宜 HISTORY ORIGINAL";
  const path = `/app/resumes/${resume.meta.id}/edit`;
  await page.setViewportSize({ width: 1440, height: 900 });
  await seedMaster(page, resume);
  await page.goto(path);
  const open = page.getByRole("button", { name: "简历操作", exact: true });
  await openEditorMenuAction(page, "简历操作", "版本历史");
  const dialog = historyDialog(page);
  await (await prepareActivation(page, dialog, info)).click();
  await nameVersion(dialog, "原始投递版");
  await dialog.getByRole("button", { name: "返回编辑器", exact: true }).click();

  await editorName(page).fill("周宜 HISTORY COMPARISON");
  await saved(page);
  await openEditorMenuAction(page, "简历操作", "版本历史");
  await dialog.getByRole("button", { name: /^比较原始投递版/ }).click();
  const current = dialog.getByRole("region", { name: "当前稿", exact: true });
  const selected = dialog.getByRole("region", { name: "原始投递版", exact: true });
  await expect(current).toContainText("HISTORY COMPARISON");
  await expect(selected).toContainText("HISTORY ORIGINAL");

  const peer = await context.newPage();
  try {
    await peer.goto(path);
    await expect(editorName(peer)).toHaveValue("周宜 HISTORY COMPARISON");
    await editorName(peer).fill("周宜 HISTORY OTHER WINDOW");
    await saved(peer);
  } finally { await peer.close(); }

  const restoreVersion = dialog.getByRole("button", { name: "恢复此版本…", exact: true });
  const confirm = dialog.getByRole("button", { name: "确认恢复", exact: true });
  await restoreVersion.click();
  await confirm.click();
  await expect(dialog.getByRole("alert")).toContainText("当前稿已在另一处更新");
  await dialog.getByRole("button", { name: "载入最新稿并重新比较", exact: true }).click();
  await expect(current).toContainText("HISTORY OTHER WINDOW");
  await expect(selected).toContainText("HISTORY ORIGINAL");
  await expect(confirm).toHaveCount(0);
  await expect(restoreVersion).toBeEnabled();
  await artifact(page, info, "same-history-new-current");

  await restoreVersion.click();
  await confirm.click();
  await expect(dialog).toBeHidden();
  await expect(editorName(page)).toHaveValue("周宜 HISTORY ORIGINAL");
  await expect(open).toBeFocused();
  await openEditorMenuAction(page, "简历操作", "版本历史");
  await expect(dialog.getByRole("button", { name: /^比较恢复前/ })).toHaveCount(1);
  await dialog.getByRole("button", { name: /^比较恢复前/ }).click();
  await expect(dialog.getByRole("region", { name: "恢复前", exact: true })).toContainText("HISTORY OTHER WINDOW");
  await page.keyboard.press("Escape");
  await editorName(page).fill("周宜 HISTORY CONTINUED");
  await saved(page);
  const pdf = pdfText(await exportPdf(page, info, "continued-after-history"));
  expect(pdf).toContain("HISTORY CONTINUED");
  expect(pdf).not.toContain("HISTORY OTHER WINDOW");
});

test("touch history returns to the version list if another window removes the selected snapshot", async ({ browser, baseURL }, info) => {
  const touch = await browser.newContext({
    baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block",
  });
  try {
    const page = await touch.newPage();
    const resume = mixedMaster();
    await seedMaster(page, resume);
    const path = `/app/resumes/${resume.meta.id}/edit`;
    await page.goto(path);
    await openEditorMenuAction(page, "简历操作", "版本历史", true);
    const dialog = historyDialog(page);
    await (await prepareActivation(page, dialog, info)).tap();
    await nameVersion(dialog, "保留的版本");
    await nameVersion(dialog, "另一窗口删除的版本");
    await dialog.getByRole("button", { name: /^比较另一窗口删除的版本/ }).tap();
    await expect(dialog.getByRole("region", { name: "当前稿", exact: true })).toBeVisible();

    const peer = await touch.newPage();
    try {
      await peer.goto(path);
      await openEditorMenuAction(peer, "简历操作", "版本历史", true);
      const other = historyDialog(peer);
      await other.getByRole("button", { name: /^比较另一窗口删除的版本/ }).tap();
      await other.getByRole("button", { name: "删除此版本…", exact: true }).tap();
      await other.getByRole("button", { name: "确认删除版本", exact: true }).tap();
      await expect(other.getByText("历史版本已删除。", { exact: true })).toBeVisible();
    } finally { await peer.close(); }

    await dialog.getByRole("button", { name: "恢复此版本…", exact: true }).tap();
    await dialog.getByRole("button", { name: "确认恢复", exact: true }).tap();
    await expect(dialog.getByRole("alert")).toContainText("这条历史记录已变化");
    await dialog.getByRole("button", { name: "载入最新稿并重新比较", exact: true }).tap();
    const list = dialog.getByRole("list", { name: "历史版本列表", exact: true });
    await expect(list).toHaveText(/保留的版本/);
    await expect(list).toBeFocused();
    await expect(dialog.getByText("所选历史版本已被移除。请从列表选择另一版。", { exact: true })).toBeVisible();
    await expect(dialog.getByRole("button", { name: /^比较恢复前/ })).toHaveCount(0);
    await artifact(page, info, "touch-history-selected-version-removed");
    await dialog.getByRole("button", { name: "返回编辑器", exact: true }).tap();
    await expect(editorName(page)).toHaveValue(resume.content.basics.fullName);
  } finally { await touch.close(); }
});

test("desktop protects cutover, compares real paper, saves prior revision and exports both backup formats", async ({ page, context, browser }, info) => {
  test.setTimeout(105_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const resume = mixedMaster(true);
  resume.content.basics.fullName = "周宜 VERSION ONE";
  await seedMaster(page, resume);
  const path = `/app/resumes/${resume.meta.id}/edit`;
  await page.goto(path);
  await expect(editorName(page)).toHaveValue(resume.content.basics.fullName);
  const button = page.getByRole("button", { name: "简历操作", exact: true });
  await openEditorMenuAction(page, "简历操作", "版本历史");
  const dialog = historyDialog(page);
  const stale = await prepareActivation(page, dialog, info, "before-stale-cutover.zip");
  const peer = await context.newPage();
  await peer.goto(path);
  await editorName(peer).fill("周宜 VERSION BEFORE");
  await saved(peer);
  await stale.click();
  await expect(dialog.getByRole("alert")).toContainText("兼容备份与本机当前稿件有差异");
  await expect.poll(async () => (await rows(peer, "resumes")).length).toBe(1);

  await expect(dialog.getByText("切换后旧版会显示空资料库", { exact: false })).toBeVisible();
  const enable = await prepareActivation(page, dialog, info);
  await enable.click();
  await expect(dialog.getByRole("textbox", { name: "版本名称" })).toBeVisible();
  expect(await rows(page, "resumes")).toHaveLength(0);
  // Old editor state can still be stale. Saving a named version must bind to
  // the current stored record, and require a fresh read after a mismatch.
  await dialog.getByRole("textbox", { name: "版本名称" }).fill("初次投递");
  await dialog.getByRole("button", { name: "保存当前版本" }).click();
  await expect(dialog.getByRole("alert")).toContainText("当前稿已在另一处更新");
  await dialog.getByRole("button", { name: "载入最新稿", exact: true }).click();
  await nameVersion(dialog, "初次投递");
  await dialog.getByRole("button", { name: "返回编辑器" }).click();
  await expect(button).toBeFocused();

  await editorName(page).fill("周宜 VERSION AFTER");
  await saved(page);
  await openEditorDesign(page, "样式");
  await page.getByRole("combobox", { name: "纸张", exact: true }).selectOption("Letter");
  await page.getByRole("button", { name: "应用样式", exact: true }).click();
  await saved(page);
  await openEditorMenuAction(page, "简历操作", "版本历史");
  const choose = dialog.getByRole("button", { name: /^比较初次投递/ });
  await choose.click();
  await expect(dialog.getByRole("region", { name: "当前稿", exact: true }).locator(".pp-sheets [data-page]").first()).toHaveAttribute("data-paper", "Letter");
  await expect(dialog.getByRole("region", { name: "初次投递", exact: true }).locator(".pp-sheets [data-page]").first()).toHaveAttribute("data-paper", "A4");
  await artifact(page, info, "history-two-papers");
  await dialog.getByRole("button", { name: "返回版本列表" }).click();
  await expect(choose).toBeFocused();
  await choose.click();
  await dialog.getByRole("button", { name: "恢复此版本…", exact: true }).click();
  await dialog.getByRole("button", { name: "确认恢复", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(editorName(page)).toHaveValue("周宜 VERSION BEFORE");
  await page.reload();
  await expect(editorName(page)).toHaveValue("周宜 VERSION BEFORE");
  await openEditorMenuAction(page, "简历操作", "版本历史");
  const before = dialog.getByRole("button", { name: /^比较恢复前/ });
  await expect(before).toHaveCount(1);
  await before.click();
  await expect(dialog.getByRole("region", { name: "恢复前", exact: true })).toContainText("VERSION AFTER");
  await page.keyboard.press("Escape");
  expect(pdfText(await exportPdf(page, info, "restored-a4"))).toContain("VERSION BEFORE");

  await page.goto("/app/data");
  const full = await download(page, page.getByRole("button", { name: "导出备份 ZIP", exact: true }), "history-2.2.zip", info);
  const fullCheck = await inspectBackupPackage(full);
  expect(fullCheck.valid).toBe(true);
  expect(fullCheck.manifest?.schemaVersion).toBe("2.2.0");
  expect(backupVersions(fullCheck.manifest!).map(version => version.kind).sort()).toEqual(["before-restore", "named"]);
  await page.getByText("返回旧版与兼容备份", { exact: true }).click();
  const compatible = await download(page, page.getByRole("button", { name: "下载最新 2.1 兼容包", exact: true }), "current-compatible-2.1.zip", info);
  const compatCheck = await inspectBackupPackage(compatible);
  expect(compatCheck.manifest?.schemaVersion).toBe("2.1.0");
  expect(backupVersions(compatCheck.manifest!)).toEqual([]);
  expect(compatCheck.manifest?.entities.resumes).toEqual(fullCheck.manifest?.entities.resumes);

  const mobile = await browser.newContext({ baseURL: new URL(page.url()).origin, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    const touch = await mobile.newPage();
    await inspect(touch, full, true, "history-2.2.zip");
    await expect(touch.getByRole("button", { name: "确认恢复", exact: true })).toBeDisabled();
    await touch.getByRole("button", { name: "启用新版资料库以恢复历史" }).tap();
    const activation = touch.getByRole("dialog", { name: "启用新版资料库" });
    await (await prepareActivation(touch, activation, info, "empty-library-compatible.zip")).tap();
    await expect(activation).toBeHidden();
    await restore(touch, "replace");
    await expect(touch.getByText(/历史版本新增 2/)).toBeVisible();
    await touch.goto(path);
    await openEditorMenuAction(touch, "简历操作", "版本历史", true);
    const mobileHistory = historyDialog(touch);
    await mobileHistory.getByRole("button", { name: /^比较恢复前/ }).tap();
    await mobileHistory.getByRole("button", { name: "恢复前", exact: true }).tap();
    await expect(mobileHistory.getByRole("region", { name: "恢复前", exact: true }).locator(".pp-sheets [data-page]").first()).toHaveAttribute("data-paper", "Letter");
    await artifact(touch, info, "touch-history-letter");
    await mobileHistory.getByRole("button", { name: "恢复此版本…", exact: true }).tap();
    await mobileHistory.getByRole("button", { name: "确认恢复", exact: true }).tap();
    await expect(editorName(touch)).toHaveValue("周宜 VERSION AFTER");
    expect(pdfText(await exportPdf(touch, info, "restored-letter"))).toContain("VERSION AFTER");
  } finally { await mobile.close(); }
});

test("native cutoff and history restoration roll back after writing, then allow retries", async ({ page, context }, info) => {
  test.setTimeout(90_000);
  const resume = mixedMaster();
  await seedMaster(page, resume);
  const path = `/app/resumes/${resume.meta.id}/edit`;
  await page.goto(path);
  await openEditorMenuAction(page, "简历操作", "版本历史");
  const dialog = historyDialog(page);
  const activation = await prepareActivation(page, dialog, info);

  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function(value, key) {
      if (this.name === "generationControl" && value?.key === "active") {
        IDBObjectStore.prototype.add = original;
        throw new DOMException("模拟切换提交失败", "QuotaExceededError");
      }
      return original.call(this, value, key);
    };
  });
  await activation.click();
  await expect(dialog.getByRole("alert")).toContainText("模拟切换提交失败");
  // The fault is after clearing the old stores inside the retirement transaction.
  // A fresh connection must still see the original row.
  expect(await rows(page, "resumes")).toHaveLength(1);
  await page.reload();
  await expect(editorName(page)).toHaveValue(resume.content.basics.fullName);
  await openEditorMenuAction(page, "简历操作", "版本历史");
  await (await prepareActivation(page, dialog, info, "retry-cutover.zip")).click();
  await nameVersion(dialog, "可恢复的版本");
  await dialog.getByRole("button", { name: "返回编辑器" }).click();
  await editorName(page).fill("夏清 AFTER FAILURE");
  await saved(page);

  const peer = await context.newPage();
  await peer.goto(path);
  await expect(editorName(peer)).toHaveValue("夏清 AFTER FAILURE");
  await peer.evaluate(() => {
    void navigator.locks.request("jdlens-business-v2:history-cutover", async () => {
      await new Promise<void>(resolve => Reflect.set(window, "releaseSyntheticCutoverLock", resolve));
    });
  });
  await expect.poll(() => peer.evaluate(() => typeof Reflect.get(window, "releaseSyntheticCutoverLock"))).toBe("function");
  await openEditorMenuAction(page, "简历操作", "版本历史");
  await expect(dialog.getByText("正在读取版本历史…", { exact: true })).toBeVisible();
  await peer.close();  // A closed window releases the browser-managed exclusive lock.
  await dialog.getByRole("button", { name: /^比较可恢复的版本/ }).click();

  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(value, key) {
      if (this.name === "searchDocuments" && value?.entityKey?.startsWith("resumes:")) {
        IDBObjectStore.prototype.put = original;
        throw new DOMException("模拟索引写入失败", "QuotaExceededError");
      }
      return original.call(this, value, key);
    };
  });
  await dialog.getByRole("button", { name: "恢复此版本…" }).click();
  await dialog.getByRole("button", { name: "确认恢复", exact: true }).click();
  await expect(dialog.getByRole("alert")).toContainText("本次写入失败");
  await page.keyboard.press("Escape");
  await page.reload();
  await expect(editorName(page)).toHaveValue("夏清 AFTER FAILURE");
  await openEditorMenuAction(page, "简历操作", "版本历史");
  await expect(dialog.getByRole("button", { name: /^比较可恢复的版本/ })).toBeVisible();
  await expect(dialog.getByRole("button", { name: /^比较恢复前/ })).toHaveCount(0);
  await dialog.getByRole("button", { name: /^比较可恢复的版本/ }).click();
  await dialog.getByRole("button", { name: "恢复此版本…" }).click();
  await dialog.getByRole("button", { name: "确认恢复", exact: true }).click();
  await expect(editorName(page)).toHaveValue(resume.content.basics.fullName);
});
