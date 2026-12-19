import { expect, test } from "@playwright/test";
import { createMasterViaWizard } from "./helpers";

test("T07: cancelling ordinary navigation from an unsaved editor keeps the draft editable", async ({ page }) => {
  const resumeId = await createMasterViaWizard(page, { summary: "已保存的初始摘要。" });
  const editor = page.getByRole("group", { name: "简历内容编辑" });
  const summary = page.getByRole("textbox", { name: "个人总结" });

  await expect(editor).toBeVisible();
  await expect(summary).toHaveValue("已保存的初始摘要。");
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");

  const finalInput = "QA-A01 合成未保存末次输入";
  await summary.fill(finalInput);
  await expect(page.locator(".rs2-save-state")).toHaveText("保存中");

  let beforeUnloadCount = 0;
  page.on("dialog", async (dialog) => {
    if (dialog.type() === "beforeunload") {
      beforeUnloadCount += 1;
      await dialog.dismiss();
    } else {
      await dialog.dismiss();
    }
  });

  // A normal in-browser navigation is cancellable by the native unsaved-change prompt.
  // Do not assert that a forced process kill restores input that was never saved.
  void page.goto("/app/resumes").catch(() => undefined);
  await expect.poll(() => beforeUnloadCount).toBe(1);
  await expect(page).toHaveURL(new RegExp(`/app/resumes/${resumeId}/edit$`));
  await expect(summary).toHaveValue(finalInput);

  // Cancelling must leave a usable editor, and a subsequent successful save must survive reload.
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
  await page.reload();
  await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue(finalInput);
});

test("T07: cancelling the editor's asset-library Link navigation keeps the draft editable", async ({ page }) => {
  const resumeId = await createMasterViaWizard(page, { summary: "已保存的初始摘要。" });
  const summary = page.getByRole("textbox", { name: "个人总结" });
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");

  const finalInput = "QA-A01 合成 SPA 未保存末次输入";
  await summary.fill(finalInput);
  await expect(page.locator(".rs2-save-state")).toHaveText("保存中");

  let browserPromptCount = 0;
  page.on("dialog", async (dialog) => {
    if (dialog.type() === "beforeunload" || dialog.type() === "confirm") browserPromptCount += 1;
    await dialog.dismiss();
  });

  // Next Link navigation is a separate path from the full-document beforeunload case above.
  await page.getByRole("link", { name: "返回资产库", exact: true }).click();
  const appDialog = page.getByRole("dialog");
  await expect
    .poll(async () => browserPromptCount > 0 || (await appDialog.count()) > 0)
    .toBe(true);

  if (await appDialog.count()) {
    await appDialog.getByRole("button", { name: /取消|留在/ }).click();
  }
  await expect(page).toHaveURL(new RegExp(`/app/resumes/${resumeId}/edit$`));
  await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue(finalInput);
  const continued = `${finalInput}，取消离开后继续编辑`;
  await summary.fill(continued);
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
  await page.reload();
  await expect(summary).toHaveValue(continued);
});

