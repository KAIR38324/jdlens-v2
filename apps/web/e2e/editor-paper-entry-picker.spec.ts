import { expect, test } from "@playwright/test";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { writeFile } from "node:fs/promises";
import { mixedMaster } from "./resume-assembly-fixtures";
import { artifact, exportPdf, pdfText, rows, seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block" });

const entryTitle = "同名纸面条目";
const paragraph = (marker: string) =>
  marker + " 复核数据平台交付记录，核对每项需求的运行结果、负责人和现场交接材料。";
const original = Array.from({ length: 48 }, (_, index) => paragraph("KEYREAD" + String(index + 1).padStart(2, "0")));
const added = Array.from({ length: 38 }, (_, index) => paragraph("KEYNEW" + String(index + 1).padStart(2, "0")));

test("keyboard navigation previews a different item without editing the resume", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = mixedMaster();
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${master.meta.id}/edit`);
  await expect(page.getByRole("status", { name: "纸面状态" })).toHaveText("纸面已更新");
  const picker = page.getByRole("button", { name: "本页条目", exact: true });
  const pane = page.getByRole("region", { name: "实时预览滚动区" });
  const scrollTop = await pane.evaluate(node => node.scrollTop);
  await picker.press("Enter");
  const choices = page.getByRole("group", { name: "第 1 页的条目", exact: true }).getByRole("button");
  const highlight = pane.locator(".pp-sheets [data-paper-picker-current]");
  const first = await highlight.getAttribute("data-paper-entry");
  await expect(choices.first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(choices.nth(1)).toBeFocused();
  await expect(highlight).not.toHaveAttribute("data-paper-entry", first!);
  await expect(highlight).toBeInViewport({ ratio: .1 });
  await page.keyboard.press("End");
  await expect(choices.last()).toBeFocused();
  await page.keyboard.press("Home");
  await expect(choices.first()).toBeFocused();
  await expect(highlight).toHaveAttribute("data-paper-entry", first!);
  await artifact(page, info, "keyboard-picks-another-entry");
  await page.keyboard.press("Escape");
  await expect(picker).toBeFocused();
  await expect(highlight).toHaveCount(0);
  expect(Math.abs(await pane.evaluate(node => node.scrollTop) - scrollTop)).toBeLessThanOrEqual(2);
  await picker.press("Enter");
  await expect(choices.filter({ hasText: "自定义研究" })).toHaveCount(0);
  await page.keyboard.press("End");
  await page.keyboard.press("Tab");
  await expect(picker).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toBeFocused();
  await expect(highlight).toHaveCount(0);
  expect((await rows<Resume>(page, "resumes"))[0]!.meta.revision).toBe(master.meta.revision);
});

for (const sample of [
  { paper: "A4", template: "inkline-ats", viewport: { width: 1440, height: 900 }, touch: false },
  { paper: "Letter", template: "stack-ledger", viewport: { width: 390, height: 844 }, touch: true },
] as const) {
  test.describe(`${sample.paper} paper entry picker`, () => {
    test.use({ viewport: sample.viewport, isMobile: sample.touch, hasTouch: sample.touch });

    test("opens the exact continued entry and returns to the reading position", async ({ page }, info) => {
      test.setTimeout(90_000);
      const master = mixedMaster();
      master.presentation.templateId = sample.template;
      master.presentation.paper = sample.paper;
      master.presentation.appearance = { density: "standard", fontSize: 14, margin: 16 };
      const work = master.content.work[0]!;
      const custom = master.content.customSections![0]!;
      work.title = entryTitle;
      custom.items[0] = { ...custom.items[0]!, itemId: work.itemId, title: entryTitle, bullets: original };
      const key = `custom:${custom.sectionId}`;
      master.presentation.sectionOrder = [...master.presentation.sectionOrder.filter(section => section !== key), key];
      master.presentation.hiddenSections = ["certifications"];
      await seedMaster(page, master);
      await page.goto(`/app/resumes/${master.meta.id}/edit`);
      if (sample.touch) await page.getByRole("button", { name: "预览", exact: true }).tap();
      await expect(page.getByRole("status", { name: "纸面状态" })).toHaveText("纸面已更新");

      const pane = page.getByRole("region", { name: "实时预览滚动区" });
      const picker = page.getByRole("button", { name: "本页条目", exact: true });
      if (sample.touch) {
        await page.setViewportSize({ width: 320, height: 844 });
        await expect(picker).toBeInViewport({ ratio: 1 });
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
        await page.setViewportSize(sample.viewport);
      }
      const paperEntry = pane.locator(`.pp-sheets [data-paper-section="${custom.sectionId}"] [data-paper-entry="${work.itemId}"]`);
      const continued = paperEntry.and(pane.locator('[data-paper-entry-fragment="continued"]')).first();
      await expect(continued).toHaveAttribute("data-paper-entry-fragment", "continued");
      const originalPage = await continued.evaluate(node => Number(node.closest<HTMLElement>("[data-page]")?.dataset.page));
      expect(originalPage).toBeGreaterThan(1);
      const pager = page.getByRole("spinbutton", { name: "跳转页码" });
      await pager.fill(String(originalPage));
      await expect(continued).toBeInViewport({ ratio: .2 });
      await expect(pager).toHaveValue(String(originalPage));

      await expect(picker).toBeInViewport({ ratio: 1 });
      const panel = page.getByRole("group", { name: `第 ${originalPage} 页的条目`, exact: true });
      let tabsToPicker = 0;
      if (sample.touch) {
        await picker.tap();
      } else {
        await pane.focus();
        while (tabsToPicker < 6 && !await picker.evaluate(node => node === document.activeElement)) {
          await page.keyboard.press("Tab");
          tabsToPicker++;
        }
        await expect(picker).toBeFocused();
        const scrollTop = await pane.evaluate(node => node.scrollTop);
        await page.keyboard.press("Enter");
        await expect(panel).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(panel).toHaveCount(0);
        await expect(picker).toBeFocused();
        expect(Math.abs(await pane.evaluate(node => node.scrollTop) - scrollTop)).toBeLessThanOrEqual(2);
        await page.keyboard.press("Enter");
      }
      await expect(panel).toBeVisible();
      const choice = panel.getByRole("button", { name: /同名纸面条目.*自定义研究/ });
      await expect(choice).toHaveCount(1);
      let stepsToEntry = 0;
      if (!sample.touch) {
        const choices = panel.getByRole("button");
        while (stepsToEntry < await choices.count() && !await choice.evaluate(node => node === document.activeElement)) {
          await page.keyboard.press("ArrowDown");
          stepsToEntry++;
        }
        await expect(choice).toBeFocused();
      }
      await artifact(page, info, "paper-picker-open");
      const visibleReadingPoint = await continued.evaluate(fragment => {
        const view = fragment.closest<HTMLElement>(".rs2-preview-stage")!.getBoundingClientRect();
        const points = Array.from(fragment.querySelectorAll<HTMLElement>("[data-paper-point]"));
        const node = points.find(point => {
          const box = point.getBoundingClientRect();
          return box.bottom > view.top && box.top < view.bottom;
        });
        return node ? {
          marker: node.textContent?.match(/KEYREAD\d{2}/)?.[0],
          offset: node.getBoundingClientRect().top - view.top,
        } : null;
      });
      expect(visibleReadingPoint?.marker).toMatch(/KEYREAD\d{2}/);

      if (sample.touch) await choice.tap();
      else await page.keyboard.press("Enter");
      const editor = page.locator(`[data-editor-section="${custom.sectionId}"] [data-editor-entry="${work.itemId}"]`);
      const field = editor.locator("textarea").first();
      await expect(field).toBeFocused();
      await expect(page.locator(".rs2-entry-focus").getByRole("heading", { name: entryTitle, exact: true })).toBeVisible();
      await field.fill([entryTitle, ...added, ...original].join("\n"));
      const back = page.getByRole("button", { name: sample.touch ? "返回纸面" : "返回全部内容", exact: true });
      if (sample.touch) await back.tap();
      else await back.press("Enter");
      await expect(picker).toBeFocused();

      const point = paperEntry.locator("[data-paper-point]").filter({ hasText: visibleReadingPoint!.marker! });
      await expect(point).toBeInViewport({ ratio: .2 });
      const after = await point.evaluate(node => ({
        page: Number(node.closest<HTMLElement>("[data-page]")?.dataset.page),
        offset: node.getBoundingClientRect().top - node.closest<HTMLElement>(".rs2-preview-stage")!.getBoundingClientRect().top,
      }));
      expect(after.page).toBeGreaterThan(originalPage);
      expect(Math.abs(after.offset - visibleReadingPoint!.offset)).toBeLessThanOrEqual(5);
      await expect(page.getByRole("status", { name: "本地保存状态" })).toHaveText("已保存");
      const saved = (await rows<Resume>(page, "resumes"))[0]!;
      expect(saved.content.work[0]).toEqual(work);
      expect(saved.content.customSections![0]!.items[0]!.bullets).toEqual([...added, ...original]);
      await artifact(page, info, "paper-picker-return");

      const bytes = await exportPdf(page, info, `paper-entry-${sample.paper}`);
      const text = pdfText(bytes).replace(/\s/g, "");
      expect(text.match(/KEY(?:NEW|READ)\d{2}/g)).toEqual([...added, ...original].map(line => line.split(" ")[0]));
      expect(bytes.toString("latin1")).toContain(sample.paper === "A4" ? "/MediaBox [0 0 595.28 841.89]" : "/MediaBox [0 0 612 792]");
      await writeFile(info.outputPath("paper-picker-measurement.json"), JSON.stringify({
        paper: sample.paper, viewport: sample.viewport, tabsToPicker, stepsToEntry,
        actionsToOpen: 2, actionsToReturn: 1, marker: visibleReadingPoint!.marker,
        before: { page: originalPage, offset: visibleReadingPoint!.offset }, after,
      }, null, 2));
    });
  });
}
