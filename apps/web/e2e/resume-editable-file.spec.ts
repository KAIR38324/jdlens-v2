import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page, type TestInfo } from "@playwright/test";
import { clickCollectionCommand } from "./helpers";
import type { CustomResume, JD, Resume, ResumeVariant } from "@jdlens/contract-client/generated/current";
import { canonicalStringify, emptyEntityCollection, type BackupPackage } from "@jdlens/domain";
import { META_MIRROR_KEYS, packBackupPackage } from "@jdlens/local-data";
import { strFromU8, unzipSync } from "fflate";
import { makeBaseGraph, putSeeds } from "./full-qa-graph-roundtrip-seed";
import { businessSnapshot, hash, legacyBackup } from "./resume-assembly-backup-helper";
import { mixedMaster } from "./resume-assembly-fixtures";
import { artifact, cardInLibrary, enterAssembly, exportPdf, facts, pdfText, rows, seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block" });

async function downloadFile(page: Page, trigger: Locator, info: TestInfo, name: string, returnFocus = trigger) {
  await trigger.click();
  const dialog = page.getByRole("dialog", { name: "导出可编辑文件" });
  if (name === "variant") {
    await expect(dialog.getByText("包含这份母版的全部正文和版式")).toBeVisible();
    await expect(dialog.getByText("包含岗位原文和已保存的分析")).toBeVisible();
    await artifact(page, info, "variant-export-review");
  }
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "下载可编辑文件" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^JDLens-.+\.zip$/);
  const path = info.outputPath(`${name}.zip`);
  await file.saveAs(path);
  const bytes = await readFile(path);
  const files = unzipSync(bytes);
  const manifest = JSON.parse(strFromU8(files["manifest.json"]!)) as BackupPackage;
  const { checksum, ...body } = manifest;
  expect(hash(canonicalStringify(body))).toBe(checksum);
  for (const [collection, entities] of Object.entries(manifest.entities)) {
    const entityBytes = files[`entities/${collection}.json`]!;
    expect(hash(entityBytes)).toBe(manifest.counts[`fileSha256.${collection}`]);
    expect(JSON.parse(strFromU8(entityBytes))).toEqual(entities);
  }
  await expect(dialog).toBeHidden();
  await expect(returnFocus).toBeFocused();
  return { bytes, manifest };
}

async function chooseFile(page: Page, bytes: Uint8Array, name = "JDLens-测试简历.zip") {
  const dialog = page.getByRole("dialog", { name: "导入可编辑文件" });
  if (!await dialog.isVisible()) await clickCollectionCommand(page, "导入可编辑文件", "导入简历");
  await dialog.getByLabel("选择可编辑简历 ZIP").setInputFiles({ name, mimeType: "application/zip", buffer: Buffer.from(bytes) });
  return dialog;
}

