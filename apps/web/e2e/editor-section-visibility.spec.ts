import { expect, test } from "@playwright/test";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { openEditorMenuAction } from "./editor-chrome";
import { card, mixedMaster } from "./resume-assembly-fixtures";
import { exportPdf, pdfText, rows, seedMaster } from "./resume-assembly-helper";

const summary = "私人总结只保存于本机。";
const privateTitle = "史料保管记录";
const privateBullet = "仅供本人核对的原始笔记。";
const otherTitle = "独立复核备忘";
const otherId = "13000000-0000-4000-8000-000000000100";

function legacyMaster() {
  const master = mixedMaster();
  master.content.basics.summary = summary;
  const first = master.content.customSections![0]!;
  first.title = privateTitle;
  first.items = [card("保管札记", "", [privateBullet])];
  master.content.customSections!.push({ sectionId: otherId, title: otherTitle, items: [card("复核札记", "", ["这里记录复核过程。"])] });
  master.presentation.sectionOrder = ["work", "summary", `custom:${first.sectionId}`, otherId];
  return { master, first };
}

test.use({ serviceWorkers: "block" });

test("legacy section visibility applies to paper and the real PDF while preserving stored facts", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const { master, first } = legacyMaster();
  master.presentation.hiddenSections = ["summary", `custom:${first.sectionId}`];
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${master.meta.id}/edit`);
  const sheets = page.locator(".pp-sheets");
  await expect(sheets.getByText(otherTitle, { exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "个人总结", exact: true })).toHaveValue(summary);
  await expect.soft(sheets).not.toContainText(summary, { timeout: 2500 });
  await expect.soft(sheets).not.toContainText(privateTitle, { timeout: 2500 });
  await page.getByRole("button", { name: "打开导出校样" }).click();
  const proof = page.getByRole("complementary", { name: "导出校样" });
  await proof.getByRole("button", { name: "读取 PDF 文字" }).click();
  const proofText = proof.getByRole("region", { name: "已生成的 PDF 文字" });
  await expect(proofText).toContainText(otherTitle);
  const extracted = pdfText(await exportPdf(page, info, "legacy-a4"));
  expect(extracted).toBe((await proofText.locator("pre").allTextContents()).join("\n"));
  const pdf = extracted.replace(/\s/gu, "");
  expect(pdf).toContain(otherTitle);
  expect.soft(pdf).not.toContain(summary);
  expect.soft(pdf).not.toContain(privateBullet);
  const stored = (await rows<Resume>(page, "resumes"))[0]!;
  expect(stored.content).toEqual(master.content);
  expect(stored.presentation.hiddenSections).toEqual(master.presentation.hiddenSections);

  await page.goto(`/app/resumes/${master.meta.id}/preview`);
  await expect(sheets.getByText(otherTitle, { exact: true })).toBeVisible();
  await expect(sheets).not.toContainText(summary);
  const standalone = pdfText(await exportPdf(page, info, "standalone-a4")).replace(/\s/gu, "");
  expect(standalone).toContain(otherTitle);
  expect(standalone).not.toContain(summary);
  expect(standalone).not.toContain(privateBullet);
});

test.describe("touch section visibility", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a single old custom section can be restored and a hidden summary remains editable", async ({ page }, info) => {
    const { master, first } = legacyMaster();
    master.presentation.paper = "Letter";
    master.presentation.hiddenSections = ["summary", "customSections"];
    await seedMaster(page, master);
    await page.goto(`/app/resumes/${master.meta.id}/edit`);
    const editor = page.getByRole("group", { name: "简历内容编辑" });
    const summaryField = editor.getByRole("textbox", { name: "个人总结", exact: true });
    const changedSummary = "在隐藏状态下改过的个人总结。";
    await summaryField.fill(changedSummary);
    const customRestore = editor.getByRole("button", { name: `恢复显示「${privateTitle}」模块`, exact: true });
    await expect(customRestore).toBeVisible({ timeout: 3500 });
    await customRestore.tap();
    const saved = async () => (await rows<Resume>(page, "resumes"))[0]!;
    await expect.poll(async () => (await saved()).presentation.hiddenSections).toEqual(["summary", otherId]);
    await expect(editor.getByRole("button", { name: `恢复显示「${otherTitle}」模块`, exact: true })).toBeVisible();
    await openEditorMenuAction(page, "简历操作", "撤销：恢复模块", true);
    await expect(customRestore).toBeVisible();
    await openEditorMenuAction(page, "简历操作", "重做：恢复模块", true);
    await expect.poll(async () => (await saved()).presentation.hiddenSections).toEqual(["summary", otherId]);
    await expect.poll(async () => (await saved()).content.basics.summary).toBe(changedSummary);
    await page.reload();
    await expect(summaryField).toHaveValue(changedSummary);
    const concealed = pdfText(await exportPdf(page, info, "one-section-restored-letter")).replace(/\s/gu, "");
    expect(concealed).toContain(privateBullet);
    expect(concealed).not.toContain(changedSummary);
    expect(concealed).not.toContain(otherTitle);

    const restoreSummary = editor.getByRole("button", { name: "恢复显示「个人总结」模块", exact: true });
    await restoreSummary.tap();
    await expect(restoreSummary).toHaveCount(0);
    await expect(editor.getByRole("button", { name: "隐藏「个人总结」模块", exact: true })).toBeFocused();
    await expect.poll(async () => (await saved()).presentation.hiddenSections).toEqual([otherId]);
    const revealed = pdfText(await exportPdf(page, info, "summary-restored-letter")).replace(/\s/gu, "");
    expect(revealed).toContain(changedSummary);
    expect(revealed).not.toContain(otherTitle);
    expect((await saved()).content.customSections?.find(section => section.sectionId === first.sectionId)).toEqual(first);
  });
});
