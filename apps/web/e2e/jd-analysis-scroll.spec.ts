import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { seedAiProvider } from "./helpers";

const events = readFileSync("../../packages/contracts/fixtures/v2/api-06/stream-complete.ndjson", "utf8")
  .trim().split(/\r?\n/).map(line => JSON.parse(line) as Record<string, unknown>);

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 390, height: 640 }]) {
  test(`岗位差异审核保持单一滚动区 ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.route("**/api/v2/ai/jds:analyze", async route => {
      const requestId = route.request().headers()["x-request-id"]!;
      const body = events.map(event => `data: ${JSON.stringify({ ...event, requestId })}\n\n`).join("");
      await route.fulfill({
        status: 200,
        headers: {
          "content-type": "text/event-stream; charset=utf-8",
          "x-contract-version": "2.0.0",
          "x-request-id": requestId,
          "access-control-allow-origin": new URL(page.url()).origin,
          "access-control-expose-headers": "x-contract-version, x-request-id",
        },
        body,
      });
    });
    await page.goto("/app/jds/new?tab=paste");
    await page.getByLabel("岗位正文").fill("后端工程师 合成招聘公司 负责 Node.js 服务开发，要求 TypeScript 与 API 设计经验。".repeat(25));
    await page.getByLabel("岗位标题").fill("后端工程师");
    await page.getByLabel("公司").fill("合成招聘公司");
    await page.getByRole("button", { name: "保存 JD" }).click();
    await page.waitForURL(/\/app\/jds\/(?!new)[^/?]+$/);
    await seedAiProvider(page);
    await page.reload();
    await page.getByRole("button", { name: "开始分析" }).click();
    const dialog = page.getByRole("dialog", { name: "分析结果差异审核" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "放弃本次分析" }).click();
    const opener = page.getByRole("button", { name: "打开差异审核" });
    await opener.focus();
    await opener.press("Enter");
    await expect(dialog).toBeVisible();
    const background = await page.evaluate(() => ({ y: scrollY, scrollHeight: document.documentElement.scrollHeight, height: innerHeight, overflow: getComputedStyle(document.documentElement).overflowY }));
    expect(background.scrollHeight).toBeGreaterThan(background.height);
    expect(background.overflow).toBe("hidden");
    const scrollables = await dialog.evaluate(element => [element, ...element.querySelectorAll<HTMLElement>("*")].filter(item => item.scrollHeight > item.clientHeight + 1 && ["auto", "scroll"].includes(getComputedStyle(item).overflowY)).map(item => ({ tag: item.tagName, height: item.clientHeight, full: item.scrollHeight })));
    expect(scrollables).toHaveLength(1);
    const apply = dialog.getByRole("button", { name: /应用所选/ });
    await expect(apply).toBeInViewport({ ratio: 1 });
    const buttonsInside = await apply.evaluate(element => { const button = element.getBoundingClientRect(); const panel = element.closest('[role="dialog"]')!.getBoundingClientRect(); return button.top >= panel.top && button.bottom <= panel.bottom; });
    expect(buttonsInside).toBe(true);
    const region = dialog.getByRole("region", { name: "岗位差异字段" });
    await region.hover();
    const before = await region.evaluate(element => element.scrollTop);
    await page.mouse.wheel(0, 500);
    await expect.poll(() => region.evaluate(element => element.scrollTop)).toBeGreaterThan(before);
    expect(await page.evaluate(() => scrollY)).toBe(background.y);
    await region.focus();
    await page.keyboard.press("End");
    await expect.poll(() => region.evaluate(element => element.scrollTop + element.clientHeight >= element.scrollHeight - 1)).toBe(true);
    await expect(region.getByText("关键词", { exact: true })).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole("button", { name: "放弃本次分析" })).toBeInViewport({ ratio: 1 });
    await dialog.getByRole("button", { name: "放弃本次分析" }).click();
    await expect(opener).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(background.y);
    await opener.press("Enter");
    await dialog.getByRole("button", { name: /应用所选/ }).click();
    await expect(page.getByText("已采纳所选字段并更新 JD")).toBeVisible();
  });
}
