import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import type { Application } from "@jdlens/contract-client/generated/current";

const fixture = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/application-custom.json", "utf8")) as Application;

for (const { width, height, mobile } of [
  { width: 1440, height: 900, mobile: false },
  { width: 390, height: 844, mobile: true },
]) {
  test(`投递详情保持单一滚动区及背景位置 ${width}`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, viewport: { width, height }, hasTouch: mobile, isMobile: mobile, locale: "zh-CN" });
    try {
      const page = await context.newPage();
      await page.goto("/app/applications");
      await expect(page.getByLabel("搜索投递")).toBeVisible();
      const rows = Array.from({ length: 8 }, (_, index) => {
        const i = index + 1;
        const item = structuredClone(fixture);
        item.meta.id = `e0000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
        item.meta.updatedAt = `2026-11-0${i}T08:00:00Z`;
        item.company = `北辰科技 0${i}`;
        item.position = "后端工程师";
        item.status = "applied";
        item.notes = "虚构的长备注，用于检查详情底部能否到达。".repeat(20);
        item.customResumeId = null;
        item.customResumeSnapshot!.deleted = true;
        item.customResumeSnapshot!.resume.name = `北辰投递稿 0${i}`;
        return { ...item, ...item.meta };
      });
      await page.evaluate(async (items) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("jdlens-business-v2"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
        try { await new Promise<void>((resolve, reject) => { const tx = db.transaction("applications", "readwrite"); for (const row of items) tx.objectStore("applications").put(row); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); }); } finally { db.close(); }
      }, rows);
      await page.reload();
      await page.getByLabel("搜索投递").fill("北辰科技");
      if (!mobile) await page.getByRole("tab", { name: "看板" }).click();
      const opener = mobile ? page.getByRole("button", { name: "北辰科技 01 · 后端工程师" }) : page.getByRole("listitem", { name: "投递卡片：北辰科技 01 后端工程师" }).getByRole("button", { name: "北辰科技 01", exact: true });
      await opener.scrollIntoViewIfNeeded();
      if (mobile) await opener.tap(); else { await opener.focus(); await opener.press("Enter"); }
      const panel = page.getByRole("complementary", { name: "投递详情：北辰科技 01" });
      const content = panel.getByRole("region", { name: "投递详情内容" });
      await expect(panel.getByRole("heading", { name: "北辰科技 01 · 后端工程师" })).toBeFocused();
      const initial = await page.evaluate(() => ({ y: window.scrollY, html: getComputedStyle(document.documentElement).overflowY, body: getComputedStyle(document.body).overflowY }));
      expect(initial.html).toBe("hidden");
      expect(initial.body).toBe("hidden");
      await panel.getByRole("button", { name: "查看投递稿" }).click();
      await page.getByRole("dialog", { name: "投递稿" }).getByRole("button", { name: "返回投递详情" }).click();
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe("hidden");
      await content.focus();
      await page.keyboard.press("End");
      await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeGreaterThan(100);
      await expect(panel.getByRole("button", { name: "删除投递" })).toBeInViewport({ ratio: 1 });
      await expect(panel.getByRole("button", { name: "关闭详情" })).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => window.scrollY)).toBe(initial.y);
      // Chromium animates keyboard scrolling; wait for the End movement to settle
      // before issuing the opposite key, so its animation cannot overwrite Home.
      await content.evaluate((element) => new Promise<void>((resolve) => {
        let timer: ReturnType<typeof setTimeout>;
        const settle = () => { clearTimeout(timer); timer = setTimeout(() => { element.removeEventListener("scroll", settle); resolve(); }, 200); };
        element.addEventListener("scroll", settle);
        settle();
      }));
      await page.keyboard.press("Home");
      await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBe(0);
      await panel.getByRole("button", { name: "关闭详情" }).click();
      await expect(opener).toBeFocused();
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).not.toBe("hidden");
      expect(await page.evaluate(() => window.scrollY)).toBe(initial.y);
    } finally { await context.close(); }
  });
}
