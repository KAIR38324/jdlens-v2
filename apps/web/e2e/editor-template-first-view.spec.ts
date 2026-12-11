import { expect, test } from "@playwright/test";
import { mixedMaster } from "./resume-assembly-fixtures";
import { rows, seedMaster } from "./resume-assembly-helper";
import type { Resume } from "@jdlens/contract-client/generated";

test.use({ serviceWorkers: "block", hasTouch: true, isMobile: true });

for (const [width, height] of [[390, 844], [320, 844], [320, 640]] as const) {
  test(`mobile template chooser exposes a named, tappable candidate at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const master = mixedMaster(false);
    master.meta.id = "ea111111-1111-4111-8111-111111111111";
    master.presentation.templateId = "inkline-ats";
    await seedMaster(page, master);
    await page.goto(`/app/resumes/${master.meta.id}/edit`);
    await expect(page.getByRole("button", { name: "排版", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "排版", exact: true }).tap();
    const shelf = page.getByRole("complementary", { name: "样式快捷栏" });
    const stage = page.getByRole("region", { name: "实时预览滚动区" });
    await expect(shelf.getByRole("button", { name: "模板", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(shelf.getByLabel("按栏数筛选模板")).toBeInViewport({ ratio: 1 });
    const card = shelf.locator('[data-template-card]:not([aria-pressed="true"])').first();
    const label = card.locator("strong");
    await expect.poll(async () => {
      const [body, target] = await Promise.all([shelf.locator(".rs2-style-inspector__body").boundingBox(), label.boundingBox()]);
      return !!body && !!target && target.y >= body.y && target.y + target.height <= body.y + body.height;
    }).toBe(true);
    const paper = await stage.locator(".pp-sheets .resume-page").first().boundingBox();
    expect(paper?.width ?? 0).toBeGreaterThan(60);
    const before = (await rows<Resume>(page, "resumes"))[0]!;
    const target = (await label.boundingBox())!;
    await page.touchscreen.tap(target.x + target.width / 2, target.y + target.height / 2);
    await expect(shelf.getByRole("button", { name: "取消试穿" })).toBeEnabled();
    await shelf.getByRole("button", { name: "取消试穿" }).tap();
    await page.getByRole("button", { name: "编辑", exact: true }).tap();
    await expect(page.getByRole("group", { name: "简历内容编辑" })).toBeVisible();
    const after = (await rows<Resume>(page, "resumes"))[0]!;
    expect(after.presentation).toEqual(before.presentation);
    expect(after.meta.revision).toBe(before.meta.revision);
  });
}
