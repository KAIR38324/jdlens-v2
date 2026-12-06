import { openEditorMenuAction } from "./editor-chrome";
import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { createMasterViaWizard } from "./helpers";

async function readResumes(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      return await new Promise<Array<{ id: string; revision: number; content: { basics: { summary: string } } }>>((resolve, reject) => {
        const request = db.transaction("resumes", "readonly").objectStore("resumes").getAll();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    } finally { db.close(); }
  });
}

async function exportZip(page: Page) {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "导出备份 ZIP" }).click();
  const download = await pending;
  return readFile((await download.path())!);
}

test("T27 real ZIP inspection rejects corrupt/versioned input and failed replace rolls back", async ({ page }) => {
  const id = await createMasterViaWizard(page, { summary: "备份源合成正文" });
  await page.goto("/app/data");
  const bytes = await exportZip(page);
  const source = await readResumes(page);
  const chooser = page.getByLabel("选择备份 ZIP 文件");
  await chooser.setInputFiles({ name: "corrupt.zip", mimeType: "application/zip", buffer: Buffer.from("corrupt synthetic ZIP") });
  await expect(page.getByRole("alert").getByText("检查未通过", { exact: true })).toBeVisible();
  expect(await readResumes(page)).toEqual(source);
  await expect(page.getByRole("button", { name: "确认恢复" })).toHaveCount(0);

  const archive = unzipSync(bytes);
  const manifest = JSON.parse(strFromU8(archive["manifest.json"]!));
  manifest.schemaVersion = "99.0.0";
  archive["manifest.json"] = strToU8(JSON.stringify(manifest));
  await chooser.setInputFiles({ name: "future-version.zip", mimeType: "application/zip", buffer: Buffer.from(zipSync(archive)) });
  await expect(page.getByRole("alert").getByText("检查未通过", { exact: true })).toBeVisible();
  expect(await readResumes(page)).toEqual(source);

  await page.goto(`/app/resumes/${id}/edit`);
  await page.getByRole("textbox", { name: "个人总结", exact: true }).fill("必须在恢复失败后保留的本地新正文");
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
  await expect.poll(async () => (await readResumes(page))[0]?.content.basics.summary).toBe("必须在恢复失败后保留的本地新正文");
  const beforeFailure = await readResumes(page);
  await page.goto("/app/data");
  await chooser.setInputFiles({ name: "valid.zip", mimeType: "application/zip", buffer: bytes });
  await expect(page.getByRole("status").getByText("检查通过", { exact: true })).toBeVisible();
  expect(await readResumes(page)).toEqual(beforeFailure); // inspection must be zero-write
  await page.getByRole("radio", { name: /替换/ }).check();
  await page.getByRole("button", { name: "确认恢复" }).click();
  // Throw at the actual browser IDB write, after replace has entered its transaction.
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    document.documentElement.dataset.restoreFaultInjected = "false";
    IDBObjectStore.prototype.put = function (value, key) {
      if (this.name === "resumes") {
        document.documentElement.dataset.restoreFaultInjected = "true";
        IDBObjectStore.prototype.put = original;
        throw new DOMException("synthetic one-shot quota failure", "QuotaExceededError");
      }
      return key === undefined ? original.call(this, value) : original.call(this, value, key);
    };
  });
  await page.getByRole("button", { name: "开始恢复" }).click();
  await expect(page.getByRole("alert").filter({ hasText: /恢复失败.*原有数据未改动|恢复失败.*事务已回滚/ })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-restore-fault-injected", "true");
  expect(await readResumes(page)).toEqual(beforeFailure);
  await page.reload();
  expect(await readResumes(page)).toEqual(beforeFailure);
});

test("T29 offline saved edits and browser PDF survive reconnect without rollback", async ({ page, context }) => {
  const id = await createMasterViaWizard(page, { summary: "在线时已保存的合成摘要" });
  const editUrl = `/app/resumes/${id}/edit`;
  const previewUrl = `/app/resumes/${id}/preview`;
  // Preload the visited editor, PDF engine and local font assets in the real SW.
  await page.goto(previewUrl);
  await page.getByRole("button", { name: "导出 PDF" }).click();
  const firstDownload = page.waitForEvent("download");
  await page.getByRole("dialog").getByRole("button", { name: /开始导出|已知晓，继续导出/ }).click();
  await firstDownload;
  await page.goto(editUrl);
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  const before = (await readResumes(page))[0]!;
  await context.setOffline(true);
  await openEditorMenuAction(page, "简历操作", "工作台导航");
  await expect(page.getByText("离线：本地功能可用，AI/抓取已暂停")).toBeVisible();
  const sentinel = "离线编辑成功后不可回滚的合成正文";
  await page.getByRole("textbox", { name: "个人总结", exact: true }).fill(sentinel);
  await expect.poll(async () => (await readResumes(page))[0]?.content.basics.summary).toBe(sentinel);
  const saved = (await readResumes(page))[0]!;
  expect(saved.revision).toBeGreaterThan(before.revision);
  await page.reload();
  await expect(page.getByRole("textbox", { name: "个人总结", exact: true })).toHaveValue(sentinel);
  await page.goto(previewUrl);
  await expect(page.locator(".resume-page").first()).toContainText(sentinel);
  await page.getByRole("button", { name: "导出 PDF" }).click();
  const offlineDownload = page.waitForEvent("download");
  await page.getByRole("dialog").getByRole("button", { name: /开始导出|已知晓，继续导出/ }).click();
  const pdf = await readFile((await (await offlineDownload).path())!);
  expect(pdf.subarray(0, 8).toString("latin1")).toBe("%PDF-1.7");
  const runs = [...pdf.toString("latin1").matchAll(/<([0-9A-Fa-f]+)> Tj/g)].map((match) => {
    const hex = match[1]!;
    return Array.from({ length: hex.length / 4 }, (_, i) => String.fromCodePoint(parseInt(hex.slice(i * 4, i * 4 + 4), 16))).join("");
  }).join("\n");
  expect(runs).toContain(sentinel);
  await context.setOffline(false);
  await expect(page.getByText("离线：本地功能可用，AI/抓取已暂停")).toBeHidden();
  expect(await readResumes(page)).toEqual([saved]);
});

test("T29 offline file parse is gated and never queued for reconnect", async ({ page, context }) => {
  await page.goto("/app/resumes/import");
  await expect(page.getByRole("button", { name: "选择文件" })).toBeVisible();
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/v2/files/resumes:parse")) requests.push(request.url());
  });
  await context.setOffline(true);
  await expect(page.getByText("离线：本地功能可用，AI/抓取已暂停")).toBeVisible();
  await page.locator('input[type="file"][aria-label="选择简历文件"]').setInputFiles({
    name: "offline-synthetic.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7\nsynthetic offline input"),
  });
  const start = page.getByRole("button", { name: "开始解析" });
  await expect(start).toBeVisible();
  await expect.soft(start).toBeDisabled();
  if (await start.isEnabled()) {
    await start.click();
    // Settle the attempted request while still offline before testing reconnect.
    await expect(page.getByRole("region", { name: "导入失败" })).toBeVisible();
  }
  expect.soft(requests).toEqual([]);
  const beforeReconnect = [...requests];
  await context.setOffline(false);
  await expect(page.getByText("离线：本地功能可用，AI/抓取已暂停")).toBeHidden();
  expect(requests).toEqual(beforeReconnect);
  expect(await readResumes(page)).toEqual([]);
});
