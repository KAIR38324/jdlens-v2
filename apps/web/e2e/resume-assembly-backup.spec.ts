import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { zipSync, strToU8 } from "fflate";
import { canonicalStringify } from "@jdlens/domain";
import type { Application, CustomResume, Resume } from "@jdlens/contract-client/generated/current";
import { mixedMaster } from "./resume-assembly-fixtures";
import { artifact, cardInLibrary, direction, enterAssembly, facts, pdfText, rows, seedMaster } from "./resume-assembly-helper";
import { businessSnapshot, exportBackup, inspect, legacyBackup, nativeV1, patchManifest, restore, zipManifest } from "./resume-assembly-backup-helper";
import type { BackupPackage } from "@jdlens/domain";
import { configureSyntheticAi } from "./resume-assembly-provider";
import { putSeeds } from "./full-qa-graph-roundtrip-seed";

test("a long repetitive backup recovers every resume field in a separate profile", async ({ page, browser, baseURL }, info) => {
  const master = mixedMaster();
  const line = "负责质量核对，并按批次归档重复记录。".repeat(110);
  master.content.work = Array.from({ length: 18 }, (_, index) => ({
    itemId: randomUUID(), title: `合成岗位 ${index + 1}`,
    bullets: Array.from({ length: 24 }, (_, number) => `${line} 记录 ${index}-${number}`),
  }));
  await page.goto("/app/data");
  await putSeeds(page, { resumes: [master] });
  const { bytes, manifest } = await exportBackup(page, info);
  expect(manifest.schemaVersion).toBe("2.1.0");

  const receiver = await browser.newContext({ baseURL, serviceWorkers: "block" });
  try {
    const destination = await receiver.newPage();
    await inspect(destination, bytes, true, "long-backup.zip");
    expect(await rows<Resume>(destination, "resumes")).toEqual([]);
    await restore(destination, "replace");
    await expect(destination.getByText("恢复报告", { exact: true })).toBeVisible();
    const restored = await rows<Resume>(destination, "resumes");
    expect(restored).toHaveLength(1);
    expect(restored[0]).toMatchObject({ ...master });
  } finally {
    await receiver.close();
  }
});

test("AS-16 actual native V1 database upgrade preserves old master/JD/variant identities and graph", async ({ page }, info) => {
  const old = await nativeV1(page);
  for (const [key, expected] of Object.entries(old.manifest.entities)) {
    const found = await rows<{ meta: { id: string }; [key: string]: unknown }>(page, key);
    expect(found).toHaveLength(expected.length); for (const entity of expected) expect(found.find(row => row.meta.id === entity.meta.id)).toMatchObject(entity as unknown as Record<string, unknown>);
  }
  expect(await rows(page, "customResumes")).toHaveLength(0); expect((await rows<{ key: string; value: unknown }>(page, "meta")).find(row => row.key === "schemaVersion")?.value).toBe(2);
  await enterAssembly(page, old.graph.master, "旧库新增版本"); const asset = await facts(page); expect(asset.parentResumeId).toBe(old.graph.master.meta.id); expect(await rows(page, "resumeVariants")).toHaveLength(1); await artifact(page, info, "v1-upgraded-new-asset");
});

test("AS-16 original frozen 2.0 ZIP closed set restores old relationships with custom=[]", async ({ page }, info) => {
  const old = await legacyBackup(); await page.goto("/app/resumes"); const before = await businessSnapshot(page); await inspect(page, old.bytes, true, "genuine-2.0.zip"); expect(await businessSnapshot(page)).toEqual(before);
  await restore(page, "replace"); await expect(page.getByText("恢复报告", { exact: true })).toBeVisible();
  for (const [key, expected] of Object.entries(old.manifest.entities)) { const found = await rows<{ meta: { id: string } }>(page, key); expect(found).toHaveLength(expected.length); for (const entity of expected) expect(found.find(row => row.meta.id === entity.meta.id)).toMatchObject(entity as unknown as Record<string, unknown>); }
  expect(await rows(page, "customResumes")).toHaveLength(0); await info.attach("original-2.0-manifest.json", { body: canonicalStringify(old.manifest), contentType: "application/json" });
});

