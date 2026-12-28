import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { Resume } from "@jdlens/contract-client/generated";

test("print keeps completed portfolio pages across pending font/density timers and screen remeasures the latest paper", async ({ page }) => {
  const resume = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", "utf8")) as Resume;
  resume.name = "打印生命周期合成简历";
  resume.presentation = { ...resume.presentation, templateId: "portfolio-folio", paper: "A4", sectionOrder: ["work", "projects"] };
  resume.content.projects = Array.from({ length: 16 }, (_, i) => ({
    ...resume.content.work[0]!, itemId: crypto.randomUUID(), title: `设计项目 ${i + 1}`, subtitle: "独立负责",
    bullets: [
      `完成第 ${i + 1} 个产品的用户访谈与问题归纳，记录目标用户、业务约束和设计取舍。`,
      `交付第 ${i + 1} 个产品的信息架构、交互原型和可复用组件规范。`,
      "与研发及测试协作验证响应式页面，整理上线问题和下一轮改进清单。",
    ], keywords: [`tag-${i + 1}`], details: {},
  }));
  await page.goto("/app");
  await expect.poll(() => page.evaluate(() => new Promise<boolean>((resolve, reject) => {
    const request = indexedDB.open("jdlens-business-v2");
    request.onsuccess = () => { const db = request.result; const ready = db.objectStoreNames.contains("resumes"); db.close(); resolve(ready); };
    request.onerror = () => reject(request.error);
  }))).toBe(true);
  await page.evaluate(entity => new Promise<void>((resolve, reject) => {
    const request = indexedDB.open("jdlens-business-v2");
    request.onsuccess = () => {
      const db = request.result, tx = db.transaction("resumes", "readwrite");
      tx.objectStore("resumes").put({ ...entity, ...entity.meta });
      tx.oncomplete = () => { db.close(); resolve(); }; tx.onerror = () => { db.close(); reject(tx.error); };
    };
    request.onerror = () => reject(request.error);
  }), resume);

  // Hold the production 60ms/400ms tasks until print CSS really hides the
  // measurement tree. Advance the browser clock; never race a screenshot.
  const time = new Date("2030-01-01T00:00:00Z");
  await page.clock.install({ time });
  await page.clock.pauseAt(new Date(time.getTime() + 1000));
  await page.goto(`/app/resumes/${resume.meta.id}/preview`);
  await page.evaluate(async () => { await document.fonts.ready; });
  await expect(page.locator(".pp-sheets .resume-page").first()).toBeVisible();
  const before = await page.locator(".pp-sheets").evaluate(el => ({ pages: el.children.length, html: el.innerHTML }));
  expect(before.pages).toBeGreaterThanOrEqual(2);

  await page.emulateMedia({ media: "print" });
  expect(await page.locator(".pp-measure").evaluate(el => getComputedStyle(el).display)).toBe("none");
  await page.clock.runFor(1000);
  await expect(page.locator(".pp-sheets .resume-page")).toHaveCount(before.pages);
  expect(await page.locator(".pp-sheets").innerHTML()).toBe(before.html);

  const paper = page.getByRole("combobox", { name: "纸张", includeHidden: true });
  await paper.selectOption("Letter", { force: true });
  await paper.selectOption("A4", { force: true });
  await paper.selectOption("Letter", { force: true });
  await page.clock.runFor(1000);
  expect(await page.locator(".pp-sheets").innerHTML()).toBe(before.html);

  // Chromium can deliver the media change after the emulation command
  // returns. Wait for the new paper before advancing the density timers,
  // otherwise the test may capture the previous print (A4) page count.
  await page.emulateMedia({ media: "screen" });
  await expect(page.locator(".pp-sheets .resume-page").first()).toHaveAttribute("data-paper", "Letter");
  await page.clock.runFor(1000);
  const count = await page.locator(".pp-sheets .resume-page").count();
  expect(count).toBeGreaterThanOrEqual(2);
  await expect(page.locator('.pp-sheets .resume-page:not([data-paper="Letter"])')).toHaveCount(0);
  for (let i = 1; i <= 16; i++) await expect(page.locator(".pp-sheets")).toContainText(`设计项目 ${i}`);
  await expect(page.getByTestId("page-indicator")).toHaveText(`第 1 / ${count} 页`);
  expect(await page.locator(".pp-sheets .resume-page").evaluateAll(sheets => sheets.every(sheet => {
    const article = sheet.querySelector("article") ?? sheet, top = article.getBoundingClientRect().top;
    const bottom = top + article.clientHeight;
    return [...article.querySelectorAll("*")].every(el => el.getBoundingClientRect().bottom <= bottom + 1)
      && sheet.scrollWidth <= sheet.clientWidth + 1;
  }))).toBe(true);
});
