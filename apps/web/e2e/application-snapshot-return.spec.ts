import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { validateVersionedSchema } from "@jdlens/contract-client";
import type { Application, Resume, ResumeVariant } from "@jdlens/contract-client/generated/current";

const fixture = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/application-custom.json", "utf8")) as Application;
const master = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", "utf8")) as Resume;
const targetId = "e0000000-0000-4000-8000-000000000001";
const variantId = "f0000000-0000-4000-8000-000000000002";

for (const scenario of [{ width: 390, height: 844, view: "table" }, { width: 1440, height: 900, view: "board" }] as const) {
  test(`historical delivery paper is discoverable and returns to ${scenario.view} at ${scenario.width}`, async ({ browser, baseURL }) => {
    const mobile = scenario.width === 390;
    const context = await browser.newContext({ baseURL, viewport: { width: scenario.width, height: scenario.height }, hasTouch: mobile, isMobile: mobile, locale: "zh-CN" });
    try {
      const page = await context.newPage();
      await page.goto("/app/applications");
      await expect(page.getByLabel("搜索投递")).toBeVisible();
      const variant: ResumeVariant = { meta: { ...master.meta, id: variantId }, parentResumeId: master.meta.id, targetJdId: "f0000000-0000-4000-8000-000000000003", name: "北辰定向稿 02", content: structuredClone(master.content), presentation: structuredClone(master.presentation), generationMeta: { generatedAt: "2026-09-01T08:00:00.000Z", providerId: "test", model: "synthetic", promptVersion: "test", strategySummary: "", sourceResumeVersion: "1" }, acceptedChangeIds: [], rejectedChangeIds: [], versionLabel: "v1", exportHistory: [] };
      variant.content.basics.summary = "定向投递正文编号 02";
      expect(validateVersionedSchema(variant.meta.schemaVersion, "ResumeVariant", variant).valid).toBe(true);
      const records = Array.from({ length: 8 }, (_, index) => {
        const i = index + 1;
        const application = structuredClone(fixture);
        application.meta.id = `e0000000-0000-4000-8000-${String(i).padStart(12, "0")}`;
        application.meta.updatedAt = `2026-11-0${i}T08:00:00Z`;
        application.company = `北辰科技 0${i}`;
        application.position = "后端工程师";
        application.status = "applied";
        application.customResumeId = null;
        application.customResumeSnapshot!.deleted = true;
        application.customResumeSnapshot!.resume.name = `北辰投递稿 0${i}`;
        application.customResumeSnapshot!.resume.content.basics.summary = `历史投递正文编号 0${i}`;
        if (i === 2) { application.resumeVariantId = variantId; delete application.customResumeSnapshot; }
        expect(validateVersionedSchema(application.meta.schemaVersion, "Application", application).valid).toBe(true);
        return { ...application, ...application.meta };
      });
      await page.evaluate(async ({ rows, variant }) => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("jdlens-business-v2"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
        try { await new Promise<void>((resolve, reject) => { const tx = db.transaction(["applications", "resumeVariants"], "readwrite"); for (const row of rows) tx.objectStore("applications").put(row); tx.objectStore("resumeVariants").put({ ...variant, ...variant.meta }); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); }); } finally { db.close(); }
      }, { rows: records, variant });
      await page.reload();
      const search = page.getByLabel("搜索投递");
      await search.fill("北辰科技");
      await page.getByRole("button", { name: "筛选", exact: true }).click();
      await page.getByRole("group", { name: "状态" }).getByText("已投递", { exact: true }).click();
      await page.getByRole("button", { name: "筛选（1）" }).click();
      await expect(page.getByText("共 8 条", { exact: true }).first()).toBeVisible();
      if (!mobile) await page.getByRole("tab", { name: "看板" }).click();
      const opener = mobile ? page.getByRole("button", { name: "北辰科技 01 · 后端工程师" }) : page.getByRole("listitem", { name: "投递卡片：北辰科技 01 后端工程师" }).getByRole("button", { name: "北辰科技 01", exact: true });
      await opener.scrollIntoViewIfNeeded();
      if (mobile) { await page.mouse.wheel(0, 1000); await opener.tap(); } else { await opener.focus(); await opener.press("Enter"); }
      await expect(page).toHaveURL(new RegExp(targetId));
      const detail = page.getByRole("complementary", { name: "投递详情：北辰科技 01" });
      const paper = detail.getByRole("button", { name: "查看投递稿", exact: true });
      await expect(paper).toBeInViewport({ ratio: 1 });
      if (mobile) await paper.tap(); else { await paper.focus(); await paper.press("Enter"); }
      const dialog = page.getByRole("dialog", { name: "投递稿", exact: true });
      await expect(dialog).toContainText("北辰投递稿 01");
      await expect(dialog.getByRole("region", { name: "投递稿纸面" })).toContainText("历史投递正文编号 01");
      if (mobile) await dialog.getByRole("button", { name: "返回投递详情" }).tap(); else await dialog.getByRole("button", { name: "返回投递详情" }).click();
      await expect(paper).toBeFocused();
      await expect(detail).toBeVisible();
      await detail.getByRole("button", { name: "关闭详情" }).click();
      await expect(opener).toBeFocused();
      await expect(search).toHaveValue("北辰科技");
      await expect(page.getByRole("tab", { name: mobile ? "表格" : "看板" })).toHaveAttribute("aria-selected", "true");
      await search.fill("北辰科技 02");
      await expect(page.getByText("共 1 条", { exact: true }).first()).toBeVisible();
      const second = mobile ? page.getByRole("button", { name: "北辰科技 02 · 后端工程师" }) : page.getByRole("listitem", { name: "投递卡片：北辰科技 02 后端工程师" }).getByRole("button", { name: "北辰科技 02", exact: true });
      const readConfig = () => page.evaluate(async () => {
        const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("jdlens-business-v2"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
        try { return await new Promise<{ revision: number; filters: Record<string, unknown> } | undefined>((resolve, reject) => { const request = db.transaction("viewConfigs").objectStore("viewConfigs").getAll(); request.onsuccess = () => resolve(request.result.find(row => row.scope === "applications" && row.name === "shared-query")); request.onerror = () => reject(request.error); }); } finally { db.close(); }
      });
      if (!mobile) await expect.poll(async () => !!(await readConfig())).toBe(true);
      if (mobile) await second.tap(); else { await second.focus(); await second.press("Enter"); }
      const secondDetail = page.getByRole("complementary", { name: "投递详情：北辰科技 02" });
      await secondDetail.getByRole("link", { name: "查看定向稿" }).click();
      await expect(page).toHaveURL(new RegExp(variantId));
      await expect(page.getByRole("heading", { name: "北辰定向稿 02 · 预览" })).toBeVisible();
      await expect(page.getByText("定向投递正文编号 02").first()).toBeVisible();
      await expect(page.getByRole("link", { name: "编辑此稿" })).toBeVisible();
      let concurrentRevision = 0;
      if (!mobile) {
        const other = await context.newPage();
        await other.goto("/app");
        concurrentRevision = await other.evaluate(async () => {
          const db = await new Promise<IDBDatabase>((resolve, reject) => { const request = indexedDB.open("jdlens-business-v2"); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
          try { return await new Promise<number>((resolve, reject) => { const tx = db.transaction("viewConfigs", "readwrite"); const store = tx.objectStore("viewConfigs"); const request = store.getAll(); let next = 0; request.onsuccess = () => { const row = request.result.find(item => item.scope === "applications" && item.name === "shared-query"); next = row.revision + 1; store.put({ ...row, revision: next, meta: { ...row.meta, revision: next }, filters: { ...row.filters, "cf.concurrent": JSON.stringify({ label: "并发新增字段", type: "text", options: [] }) } }); }; tx.oncomplete = () => resolve(next); tx.onerror = () => reject(tx.error); }); } finally { db.close(); }
        });
        await other.close();
      }
      await page.getByRole("link", { name: "返回投递详情" }).click();
      await expect(secondDetail).toBeVisible();
      await expect(page.getByRole("heading", { name: "北辰科技 02 · 后端工程师" })).toBeFocused();
      await expect(search).toHaveValue("北辰科技 02");
      await expect(page.getByRole("button", { name: "清除筛选：状态：已投递" })).toBeVisible();
      if (!mobile) {
        await expect.poll(async () => (await readConfig())?.revision ?? 0).toBeGreaterThan(concurrentRevision);
        expect((await readConfig())?.filters["cf.concurrent"]).toContain("并发新增字段");
      }
      await expect(page.getByRole("tab", { name: mobile ? "表格" : "看板" })).toHaveAttribute("aria-selected", "true");
      await secondDetail.getByRole("button", { name: "关闭详情" }).click();
      await expect(second).toBeFocused();
      await page.goto(`/app/resumes/${variantId}/preview?fromApplication=bad&fromView=board`);
      await expect(page.getByRole("link", { name: "返回编辑" })).toBeVisible();
      await expect(page.getByRole("link", { name: "返回投递详情" })).toHaveCount(0);
    } finally { await context.close(); }
  });
}