test("AS-16 unchanged original 2.0 fixture hashes/checksum accepted before normalization", async ({ page }) => {
  const original = JSON.parse(await readFile(new URL("../../../packages/contracts/fixtures/v2.1/backup-original-2.0.json", import.meta.url), "utf8")) as BackupPackage;
  expect(Object.hasOwn(original.entities, "customResumes")).toBe(false); const bytes = zipManifest(original);
  await page.goto("/app/resumes"); const before = await businessSnapshot(page); await inspect(page, bytes, true, "original-frozen-backup.zip"); expect(await businessSnapshot(page)).toEqual(before); await restore(page, "replace"); await expect(page.getByText("恢复报告", { exact: true })).toBeVisible();
  expect(await rows(page, "customResumes")).toHaveLength(0); expect((await rows<{ meta: { id: string } }>(page, "resumes"))[0]!.meta.id).toBe(original.entities.resumes[0]!.meta.id);
});

for (const mode of ["merge", "replace"] as const) test(`AS-17 ${mode} full new backup hashes/counts/direction/custom application historical snapshot`, async ({ page }, info) => {
  await configureSyntheticAi(page, "http://127.0.0.1:4010"); const master = mixedMaster(); await seedMaster(page, master); await enterAssembly(page, master, "投递自定义版本"); await direction(page); const asset = await facts(page);
  await page.goto("/app/applications"); await page.getByRole("button", { name: "新增投递", exact: true }).click(); const create = page.getByRole("dialog", { name: "新增投递" });
  await create.getByLabel(/^公司/).fill("合成投递机构"); await create.getByLabel(/^职位/).fill("工程师"); await create.getByLabel(/^使用自定义简历/).selectOption(asset.meta.id); await create.getByRole("button", { name: "创建投递", exact: true }).click(); await expect(create).toBeHidden();
  const application = (await rows<Application>(page, "applications"))[0]!; expect(application.customResumeId).toBe(asset.meta.id); expect(application.resumeVariantId).toBeNull(); expect(application.customResumeSnapshot?.resume.content).toEqual(asset.content);
  const backup = await exportBackup(page, info); expect(backup.manifest.schemaVersion).toBe("2.1.0"); expect(backup.manifest.entities.customResumes).toHaveLength(1); expect(backup.files["entities/customResumes.json"]).toBeTruthy();
  const raw = Object.values(backup.files).map(file => Buffer.from(file).toString("utf8")).join(""); expect(raw).not.toContain("sk-assembly-synthetic-only"); expect(raw).not.toContain("providerConfigs"); expect(raw).not.toContain('"taskStates"'); expect(raw).not.toContain('"requestSnapshot"');
  await page.goto(`/app/resumes/${asset.meta.id}/edit`); await page.getByRole("textbox", { name: "简历名称", exact: true }).fill("本地修改后版本"); await expect.poll(async () => (await rows<CustomResume>(page, "customResumes"))[0]!.name).toBe("本地修改后版本");
  const before = await businessSnapshot(page); await inspect(page, backup.bytes, true); expect(await businessSnapshot(page)).toEqual(before); await restore(page, mode); await expect(page.getByText("恢复报告", { exact: true })).toBeVisible();
  const restored = (await rows<CustomResume>(page, "customResumes"))[0]!; expect(restored.content).toEqual(asset.content); expect(restored.selection).toEqual(asset.selection); expect(restored.direction).toEqual(asset.direction); expect(restored.name).toBe(asset.name); expect(restored.parentResumeId).toBe(master.meta.id);
  const restoredApp = (await rows<Application>(page, "applications"))[0]!; expect(restoredApp.customResumeId).toBe(asset.meta.id); expect(restoredApp.customResumeSnapshot).toEqual(application.customResumeSnapshot); expect(await rows(page, "applicationEvents")).toHaveLength(1);
  await page.goto("/app/resumes"); await cardInLibrary(page, asset.name).getByRole("button", { name: "删除", exact: true }).click(); const deletion = page.getByRole("dialog"); await expect(deletion).toContainText(`投递（${application.meta.id.slice(0, 8)}`); await deletion.getByRole("button", { name: "保留资产快照后解除关联并删除", exact: true }).click();
  await expect.poll(async () => (await rows<Application>(page, "applications"))[0]!.customResumeId).toBeNull(); const historical = (await rows<Application>(page, "applications"))[0]!; expect(historical.customResumeSnapshot?.resume.content).toEqual(asset.content); expect(historical.customResumeSnapshot?.deleted).toBe(true);
  await page.goto("/app/applications"); await page.getByRole("button", { name: "打开详情：合成投递机构", exact: true }).click(); await expect(page.getByRole("complementary", { name: "投递详情：合成投递机构", exact: true })).toContainText(asset.name); await artifact(page, info, `${mode}-history`);
});

