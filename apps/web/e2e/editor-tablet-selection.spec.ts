import { expect, test } from "@playwright/test";
import { mixedMaster } from "./resume-assembly-fixtures";
import { seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block", hasTouch: true, isMobile: true });

for (const [width, height] of [[768, 1024], [1024, 768]] as const) {
  test(`tablet selection identifies its entry and has a safe touch target at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const master = mixedMaster(false);
    master.meta.id = "ea111111-1111-4111-8111-111111111111";
    const title = "虚构复杂系统与基础设施工程研究中心有限公司".repeat(3);
    master.content.work[0]!.title = title;
    await seedMaster(page, master);
    await page.goto(`/app/resumes/${master.meta.id}/edit`);
    await page.getByRole("button", { name: "预览", exact: true }).tap();
    const paper = page.getByRole("region", { name: "实时预览滚动区" });
    await paper.locator(`[data-paper-entry="${master.content.work[0]!.itemId}"]`).first().tap();
    const selected = page.getByRole("button", { name: `编辑纸面所选：${title}`, exact: true });
    await expect(selected).toBeVisible();
    await expect(selected).toContainText(`编辑：${title}`);
    const label = selected.locator(".rs2-paper-selection__detail");
    expect(await label.evaluate(element => getComputedStyle(element).textOverflow)).toBe("ellipsis");
    expect(await label.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
    const box = (await selected.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    const footer = page.locator(".rs2-preview-footer");
    for (const sibling of [footer.getByRole("button", { name: "本页条目" }), footer.getByLabel("页面导航")]) {
      const other = (await sibling.boundingBox())!;
      expect(box.x + box.width <= other.x || other.x + other.width <= box.x).toBe(true);
    }
    await selected.tap();
    await expect(page.locator(`[data-editor-entry="${master.content.work[0]!.itemId}"]`).getByRole("textbox", { name: "公司 / 组织", exact: true })).toBeFocused();
    await page.getByRole("button", { name: "返回纸面" }).tap();
    await expect(selected).toBeFocused();
  });
}
