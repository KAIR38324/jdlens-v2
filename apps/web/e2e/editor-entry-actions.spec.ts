import { expect, test, type Page } from "@playwright/test";
import type { CustomResume, Resume } from "@jdlens/contract-client/generated/current";
import { card, mixedMaster } from "./resume-assembly-fixtures";
import { enterAssembly, exportPdf, facts, pdfText, rows, seedMaster, selectOnly } from "./resume-assembly-helper";

test.use({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });

async function openMaster(page: Page, master: Resume) {
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${master.meta.id}/edit`);
  await expect(page.getByRole("group", { name: "简历内容编辑" })).toBeVisible();
}

const entry = (page: Page, id: string) => page.locator(`[data-editor-entry="${id}"]`);
const paperEntry = (page: Page, id: string) => page.locator(`.pp-sheets [data-paper-entry="${id}"]`).first();
const company = (page: Page, id: string) => entry(page, id).getByRole("textbox", { name: "公司 / 组织", exact: true });
const menu = (page: Page, id: string) => entry(page, id).locator("summary[data-entry-order-control]");
const recovery = (page: Page, title: string) => page.getByRole("button", { name: `恢复条目「${title}」`, exact: true });

async function choose(page: Page, id: string, action: string) {
  await menu(page, id).click();
  await entry(page, id).getByRole("menuitem", { name: action, exact: true }).click();
}

test("keyboard copy and local recovery preserve later edits, order, and A4 export", async ({ page }, info) => {
  const master = mixedMaster();
  master.content.work = master.content.work.slice(0, 3);
  const original = master.content.work[0]!;
  const second = master.content.work[1]!;
  const third = master.content.work[2]!;
  await openMaster(page, master);
  const work = page.locator("#editor-section-work");
  const order = () => work.locator("[data-editor-entry]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-editor-entry")));

  const originalMenu = menu(page, original.itemId);
  await originalMenu.scrollIntoViewIfNeeded();
  await originalMenu.press("End");
  await page.keyboard.press("ArrowUp");
  await expect(entry(page, original.itemId).getByRole("menuitem", { name: "复制条目", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  const focused = work.locator("[data-entry-focused]");
  await expect(focused).toBeVisible();
  const copiedId = (await focused.getAttribute("data-editor-entry"))!;
  expect(copiedId).not.toBe(original.itemId);
  await expect(company(page, copiedId)).toBeFocused();
  await expect(company(page, copiedId)).toHaveValue(original.title);
  await expect.poll(order).toEqual([original.itemId, copiedId, second.itemId, third.itemId]);
  await expect(paperEntry(page, copiedId)).toHaveAttribute("data-paper-current", "");
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.content.work[1]).toEqual({ ...original, itemId: copiedId });
  await page.screenshot({ path: info.outputPath("desktop-copy-focused.png") });

  await page.getByRole("button", { name: "返回全部内容" }).click();
  await expect(originalMenu).toBeFocused();
  await choose(page, original.itemId, "删除（可撤销）");
  const restore = recovery(page, original.title);
  await expect(restore).toBeFocused();
  await expect(paperEntry(page, original.itemId)).toHaveCount(0);
  await expect(restore.locator("xpath=../following-sibling::*[@data-editor-entry][1]")).toHaveAttribute("data-editor-entry", copiedId);
  await page.screenshot({ path: info.outputPath("desktop-inline-recovery.png") });

  const newTitle = "独立校订建筑团队";
  await company(page, copiedId).fill(newTitle);
  await choose(page, third.itemId, "移至顶部");
  await expect.poll(order).toEqual([third.itemId, copiedId, second.itemId]);
  await restore.click();
  await expect(menu(page, original.itemId)).toBeFocused();
  await expect(paperEntry(page, original.itemId)).toHaveAttribute("data-paper-current", "");
  await expect.poll(order).toEqual([third.itemId, original.itemId, copiedId, second.itemId]);
  await expect(company(page, copiedId)).toHaveValue(newTitle);

  const undo = page.getByRole("button", { name: "撤销：恢复条目", exact: true });
  await undo.click();
  await expect(restore).toBeVisible();
  await page.getByRole("button", { name: "重做：恢复条目", exact: true }).click();
  await expect(restore).toHaveCount(0);
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.content.work).toEqual([
    third, original, { ...original, itemId: copiedId, title: newTitle }, second,
  ]);
  await page.reload();
  await expect(company(page, original.itemId)).toHaveValue(original.title);
  await expect(company(page, copiedId)).toHaveValue(newTitle);
  const pdf = await exportPdf(page, info, "recovered-master-a4");
  expect(pdf.toString("latin1")).toMatch(/\/MediaBox \[0 0 595\.\d+ 841\.\d+\]/);
  expect(pdfText(pdf)).toContain(original.title);
  expect(pdfText(pdf)).toContain(newTitle);
});

test("recovery follows the applied deletion when a newer deletion is on the redo branch", async ({ page }) => {
  const master = mixedMaster();
  const original = master.content.work[0]!;
  await openMaster(page, master);
  await choose(page, original.itemId, "删除（可撤销）");
  await recovery(page, original.title).click();

  const laterTitle = "后来改名的经历";
  await company(page, original.itemId).fill(laterTitle);
  await choose(page, original.itemId, "删除（可撤销）");
  await expect(recovery(page, laterTitle)).toBeFocused();
  await page.getByRole("button", { name: "撤销：删除条目", exact: true }).click();
  await expect(company(page, original.itemId)).toHaveValue(laterTitle);
  await page.getByRole("button", { name: "撤销：编辑字段", exact: true }).click();
  await expect(company(page, original.itemId)).toHaveValue(original.title);
  await page.getByRole("button", { name: "撤销：恢复条目", exact: true }).click();

  await expect(recovery(page, laterTitle)).toHaveCount(0);
  await recovery(page, original.title).click();
  await expect(company(page, original.itemId)).toHaveValue(original.title);
  await expect(page.getByRole("button", { name: "重做", exact: true })).toBeDisabled();
  await choose(page, original.itemId, "删除（可撤销）");
  await page.getByRole("button", { name: `关闭「${original.title}」的删除提示`, exact: true }).click();
  await expect(recovery(page, original.title)).toHaveCount(0);
  await page.getByRole("button", { name: "撤销：删除条目", exact: true }).click();
  await expect(company(page, original.itemId)).toHaveValue(original.title);
});

test("copy and local recovery respect frozen bounds and undo restores a missing legacy list", async ({ page }) => {
  const master = mixedMaster();
  delete master.content.awards;
  master.content.languages = Array.from({ length: 30 }, (_, index) => card(`合成语言 ${index + 1}`, "", []));
  const languages = master.content.languages;
  const first = languages[0]!;
  await openMaster(page, master);
  const section = page.locator("#editor-section-languages");
  const add = section.getByRole("button", { name: "添加语言条目", exact: true });
  await expect(add).toBeDisabled();
  await menu(page, first.itemId).click();
  await expect(entry(page, first.itemId).getByRole("menuitem", { name: "复制条目" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await choose(page, first.itemId, "删除（可撤销）");
  await choose(page, languages[1]!.itemId, "复制条目");
  await page.getByRole("button", { name: "返回全部内容" }).click();
  await expect(recovery(page, first.title)).toBeDisabled();
  await expect(section.getByText("本栏已达 30 条，腾出位置后可恢复。", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "撤销：复制条目", exact: true }).click();
  await recovery(page, first.title).click();
  await expect(section.locator("[data-editor-entry]")).toHaveCount(30);
  const awards = page.locator("#editor-section-awards");
  await awards.getByRole("button", { name: "添加获奖条目", exact: true }).click();
  await expect(awards.locator("[data-editor-entry]")).toHaveCount(1);
  await page.getByRole("button", { name: "撤销：添加条目", exact: true }).click();
  await expect(awards.locator("[data-editor-entry]")).toHaveCount(0);
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.content.awards).toBeUndefined();
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.content.languages).toEqual(languages);
});

test.describe("touch entry actions", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("custom list copy and restore survive reload and Letter download without changing the source", async ({ page }, info) => {
    const master = mixedMaster();
    const custom = master.content.customSections![0]!;
    const masterItem = custom.items[0]!;
    master.presentation.paper = "Letter";
    master.presentation.hiddenSections = [];
    await seedMaster(page, master);
    const readMaster = async () => (await rows<Resume>(page, "resumes")).find(row => row.meta.id === master.meta.id);
    const storedMaster = await readMaster();
    expect(storedMaster).toMatchObject({ ...master });
    await enterAssembly(page, master, "手机条目恢复验证稿");
    await selectOnly(page, [[custom.title, masterItem.title]]);
    const derived = await facts(page);
    const original = derived.content.customSections![0]!.items[0]!;
    const readDerived = async () => (await rows<CustomResume>(page, "customResumes")).find(row => row.meta.id === derived.meta.id);
    await page.getByRole("link", { name: "继续编辑", exact: true }).tap();
    await menu(page, original.itemId).tap();
    await entry(page, original.itemId).getByRole("menuitem", { name: "复制条目", exact: true }).tap();
    const copiedField = page.locator("[data-entry-focused]").getByRole("textbox", { name: "条目内容（首行为标题）" });
    await expect(copiedField).toBeFocused();
    await expect(copiedField).toHaveValue([original.title, ...original.bullets].join("\n"));
    const title = "手机校订研究笔记";
    const bullets = ["这条资料已逐字复核。"];
    await copiedField.fill([title, ...bullets].join("\n"));
    await page.getByRole("button", { name: "返回全部内容" }).tap();
    await menu(page, original.itemId).tap();
    await entry(page, original.itemId).getByRole("menuitem", { name: "删除（可撤销）", exact: true }).tap();
    const restore = recovery(page, original.title);
    await expect(restore).toBeInViewport();
    await expect(restore).toBeFocused();
    expect((await restore.boundingBox())!.height).toBeGreaterThanOrEqual(40);
    await page.screenshot({ path: info.outputPath("mobile-inline-recovery.png") });
    await restore.tap();
    await expect(menu(page, original.itemId)).toBeFocused();
    await expect.poll(async () => (await readDerived())?.content.customSections?.[0]?.items.map(item => item.title)).toEqual([original.title, title]);

    const stored = (await readDerived())!;
    const copy = stored.content.customSections![0]!.items[1]!;
    expect(copy.itemId).not.toBe(original.itemId);
    expect(copy).toEqual({ ...original, itemId: copy.itemId, title, bullets });
    expect(stored.creationMeta).toEqual(derived.creationMeta);
    expect(stored.sourceContentSnapshot).toEqual(derived.sourceContentSnapshot);
    expect(stored.parentResumeId).toBe(derived.parentResumeId);
    expect(await readMaster()).toEqual(storedMaster);

    await page.reload();
    await expect(entry(page, copy.itemId).getByRole("textbox", { name: "条目内容（首行为标题）" })).toHaveValue([title, ...bullets].join("\n"));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    const pdf = await exportPdf(page, info, "recovered-custom-letter");
    expect(pdf.toString("latin1")).toMatch(/\/MediaBox \[0 0 612(?:\.0+)? 792(?:\.0+)?\]/);
    expect(pdfText(pdf)).toContain(original.title);
    expect(pdfText(pdf)).toContain(title);
    expect(pdfText(pdf)).toContain(bullets[0]);
  });
});