test("AS-17 native restore transaction fault after destructive writes rolls back and retry restores", async ({ page }, info) => {
  const master = mixedMaster(); await seedMaster(page, master); await enterAssembly(page, master); const asset = await facts(page); const backup = await exportBackup(page, info);
  await page.goto(`/app/resumes/${asset.meta.id}/edit`); await page.getByRole("textbox", { name: "简历名称", exact: true }).fill("替换前本地保留"); await expect.poll(async () => (await rows<CustomResume>(page, "customResumes"))[0]!.name).toBe("替换前本地保留"); const before = await businessSnapshot(page);
  await inspect(page, backup.bytes, true); await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put; const clear = IDBObjectStore.prototype.clear; const scope = window as Window & { asPut?: typeof original; asClear?: typeof clear; asClears?: number; asFaults?: number }; scope.asPut = original; scope.asClear = clear; scope.asClears = 0; scope.asFaults = 0;
    IDBObjectStore.prototype.clear = function() { const request = clear.call(this); request.addEventListener("success", () => { scope.asClears!++; }); return request; };
    IDBObjectStore.prototype.put = function(...args: Parameters<IDBObjectStore["put"]>) { if (this.name === "customResumes") { scope.asFaults!++; throw new DOMException("AS restore quota", "QuotaExceededError"); } return original.apply(this, args); };
  }); await restore(page, "replace"); await expect(page.getByRole("alert").filter({ hasText: /^恢复失败/ })).toBeVisible();
  expect(await page.evaluate(() => (window as Window & { asClears?: number }).asClears)).toBeGreaterThan(0); expect(await page.evaluate(() => (window as Window & { asFaults?: number }).asFaults)).toBe(1);
  expect(await businessSnapshot(page)).toEqual(before); await artifact(page, info, "restore-rolled-back");
  await page.evaluate(() => { const scope = window as Window & { asPut?: typeof IDBObjectStore.prototype.put; asClear?: typeof IDBObjectStore.prototype.clear }; IDBObjectStore.prototype.put = scope.asPut!; IDBObjectStore.prototype.clear = scope.asClear!; }); await inspect(page, backup.bytes, true); await restore(page, "replace"); await expect(page.getByText("恢复报告", { exact: true })).toBeVisible(); expect((await rows<CustomResume>(page, "customResumes"))[0]!.name).toBe(asset.name);
});

