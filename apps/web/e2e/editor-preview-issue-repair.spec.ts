import { expect, test } from "@playwright/test";
import { writeFile } from "node:fs/promises";
import type { Resume } from "@jdlens/contract-client/generated/current";
import { mixedMaster } from "./resume-assembly-fixtures";
import { artifact, exportPdf, holdResumeWrites, pdfText, rows, seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block" });

for (const sample of [
  { paper: "A4", template: "inkline-ats", width: 1440, height: 900, touch: false },
  { paper: "Letter", template: "stack-ledger", width: 390, height: 844, touch: true },
] as const) {
  test.describe(`${sample.paper} standalone proof`, () => {
    test.use({ viewport: { width: sample.width, height: sample.height }, hasTouch: sample.touch, isMobile: sample.touch });

    test("points to the failing page, edits the exact entry and downloads the repaired paper", async ({ page }, info) => {
      const master = mixedMaster(true);
      master.presentation.paper = sample.paper === "A4" ? "Letter" : "A4";
      master.presentation.templateId = sample.template === "inkline-ats" ? "stack-ledger" : "inkline-ats";
      master.presentation.appearance = { density: "auto", fontSize: 14, lineHeight: 1.7, margin: 16 };
      const custom = master.content.customSections![0]!;
      const first = master.content.work[0]!;
      const blocked = sample.touch ? custom.items[0]! : master.content.work.at(-1)!;
      blocked.title = first.title;
      const section = sample.touch ? custom.sectionId : "work";
      if (sample.touch) {
        blocked.itemId = first.itemId; // Same ID and title, but a different section.
        master.presentation.hiddenSections = ["certifications"];
        master.presentation.sectionOrder = master.presentation.sectionOrder.filter(key => key !== `custom:${custom.sectionId}`);
        master.presentation.sectionOrder.push(`custom:${custom.sectionId}`);
      }
      blocked.bullets = [Array.from({ length: 180 }, (_, index) => `第 ${index + 1} 项职责的详细说明与量化结果记录`).join("，")];
      const base = `/app/resumes/${master.meta.id}`;
      const repair = `Proof Fixed ${sample.paper} 已校样，整理十二项交付记录。`;
      await seedMaster(page, master);
      await page.goto(`${base}/preview`);
      const templateSetting = page.getByRole("combobox", { name: "模板预览", exact: true });
      const paperSetting = page.getByRole("combobox", { name: "纸张", exact: true });
      const densitySetting = page.getByRole("combobox", { name: "密度", exact: true });
      const settings = page.getByRole("button", { name: "纸面设置", exact: true });
      if (sample.touch) await settings.tap();
      await templateSetting.selectOption(sample.template);
      await paperSetting.selectOption(sample.paper);
      await densitySetting.selectOption("standard");
      const openChecks = page.getByRole("button", { name: "版式检查", exact: true });
      const download = page.getByRole("button", { name: "导出 PDF", exact: true });
      if (sample.touch) await openChecks.tap();
      else await openChecks.click();
      const checks = page.getByRole("complementary", { name: "布局检查" });
      const issue = checks.getByRole("listitem").filter({ hasText: "单条内容超过一整页" }).first();
      await expect(issue).toBeVisible();
      await expect(download).toBeDisabled();
      await checks.getByRole("button", { name: "PDF 文字", exact: true }).click();
      await expect(checks.getByRole("button", { name: "读取 PDF 文字", exact: true })).toBeDisabled();
      await checks.getByRole("button", { name: "版式问题", exact: true }).click();
      const problemPage = Number((await issue.getByText(/第 \d+ 页/).textContent())?.match(/\d+/)?.[0]);
      expect(problemPage).toBeGreaterThan(1);
      const locate = issue.getByRole("button", { name: "定位到纸面" });
      if (sample.touch) {
        await locate.tap();
        await expect(checks).toHaveCount(0);
        await expect(page.getByRole("region", { name: "预览滚动区" })).toBeFocused();
      } else await locate.click();
      const highlighted = page.locator(`.pp-sheets [data-page="${problemPage}"] [data-paper-section="${section}"] [data-paper-entry="${blocked.itemId}"][data-paper-proof]`);
      await expect(highlighted).toBeInViewport({ ratio: .02 });
      await expect(page.locator(".pp-sheets [data-paper-proof]")).toHaveCount(1);
      if (!sample.touch) {
        const stage = page.getByRole("region", { name: "预览滚动区" });
        const bounds = await locate.boundingBox();
        expect(bounds).not.toBeNull();
        const moving = stage.evaluate(pane => new Promise<number>((resolve, reject) => {
          const before = pane.scrollTop;
          const timeout = window.setTimeout(() => {
            pane.removeEventListener("scroll", onScroll);
            reject(new Error("Home did not start scrolling through the preview"));
          }, 2000);
          function onScroll() {
            const top = pane.scrollTop;
            if (top <= 0 || top >= before - 140) return;
            window.clearTimeout(timeout);
            pane.removeEventListener("scroll", onScroll);
            resolve(top);
          }
          pane.addEventListener("scroll", onScroll);
        }));
        const atClick = stage.evaluate(pane => new Promise<number>(resolve => {
          document.addEventListener("click", () => resolve(pane.scrollTop), { once: true, capture: true });
        }));
        await stage.press("Home");
        const movingTop = await moving;
        const point = bounds!;
        await page.mouse.click(point.x + point.width / 2, point.y + point.height / 2);
        const clickedTop = await atClick;
        expect(clickedTop).toBeGreaterThan(0);
        expect(clickedTop).toBeLessThanOrEqual(movingTop);
        // Sample long enough to catch a late offset from the original keypress.
        const observed = await stage.evaluate(pane => new Promise<{ min: number; max: number; last: number }>(resolve => {
          const start = performance.now();
          let min = pane.scrollTop;
          let max = min;
          function sample(now: number) {
            const top = pane.scrollTop;
            min = Math.min(min, top);
            max = Math.max(max, top);
            if (now - start >= 250) resolve({ min, max, last: top });
            else requestAnimationFrame(sample);
          }
          requestAnimationFrame(sample);
        }));
        try {
          await expect(highlighted).toBeInViewport({ ratio: .02 });
          await expect(page.getByTestId("page-indicator")).toHaveText(new RegExp(`第 ${problemPage} /`));
          expect(observed.max - observed.min).toBeLessThanOrEqual(1);
        } finally {
          const path = info.outputPath("proof-during-keyboard-scroll.json");
          await writeFile(path, JSON.stringify({
            movingTop,
            clickedTop,
            observed,
            page: await page.getByTestId("page-indicator").textContent(),
          }, null, 2));
          await info.attach("proof-during-keyboard-scroll", { contentType: "application/json", path });
        }
      }
      await artifact(page, info, "proof-anchored");

      const repairLink = (sample.touch ? page : issue).getByRole("link", { name: "到编辑器处理", exact: true });
      if (sample.touch) await repairLink.tap();
      else await repairLink.click();
      const editorReturn = new RegExp(`${base}/edit$`);
      await expect(page).toHaveURL(editorReturn);
      const field = page.locator(`[data-editor-section="${section}"] [data-editor-entry="${blocked.itemId}"] textarea`).first();
      await expect(field).toBeFocused();
      expect((await rows<Resume>(page, "resumes"))[0]!.meta.revision).toBe(master.meta.revision);
      await artifact(page, info, "repair-field-focused");
      const returnToPaper = page.getByRole("link", { name: "返回校样", exact: true });
      await expect(returnToPaper).toBeInViewport();
      const release = await holdResumeWrites(page);
      try {
        await field.fill(sample.touch ? `${blocked.title}\n${repair}` : repair);
        if (sample.touch) await returnToPaper.tap();
        else await returnToPaper.press("Enter");
        await expect(page.getByRole("status", { name: "本地保存状态" })).toHaveText("保存后打开预览…");
        await expect(page).toHaveURL(editorReturn);
        expect((await rows<Resume>(page, "resumes"))[0]!.meta.revision).toBe(master.meta.revision);
        await artifact(page, info, "return-awaits-save");
      } finally {
        await release();
      }

      await expect(page).toHaveURL(new RegExp(`${base}/preview$`));
      const repairedEntry = page.locator(`.pp-sheets [data-paper-section="${section}"] [data-paper-entry="${blocked.itemId}"][data-paper-current]`);
      await expect(repairedEntry).toContainText(repair);
      await expect(repairedEntry).toBeInViewport({ ratio: .1 });
      const revisedPage = await repairedEntry.evaluate(node => Number(node.closest<HTMLElement>("[data-page]")?.dataset.page));
      expect(revisedPage).toBeGreaterThan(1);
      await expect(page.getByTestId("page-indicator")).toHaveText(new RegExp(`第 ${revisedPage} /`));
      await expect(page.getByRole("region", { name: "预览滚动区" })).toBeFocused();
      if (sample.touch) {
        await expect(checks).toHaveCount(0);
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(sample.width);
      } else {
        await expect(checks).toBeVisible();
        await expect(checks.getByText("单条内容超过一整页", { exact: false })).toHaveCount(0);
      }
      const stored = (await rows<Resume>(page, "resumes"))[0]!;
      const changed = sample.touch ? stored.content.customSections![0]!.items[0] : stored.content.work.at(-1);
      expect(changed).toMatchObject({ itemId: blocked.itemId, title: blocked.title, bullets: [repair] });
      expect(stored.content.work[0]).toEqual(first);
      expect(stored.presentation).toEqual(master.presentation);
      if (sample.touch) await settings.tap();
      const returnedSettings = await page.getByRole("group", { name: "纸面设置", exact: true }).getByRole("combobox")
        .evaluateAll(controls => controls.map(control => (control as HTMLSelectElement).value));
      if (sample.touch) await settings.tap();
      const proofPath = info.outputPath("returned-settings.json");
      await writeFile(proofPath, JSON.stringify({
        expected: [sample.template, sample.paper, "standard"],
        actual: returnedSettings,
        viewport: [sample.width, sample.height],
        returnActions: 1,
        workbenchViewSwitches: 0,
        originalProblemPage: problemPage,
        correctedEntryPage: revisedPage,
      }, null, 2));
      await info.attach("returned-settings", { contentType: "application/json", path: proofPath });
      expect(returnedSettings).toEqual([sample.template, sample.paper, "standard"]);
      await artifact(page, info, "rechecked-repair");
      await expect(download).toBeEnabled();
      const bytes = await exportPdf(page, info, `repaired-${sample.paper}`);
      const text = pdfText(bytes).replace(/\n/g, "");
      expect(text).toContain(repair);
      expect(text).not.toContain("第 180 项职责的详细说明");
      expect(text).toContain("事实 1-1");
      expect(bytes.toString("latin1")).toContain(sample.paper === "A4" ? "/MediaBox [0 0 595.28 841.89]" : "/MediaBox [0 0 612 792]");
    });
  });
}

test("rechecks URL positions after another tab edits and rejects an older repair link", async ({ page, context }) => {
  const master = mixedMaster();
  const target = "https://portfolio.example.invalid/" + "case-study-".repeat(11) + "original";
  master.content.basics.links = [
    { label: "短链接", url: "https://short.example.invalid/" },
    { label: "待修改作品", url: target },
    { label: "另一份作品", url: "https://examples.example.invalid/" + "another-project-".repeat(9) },
  ];
  const base = `/app/resumes/${master.meta.id}`;
  await seedMaster(page, master);
  await page.goto(`${base}/preview`);
  const warning = page.getByRole("complementary", { name: "布局检查" }).getByRole("listitem").filter({ hasText: "链接「待修改作品」过长" });
  const fix = warning.getByRole("link", { name: "到编辑器处理", exact: true });
  await page.getByRole("button", { name: "版式检查", exact: true }).click();
  await expect(fix).toHaveAttribute("href", /#proof=link&index=1&/);
  const oldHref = (await fix.getAttribute("href"))!;
  expect(oldHref).not.toContain(target);
  await fix.click();
  await expect(page.locator('[data-editor-path="/content/basics/links/1/url"]')).toBeFocused();
  await page.getByRole("link", { name: "返回校样", exact: true }).click();
  await expect(warning).toBeVisible();
  const other = await context.newPage();
  try {
    await other.goto(`${base}/edit`);
    await other.getByRole("button", { name: "删除链接 1", exact: true }).click();
    await expect.poll(async () => (await rows<Resume>(other, "resumes"))[0]?.meta.revision).toBe(master.meta.revision + 1);
    const notice = page.getByRole("group", { name: "预览更新", exact: true });
    await expect(notice.getByRole("alert")).toContainText("本地稿件已更新");
    await expect(fix).toHaveCount(0);
    await notice.getByRole("button", { name: "载入最新稿", exact: true }).click();
    await expect(fix).toHaveAttribute("href", /#proof=link&index=0&/);
    await fix.click();
    const targetInput = page.locator('[data-editor-path="/content/basics/links/0/url"]');
    await expect(targetInput).toBeFocused();
    await expect(targetInput).toHaveValue(target);

    await other.goto("/app/resumes");
    await other.goto(oldHref);
    await expect(other.getByRole("status").filter({ hasText: "这处内容已变动" })).toBeVisible();
    await expect(other.locator('[data-editor-path="/content/basics/links/1/url"]')).not.toBeFocused();
    await other.getByRole("button", { name: "打开当前校样" }).click();
    const currentWarning = other.getByRole("complementary", { name: "导出校样" }).getByRole("listitem").filter({ hasText: "链接「待修改作品」过长" });
    await currentWarning.getByRole("button", { name: "去修正" }).click();
    await expect(other.locator('[data-editor-path="/content/basics/links/0/url"]')).toBeFocused();
    await expect(other.locator('[data-editor-path="/content/basics/links/0/url"]')).toHaveValue(target);
    expect((await rows<Resume>(page, "resumes"))[0]!.meta.revision).toBe(master.meta.revision + 1);
  } finally {
    await other.close();
  }
});

test("preview sends contact and contrast warnings to their respective editor controls", async ({ page }) => {
  const master = mixedMaster();
  master.content.basics.email = null;
  master.content.basics.phone = null;
  master.presentation.appearance = { accentColor: "#fffae0" };
  const base = `/app/resumes/${master.meta.id}`;
  await seedMaster(page, master);
  await page.goto(`${base}/preview`);
  const checks = page.getByRole("complementary", { name: "布局检查" });
  const openChecks = page.getByRole("button", { name: "版式检查", exact: true });
  await openChecks.click();
  await checks.getByRole("listitem").filter({ hasText: "缺少邮箱和电话" })
    .getByRole("link", { name: "到编辑器处理", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "邮箱", exact: true })).toBeFocused();
  await page.reload();
  await page.getByRole("link", { name: "返回校样", exact: true }).click();
  await expect(checks).toBeVisible();
  await page.reload();
  await checks.getByRole("listitem").filter({ hasText: "主题色与纸面对比度" })
    .getByRole("link", { name: "到编辑器处理", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "主题色", exact: true })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${base}/edit$`));
});