test("T08: a stale editor tab cannot overwrite the other tab's saved resume revision", async ({ context, page }) => {
  const resumeId = await createMasterViaWizard(page, { summary: "初始合成摘要。" });
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");

  const staleTab = await context.newPage();
  await staleTab.goto(`/app/resumes/${resumeId}/edit`);
  const staleSummary = staleTab.getByRole("textbox", { name: "个人总结" });
  await expect(staleSummary).toHaveValue("初始合成摘要。");
  await expect(staleTab.locator(".rs2-save-state")).toHaveText("已保存");

  const latestSummary = "标签页 A 已保存的修订";
  await page.getByRole("textbox", { name: "个人总结" }).fill(latestSummary);
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存", { timeout: 5000 });

  await staleSummary.fill("标签页 B 的过期修订");
  const conflict = staleTab.getByRole("dialog");
  await expect(conflict).toBeVisible({ timeout: 5000 });
  await expect(conflict).toContainText(/保存冲突/);
  await expect(staleSummary).toHaveValue("标签页 B 的过期修订");

  const storedSummary = await staleTab.evaluate(async (id) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<string>((resolve, reject) => {
        const tx = db.transaction("resumes", "readonly");
        const request = tx.objectStore("resumes").get(id);
        request.onsuccess = () => resolve(request.result.content.basics.summary);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }, resumeId);
  expect(storedSummary).toBe(latestSummary);
});

test("T08: failed local editor write keeps the in-memory draft and retry persists it", async ({ page }) => {
  const resumeId = await createMasterViaWizard(page, { summary: "未修改的本地摘要。" });
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");

  await page.evaluate(() => {
    const prototype = IDBObjectStore.prototype;
    const originalPut = prototype.put;
    let injected = false;
    prototype.put = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      if (!injected && this.name === "resumes") {
        injected = true;
        throw new DOMException("synthetic storage quota failure", "QuotaExceededError");
      }
      return key === undefined ? originalPut.call(this, value) : originalPut.call(this, value, key);
    };
  });

  const summary = page.getByRole("textbox", { name: "个人总结" });
  const unsaved = "注入失败后仍保留在编辑器的摘要";
  await summary.fill(unsaved);
  await expect(page.getByRole("status", { name: "本地保存状态" })).toHaveText("保存失败，草稿仍在", { timeout: 5000 });
  await expect(summary).toHaveValue(unsaved);

  const storedBeforeRetry = await page.evaluate(async (id) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<string>((resolve, reject) => {
        const tx = db.transaction("resumes", "readonly");
        const request = tx.objectStore("resumes").get(id);
        request.onsuccess = () => resolve(request.result.content.basics.summary);
        request.onerror = () => reject(request.error);
      });
    } finally {
      db.close();
    }
  }, resumeId);
  expect(storedBeforeRetry).toBe("未修改的本地摘要。");

  await page.getByRole("button", { name: "重试保存" }).click();
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存", { timeout: 5000 });
  await page.reload();
  await expect(page.getByRole("textbox", { name: "个人总结" })).toHaveValue(unsaved);
});

test.describe("T11 PDF transient font failure", () => {
  test.use({ serviceWorkers: "block" });

  test("preserves preview content and a retry downloads the PDF", async ({ page }) => {
  const sentinel = "T11 合成摘要在 PDF 失败后仍应保留";
  const metricsStatuses: number[] = [];
  const resumeId = await createMasterViaWizard(page, { summary: sentinel });
  await page.getByRole("textbox", { name: "邮箱" }).fill("qa@example.invalid");
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");

  // A fresh document gives the dynamically loaded PDF module an empty font cache.
  const previewPage = await page.context().newPage();
  await previewPage.route(/\/fonts\/pdf\/metrics\.json(?:\?.*)?$/, async (route) => {
    if (metricsStatuses.length === 0) {
      metricsStatuses.push(503);
      await route.fulfill({ status: 503, contentType: "application/json", body: "{}" });
      return;
    }
    const response = await route.fetch();
    metricsStatuses.push(response.status());
    await route.fulfill({ response });
  });

  await previewPage.goto(`/app/resumes/${resumeId}/preview`);
  await expect(previewPage.locator(".resume-page").first()).toContainText(sentinel);
  expect(metricsStatuses).toEqual([]);
  await previewPage.getByRole("button", { name: "导出 PDF" }).click();
  const exportDialog = previewPage.getByRole("dialog");
  await expect(exportDialog).toBeVisible();
  await exportDialog.getByRole("button", { name: "开始导出" }).click();

  await expect(previewPage.getByText(/PDF 字体资产加载失败/)).toBeVisible();
  expect(metricsStatuses).toEqual([503]);
  await expect(previewPage.locator(".resume-page").first()).toContainText(sentinel);
  await expect(exportDialog.getByLabel("导出文件名")).toHaveValue(/^测试用户-/);

  const downloadPromise = previewPage.waitForEvent("download");
  await exportDialog.getByRole("button", { name: "开始导出" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.pdf$/);
  expect(metricsStatuses).toEqual([503, 200]);
  await expect(previewPage.locator(".resume-page").first()).toContainText(sentinel);
  });
});