test("a captured application resume stays readable and downloadable after editing, deletion and mobile restore", async ({ page, browser, baseURL }, info) => {
  const master = mixedMaster(true);
  const capturedText = "DeliveryPaperOriginal 投递时保留的工程记录。";
  const laterText = "DeliveryPaperLater 关联后修改的正文。";
  master.content.basics.summary = capturedText;
  master.presentation.paper = "Letter";
  master.presentation.appearance = { density: "standard", accentColor: "#17645C" };
  await page.setViewportSize({ width: 1440, height: 900 });
  await seedMaster(page, master);
  await enterAssembly(page, master, "留存投递稿");
  const asset = await facts(page);
  expect(asset.presentation.paper).toBe("Letter");

  await page.goto("/app/applications");
  await page.getByRole("button", { name: "新增投递", exact: true }).click();
  const create = page.getByRole("dialog", { name: "新增投递" });
  await create.getByLabel(/^公司/).fill("留档用合成机构");
  await create.getByLabel(/^职位/).fill("工程师");
  await create.getByLabel(/^使用自定义简历/).selectOption(asset.meta.id);
  await create.getByRole("button", { name: "创建投递", exact: true }).click();
  await expect(create).toBeHidden();
  const original = (await rows<Application>(page, "applications"))[0]!;
  expect(original.customResumeSnapshot?.resume.presentation).toEqual(asset.presentation);

  await page.goto(`/app/resumes/${asset.meta.id}/edit`);
  const summary = page.getByRole("textbox", { name: "个人总结", exact: true });
  await summary.fill(laterText);
  await summary.blur();
  await expect.poll(async () => (await rows<CustomResume>(page, "customResumes"))[0]?.content.basics.summary).toBe(laterText);
  const updated = (await rows<CustomResume>(page, "customResumes"))[0]!;
  expect(updated.meta.revision).toBeGreaterThan(asset.meta.revision);

  const applicationUrl = `/app/applications?id=${original.meta.id}`;
  await page.goto(applicationUrl);
  const open = page.getByRole("button", { name: "查看投递稿", exact: true });
  await open.focus();
  await open.press("Enter");
  const desktop = page.getByRole("dialog", { name: "投递稿", exact: true });
  const originalSheets = desktop.getByRole("region", { name: "投递稿纸面", exact: true }).locator(".pp-sheets");
  await expect(originalSheets).toContainText(capturedText);
  await expect(originalSheets).not.toContainText(laterText);
  await expect(originalSheets.locator("[data-page]").first()).toHaveAttribute("data-paper", "Letter");
  expect(await originalSheets.locator("[data-page]").count()).toBeGreaterThan(1);
  await expect(desktop).toHaveCSS("opacity", "1");
  await artifact(page, info, "live-changed-desktop-snapshot");
  await page.keyboard.press("Escape");
  await expect(desktop).toBeHidden();
  await expect(open).toBeFocused();

  await page.goto("/app/resumes");
  await cardInLibrary(page, asset.name).getByRole("button", { name: "删除", exact: true }).click();
  await page.getByRole("button", { name: "保留资产快照后解除关联并删除", exact: true }).click();
  await expect.poll(async () => (await rows<CustomResume>(page, "customResumes")).length).toBe(0);
  const retained = (await rows<Application>(page, "applications"))[0]!;
  expect(retained.customResumeId).toBeNull();
  expect(retained.customResumeSnapshot).toEqual({ ...original.customResumeSnapshot, deleted: true });
  const backup = await exportBackup(page, info);
  expect(backup.manifest.entities.customResumes).toEqual([]);

  const receiver = await browser.newContext({
    baseURL, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: "block",
  });
  try {
    const phone = await receiver.newPage();
    await inspect(phone, backup.bytes, true, "delivery-snapshot.zip");
    await restore(phone, "replace");
    await expect(phone.getByText("恢复报告", { exact: true })).toBeVisible();
    expect((await rows<Application>(phone, "applications"))[0]!.customResumeSnapshot).toEqual(retained.customResumeSnapshot);
    await phone.goto(applicationUrl);
    await phone.getByRole("button", { name: "查看投递稿", exact: true }).tap();
    const mobile = phone.getByRole("dialog", { name: "投递稿", exact: true });
    const viewport = mobile.getByRole("region", { name: "投递稿纸面", exact: true });
    const sheets = viewport.locator(".pp-sheets");
    await expect(sheets).toContainText(capturedText);
    await expect(sheets).not.toContainText(laterText);
    await expect(sheets.locator("[data-page]").first()).toHaveAttribute("data-paper", "Letter");
    const actual = mobile.getByRole("button", { name: "实际大小" });
    const first = sheets.locator("[data-page]").first();
    const fitWidth = (await first.boundingBox())!.width;
    expect(fitWidth).toBeGreaterThan(280);
    expect(fitWidth).toBeLessThan(390);
    await actual.tap();
    await expect.poll(async () => (await first.boundingBox())?.width).toBeGreaterThan(800);
    await mobile.getByRole("button", { name: "适合宽度" }).tap();
    await expect.poll(async () => (await first.boundingBox())?.width).toBeLessThan(390);
    await artifact(phone, info, "restored-mobile-snapshot");
    const downloadButton = mobile.getByRole("button", { name: "下载投递稿 PDF", exact: true });
    await expect(downloadButton).toBeEnabled();
    const downloaded = phone.waitForEvent("download", { timeout: 15000 });
    await downloadButton.tap();
    const pdf = await downloaded;
    expect(pdf.suggestedFilename()).toBe("留存投递稿-投递快照.pdf");
    const path = info.outputPath("restored-delivery-snapshot-letter.pdf");
    await pdf.saveAs(path);
    await info.attach("restored-delivery-snapshot", { path, contentType: "application/pdf" });
    const bytes = await readFile(path);
    expect(pdfText(bytes).replace(/\n/g, "")).toContain("DeliveryPaperOriginal");
    expect(pdfText(bytes)).not.toContain("DeliveryPaperLater");
    expect(pdfText(bytes).replace(/\n/g, "")).toContain("事实 12-5");
    const pdfStructure = bytes.toString("latin1");
    expect(pdfStructure).toMatch(/\/MediaBox \[0 0 612 792\]/u);
    expect([...pdfStructure.matchAll(/\/Type\s*\/Page\b/g)]).toHaveLength(await sheets.locator("[data-page]").count());
    expect(await rows<CustomResume>(phone, "customResumes")).toEqual([]);
    expect((await rows<Application>(phone, "applications"))[0]!.customResumeSnapshot).toEqual(retained.customResumeSnapshot);
    await mobile.getByRole("button", { name: "返回投递详情" }).tap();
    await expect(phone.getByRole("complementary", { name: "投递详情：留档用合成机构" })).toBeVisible();
  } finally { await receiver.close(); }
});

