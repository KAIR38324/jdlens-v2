import { expect, test, type Locator } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import type { CustomResume, Resume } from "@jdlens/contract-client/generated/current";
import { emptyEntityCollection } from "@jdlens/domain";
import { META_MIRROR_KEYS, packBackupPackage } from "@jdlens/local-data";
import { inspect, restore } from "./resume-assembly-backup-helper";
import { mixedMaster } from "./resume-assembly-fixtures";
import { artifact, enterAssembly, exportPdf, facts, pdfText, rows, seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block" });

const paperPages = (region: Locator) => region.locator(".pp-sheets [data-page]");

function compareGeometry(region: Locator) {
  return region.evaluate(element => {
    const target = element.querySelector("[data-comparison-target]");
    const page = element.querySelector(".pp-sheets [data-page]");
    return {
      paperWidth: page?.getBoundingClientRect().width ?? 0,
      paper: page?.getAttribute("data-paper"),
      pages: element.querySelectorAll(".pp-sheets [data-page]").length,
      location: target?.closest("[data-page]")?.getAttribute("data-page") ?? null,
      scrollTop: element.scrollTop,
    };
  });
}

test("a backup restored at the same revision cannot be replaced by an open editor", async ({ page, context }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const original = mixedMaster(true);
  original.name = "同修订号恢复测试";
  original.content.work[9]!.title = original.content.work[10]!.title = "同名合成团队";
  const incoming = structuredClone(original);
  incoming.content.basics.fullName = "周岚 RESTORED LAN";
  incoming.content.basics.summary = "这段来自备份，必须保留。";
  incoming.content.work[10]!.bullets[0] = "合成任务的第十一条经历来自备份。";
  incoming.presentation.paper = "Letter";
  incoming.presentation.templateId = "campus-origin";
  const { bytes } = await packBackupPackage({ ...emptyEntityCollection(), resumes: [incoming] }, { appVersion: "test" });

  await seedMaster(page, original);
  await page.goto(`/app/resumes/${original.meta.id}/edit`);
  const name = page.getByRole("textbox", { name: "姓名", exact: true });
  const saveState = page.getByRole("status", { name: "本地保存状态" });
  await expect(name).toHaveValue(original.content.basics.fullName);

  const data = await context.newPage();
  await inspect(data, bytes, true);
  await restore(data, "merge");
  await expect(data.getByText("恢复报告", { exact: true })).toBeVisible();
  async function stored() {
    return (await rows<Resume>(data, "resumes")).find(row => row.meta.id === original.meta.id);
  }
  expect(await stored()).toMatchObject({ ...incoming });

  await page.bringToFront();
  const draftName = "朱乐 KEPT DRAFT";
  await name.fill(draftName);
  const conflict = page.getByRole("dialog", { name: "保存冲突" });
  await expect.poll(async () => {
    const current = await stored();
    return { conflict: await conflict.isVisible(), name: current?.content.basics.fullName, paper: current?.presentation.paper };
  }).toEqual({ conflict: true, name: incoming.content.basics.fullName, paper: "Letter" });
  const openComparison = conflict.getByRole("button", { name: "查看差异", exact: true });
  await expect(openComparison).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(conflict.getByRole("list", { name: "差异摘要" })).toContainText("排版设置");
  const myDraft = conflict.getByRole("region", { name: "我的草稿", exact: true });
  const storedPaper = conflict.getByRole("region", { name: "存储版本", exact: true });
  await expect(paperPages(myDraft).first()).toHaveAttribute("data-paper", "A4");
  await expect(paperPages(storedPaper).first()).toHaveAttribute("data-paper", "Letter");
  await expect(paperPages(myDraft).first()).toContainText("KEPT DRAFT");
  await expect(paperPages(storedPaper).first()).toContainText("RESTORED LAN");
  await artifact(page, info, "desktop-paper-comparison");

  const change = conflict.getByRole("combobox", { name: "定位差异" });
  await page.keyboard.press("Tab");
  await expect(change).toBeFocused();
  const changedItem = incoming.content.work[10]!.itemId;
  await change.selectOption(`work/${changedItem}`);
  for (const side of [myDraft, storedPaper]) {
    const target = side.locator("[data-comparison-target]");
    await expect(target).toHaveAttribute("data-paper-entry", changedItem);
    await expect(target.locator("xpath=ancestor::*[@data-page][1]")).not.toHaveAttribute("data-page", "1");
    await expect.poll(async () => target.evaluate(element => {
      const pane = element.closest('[role="region"]')!.getBoundingClientRect();
      const item = element.getBoundingClientRect();
      return item.top >= pane.top && item.top < pane.bottom;
    })).toBe(true);
  }
  await expect(storedPaper.locator("[data-comparison-target]")).toContainText("第十一条经历来自备份");
  await writeFile(info.outputPath("desktop-comparison.json"), JSON.stringify({
    viewport: page.viewportSize(),
    draft: await compareGeometry(myDraft),
    stored: await compareGeometry(storedPaper),
  }, null, 2));
  await artifact(page, info, "same-revision-conflict");
  expect(await stored()).toMatchObject({ ...incoming });

  const newer = structuredClone(incoming);
  newer.content.basics.fullName = "周岚 LATEST LAN";
  const later = await packBackupPackage({ ...emptyEntityCollection(), resumes: [newer] }, { appVersion: "test" });
  await inspect(data, later.bytes, true);
  await restore(data, "merge");
  await expect(data.getByText("恢复报告", { exact: true })).toBeVisible();
  await page.bringToFront();
  const keep = conflict.getByRole("button", { name: "保留我的副本并载入存储版本", exact: true });
  await keep.click();
  await expect(conflict.getByRole("alert")).toContainText("对照已更新");
  await expect(paperPages(storedPaper).first()).toContainText("LATEST LAN");
  await expect(paperPages(myDraft).first()).toContainText("KEPT DRAFT");
  expect(await rows(data, "resumes")).toHaveLength(1);

  await keep.evaluate(button => { (button as HTMLButtonElement).click(); (button as HTMLButtonElement).click(); });
  await expect(conflict).toBeHidden();
  await expect(name).toHaveValue(newer.content.basics.fullName);
  await expect(name).toBeFocused();
  const saved = await rows<Resume>(data, "resumes");
  expect(saved).toHaveLength(2);
  expect(saved.find(row => row.meta.id !== original.meta.id)).toMatchObject({
    content: { basics: { fullName: draftName } }, presentation: { paper: "A4" },
  });

  const summary = page.getByRole("textbox", { name: "个人总结", exact: true });
  await summary.fill("从恢复版本继续编辑的正文。");
  await expect(saveState).toHaveText("已保存");
  expect(await stored()).toMatchObject({ meta: { revision: original.meta.revision + 1 }, presentation: { paper: "Letter" } });
  await page.reload();
  await expect(summary).toHaveValue("从恢复版本继续编辑的正文。");
  const pdf = pdfText(await exportPdf(page, info, "continued-after-restore-letter"));
  expect(pdf).toContain("LATEST LAN");
  expect(pdf).toContain("从恢复版本继续编辑的正文。");
  expect(pdf).not.toContain("KEPT DRAFT");
});

test("if another tab removes the compared resume, retain the draft and open its copy explicitly", async ({ page, context }) => {
  const original = mixedMaster();
  const incoming = structuredClone(original);
  incoming.content.basics.fullName = "何榆 REMOVED COPY";
  const backup = await packBackupPackage({ ...emptyEntityCollection(), resumes: [incoming] }, { appVersion: "test" });
  const empty = await packBackupPackage(emptyEntityCollection(), { appVersion: "test" });

  await seedMaster(page, original);
  await page.goto(`/app/resumes/${original.meta.id}/edit`);
  const name = page.getByRole("textbox", { name: "姓名", exact: true });
  await expect(name).toHaveValue(original.content.basics.fullName);
  const data = await context.newPage();
  await inspect(data, backup.bytes, true);
  await restore(data, "replace");
  await expect(data.getByText("恢复报告", { exact: true })).toBeVisible();
  await page.bringToFront();
  await name.fill("何榆 RETAINED DRAFT");
  const conflict = page.getByRole("dialog", { name: "保存冲突" });
  await expect(conflict).toBeVisible();
  await inspect(data, empty.bytes, true);
  await restore(data, "replace");
  await expect(data.getByText("恢复报告", { exact: true })).toBeVisible();

  await page.bringToFront();
  await conflict.getByRole("button", { name: "放弃草稿，重新载入", exact: true }).click();
  await expect(conflict.getByRole("alert")).toContainText("存储版本已被移除");
  expect(await rows(data, "resumes")).toEqual([]);
  await conflict.getByRole("button", { name: "另存草稿并打开副本", exact: true }).click();
  await expect(conflict).toBeHidden();
  const [copy] = await rows<Resume>(data, "resumes");
  await expect(page).toHaveURL(`/app/resumes/${copy!.meta.id}/edit`);
  await expect(name).toHaveValue("何榆 RETAINED DRAFT");
  expect(copy?.meta.id).not.toBe(original.meta.id);
});

test("a backup merge must refresh after another tab restores different text at the same revision", async ({ page, context }) => {
  const original = mixedMaster();
  const backup = structuredClone(original);
  backup.content.basics.summary = "准备合并的备份正文";
  const replacement = structuredClone(original);
  replacement.content.basics.summary = "另一个窗口恢复的最新正文";
  const first = await packBackupPackage({ ...emptyEntityCollection(), resumes: [backup] }, { appVersion: "test" });
  const second = await packBackupPackage({ ...emptyEntityCollection(), resumes: [replacement] }, { appVersion: "test" });

  await seedMaster(page, original);
  await inspect(page, first.bytes, true);
  const useBackup = page.getByRole("radio", { name: "使用备份版本", exact: true });
  await useBackup.check();
  const begin = page.getByRole("button", { name: "确认恢复", exact: true });
  await begin.click();
  const confirm = page.getByRole("dialog", { name: "确认恢复备份" });
  await expect(confirm).toBeVisible();

  const other = await context.newPage();
  await inspect(other, second.bytes, true);
  await restore(other, "replace");
  await expect(other.getByText("恢复报告", { exact: true })).toBeVisible();
  await page.bringToFront();
  await confirm.getByRole("button", { name: "开始恢复", exact: true }).click();
  await expect(page.getByText(/冲突计划已过期/)).toBeVisible();
  await expect(useBackup).not.toBeChecked();
  await expect(begin).toBeDisabled();
  expect((await rows<Resume>(other, "resumes"))[0]).toMatchObject({ ...replacement });

  await useBackup.check();
  await begin.click();
  await confirm.getByRole("button", { name: "开始恢复", exact: true }).click();
  await expect(page.getByText("恢复报告", { exact: true })).toBeVisible();
  expect((await rows<Resume>(other, "resumes"))[0]).toMatchObject({ ...backup });
});

test.describe("touch restore conflict", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a custom resume can reload a replacement backup and continue editing its restored paper", async ({ page, context }, info) => {
    const source = mixedMaster();
    source.presentation.paper = "Letter";
    await seedMaster(page, source);
    await enterAssembly(page, source, "同修订号自定义简历");
    const original = await facts(page);
    const incoming = structuredClone(original) as CustomResume & Partial<Record<(typeof META_MIRROR_KEYS)[number], unknown>>;
    for (const key of META_MIRROR_KEYS) delete incoming[key];
    incoming.content.basics.fullName = "温晴 RESTORED WEN";
    incoming.content.basics.summary = "这段备份摘要只保留在编辑资料里。";
    incoming.presentation.hiddenSections.push("summary");
    incoming.presentation.paper = "A4";
    const { bytes } = await packBackupPackage({ ...emptyEntityCollection(), resumes: [source], customResumes: [incoming] }, { appVersion: "test" });

    await page.goto(`/app/resumes/${original.meta.id}/edit`);
    const name = page.getByRole("textbox", { name: "姓名", exact: true });
    await expect(name).toHaveValue(original.content.basics.fullName);

    const data = await context.newPage();
    await inspect(data, bytes, true);
    await restore(data, "replace");
    await expect(data.getByText("恢复报告", { exact: true })).toBeVisible();
    await page.bringToFront();

    await name.fill("旧标签的姓名 DRAFT");
    const conflict = page.getByRole("dialog", { name: "保存冲突" });
    await expect(conflict).toContainText("存储中的简历已变化");
    await conflict.getByRole("button", { name: "查看差异", exact: true }).tap();
    const myDraft = conflict.getByRole("region", { name: "我的草稿", exact: true });
    const storedPaper = conflict.getByRole("region", { name: "存储版本", exact: true });
    await expect(paperPages(myDraft).first()).toHaveAttribute("data-paper", "Letter");
    await expect(storedPaper).toHaveCount(0);
    await conflict.getByRole("button", { name: "存储版本", exact: true }).tap();
    await expect(paperPages(storedPaper).first()).toHaveAttribute("data-paper", "A4");
    await expect(myDraft).toHaveCount(0);
    await conflict.getByRole("combobox", { name: "定位差异" }).selectOption("summary");
    await expect(conflict.getByRole("status").filter({ hasText: "纸面未显示此处" })).toBeVisible();
    expect(await conflict.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    await conflict.getByRole("button", { name: "实际大小", exact: true }).tap();
    await expect.poll(() => storedPaper.evaluate(element => element.scrollWidth - element.clientWidth)).toBeGreaterThan(300);
    await conflict.getByRole("button", { name: "适合宽度", exact: true }).tap();
    await expect.poll(() => storedPaper.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    const reload = conflict.getByRole("button", { name: "放弃草稿，重新载入", exact: true });
    const keep = conflict.getByRole("button", { name: "保留我的副本并载入存储版本", exact: true });
    await expect(reload).toBeInViewport({ ratio: 1 });
    await expect(keep).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath("touch-restore-conflict.png") });
    const wide = { viewport: page.viewportSize(), geometry: await compareGeometry(storedPaper) };
    await page.setViewportSize({ width: 320, height: 720 });
    await expect.poll(() => conflict.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    await expect.poll(() => storedPaper.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    await expect(conflict.getByRole("combobox", { name: "定位差异" })).toHaveValue("summary");
    await expect(reload).toBeInViewport({ ratio: 1 });
    await expect(keep).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: info.outputPath("narrow-paper-comparison.png") });
    await writeFile(info.outputPath("mobile-comparison.json"), JSON.stringify([
      wide, { viewport: page.viewportSize(), geometry: await compareGeometry(storedPaper) },
    ], null, 2));
    await page.setViewportSize({ width: 390, height: 844 });
    await reload.tap();
    await expect(name).toHaveValue(incoming.content.basics.fullName);
    const beforeEdit = (await rows<CustomResume>(data, "customResumes"))[0];
    expect(beforeEdit).toMatchObject({ ...incoming });

    await name.fill("温晴 CONTINUED WEN");
    await expect(page.getByRole("status", { name: "本地保存状态" })).toHaveText("已保存");
    await page.reload();
    await expect(name).toHaveValue("温晴 CONTINUED WEN");
    const pdf = pdfText(await exportPdf(page, info, "continued-after-restore-a4"));
    expect(pdf).toContain("CONTINUED WEN");
    expect(pdf).not.toContain("这段备份摘要只保留在编辑资料里");
    const saved = (await rows<CustomResume>(data, "customResumes"))[0]!;
    expect(saved.sourceContentSnapshot).toEqual(original.sourceContentSnapshot);
    expect(saved.parentResumeId).toBe(source.meta.id);
    expect(saved.presentation.paper).toBe("A4");
    expect((await rows<Resume>(data, "resumes"))[0]).toMatchObject({ ...source });
  });
});
