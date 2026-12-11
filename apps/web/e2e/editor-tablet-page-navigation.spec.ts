import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { mixedMaster } from "./resume-assembly-fixtures";
import { seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block", hasTouch: true, isMobile: true });

for (const [width, height] of [[768, 1024], [1024, 768]] as const) {
  test(`rapid page controls retain both taps and allow manual scrolling at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    const master = mixedMaster(true);
    master.meta.id = "ea111111-1111-4111-8111-111111111111";
    master.presentation.paper = "Letter";
    master.content.work.push(...master.content.work.map(entry => ({ ...structuredClone(entry), itemId: randomUUID() })));
    await seedMaster(page, master);
    await page.goto(`/app/resumes/${master.meta.id}/edit`);
    await page.getByRole("button", { name: "预览", exact: true }).tap();
    await expect(page.getByRole("status", { name: "纸面状态" })).toHaveAttribute("data-state", "ready");
    const stage = page.getByRole("region", { name: "实时预览滚动区" });
    await expect.poll(() => stage.locator(".resume-page").count()).toBeGreaterThanOrEqual(3);
    const next = page.getByRole("button", { name: "下一页", exact: true });
    const pager = page.getByRole("spinbutton", { name: "跳转页码" });
    await next.tap();
    await next.tap();
    // The old smooth scroll transiently displayed page 3 before settling back on 2.
    await page.waitForTimeout(1000);
    await expect(pager).toHaveValue("3");
    const third = (await stage.locator('.resume-page[data-page="3"]').boundingBox())!;
    const viewport = (await stage.boundingBox())!;
    expect(third.y).toBeLessThan(viewport.y + viewport.height);
    expect(third.y + third.height).toBeGreaterThan(viewport.y);
    await page.mouse.move(viewport.x + viewport.width / 2, viewport.y + viewport.height / 2);
    await page.mouse.wheel(0, -1000);
    await expect(pager).toHaveValue("2");
    await next.tap();
    await expect(pager).toHaveValue("3");
    const previous = page.getByRole("button", { name: "上一页", exact: true });
    await previous.tap();
    await previous.tap();
    await page.waitForTimeout(1000);
    await expect(pager).toHaveValue("1");
  });
}