test("AS-17 corrupt hash/count/closed-set/unknown-version/dangling parent all inspect zero-write", async ({ page }, info) => {
  const master = mixedMaster(); await seedMaster(page, master); await enterAssembly(page, master); await facts(page); const backup = await exportBackup(page, info); const before = await businessSnapshot(page);
  const cases = [
    { name: "hash", bytes: zipSync({ ...backup.files, "entities/customResumes.json": strToU8("[]") }) },
    { name: "count", bytes: patchManifest(backup.manifest, pkg => { pkg.counts.customResumes = 9; }) },
    { name: "closed-set", bytes: zipSync({ ...backup.files, "unexpected.json": strToU8("{}") }) },
    { name: "unknown-entity-version", bytes: patchManifest(backup.manifest, pkg => { Object.assign(pkg.entities.customResumes![0]!.meta, { schemaVersion: "9.9.9" }); }) },
    { name: "dangling-parent", bytes: patchManifest(backup.manifest, pkg => { pkg.entities.customResumes![0]!.parentResumeId = randomUUID(); }) },
    { name: "new-collection-in-old-format", bytes: patchManifest(backup.manifest, pkg => { pkg.schemaVersion = "2.0.0"; }) },
  ];
  for (const fault of cases) { await inspect(page, fault.bytes, false, `${fault.name}.zip`); expect(await businessSnapshot(page)).toEqual(before); await expect(page.getByRole("button", { name: "确认恢复", exact: true })).toHaveCount(0); }
});
