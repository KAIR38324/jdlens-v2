import { expect, test } from "@playwright/test";
import type { Resume } from "@jdlens/contract-client/generated";
import { mixedMaster } from "./resume-assembly-fixtures";
import { rows, seedMaster } from "./resume-assembly-helper";

for (const viewport of [{ width: 320, height: 640 }, { width: 390, height: 844 }]) {
  test.describe(`mobile template trial at ${viewport.width}`, () => {
    test.use({ viewport, hasTouch: true, isMobile: true, serviceWorkers: "block" });
    test("opens large paper from a card and restores filtered card after cancel and apply", async ({ page }) => {
      const master = mixedMaster(false); master.name = "模板触控虚构稿"; master.presentation.templateId = "inkline-ats";
      await seedMaster(page, master); await page.goto(`/app/resumes/${master.meta.id}/edit`);
      await expect(page.getByRole("status", { name: "纸面状态" })).toHaveText("纸面已更新");
      const design = page.getByRole("button", { name: "排版", exact: true });
      await design.focus(); await design.press("Enter");
      const panel = page.getByRole("complementary", { name: "样式快捷栏" });
      const initialCards = panel.locator("[data-template-card]");
      await expect(initialCards.first()).toBeVisible();
      if (viewport.width === 390) await expect(initialCards.nth(1)).toBeInViewport({ ratio: 1 });
      await panel.getByRole("combobox", { name: "按栏数筛选模板" }).selectOption("2");
      const clay = panel.getByRole("button", { name: "试穿作品集式简历（陶土配色）", exact: true });
      await clay.scrollIntoViewIfNeeded();
      const body = panel.locator(".rs2-style-inspector__body");
      const position = await body.evaluate(node => node.scrollTop);
      const paper = page.locator(".rs2-preview-stage .pp-sheets .resume-page").first();
      const smallWidth = (await paper.boundingBox())!.width;
      const before = (await rows<Resume>(page, "resumes"))[0]!;
      await clay.tap();
      const collapse = page.getByRole("button", { name: "收起纸面", exact: true });
      await expect(collapse).toBeVisible(); await expect(collapse).toBeFocused();
      await expect.poll(async () => (await paper.boundingBox())?.width ?? 0).toBeGreaterThan(smallWidth * 1.4);
      const cancel = panel.getByRole("button", { name: "取消试穿", exact: true });
      const apply = panel.getByRole("button", { name: "应用样式", exact: true });
      await expect(cancel).toBeInViewport({ ratio: 1 }); await expect(apply).toBeInViewport({ ratio: 1 });
      await cancel.tap(); await expect(clay).toBeVisible(); await expect(clay).toBeFocused();
      await expect(panel.getByRole("combobox", { name: "按栏数筛选模板" })).toHaveValue("2");
      expect(Math.abs((await body.evaluate(node => node.scrollTop)) - position)).toBeLessThanOrEqual(2);
      expect((await rows<Resume>(page, "resumes"))[0]).toEqual(before);

      const white = panel.getByRole("button", { name: "试穿作品集式简历（白底）", exact: true });
      await white.tap(); await expect(collapse).toBeFocused(); await expect(apply).toBeEnabled();
      await apply.tap(); await expect(white).toBeVisible(); await expect(white).toBeFocused();
      await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]!.presentation.templateId).toBe("designer-portfolio");
      const after = (await rows<Resume>(page, "resumes"))[0]!;
      expect(after.meta.revision).toBe(before.meta.revision + 1); expect(after.content).toEqual(before.content);
      const expand = page.getByRole("button", { name: "展开纸面", exact: true });
      await clay.tap(); await expect(collapse).toBeFocused(); await collapse.tap(); await expect(clay).toBeFocused();
      await expand.tap(); await expect(collapse).toBeVisible(); await cancel.focus(); await cancel.press("Enter");
      await expect(collapse).toBeFocused(); await collapse.press("Enter"); await expect(expand).toBeFocused();
      await clay.focus();
      await page.keyboard.press("Escape"); await expect(page.getByRole("button", { name: "排版", exact: true })).toBeFocused();
    });
  });
}

for (const viewport of [{ width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
  test(`template selection retains normal panel at ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport); const master = mixedMaster(false); master.presentation.templateId = "inkline-ats";
    await seedMaster(page, master); await page.goto(`/app/resumes/${master.meta.id}/edit`);
    await page.getByRole("button", { name: "排版", exact: true }).click();
    const panel = page.getByRole("complementary", { name: "样式快捷栏" });
    await panel.getByRole("button", { name: "试穿作品集式简历（陶土配色）", exact: true }).click();
    await expect(panel.getByRole("combobox", { name: "按栏数筛选模板" })).toBeVisible();
    await expect(page.getByRole("button", { name: "收起纸面", exact: true })).toBeHidden();
    await panel.getByRole("button", { name: "取消试穿", exact: true }).click();
    await expect(panel.getByRole("button", { name: "模板", exact: true })).toBeFocused();
  });
}
