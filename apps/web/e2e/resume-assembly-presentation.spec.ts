import { expect, test, type Page } from "@playwright/test";
import type { CustomResume } from "@jdlens/contract-client/generated/current";
import AxeBuilder from "@axe-core/playwright";
import { mixedMaster, templateIds } from "./resume-assembly-fixtures";
import { artifact, direction, enterAssembly, exportPdf, facts, openAi, pdfText, rows, seedMaster, selectOnly } from "./resume-assembly-helper";

async function waitForStablePaper(page: Page) {
  await page.locator(".pp-sheets .resume-page").first().waitFor();
  await page.evaluate(async () => { await document.fonts.ready; });
  let previous = "";
  let changedAt = Date.now();
  await expect.poll(async () => {
    const signature = await page.evaluate(() => JSON.stringify({
      density: document.querySelector(".pp-root")?.getAttribute("data-density"),
      sheets: document.querySelector(".pp-sheets")?.innerHTML,
      fonts: document.fonts.status,
    }));
    if (signature !== previous) { previous = signature; changedAt = Date.now(); }
    return Date.now() - changedAt >= 600;
  }).toBe(true);
}

test("first editor download preserves the custom resume when auto density settles", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = mixedMaster();
  await seedMaster(page, master);
  await enterAssembly(page, master, "短自定义简历");
  await selectOnly(page, [["工作经历", "建筑设计院"]]);
  const asset = await facts(page);
  await page.getByRole("link", { name: "继续编辑", exact: true }).click();
  await expect(page.locator(".pp-sheets .resume-page").first()).toBeVisible();
  const bytes = await exportPdf(page, info, "custom-first-editor-download");
  expect(pdfText(bytes)).toContain("建筑设计院");
  await expect(page).toHaveURL(new RegExp(`${asset.meta.id}/edit$`));
  await expect.poll(async () => (await rows<CustomResume>(page, "customResumes")).find(row => row.meta.id === asset.meta.id)?.exportHistory.length).toBe(asset.exportHistory.length + 1);
  const stored = (await rows<CustomResume>(page, "customResumes")).find(row => row.meta.id === asset.meta.id)!;
  expect(stored.content).toEqual(asset.content);
  expect(stored.parentResumeId).toBe(asset.parentResumeId);
  expect(stored.exportHistory.at(-1)?.format).toBe("pdf");
});

for (const template of templateIds) for (const paper of ["A4", "Letter"] as const) test(`AS-18 ${template} ${paper} custom mixed CJK/English multi-page real PDF`, async ({ page }, info) => {
  const master = mixedMaster(true); master.presentation.templateId = template; master.presentation.paper = paper;
  await seedMaster(page, master); await enterAssembly(page, master, `${template} ${paper}自定义多页`); const asset = await facts(page); expect(asset.presentation.templateId).toBe(template); expect(asset.presentation.paper).toBe(paper);
  await page.getByRole("link", { name: "查看", exact: true }).click(); await expect(page.getByRole("heading", { name: /预览/ })).toBeVisible();
  await waitForStablePaper(page);
  await expect.poll(() => page.locator(".pp-sheets .resume-page").count()).toBeGreaterThanOrEqual(2);
  const preview = await page.locator(".pp-sheets").innerText(); for (let i = 1; i <= 12; i++) expect(preview).toContain(`Atlas Company ${i}`);
  const pageCount = await page.locator(".pp-sheets .resume-page").count(); const bytes = await exportPdf(page, info, `${template}-${paper}`);
  expect(bytes.subarray(0, 8).toString("latin1")).toBe("%PDF-1.7"); expect([...bytes.toString("latin1").matchAll(/\/Type\s*\/Page\b/g)]).toHaveLength(pageCount);
  const box = bytes.toString("latin1").match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/)!; expect(Number(box[1])).toBeCloseTo(paper === "A4" ? 595.28 : 612, 0); expect(Number(box[2])).toBeCloseTo(paper === "A4" ? 841.89 : 792, 0);
  const text = pdfText(bytes); expect(text).toContain("组装用户"); expect(text).toContain("Alex Chen"); expect(text).toContain("多页事实 1"); expect(text).toContain("多页事实 12");
  for (let i = 1; i <= 12; i++) for (let j = 1; j <= 5; j++) expect(text.replace(/\n/g, "")).toContain(`事实 ${i}-${j}`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  await waitForStablePaper(page);
  await page.locator(".pp-sheets .resume-page").first().screenshot({ path: info.outputPath(`${template}-${paper}-first.png`) });
});

for (const viewport of [{ width: 1280, height: 800 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) test(`AS-19 ${viewport.width} keyboard + axe + reduced motion facts creation`, async ({ page }, info) => {
  await page.setViewportSize(viewport); await page.emulateMedia({ reducedMotion: "reduce" });
  const master = mixedMaster(); await seedMaster(page, master); await enterAssembly(page, master);
  const name = page.getByLabel("简历名称", { exact: true }); await name.focus(); await name.press("Control+A"); await name.pressSequentially(`Keyboard ${viewport.width}`); await expect(name).toHaveValue(`Keyboard ${viewport.width}`);
  await selectOnly(page, [["工作经历", "互联网科技"]]); const checkbox = page.getByRole("group", { name: "工作经历", exact: true }).getByRole("checkbox").nth(3); await checkbox.focus(); await checkbox.press("Space"); await expect(checkbox).not.toBeChecked(); await checkbox.press("Space"); await expect(checkbox).toBeChecked();
  await direction(page); await openAi(page); await expect(page.getByText("AI 尚未配置。", { exact: false })).toBeVisible(); await expect(page.getByRole("button", { name: "按方向生成并保存", exact: true })).toBeDisabled();
  expect(await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches)).toBe(true);
  const motion = await page.locator(".jd-btn").evaluateAll(buttons => buttons.map(button => { const style = getComputedStyle(button); return { transition: style.transitionDuration, animation: style.animationName }; }));
  expect(motion.length).toBeGreaterThan(0); for (const style of motion) { expect(style.transition.split(",").every(duration => parseFloat(duration) === 0)).toBe(true); expect(style.animation).toBe("none"); }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  const before = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze(); expect(before.violations).toEqual([]); await artifact(page, info, "keyboard-assembly");
  const button = page.getByRole("button", { name: "按原文生成并保存", exact: true }); await button.focus(); await button.press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "自定义简历已保存" })).toBeVisible(); const after = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze(); expect(after.violations).toEqual([]);
  await artifact(page, info, "keyboard-saved");
});
