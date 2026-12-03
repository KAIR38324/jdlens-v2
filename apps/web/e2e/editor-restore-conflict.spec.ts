import { expect, test } from "@playwright/test";
import type { CustomResume, Resume } from "@jdlens/contract-client/generated/current";
import { emptyEntityCollection } from "@jdlens/domain";
import { META_MIRROR_KEYS, packBackupPackage } from "@jdlens/local-data";
import { inspect, restore } from "./resume-assembly-backup-helper";
import { mixedMaster } from "./resume-assembly-fixtures";
import { artifact, enterAssembly, exportPdf, facts, pdfText, rows, seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block" });

test("a backup restored at the same revision cannot be replaced by an open editor", async ({ page, context }, info) => {
  const original = mixedMaster();
  original.name = "同修订号恢复测试";
  const incoming = structuredClone(original);
  incoming.content.basics.fullName = "周岚 RESTORED LAN";
  incoming.content.basics.summary = "这段来自备份，必须保留。";
  incoming.presentation.paper = "Letter";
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
  await conflict.getByRole("button", { name: "查看差异", exact: true }).click();
  await expect(conflict.getByRole("list", { name: "差异摘要" })).toContainText("排版设置");
  await artifact(page, info, "same-revision-conflict");
  expect(await stored()).toMatchObject({ ...incoming });

  await conflict.getByRole("button", { name: "保留我的副本并载入存储版本", exact: true }).click();
  await expect(conflict).toBeHidden();
  await expect(name).toHaveValue(incoming.content.basics.fullName);
  const saved = await rows<Resume>(data, "resumes");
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
  expect(pdf).toContain("RESTORED LAN");
  expect(pdf).toContain("从恢复版本继续编辑的正文。");
  expect(pdf).not.toContain("KEPT DRAFT");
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
    await page.screenshot({ path: info.outputPath("touch-restore-conflict.png") });
    await conflict.getByRole("button", { name: "放弃草稿，重新载入", exact: true }).tap();
    await expect(name).toHaveValue(incoming.content.basics.fullName);
    const beforeEdit = (await rows<CustomResume>(data, "customResumes"))[0];
    expect(beforeEdit).toMatchObject({ ...incoming });

    await name.fill("温晴 CONTINUED WEN");
    await expect(page.getByRole("status", { name: "本地保存状态" })).toHaveText("已保存");
    await page.reload();
    await expect(name).toHaveValue("温晴 CONTINUED WEN");
    const pdf = pdfText(await exportPdf(page, info, "continued-after-restore-a4"));
    expect(pdf).toContain("CONTINUED WEN");
    const saved = (await rows<CustomResume>(data, "customResumes"))[0]!;
    expect(saved.sourceContentSnapshot).toEqual(original.sourceContentSnapshot);
    expect(saved.parentResumeId).toBe(source.meta.id);
    expect(saved.presentation.paper).toBe("A4");
    expect((await rows<Resume>(data, "resumes"))[0]).toMatchObject({ ...source });
  });
});