test("unsaved desktop edits travel offline in one master file and produce an editable A4 PDF", async ({ page, browser, baseURL }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = mixedMaster();
  master.name = "工作台迁移示例";
  master.presentation.paper = "A4";
  master.presentation.hiddenSections = ["summary"];
  master.content.basics.summary = "隐藏的本机原始摘要。";
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${master.meta.id}/edit`);
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args: Parameters<IDBObjectStore["put"]>) {
      if (this.name === "resumes") throw new DOMException("synthetic save failure", "QuotaExceededError");
      return put.apply(this, args);
    };
  });
  const editedName = "顾远 WEN GU";
  await page.getByRole("textbox", { name: "姓名", exact: true }).fill(editedName);
  await expect(page.getByRole("status", { name: "本地保存状态" })).toHaveText("保存失败，草稿仍在");
  const documentMenu = page.getByRole("button", { name: "简历操作", exact: true });
  await documentMenu.click();
  const { bytes, manifest } = await downloadFile(page, page.getByRole("button", { name: "导出可编辑文件" }), info, "master-draft", documentMenu);
  expect(manifest.entities).toMatchObject({
    ...emptyEntityCollection(),
    resumes: [{ content: { basics: { fullName: editedName, summary: master.content.basics.summary } }, presentation: master.presentation }],
  });
  expect((await rows<Resume>(page, "resumes"))[0]!.content.basics.fullName).toBe(master.content.basics.fullName);

  const receiver = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });
  try {
    const destination = await receiver.newPage();
    const local = makeBaseGraph().master;
    await seedMaster(destination, local);
    const outbound: string[] = [];
    destination.on("request", request => { if (request.method() === "POST") outbound.push(request.url()); });
    await receiver.setOffline(true);
    const dialog = await chooseFile(destination, bytes);
    await expect(dialog.getByText("工作台迁移示例", { exact: true })).toBeVisible();
    expect((await rows<Resume>(destination, "resumes")).map(row => row.meta.id)).toEqual([local.meta.id]);
    await artifact(destination, info, "desktop-import-review");
    await dialog.getByRole("button", { name: "导入到资产库" }).click();
    await expect(dialog.getByRole("link", { name: "打开编辑器" })).toBeFocused();
    expect(outbound).toEqual([]);
    await receiver.setOffline(false);
    const opened = destination.waitForRequest(request =>
      request.isNavigationRequest() && new URL(request.url()).pathname === `/app/resumes/${master.meta.id}/edit`, { timeout: 5000 });
    await Promise.all([opened, dialog.getByRole("link", { name: "打开编辑器" }).click()]);
    const name = destination.getByRole("textbox", { name: "姓名", exact: true });
    await expect(name).toHaveValue(editedName);
    await name.fill("顾远 TRANSFERRED GU");
    await expect(destination.getByRole("status", { name: "本地保存状态" })).toHaveText("已保存");
    await destination.reload();
    await expect(name).toHaveValue("顾远 TRANSFERRED GU");
    const text = pdfText(await exportPdf(destination, info, "imported-master-a4"));
    expect(text).toContain("TRANSFERRED GU");
    expect(text).not.toContain(master.content.basics.summary);
  } finally {
    await receiver.close();
  }
});

test("a variant file previews both dependencies and rolls back a failed copy without altering local originals", async ({ page, browser, baseURL }, info) => {
  const { master, jd, variant } = makeBaseGraph();
  await seedMaster(page, master);
  await putSeeds(page, { jds: [jd], resumeVariants: [variant], resumes: [makeBaseGraph().master] });
  await page.reload();
  const variantCard = cardInLibrary(page, variant.name);
  const variantMenu = variantCard.getByRole("button", { name: /^操作：/ });
  await variantMenu.click();
  const { bytes, manifest } = await downloadFile(page, variantCard.getByRole("button", { name: "导出可编辑文件" }), info, "variant", variantMenu);
  expect(manifest.entities).toEqual({ ...emptyEntityCollection(), resumes: [master], resumeVariants: [variant], jds: [jd] });

  const receiver = await browser.newContext({ baseURL, serviceWorkers: "block" });
  try {
    const destination = await receiver.newPage();
    const localMaster = { ...master, name: "接收方已修改母版" };
    const localJd = { ...jd, title: "接收方已更新岗位" };
    await seedMaster(destination, localMaster);
    await putSeeds(destination, { jds: [localJd], resumeVariants: [variant] });
    const before = await businessSnapshot(destination);
    const dialog = await chooseFile(destination, bytes);
    await expect(dialog.getByText("另存文件中的版本", { exact: true })).toHaveCount(2);
    const copy = dialog.getByRole("button", { name: "另存为新副本" });
    await destination.evaluate(() => {
      const add = IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add = function (...args: Parameters<IDBObjectStore["add"]>) {
        if (this.name === "resumeVariants") {
          IDBObjectStore.prototype.add = add;
          throw new DOMException("synthetic commit failure", "QuotaExceededError");
        }
        return add.apply(this, args);
      };
    });
    await copy.click();
    await expect(dialog.getByRole("alert")).toContainText("无法保存");
    expect(await businessSnapshot(destination)).toEqual(before);
    await copy.click();
    await expect(dialog.getByRole("link", { name: "打开编辑器" })).toBeVisible();
    const variants = await rows<ResumeVariant>(destination, "resumeVariants");
    const duplicate = variants.find(row => row.meta.id !== variant.meta.id)!;
    const allMasters = await rows<Resume>(destination, "resumes");
    const allJobs = await rows<JD>(destination, "jds");
    expect(allMasters.find(row => row.meta.id === master.meta.id)).toMatchObject(localMaster);
    expect(allJobs.find(row => row.meta.id === jd.meta.id)).toMatchObject(localJd);
    expect(allMasters.find(row => row.meta.id === duplicate.parentResumeId)).toMatchObject({ name: master.name, content: master.content });
    expect(allJobs.find(row => row.meta.id === duplicate.targetJdId)).toMatchObject({ title: jd.title, rawText: jd.rawText });
    expect(duplicate.generationMeta).toEqual(variant.generationMeta);
    await dialog.getByRole("link", { name: "打开编辑器" }).click();
    await expect(destination.getByRole("textbox", { name: "简历名称" })).toHaveValue(`${variant.name}（导入副本）`);
  } finally {
    await receiver.close();
  }
});

test("old ZIPs are checked before import and damaged or full backups stay outside the single-resume flow", async ({ page }) => {
  const { bytes, graph } = await legacyBackup();
  await page.goto("/app/resumes");
  await expect(page.getByRole("heading", { name: "简历资产库" })).toBeVisible();
  const before = await businessSnapshot(page);
  const bad = Uint8Array.from(bytes);
  bad[0] = 0;
  const dialog = await chooseFile(page, bad);
  await expect(dialog.getByRole("alert")).toContainText("文件校验失败");
  const full = await packBackupPackage({
    ...emptyEntityCollection(), resumes: [graph.master, makeBaseGraph().master], resumeVariants: [graph.variant], jds: [graph.jd],
  }, { appVersion: "test" });
  await chooseFile(page, full.bytes);
  await expect(dialog.getByRole("alert")).toContainText("整库备份");
  expect(await businessSnapshot(page)).toEqual(before);
  await chooseFile(page, bytes);
  await expect(dialog.getByText(graph.variant.name, { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "导入简历", exact: true })).toBeFocused();
  expect(await businessSnapshot(page)).toEqual(before);
  await chooseFile(page, bytes);
  await dialog.getByRole("button", { name: "导入到资产库" }).click();
  await expect(dialog.getByRole("status")).toContainText("简历已保存");
  expect((await rows<ResumeVariant>(page, "resumeVariants"))[0]).toMatchObject({ ...graph.variant });
});

test("changes from another tab refresh the source plan before a copy is written", async ({ page, context }) => {
  const { bytes, graph } = await legacyBackup();
  await seedMaster(page, graph.master);
  const dialog = await chooseFile(page, bytes);
  await expect(dialog.getByText("沿用相同的本地记录")).toBeVisible();
  const otherTab = await context.newPage();
  await otherTab.goto(`/app/resumes/${graph.master.meta.id}/edit`);
  await otherTab.getByRole("textbox", { name: "简历名称", exact: true }).fill("另一标签页更新的母版");
  await expect(otherTab.getByRole("status", { name: "本地保存状态" })).toHaveText("已保存");
  const before = await businessSnapshot(page);
  const save = dialog.getByRole("button", { name: "导入到资产库" });
  await save.click();
  await expect(dialog.getByRole("alert")).toContainText("请核对新的导入计划");
  await expect(dialog.getByText("另存文件中的版本")).toBeVisible();
  expect(await businessSnapshot(page)).toEqual(before);
  await save.click();
  await expect(dialog.getByRole("status")).toContainText("简历已保存");
  await expect(otherTab.getByRole("textbox", { name: "简历名称", exact: true })).toHaveValue("另一标签页更新的母版");
  expect((await rows<ResumeVariant>(page, "resumeVariants"))[0]?.parentResumeId).not.toBe(graph.master.meta.id);
});

test.describe("touch resume transfer", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a custom draft keeps its source snapshot and imported Letter layout on a phone", async ({ page }, info) => {
    const master = mixedMaster();
    master.presentation.paper = "Letter";
    await seedMaster(page, master);
    const name = "触控互通定制稿";
    await enterAssembly(page, master, name);
    const original = await facts(page);
    const expected = structuredClone(original) as CustomResume & Partial<Record<(typeof META_MIRROR_KEYS)[number], unknown>>;
    for (const key of META_MIRROR_KEYS) delete expected[key];
    await page.goto(`/app/resumes/${original.meta.id}/edit`);
    const documentMenu = page.getByRole("button", { name: "简历操作", exact: true });
    await documentMenu.tap();
    const { bytes, manifest } = await downloadFile(page, page.getByRole("button", { name: "导出可编辑文件" }), info, "custom", documentMenu);
    expect(manifest.entities.customResumes).toEqual([expected]);
    await page.goto("/app/resumes");
    const dialog = await chooseFile(page, bytes);
    await expect(dialog.getByText("沿用相同的本地记录")).toBeVisible();
    await page.screenshot({ path: info.outputPath("mobile-import-review.png") });
    await dialog.getByRole("button", { name: "另存为新副本" }).tap();
    await dialog.getByRole("link", { name: "打开编辑器" }).tap();
    const field = page.getByRole("textbox", { name: "姓名", exact: true });
    await expect(field).toHaveValue(original.content.basics.fullName);
    const copied = (await rows<CustomResume>(page, "customResumes")).find(row => row.meta.id !== original.meta.id)!;
    expect(copied.resultId).toBe(copied.meta.id);
    expect(copied.sourceContentSnapshot).toEqual(original.sourceContentSnapshot);
    expect(copied.creationMeta).toEqual(original.creationMeta);
    expect(copied.parentResumeId).toBe(master.meta.id);
    await field.fill("沈桐 MOBILE TONG");
    await expect(page.getByRole("status", { name: "本地保存状态" })).toHaveText("已保存");
    await page.reload();
    await expect(field).toHaveValue("沈桐 MOBILE TONG");
    expect(pdfText(await exportPdf(page, info, "imported-custom-letter"))).toContain("MOBILE TONG");
  });
});

test.describe("320 px resume transfer", () => {
  test.use({ viewport: { width: 320, height: 760 }, hasTouch: true, isMobile: true });

  test("asset cards and file controls fit the full narrow viewport", async ({ page }, info) => {
    const { graph, bytes } = await legacyBackup();
    await seedMaster(page, graph.master);
    await putSeeds(page, { jds: [graph.jd], resumeVariants: [graph.variant] });
    await page.reload();
    const cards = page.getByRole("list", { name: "简历列表" }).getByRole("listitem");
    await expect(cards).toHaveCount(2);
    const rightEdges = await cards.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().right));
    expect(Math.max(...rightEdges)).toBeLessThanOrEqual(320);
    const dialog = await chooseFile(page, bytes);
    await expect(dialog.getByRole("button", { name: "另存为新副本" })).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath("narrow-import-review.png") });
    await dialog.getByRole("button", { name: "取消" }).tap();
    await expect(page.getByRole("button", { name: "导入简历", exact: true })).toBeFocused();
  });
});
