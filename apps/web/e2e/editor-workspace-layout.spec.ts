import { openEditorMenuAction, openEditorDesign } from "./editor-chrome";
import { expect, test, type Page } from "@playwright/test";
import { mixedMaster } from "./resume-assembly-fixtures";
import { seedMaster } from "./resume-assembly-helper";
import { rows, exportPdf, pdfText } from "./resume-assembly-helper";
import type { Resume } from "@jdlens/contract-client/generated";
import AxeBuilder from "@axe-core/playwright";
import { writeFile } from "node:fs/promises";

const ID = "ea111111-1111-4111-8111-111111111111";
test.use({ serviceWorkers: "block" });
const runtimeErrors = new WeakMap<Page, string[]>();
test.beforeEach(({ page }) => {
  const errors: string[] = []; runtimeErrors.set(page, errors);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
});
test.afterEach(({ page }) => { expect(runtimeErrors.get(page) ?? []).toEqual([]); });

async function seed(page: Page, count = 12, prepare?: (master: Resume) => void) {
  const master = mixedMaster(count > 2);
  master.meta.id = ID;
  master.name = "工作台虚构母版";
  master.presentation.templateId = "inkline-ats";
  if (count <= 2) master.content.work = master.content.work.slice(0, count);
  prepare?.(master);
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${ID}/edit`);
  await expect(page.getByRole("group", { name: "简历内容编辑" })).toBeVisible();
  await expect(page.locator(".pp-sheets .resume-page").first()).toBeAttached();
  await page.waitForTimeout(800);
  return master;
}

async function coordinates(page: Page) {
  return page.evaluate(() => {
    const preview = document.querySelector<HTMLElement>('[aria-label="实时预览滚动区"]')!;
    const editor = document.querySelector<HTMLElement>(".rs2-editor-column")!;
    return { preview: preview.scrollTop, left: preview.scrollLeft, editor: editor.scrollTop, window: window.scrollY, windowX: window.scrollX, clientHeight: preview.clientHeight, scrollHeight: preview.scrollHeight, devicePixelRatio, zoom: getComputedStyle(document.querySelector(".resume-zoom")!).transform,
      ancestors: Array.from((function* () { let el: HTMLElement | null = preview; while (el) { yield el; el = el.parentElement; } })()).map(el => ({ tag: el.tagName, class: el.className, height: el.clientHeight, scroll: el.scrollHeight, overflow: getComputedStyle(el).overflowY })) };
  });
}

test("real wheel stays in preview and both paper edges stay reachable", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await seed(page);
  const preview = page.getByRole("region", { name: "实时预览滚动区" });
  const before = await coordinates(page);
  await preview.hover();
  await page.mouse.wheel(0, 550);
  await page.waitForTimeout(250);
  const after = await coordinates(page);
  await writeFile(info.outputPath("wheel-coordinates.json"), JSON.stringify({ before, after }, null, 2));
  await info.attach("wheel-observation", { body: JSON.stringify({ before, after }, null, 2), contentType: "application/json" });
  expect(after.preview).toBeGreaterThan(before.preview);
  expect(after.editor).toBe(before.editor);
  expect(after.window).toBe(before.window);
  await preview.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await page.mouse.wheel(0, 700);
  await page.waitForTimeout(150);
  expect((await coordinates(page)).window).toBe(before.window);
  const pageCount = await page.locator(".pp-sheets .resume-page").count();
  await openEditorMenuAction(page, "纸面视图设置", "实际大小");
  const geometry = await preview.evaluate(el => {
    el.scrollLeft = 0;
    const paper = el.querySelector(".resume-page")!.getBoundingClientRect();
    const viewport = el.getBoundingClientRect();
    return { paperLeft: paper.left, viewportLeft: viewport.left };
  });
  expect(geometry.paperLeft).toBeGreaterThanOrEqual(geometry.viewportLeft);
  for (let step = 0; step < 5; step++) await page.getByRole("button", { name: "放大预览", exact: true }).click();
  await expect(page.getByLabel("观察缩放")).toHaveText("150%");
  const edges = await preview.evaluate(el => {
    el.scrollLeft = 0; const left = el.querySelector(".resume-page")!.getBoundingClientRect().left;
    el.scrollLeft = el.scrollWidth; const right = el.querySelector(".resume-page")!.getBoundingClientRect().right;
    const box = el.getBoundingClientRect(); return { left, right, viewportLeft: box.left, viewportRight: box.right };
  });
  expect(edges.left).toBeGreaterThanOrEqual(edges.viewportLeft); expect(edges.right).toBeLessThanOrEqual(edges.viewportRight);
  await expect(page.locator(".pp-sheets .resume-page")).toHaveCount(pageCount);
});

test("zoom keeps the reading point in the editor and standalone preview", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await seed(page, 12, draft => {
    draft.presentation.appearance = { density: "relaxed" };
    draft.content.work.forEach(item => { item.bullets.push(...item.bullets.slice(0, 3)); });
  });

  for (const surface of [
    { region: "实时预览滚动区", enlarge: "放大预览", fit: "适应区域" },
    { region: "预览滚动区", enlarge: "150%", fit: "适宽", href: `/app/resumes/${ID}/preview` },
  ]) {
    if (surface.href) {
      await page.goto(surface.href);
      await expect(page.getByRole("button", { name: "导出 PDF", exact: true })).toBeEnabled();
    } else {
      await expect(page.getByRole("status", { name: "纸面状态", exact: true })).toHaveText("纸面已更新");
    }
    const stage = page.getByRole("region", { name: surface.region, exact: true });
    const selector = '.pp-sheets .resume-page[data-page="3"]';
    await expect(stage.locator(selector)).toBeAttached();
    const point = () => stage.evaluate((pane, selector) => {
      const viewport = pane.getBoundingClientRect();
      const paper = pane.querySelector(selector)?.getBoundingClientRect();
      if (!paper) return null;
      return {
        width: paper.width,
        height: paper.height,
        x: (viewport.left + pane.clientLeft + pane.clientWidth / 2 - paper.left) / paper.width,
        y: (viewport.top + pane.clientTop + pane.clientHeight / 2 - paper.top) / paper.height,
      };
    }, selector);
    const expectPageThree = async () => {
      if (surface.href) await expect(page.getByTestId("page-indicator")).toContainText("第 3 /");
      else await expect(page.getByRole("spinbutton", { name: "跳转页码", exact: true })).toHaveValue("3");
    };
    const enlarge = page.getByRole("button", { name: surface.enlarge, exact: true });
    const fit = page.getByRole("button", { name: surface.fit, exact: true });
    for (const readingPoint of [.54, .88]) {
      await expect.poll(() => stage.evaluate((pane, { selector, readingPoint }) => {
        const paper = pane.querySelector(selector)?.getBoundingClientRect();
        if (!paper) return false;
        const center = pane.getBoundingClientRect().top + pane.clientTop + pane.clientHeight / 2;
        pane.scrollTo({ top: pane.scrollTop + paper.top + paper.height * readingPoint - center, behavior: "instant" });
        return true;
      }, { selector, readingPoint })).toBe(true);
      await expect.poll(async () => (await point())?.y).toBeCloseTo(readingPoint, 2);
      await expectPageThree();
      const before = (await point())!;
      await enlarge.press("Enter");
      await expect(enlarge).toBeFocused();
      await expect.poll(async () => (await point())?.width ?? 0).toBeGreaterThan(before.width + 20);
      const larger = (await point())!;
      expect(Math.abs(larger.y - before.y) * larger.height).toBeLessThan(2);
      expect(Math.abs(larger.x - before.x) * larger.width).toBeLessThan(2);
      await expectPageThree();

      await fit.press("Enter");
      await expect.poll(async () => Math.abs(((await point())?.width ?? 0) - before.width)).toBeLessThan(1);
      const fitted = (await point())!;
      expect(Math.abs(fitted.y - before.y) * fitted.height).toBeLessThan(2);
      await expectPageThree();
    }
  }
});

test("splitter supports real pointer, keyboard, reset, cancellation and UI-only persistence", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await seed(page, 2);
  const splitter = page.getByRole("separator", { name: "编辑与预览分栏" });
  await expect(splitter).toBeVisible();
  const initial = Number(await splitter.getAttribute("aria-valuenow"));
  const before = (await rows<Resume>(page, "resumes"))[0]!;
  const box = (await splitter.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 80);
  await page.mouse.down();
  await page.mouse.move(box.x + 90, box.y + 80, { steps: 8 });
  await page.mouse.up();
  expect(Number(await splitter.getAttribute("aria-valuenow"))).toBeGreaterThan(initial);
  await page.screenshot({ path: info.outputPath("editing-wide.png") });
  await splitter.press("ArrowLeft");
  await splitter.press("Home");
  await page.screenshot({ path: info.outputPath("preview-wide.png") });
  await openEditorMenuAction(page, "简历操作", "重置布局");
  await expect(splitter).toHaveAttribute("aria-valuenow", String(initial));
  const resetBox = (await splitter.boundingBox())!;
  await page.mouse.move(resetBox.x + 5, resetBox.y + 80); await page.mouse.down();
  await page.mouse.move(resetBox.x - 70, resetBox.y + 80, { steps: 5 });
  await page.keyboard.press("Escape"); await page.mouse.up();
  await expect(splitter).toHaveAttribute("aria-valuenow", String(initial));
  await expect(page.locator(".rs2-workspace")).not.toHaveAttribute("data-resizing");
  await splitter.press("ArrowRight");
  const persisted = await splitter.getAttribute("aria-valuenow");
  await page.reload();
  await expect(splitter).toHaveAttribute("aria-valuenow", persisted!);
  await expect(page.getByRole("button", { name: /^撤销/ })).toBeDisabled();
  expect((await rows<Resume>(page, "resumes"))[0]).toEqual(before);
});

test("text selection and explicit hand or blank canvas dragging own only the preview viewport", async ({ page, context }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await seed(page);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const preview = page.getByRole("region", { name: "实时预览滚动区" });
  const text = page.locator(".pp-sheets h1").first();
  const expected = await text.innerText();
  const rect = await text.evaluate(el => { const range = document.createRange(); range.selectNodeContents(el); const box = range.getBoundingClientRect(); return { x: box.x, y: box.y, width: box.width, height: box.height }; });
  await page.mouse.move(rect.x, rect.y + rect.height / 2); await page.mouse.down();
  await page.mouse.move(rect.x + rect.width, rect.y + rect.height / 2, { steps: 12 }); await page.mouse.up();
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(expected);
  await expect(page.locator("[data-editor-current], [data-paper-current]")).toHaveCount(0);
  await page.keyboard.press("Control+C");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
  const before = await coordinates(page);
  await openEditorMenuAction(page, "纸面视图设置", "手形平移");
  const box = (await preview.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * .7); await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height * .7 - 180, { steps: 10 }); await page.mouse.up();
  const after = await coordinates(page);
  expect(after.preview).toBeGreaterThan(before.preview); expect(after.editor).toBe(before.editor); expect(after.window).toBe(before.window);
  await page.keyboard.press("Escape"); await expect(preview).toHaveAttribute("data-hand", "false");
  await page.mouse.move(box.x + 7, box.y + box.height * .7); await page.mouse.down();
  await page.mouse.move(box.x + 7, box.y + box.height * .7 - 100, { steps: 8 }); await page.mouse.up();
  expect((await coordinates(page)).preview).toBeGreaterThan(after.preview);
  const beforeLeft = await coordinates(page); await page.locator(".rs2-editor-column").hover(); await page.mouse.wheel(0, 400); await page.waitForTimeout(200);
  const afterLeft = await coordinates(page); expect(afterLeft.editor).toBeGreaterThan(beforeLeft.editor); expect(afterLeft.preview).toBe(beforeLeft.preview); expect(afterLeft.window).toBe(beforeLeft.window);
  await writeFile(info.outputPath("pan-coordinates.json"), JSON.stringify({ before, after, beforeLeft, afterLeft }, null, 2));
  await info.attach("pan-coordinates", { body: JSON.stringify({ before, after, beforeLeft, afterLeft }), contentType: "application/json" });
});

test("paper and form locate same-named entries by identity across pages and redraws", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = await seed(page, 12, (draft) => {
    draft.content.work[0]!.title = "同名工程公司";
    draft.content.work.at(-1)!.title = "同名工程公司";
  });
  const first = master.content.work[0]!;
  const last = master.content.work.at(-1)!;
  const work = page.locator('[data-editor-section="work"]');
  const firstInput = work.locator(`[data-editor-entry="${first.itemId}"]`).getByRole("textbox", { name: "公司 / 组织", exact: true });
  const lastInput = work.locator(`[data-editor-entry="${last.itemId}"]`).getByRole("textbox", { name: "公司 / 组织", exact: true });
  const paper = page.locator(".rs2-preview-stage .pp-sheets");
  const firstEntry = paper.locator(`[data-paper-entry="${first.itemId}"]`);
  const lastEntry = paper.locator(`[data-paper-entry="${last.itemId}"]`);

  const appNav = page.getByRole("navigation", { name: "工作台主导航" });
  await expect(appNav).toBeHidden();
  const firstPage = paper.locator(".resume-page").first();
  await expect.poll(async () => (await firstPage.boundingBox())?.width ?? 0).toBeGreaterThan(600);
  const openPaperWidth = (await firstPage.boundingBox())!.width;
  await page.screenshot({ path: info.outputPath("desktop-editor.png") });
  await openEditorMenuAction(page, "简历操作", "工作台导航");
  await expect(appNav).toBeVisible();
  await expect.poll(async () => (await firstPage.boundingBox())?.width ?? 0).toBeLessThan(openPaperWidth - 100);
  await writeFile(info.outputPath("desktop-paper-width.json"), JSON.stringify({
    viewport: 1440,
    paperWithNavigationClosed: openPaperWidth,
    paperWithNavigationOpen: (await firstPage.boundingBox())!.width,
  }, null, 2));
  await openEditorMenuAction(page, "简历操作", "工作台导航");
  await expect(appNav).toBeHidden();

  await paper.locator("h1").click();
  await expect(page.locator('[data-editor-path="/content/basics/fullName"]')).toBeFocused();
  await expect(paper.locator('[data-paper-section="basics"]')).toHaveAttribute("data-paper-current", "");
  await work.getByRole("button", { name: "折叠工作经历第 12 条", exact: true }).click();
  await work.getByRole("button", { name: "折叠「工作经历」编辑卡片", exact: true }).click();
  expect(await lastEntry.evaluate(entry => entry.closest<HTMLElement>(".resume-page")!.dataset.page)).not.toBe("1");
  await lastEntry.getByRole("heading", { name: /同名工程公司/ }).scrollIntoViewIfNeeded();
  const beforeEntry = await coordinates(page);
  await lastEntry.getByRole("heading", { name: /同名工程公司/ }).click();
  await expect(lastInput).toBeFocused();
  await expect(page.locator(".rs2-entry-focus")).toContainText("工作经历 / 第 12 条");
  await expect(firstInput).toBeHidden();
  await expect(lastEntry).toHaveAttribute("data-paper-current", "");
  await page.getByRole("button", { name: "展开结构与校样台" }).click();
  await expect(page.getByTestId("outline-section-work").getByRole("button", { name: /^工作经历/ })).toHaveAttribute("aria-current", "location");
  await expect(firstEntry).not.toHaveAttribute("data-paper-current", "");
  await page.screenshot({ path: info.outputPath("paper-to-form.png") });

  await lastInput.fill("第十二条已校订");
  await lastInput.press("Tab");
  await expect(lastEntry).toContainText("第十二条已校订");
  await expect(lastEntry).toHaveAttribute("data-paper-current", "");
  await expect(firstEntry).toContainText("同名工程公司");
  const bullets = work.locator(`[data-editor-entry="${last.itemId}"]`).getByRole("textbox", { name: "要点（每行一条）" });
  await expect.poll(async () => (await bullets.boundingBox())?.height ?? 0).toBeGreaterThan(190);
  const originalBullets = await bullets.inputValue();
  await bullets.press("Control+End");
  await bullets.press("Enter");
  await expect(bullets).toHaveValue(originalBullets + "\n");
  await bullets.pressSequentially("复核施工报告");
  await bullets.press("Escape");
  await expect(bullets).toBeFocused();
  await expect(bullets).toHaveValue(originalBullets + "\n复核施工报告");
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.content.work.at(-1)?.bullets.at(-1)).toBe("复核施工报告");
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.content.work.at(-1)?.title).toBe("第十二条已校订");

  await page.getByRole("button", { name: "返回全部内容" }).click();
  await expect(page.getByRole("region", { name: "实时预览滚动区" })).toBeFocused();
  await expect(work.getByRole("button", { name: "展开「工作经历」编辑卡片" })).toBeVisible();
  const afterEntry = await coordinates(page);
  expect(Math.abs(afterEntry.preview - beforeEntry.preview)).toBeLessThanOrEqual(2);
  expect(Math.abs(afterEntry.editor - beforeEntry.editor)).toBeLessThanOrEqual(2);
  await writeFile(info.outputPath("desktop-entry-return.json"), JSON.stringify({
    clicksToEdit: 1, clicksToReturn: 1, before: beforeEntry, after: afterEntry,
  }, null, 2));
  await work.getByRole("button", { name: "展开「工作经历」编辑卡片" }).click();
  await firstInput.focus();
  await expect(firstEntry).toHaveAttribute("data-paper-current", "");
  await expect(firstEntry.getByRole("heading", { name: /同名工程公司/ })).toBeInViewport();
  const project = page.getByTestId("outline-section-projects").getByRole("button", { name: /^项目经历/ });
  await project.focus();
  await project.press("Enter");
  await expect(page.locator('[data-editor-section="projects"]')).toBeFocused();
  await expect(paper.locator('[data-paper-section="projects"] > [data-paper-current]')).toBeInViewport();
});

test("entry opened from the form restores its trigger and custom text survives individual keystrokes", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = await seed(page, 2);
  const section = master.content.customSections![0]!;
  const item = section.items[0]!;
  await page.getByRole("group", { name: "简历内容编辑" })
    .getByRole("button", { name: `恢复显示「${section.title}」模块`, exact: true }).click();
  const trigger = page.locator(`[data-editor-entry="${item.itemId}"]`).getByRole("button", { name: "单独编辑自定义条目第 1 条" });
  await trigger.scrollIntoViewIfNeeded();
  const editorBefore = (await coordinates(page)).editor;
  await trigger.press("Enter");
  const input = page.getByRole("textbox", { name: "条目内容（首行为标题）" });
  await expect(input).toBeFocused();
  await expect(page.locator(".rs2-entry-focus")).toContainText("自定义研究 / 第 1 条");
  await expect(page.getByRole("heading", { name: "基本信息与个人总结" })).toBeHidden();
  await input.press("Control+End");
  await input.press("Enter");
  await input.pressSequentially("公开样本已复核");
  await page.screenshot({ path: info.outputPath("custom-entry-focus.png") });
  const back = page.getByRole("button", { name: "返回全部内容" });
  await back.focus();
  await back.press("Escape");
  await expect(trigger).toBeFocused();
  expect(Math.abs((await coordinates(page)).editor - editorBefore)).toBeLessThanOrEqual(2);
  const updated = page.locator(`.pp-sheets [data-paper-entry="${item.itemId}"]`);
  await expect(updated).toContainText("公开样本已复核");
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.content.customSections?.[0]?.items[0]?.bullets.at(-1)).toBe("公开样本已复核");
  await page.getByRole("button", { name: /^撤销/ }).click();
  await expect(updated).not.toContainText("公开样本已复核");
});

test("native entry drag shows exact placement and keyboard sorting retains the moved control", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = await seed(page, 3, draft => { draft.content.work = draft.content.work.slice(0, 3); });
  const [first, second, third] = master.content.work.map(entry => entry.itemId) as [string, string, string];
  const work = page.locator('#editor-section-work');
  const entry = (itemId: string) => work.locator(`[data-editor-entry="${itemId}"]`);
  const grip = entry(first).locator(".rs2-entry-order-grip");
  const status = work.getByRole("status", { name: "工作经历条目排序" });
  const order = () => work.locator("[data-editor-entry]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-editor-entry")));
  const paperOrder = () => page.locator(".pp-sheets [data-paper-section=work] [data-paper-entry]").evaluateAll(nodes => [...new Set(nodes.map(node => node.getAttribute("data-paper-entry")))]);
  await page.getByRole("button", { name: "展开结构与校样台" }).click();
  await page.getByTestId("outline-section-work").getByRole("button", { name: /^工作经历/ }).click();
  const titleField = entry(first).getByRole("textbox", { name: "公司 / 组织", exact: true });
  await titleField.selectText();
  const textDrag = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.setData("text/plain", "选中的公司名称");
    return transfer;
  });
  await titleField.dispatchEvent("dragstart", { dataTransfer: textDrag });
  expect(await textDrag.evaluate(transfer => Array.from(transfer.types))).toEqual(["text/plain"]);
  await expect(entry(first)).not.toHaveAttribute("data-entry-dragging");
  await textDrag.dispose();
  for (const number of [1, 2, 3]) await work.getByRole("button", { name: `折叠工作经历第 ${number} 条`, exact: true }).click();
  await expect(grip).toBeInViewport();
  const moveOver = async (row: typeof grip, fraction: number) => {
    const target = await row.evaluate((node, relativeY) => {
      const bounds = node.getBoundingClientRect();
      const x = bounds.x + bounds.width / 2;
      const y = bounds.y + bounds.height * relativeY;
      return { x, y, reached: node.contains(document.elementFromPoint(x, y)) };
    }, fraction);
    expect(target.reached).toBe(true);
    await page.mouse.move(target.x, target.y, { steps: 8 });
    await page.mouse.move(target.x + 3, target.y);
  };
  const handle = (await grip.boundingBox())!;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width + 3, handle.y + handle.height / 2, { steps: 4 });
  await expect(entry(first)).toHaveAttribute("data-entry-dragging");
  await moveOver(entry(third), 0.23);
  await expect(entry(third)).toHaveAttribute("data-entry-drop", "before");
  await expect(status).toHaveText("放在第 3 条之前，移到第 2 条");
  await moveOver(entry(third), 0.77);
  await expect(entry(third)).toHaveAttribute("data-entry-drop", "after");
  await expect(status).toHaveText("放在第 3 条之后，移到第 3 条");
  await page.screenshot({ path: info.outputPath("entry-drop-after.png") });
  await page.mouse.up();
  await expect.poll(order).toEqual([second, third, first]);
  await expect.poll(paperOrder).toEqual([second, third, first]);
  await expect(status).toContainText("已移到第 3 条，可撤销");

  const movedHandle = (await grip.boundingBox())!;
  await page.mouse.move(movedHandle.x + 8, movedHandle.y + 8);
  await page.mouse.down();
  await page.mouse.move(movedHandle.x + movedHandle.width + 6, movedHandle.y + 8, { steps: 4 });
  await expect(entry(first)).toHaveAttribute("data-entry-dragging");
  await moveOver(page.locator("#editor-section-projects > header"), 0.3);
  await expect(status).toHaveText("只能在当前栏目内排序");
  await page.mouse.up();
  await expect.poll(order).toEqual([second, third, first]);

  await grip.press("Alt+Home");
  await expect(grip).toBeFocused();
  await expect.poll(order).toEqual([first, second, third]);
  const menu = entry(first).locator("summary");
  await menu.press("ArrowDown");
  await expect(entry(first).getByRole("menuitem", { name: "下移" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(menu).toBeFocused();
  await expect.poll(order).toEqual([second, first, third]);
  await expect.poll(paperOrder).toEqual([second, first, third]);
  await page.getByRole("button", { name: /^撤销/ }).click();
  await expect.poll(paperOrder).toEqual([first, second, third]);
  await page.getByRole("button", { name: /^重做/ }).click();
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.content.work.map(item => item.itemId)).toEqual([second, first, third]);
  await page.reload();
  await expect.poll(order).toEqual([second, first, third]);
});

test.describe("touch editor workbench", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("mobile style controls reveal the real continuation sheet and return to the current trial", async ({ page }, info) => {
    await seed(page, 12, draft => { draft.presentation.appearance = { density: "standard" }; });
    const persisted = (await rows<Resume>(page, "resumes"))[0]!;
    await openEditorDesign(page, "样式", true);
    const style = page.getByRole("complementary", { name: "样式快捷栏" });
    const paper = style.getByRole("combobox", { name: "纸张", exact: true });
    await paper.selectOption("Letter");
    await expect(style.getByTestId("trial-page-count")).toHaveText(/Letter · [2-9]\d* 页/);
    await style.locator(".rs2-page-starts > summary").tap();
    await style.getByRole("button", { name: "查看第 2 页起始内容" }).tap();
    await expect(page.locator(".rs2-workbench-body")).toHaveAttribute("data-paper-expanded", "true");
    await expect(page.getByRole("region", { name: "实时预览滚动区" })).toBeFocused();
    await expect(page.locator('.pp-sheets [data-page="2"]')).toBeInViewport({ ratio: 0.98 });
    await expect(page.locator('.pp-sheets [data-page="2"] [data-paper-start]').first()).toBeInViewport();
    await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue("2");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.screenshot({ path: info.outputPath("mobile-style-continuation.png") });
    await page.getByRole("button", { name: "收起纸面", exact: true }).tap();
    await expect(paper).toBeVisible();
    await expect(paper).toHaveValue("Letter");
    await style.getByRole("button", { name: "取消试穿" }).tap();
    await expect(paper).toHaveValue("A4");
    expect((await rows<Resume>(page, "resumes"))[0]).toEqual(persisted);
  });

  test("touch drag scrolls the editor edge and dropping saves the visible entry order", async ({ page, context }, info) => {
    const master = await seed(page, 12);
    const first = master.content.work[0]!.itemId;
    const third = master.content.work[2]!.itemId;
    const work = page.locator("#editor-section-work");
    const editor = page.getByRole("region", { name: "内容编辑区" });
    const status = work.getByRole("status", { name: "工作经历条目排序" });
    await page.getByRole("button", { name: "打开结构与校样台" }).tap();
    await page.getByTestId("outline-section-work").getByRole("button", { name: /^工作经历/ }).tap();
    await expect(page.locator(".rs2-outline-layer")).toHaveCSS("visibility", "hidden");
    const entry = work.locator(`[data-editor-entry="${first}"]`);
    const grip = entry.locator(".rs2-entry-order-grip");
    await expect(grip).toBeInViewport();
    const handle = (await grip.boundingBox())!;
    const pane = (await editor.boundingBox())!;
    const before = await coordinates(page);
    const client = await context.newCDPSession(page);
    const x = Math.round(handle.x + handle.width / 2);
    const y = Math.round(handle.y + handle.height / 2);
    const edge = Math.round(pane.y + pane.height - 12);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", targetX: number, targetY: number) =>
      client.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: targetX, y: targetY, id: 1 }] });
    await touch("touchStart", x, y);
    await touch("touchMove", x, y + 14);
    await expect(entry).toHaveAttribute("data-entry-dragging");
    const centerX = Math.round(pane.x + pane.width / 2);
    await touch("touchMove", centerX, edge);
    await expect.poll(async () => (await coordinates(page)).editor).toBeGreaterThan(before.editor + 280);
    const thirdEntry = work.locator(`[data-editor-entry="${third}"]`);
    const targetInView = () => thirdEntry.evaluate((node, limits) => {
      const row = node.getBoundingClientRect();
      const top = Math.max(row.top + 6, limits.top);
      const bottom = Math.min(row.bottom - 6, limits.bottom);
      return bottom - top > 35 ? Math.round((top + bottom) / 2) : 0;
    }, { top: pane.y + 65, bottom: edge - 65 });
    await expect.poll(targetInView).toBeGreaterThan(0);
    const dropY = await targetInView();
    await touch("touchMove", centerX, dropY);
    await expect(work.locator("[data-entry-drop]")).toHaveCount(1);
    await expect(status).toContainText("移到第");
    const placement = await work.locator("[data-entry-drop]").evaluate(node => ({
      itemId: node.getAttribute("data-editor-entry")!, after: node.getAttribute("data-entry-drop") === "after",
    }));
    const expected = master.content.work.slice(1).map(item => item.itemId);
    const to = expected.indexOf(placement.itemId) + Number(placement.after);
    expect(to).toBeGreaterThan(0);
    expected.splice(to, 0, first);
    await page.screenshot({ path: info.outputPath("phone-entry-edge-slot.png") });
    await touch("touchEnd", centerX, dropY);
    await client.detach();
    await expect(status).toContainText(`已移到第 ${to + 1} 条，可撤销`);
    const after = await coordinates(page);
    expect(after.window).toBe(before.window);
    expect(after.preview).toBe(before.preview);
    await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.content.work.map(item => item.itemId)).toEqual(expected);
    await writeFile(info.outputPath("mobile-entry-edge.json"), JSON.stringify({ before, after, visibleDropIndex: to + 1 }, null, 2));
    await page.reload();
    await expect.poll(() => work.locator("[data-editor-entry]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-editor-entry")))).toEqual(expected);
  });

  test("core controls are visible and a paper entry survives editing and download", async ({ page }, info) => {
    const master = await seed(page, 12, draft => { draft.content.work.at(-1)!.title = "建筑现场公司"; });
    const paper = page.locator(".rs2-preview-stage .pp-sheets");
    const editable = master.content.work.at(-1)!;
    const entry = paper.locator(`[data-paper-entry="${editable.itemId}"]`);
    const preview = page.getByRole("button", { name: "预览", exact: true });
    const download = page.getByRole("button", { name: "导出 PDF", exact: true });
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(page.getByRole("button", { name: "编辑", exact: true })).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole("button", { name: "打开结构与校样台" })).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole("button", { name: "打开导出校样" })).toBeInViewport({ ratio: 1 });
      await expect(preview).toBeInViewport({ ratio: 1 });
      await expect(download).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await page.screenshot({ path: info.outputPath("phone-edit-controls.png") });

    await preview.tap();
    const pageNumber = await entry.evaluate(node => node.closest<HTMLElement>(".resume-page")!.dataset.page);
    expect(Number(pageNumber)).toBeGreaterThan(1);
    await entry.getByRole("heading", { name: /建筑现场公司/ }).tap();
    await expect(entry).toHaveAttribute("data-paper-current", "");
    const editSelection = page.getByRole("button", { name: "编辑纸面所选：建筑现场公司" });
    await expect(editSelection).toBeInViewport({ ratio: 1 });
    const selectionBox = (await editSelection.boundingBox())!;
    const modeBar = await page.getByRole("navigation", { name: "简历工作区视图" }).boundingBox();
    expect(selectionBox.y + selectionBox.height).toBeLessThanOrEqual(modeBar!.y);
    await page.screenshot({ path: info.outputPath("phone-paper-selected.png") });
    const before = await coordinates(page);
    expect(before.preview).toBeGreaterThan(0);
    await editSelection.tap();
    const input = page.locator(`[data-editor-entry="${editable.itemId}"]`).getByRole("textbox", { name: "公司 / 组织", exact: true });
    await expect(input).toBeFocused();
    await input.fill("手机校订公司");
    await expect(page.locator(".rs2-entry-focus").getByRole("heading")).toHaveText("手机校订公司");
    await page.screenshot({ path: info.outputPath("phone-entry-focus.png") });
    await page.getByRole("button", { name: "返回纸面" }).tap();
    await expect(page.getByRole("button", { name: "编辑纸面所选：手机校订公司" })).toBeFocused();
    await expect(entry).toHaveAttribute("data-paper-current", "");
    await expect(entry).toContainText("手机校订公司");
    expect((await coordinates(page)).preview).toBeCloseTo(before.preview, 0);
    await writeFile(info.outputPath("mobile-entry-return.json"), JSON.stringify({
      selectedPage: pageNumber, clicksFromPreviewToEdit: 2, clicksToReturn: 1, before, after: await coordinates(page),
    }, null, 2));
    await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.content.work.at(-1)?.title).toBe("手机校订公司");
    const output = await exportPdf(page, info, "phone-edited-resume");
    expect(pdfText(output)).toContain("手机校订公司");
    await expect(page).toHaveURL(/\/edit$/);
  });
});

test("local saving and paper readiness are independent across a delayed font and a live edit", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = mixedMaster();
  master.meta.id = ID;
  master.name = "字体准备模拟母版";
  master.presentation.templateId = "inkline-ats";
  master.presentation.appearance = { fontFamily: "noto-sans-sc", density: "standard" };
  await seedMaster(page, master);
  let releaseFonts!: () => void;
  const heldFonts = new Promise<void>(resolve => { releaseFonts = resolve; });
  let fontRequests = 0;
  await page.route("**/fonts/pdf/**", async route => {
    fontRequests += 1;
    await heldFonts;
    await route.continue();
  });
  const paperState = page.getByRole("status", { name: "纸面状态", exact: true });
  const saveState = page.getByRole("status", { name: "本地保存状态", exact: true });
  const heading = page.locator(".pp-sheets h1").first();
  const firstName = "正在校订 林知夏";
  try {
    await page.goto(`/app/resumes/${ID}/edit`);
    await expect(paperState).toHaveText("正在准备字体");
    await expect.poll(() => fontRequests).toBeGreaterThan(0);
    await page.getByRole("textbox", { name: "姓名", exact: true }).fill(firstName);
    await expect(saveState).toHaveText("已保存");
    expect((await rows<Resume>(page, "resumes"))[0]?.content.basics.fullName).toBe(firstName);
    await expect(paperState).toHaveText("正在准备字体");
    await expect(page.getByText("预览渲染失败", { exact: true })).toHaveCount(0);
    await expect(heading).toHaveCount(0);
    await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toBeDisabled();
    await page.screenshot({ path: info.outputPath("saved-fonts-pending.png") });
    await page.getByRole("button", { name: "导出 PDF", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "导出 PDF" });
    await expect(dialog.getByRole("button", { name: /导出$/ })).toBeDisabled();
    await expect(dialog.getByRole("status")).toHaveText("正在核对当前纸面");
    await expect(page.getByRole("complementary", { name: "导出校样" })).toHaveCount(0);
    releaseFonts();
    await expect(heading).toHaveText(firstName);
    await expect(paperState).toHaveText("纸面已更新");
    await expect(dialog.getByRole("button", { name: /导出$/ })).toBeEnabled();
    await dialog.getByRole("button", { name: "取消", exact: true }).click();
  } finally {
    releaseFonts();
  }

  const finalName = "校订完成 林知夏";
  const stateObserver = await page.evaluateHandle(updatedName => {
    const root = document.querySelector(".rs2-shell")!;
    const field = root.querySelector('[data-editor-path="/content/basics/fullName"]')!;
    const observed: { save: string; paper: string; name: string; elapsedMs: number }[] = [];
    let started = 0;
    field.addEventListener("input", () => { started = performance.now(); }, { once: true });
    const observer = new MutationObserver(() => {
      const save = root.querySelector('[aria-label="本地保存状态"]')?.textContent?.trim() ?? "";
      const paper = root.querySelector('[aria-label="纸面状态"]')?.textContent?.trim() ?? "";
      const name = root.querySelector(".pp-sheets h1")?.textContent?.trim() ?? "";
      if (started && name === updatedName && !observed.some(record => record.save === save && record.paper === paper)) {
        observed.push({ save, paper, name, elapsedMs: Math.round(performance.now() - started) });
      }
    });
    observer.observe(root, { childList: true, characterData: true, subtree: true });
    return { observed, observer };
  }, finalName);
  await page.getByRole("textbox", { name: "姓名", exact: true }).fill(finalName);
  await expect(heading).toHaveText(finalName);
  await expect(saveState).toHaveText("已保存");
  const observations = await stateObserver.evaluate(({ observed, observer }) => { observer.disconnect(); return observed; });
  await stateObserver.dispose();
  expect(observations).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: finalName, paper: "纸面已更新", save: "保存中" }),
    expect.objectContaining({ name: finalName, paper: "纸面已更新", save: "已保存" }),
  ]));
  await writeFile(info.outputPath("paper-and-local-save.json"), JSON.stringify({ fontRequests, observations }, null, 2));
  expect(pdfText(await exportPdf(page, info, "paper-readiness-final"))).toContain(finalName);
});

test("Chinese input only reaches the draft after composition commits", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = await seed(page, 2);
  const original = master.content.basics.summary;
  const text = page.getByRole("textbox", { name: "个人总结", exact: true });
  const paper = page.getByRole("region", { name: "实时预览滚动区" }).locator(".pp-sheets");
  const savedResume = async () => (await rows<Resume>(page, "resumes"))[0]!;
  const initialRevision = (await savedResume()).meta.revision;
  const ime = await page.context().newCDPSession(page);

  await text.focus();
  await text.press("Control+End");
  const candidate = "zhongwenshuru";
  await ime.send("Input.imeSetComposition", { text: candidate, selectionStart: candidate.length, selectionEnd: candidate.length });
  await expect(text).toHaveValue(original + candidate);
  // Deliberately leave the IME active beyond the 650 ms draft-save window.
  await new Promise(resolve => setTimeout(resolve, 1100));
  const whileComposing = await savedResume();
  await writeFile(info.outputPath("ime-pending.json"), JSON.stringify({
    revisionBefore: initialRevision, revisionWhileComposing: whileComposing.meta.revision,
    candidateWritten: whileComposing.content.basics.summary.includes(candidate),
    candidateOnPaper: (await paper.textContent())?.includes(candidate),
  }, null, 2));
  expect(whileComposing.meta.revision).toBe(initialRevision);
  expect(whileComposing.content.basics.summary).toBe(original);
  await expect(paper).not.toContainText(candidate);

  await ime.send("Input.imeSetComposition", { text: "", selectionStart: 0, selectionEnd: 0 });
  await expect(text).toHaveValue(original);
  expect((await savedResume()).meta.revision).toBe(initialRevision);

  await ime.send("Input.imeSetComposition", { text: candidate, selectionStart: candidate.length, selectionEnd: candidate.length });
  await ime.send("Input.insertText", { text: "已完成中文输入" });
  await expect(text).toHaveValue(original + "已完成中文输入");
  await expect(paper).toContainText("已完成中文输入");
  await text.press("Tab");
  await expect.poll(async () => (await savedResume()).content.basics.summary).toBe(original + "已完成中文输入");
  await page.getByRole("button", { name: /^撤销/ }).click();
  await expect(text).toHaveValue(original);
  await expect.poll(async () => (await savedResume()).content.basics.summary).toBe(original);
  await ime.detach();
});

test("Chinese composition preserves a buffered bullet's new line and the document name", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = await seed(page, 2);
  const savedResume = async () => (await rows<Resume>(page, "resumes"))[0]!;
  const ime = await page.context().newCDPSession(page);
  const name = page.getByRole("textbox", { name: "简历名称", exact: true });
  await name.focus();
  await name.press("Control+End");
  await ime.send("Input.imeSetComposition", { text: "beixuan", selectionStart: 7, selectionEnd: 7 });
  await expect(name).toHaveValue(master.name + "beixuan");
  await new Promise(resolve => setTimeout(resolve, 1100));
  expect((await savedResume()).name).toBe(master.name);
  await ime.send("Input.insertText", { text: "交付版" });
  await name.press("Tab");
  await expect.poll(async () => (await savedResume()).name).toBe(master.name + "交付版");

  const entry = master.content.work[0]!;
  const editor = page.locator(`[data-editor-entry="${entry.itemId}"]`);
  await page.getByRole("button", { name: "展开结构与校样台" }).click();
  await page.getByTestId("outline-section-work").getByRole("button", { name: /^工作经历/ }).click();
  const points = editor.getByRole("textbox", { name: "要点（每行一条）", exact: true });
  await points.focus();
  await points.press("Control+End");
  await points.press("Enter");
  await expect(points).toHaveValue(entry.bullets.join("\n") + "\n");
  await page.waitForFunction(() => document.querySelector('[aria-label="本地保存状态"]')?.textContent === "已保存");
  const revision = (await savedResume()).meta.revision;
  await ime.send("Input.imeSetComposition", { text: "xiangmu", selectionStart: 7, selectionEnd: 7 });
  await expect(points).toHaveValue(entry.bullets.join("\n") + "\nxiangmu");
  await new Promise(resolve => setTimeout(resolve, 1100));
  expect((await savedResume()).meta.revision).toBe(revision);
  expect((await savedResume()).content.work[0]!.bullets).toEqual(entry.bullets);
  await ime.send("Input.insertText", { text: "新增交付要点" });
  await points.press("Tab");
  await expect.poll(async () => (await savedResume()).content.work[0]!.bullets).toEqual([...entry.bullets, "新增交付要点"]);
  await page.getByRole("button", { name: /^撤销/ }).click();
  await expect.poll(async () => (await savedResume()).content.work[0]!.bullets).toEqual(entry.bullets);
  await ime.detach();
});

test("style comparison measures Letter and A4 pages, locates page starts and restores defaults", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await seed(page, 12, draft => {
    draft.presentation.appearance = { density: "standard", margin: 10, fontSize: 14.25, lineHeight: 1.3, legacyNote: "保留原有元数据" };
  });
  const before = (await rows<Resume>(page, "resumes"))[0]!;
  const sheets = page.locator(".pp-sheets .resume-page");
  const baselinePages = await sheets.count();
  expect(baselinePages).toBeGreaterThan(1);
  const infoToggle = page.locator(".rs2-preview-template-info > summary");
  await infoToggle.click();
  await expect(page.getByTestId("template-meta")).toContainText("ATS 低风险");
  await expect(page.getByTestId("template-meta")).toBeVisible();
  await infoToggle.click();
  await expect(page.getByTestId("template-meta")).toBeHidden();
  await openEditorDesign(page, "样式");
  const style = page.getByRole("complementary", { name: "样式快捷栏" });
  const applied = style.getByTestId("applied-page-count");
  const trial = style.getByTestId("trial-page-count");
  const fontSize = style.getByRole("combobox", { name: "字号", exact: true });
  await expect(applied).toHaveText(`A4 · ${baselinePages} 页`);
  await expect(fontSize).toHaveValue("14.25");
  await fontSize.selectOption("13.5");
  await expect.poll(async () => parseFloat(await sheets.first().evaluate(node => getComputedStyle(node).fontSize))).toBeCloseTo(18, 1);
  await fontSize.selectOption("16");
  await style.getByRole("combobox", { name: "行距", exact: true }).selectOption("2");
  await style.getByRole("combobox", { name: "页边距", exact: true }).selectOption("24");
  await style.getByRole("combobox", { name: "纸张", exact: true }).selectOption("Letter");
  await expect(sheets.first()).toHaveAttribute("data-paper", "Letter");
  await expect.poll(() => sheets.count()).toBeGreaterThan(baselinePages);
  const candidatePages = await sheets.count();
  await expect(applied).toHaveText(`A4 · ${baselinePages} 页`);
  await expect(trial).toHaveText(`Letter · ${candidatePages} 页`);
  await expect(style.getByText(`比已应用多 ${candidatePages - baselinePages} 页`, { exact: true })).toBeVisible();

  await style.locator(".rs2-page-starts > summary").click();
  const start = style.getByRole("button", { name: "查看第 2 页起始内容" });
  await start.click();
  await expect(start).toHaveAttribute("aria-pressed", "true");
  const placed = page.locator('.pp-sheets [data-page="2"] [data-paper-start]').first();
  await expect(placed).toBeInViewport();
  await expect(page.getByRole("spinbutton", { name: "跳转页码" })).toHaveValue("2");
  const located = await placed.evaluate(node => ({
    itemId: node.getAttribute("data-paper-entry"),
    page: node.closest("[data-page]")?.getAttribute("data-page"),
    text: node.querySelector("h3")?.textContent ?? node.textContent?.slice(0, 75),
  }));
  expect(located.page).toBe("2");
  await page.screenshot({ path: info.outputPath("style-paging-comparison.png") });
  expect((await rows<Resume>(page, "resumes"))[0]).toEqual(before);

  await style.getByRole("button", { name: "取消试穿" }).click();
  await expect(fontSize).toHaveValue("14.25");
  await expect(sheets).toHaveCount(baselinePages);
  await expect(trial).toHaveCount(0);
  await style.getByRole("button", { name: "恢复模板样式" }).click();
  await expect(fontSize).toHaveValue("");
  await expect(style.getByRole("combobox", { name: "预览密度" })).toHaveValue("auto");
  expect((await rows<Resume>(page, "resumes"))[0]).toEqual(before);
  await style.getByRole("button", { name: "应用样式" }).click();
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.presentation.appearance).toEqual({ legacyNote: "保留原有元数据" });
  await page.getByRole("button", { name: /^撤销/ }).click();
  await expect(fontSize).toHaveValue("14.25");
  await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]?.presentation).toEqual(before.presentation);
  await writeFile(info.outputPath("style-page-comparison.json"), JSON.stringify({ baseline: { paper: "A4", pages: baselinePages }, trial: { paper: "Letter", pages: candidatePages }, located }, null, 2));
});

test("an offscreen contact link does not block changing paper size and exporting", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const master = mixedMaster(true);
  const address = "https://example.invalid/portfolio/research";
  master.content.basics.links = [{ label: "主页", url: address }];
  master.presentation.templateId = "arch-blueprint";
  master.presentation.appearance = { density: "standard", fontSize: 14, margin: 16 };
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${master.meta.id}/preview`);

  const scroller = page.getByRole("region", { name: "预览滚动区" });
  const sheets = scroller.locator(".pp-sheets .resume-page");
  await expect.poll(() => sheets.count()).toBeGreaterThan(2);
  await scroller.evaluate(node => { node.scrollTop = node.scrollHeight; });
  await expect.poll(() => sheets.first().evaluate(node => node.getBoundingClientRect().bottom)).toBeLessThan(0);
  expect(await sheets.first().locator("wbr").evaluateAll(breaks => breaks.some(node => {
    const { width, height, bottom } = node.getBoundingClientRect();
    return width === 0 && height === 0 && bottom === 0;
  }))).toBe(true);

  const settings = page.getByRole("button", { name: "纸面设置", exact: true });
  await settings.click();
  await page.getByRole("combobox", { name: "纸张", exact: true }).selectOption("Letter");
  await expect(sheets.first()).toHaveAttribute("data-paper", "Letter");
  await expect.poll(() => sheets.first().evaluate(node => node.getBoundingClientRect().bottom)).toBeLessThan(0);
  await expect(page.getByRole("button", { name: "导出 PDF", exact: true })).toBeEnabled();
  const bytes = await exportPdf(page, info, "offscreen-contact-letter");
  await expect(settings).toHaveAttribute("aria-expanded", "false");
  const text = pdfText(bytes).replaceAll("\n", "");
  expect(text).toContain(address);
  expect(text).toContain("Atlas Company 12");
  expect(bytes.toString("latin1")).toContain("/MediaBox [0 0 612 792]");
});

test("proof locates the blocking entry on a later page and reads the actual downloaded PDF", async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = await seed(page, 12, draft => {
    draft.presentation.paper = "Letter";
    draft.presentation.appearance = { density: "standard" };
    draft.content.basics.email = null;
    draft.content.basics.phone = null;
    draft.content.work.at(-1)!.bullets = [
      Array.from({ length: 180 }, (_, index) => `第 ${index + 1} 项职责的详细说明与量化结果记录`).join("，"),
    ];
  });
  const blocked = master.content.work.at(-1)!;
  const proof = page.getByRole("complementary", { name: "导出校样" });
  await page.getByRole("button", { name: "导出 PDF", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "导出 PDF" })).toHaveCount(0);
  await expect(proof.getByRole("button", { name: "读取 PDF 文字" })).toBeDisabled();
  const issue = proof.getByRole("listitem").filter({ has: page.locator("[data-blocking]") }).first();
  const pageLabel = issue.getByText(/第 \d+ 页/);
  await expect(pageLabel).toBeVisible();
  const issuePage = Number((await pageLabel.innerText()).match(/\d+/)?.[0]);
  expect(issuePage).toBeGreaterThan(1);
  await issue.getByRole("button", { name: "定位到纸面" }).click();
  const anchor = page.locator(`.pp-sheets [data-page="${issuePage}"] [data-paper-entry="${blocked.itemId}"][data-paper-proof]`);
  await expect(anchor).toBeInViewport({ ratio: .02 });
  await page.screenshot({ path: info.outputPath("later-page-proof.png") });

  await issue.getByRole("button", { name: "去修正" }).click();
  const field = page.locator(`[data-editor-entry="${blocked.itemId}"] textarea`).first();
  await expect(field).toBeFocused();
  await field.fill("已校样，整理十二项交付记录。");
  await field.press("Tab");
  await page.getByRole("button", { name: "打开导出校样" }).click();
  await expect(proof.getByText(/0 项阻断.*1 项提示/)).toBeVisible();
  const warning = proof.getByRole("listitem").filter({ hasText: "缺少邮箱和电话" });
  await warning.getByRole("button", { name: "去修正" }).click();
  await expect(page.getByRole("textbox", { name: "邮箱", exact: true })).toBeFocused();

  await page.getByRole("button", { name: "打开导出校样" }).click();
  await proof.getByRole("button", { name: "读取 PDF 文字" }).click();
  const reading = proof.getByRole("region", { name: "已生成的 PDF 文字" });
  await expect(reading).toContainText("已校样，整理十二项交付记录");
  const pageTwo = reading.getByRole("button", { name: "看第 2 页纸面", exact: true });
  const pager = page.getByRole("spinbutton", { name: "跳转页码" });
  await pageTwo.press("Enter");
  await expect(pager).toHaveValue("2");
  await expect(pageTwo).toBeFocused();
  await page.screenshot({ path: info.outputPath("pdf-reading-order.png") });
  const displayed = (await reading.locator("pre").allTextContents()).join("\n");
  await page.keyboard.press("Escape");
  await expect(proof).toBeHidden();
  await expect(page.getByRole("region", { name: "实时预览滚动区" })).toBeFocused();
  await expect(pager).toHaveValue("2");
  const bytes = await exportPdf(page, info, "proof-edited-letter");
  expect(pdfText(bytes)).toBe(displayed);
  expect(bytes.toString("latin1")).toContain("/MediaBox [0 0 612 792]");
  await expect(page).toHaveURL(/\/edit$/);
});

for (const sample of [
  { template: "inkline-ats", paper: "A4", viewport: { width: 1440, height: 900 }, touch: false, last: false },
  { template: "arch-blueprint", paper: "Letter", viewport: { width: 390, height: 844 }, touch: true, last: true },
  { template: "designer-portfolio-clay", paper: "A4", viewport: { width: 1440, height: 900 }, touch: false, last: false },
  { template: "portfolio-folio", paper: "A4", viewport: { width: 1440, height: 900 }, touch: false, last: false },
] as const) {
  test.describe(`one long entry on ${sample.paper} with ${sample.template}`, () => {
    test.use({ viewport: sample.viewport, hasTouch: sample.touch, isMobile: sample.touch });

    test("can be read and downloaded in order while staying one editable entry", async ({ page }, info) => {
      test.setTimeout(120_000);
      const entryId = "50800000-0000-4000-8000-000000000121";
      const nearbyId = "50800000-0000-4000-8000-000000000122";
      const portfolio = sample.template === "designer-portfolio-clay";
      const markers = Array.from({ length: 64 }, (_, index) => "PROJPOINT" + String(index + 1).padStart(2, "0"));
      const bullets = markers.map((marker, index) =>
        marker + " 记录数据平台的需求、负责人和阶段结果，核对交付口径与变更影响，保留可重复验证的操作和真实证据。"
          + " Confirmed the rollout and documented verification results."
          + (portfolio && index === markers.length - 1 ? " 核验用时减少 15 分钟。" : ""),
      );
      const master = await seed(page, 2, draft => {
        draft.presentation.templateId = sample.template;
        draft.presentation.paper = sample.paper;
        draft.presentation.appearance = sample.template === "portfolio-folio"
          ? { density: "standard" }
          : { density: "standard", fontSize: 14, margin: 16 };
        const entry = { ...draft.content.work[0]!, itemId: entryId, title: "长项目 LONGPROJECTTITLE", subtitle: "交付支持", bullets, keywords: ["PROJECTENDTAG"] };
        const nearby = { ...draft.content.work[0]!, itemId: nearbyId, title: "相邻项目 PROJECTAFTER", bullets: ["核对项目关闭与资料归档。"] };
        draft.content.projects = sample.last ? [nearby, entry] : [entry, nearby];
      });
      if (sample.touch) await page.getByRole("button", { name: "预览", exact: true }).tap();
      const paper = page.getByRole("region", { name: "实时预览滚动区" }).locator(".pp-sheets");
      const entry = paper.locator('[data-paper-entry="' + entryId + '"]');
      const firstPage = paper.locator('.resume-page[data-page="1"]');
      const before = await paper.evaluate((sheets, id) => ({
        pages: sheets.querySelectorAll(".resume-page").length,
        entrySlices: sheets.querySelectorAll('[data-paper-entry="' + id + '"]').length,
        firstPagePoints: sheets.querySelector('.resume-page[data-page="1"]')?.textContent?.match(/PROJPOINT\d{2}/g) ?? [],
      }), entryId);
      await writeFile(info.outputPath("long-entry-first-observation.json"), JSON.stringify(before, null, 2));
      await expect.poll(() => entry.count()).toBeGreaterThan(1);
      await expect(firstPage).toContainText(markers[0]!);
      const paperText = (await paper.textContent())!;
      expect(paperText.match(/PROJPOINT\d{2}/g)).toEqual(markers);
      expect(paperText.match(/LONGPROJECTTITLE/g)).toHaveLength(1);
      const paperSlices = await entry.evaluateAll(slices =>
        slices.map(slice => ({
          page: Number(slice.closest<HTMLElement>(".resume-page")?.dataset.page),
          markers: slice.textContent?.match(/PROJPOINT\d{2}/g) ?? [],
        })),
      );
      const pages = paperSlices.map(slice => slice.page);
      expect(new Set(pages).size).toBeGreaterThan(1);
      await expect(paper).toContainText("相邻项目 PROJECTAFTER");
      if (portfolio) {
        const leftOffsets = await entry.evaluateAll(slices => slices.map(slice =>
          slice.querySelector("[data-paper-point]")!.getBoundingClientRect().left - slice.getBoundingClientRect().left,
        ));
        for (const offset of leftOffsets.slice(1)) expect(Math.abs(offset - leftOffsets[0]!)).toBeLessThan(1);
        await expect(entry.last().locator("[data-portfolio-result] strong")).toHaveText("15");
      }

      const continuation = entry.last().getByText(new RegExp(markers.at(-1)!));
      await continuation.scrollIntoViewIfNeeded();
      if (sample.touch) {
        await continuation.tap();
        await page.getByRole("button", { name: "编辑纸面所选：长项目 LONGPROJECTTITLE" }).tap();
      } else {
        await continuation.click();
      }
      const edit = page.locator('[data-editor-entry="' + entryId + '"]');
      await expect(edit).toHaveCount(1);
      await expect(edit.getByRole("textbox", { name: "要点（每行一条）" })).toHaveValue(bullets.join("\n"));
      await expect(edit.locator("input").first()).toBeFocused();
      const back = page.getByRole("button", { name: sample.touch ? "返回纸面" : "返回全部内容" });
      if (sample.touch) await back.tap();
      else await back.click();
      await expect(continuation).toBeInViewport();
      await page.screenshot({ path: info.outputPath("later-entry-slice.png") });

      await page.getByRole("button", { name: "打开导出校样" }).click();
      const proof = page.getByRole("complementary", { name: "导出校样" });
      const nextPage = pages.find(number => number !== pages[0])!;
      const warning = proof.getByRole("listitem").filter({ hasText: "此条目按完整要点续到下一页" });
      await expect(warning.getByText(`第 ${nextPage} 页`)).toBeVisible();
      await warning.getByRole("button", { name: "定位到纸面" }).click();
      await expect(paper.locator(`[data-page="${nextPage}"] [data-paper-entry="${entryId}"][data-paper-proof]`)).toBeAttached();
      await expect(proof.getByRole("button", { name: "读取 PDF 文字" })).toBeEnabled();
      await proof.getByRole("button", { name: "读取 PDF 文字" }).click();
      const reading = proof.getByRole("region", { name: "已生成的 PDF 文字" });
      await expect(reading).toContainText(markers.at(-1)!);
      const proofText = (await reading.locator("pre").allTextContents()).join("\n");
      if (sample.touch) {
        const viewport = page.getByRole("region", { name: "实时预览滚动区", exact: true });
        await expect(viewport).toBeHidden();
        const paperTrigger = reading.getByRole("button", { name: `看第 ${nextPage} 页纸面`, exact: true });
        await paperTrigger.tap();
        await expect(viewport).toBeFocused();
        await page.keyboard.press("Escape");
        await expect(paperTrigger).toBeFocused();
        await expect(viewport).toBeHidden();
      }
      const file = await exportPdf(page, info, "long-project-" + sample.paper);
      const text = pdfText(file);
      expect(text).toBe(proofText);
      expect(text.match(/PROJPOINT\d{2}/g)).toEqual(markers);
      expect(text.indexOf("PROJECTENDTAG")).toBeGreaterThan(text.indexOf(markers.at(-1)!));
      expect(text).toContain("PROJECTAFTER");
      if (sample.last) expect(text.indexOf("PROJECTAFTER")).toBeLessThan(text.indexOf(markers[0]!));
      if (portfolio) expect(text).toMatch(/15\s*分钟/);
      if (sample.touch) {
        await reading.getByRole("button", { name: `看第 ${nextPage} 页纸面`, exact: true }).tap();
        const pager = page.getByRole("spinbutton", { name: "跳转页码", exact: true });
        await expect(pager).toHaveValue(String(nextPage));
        await page.getByRole("button", { name: "上一页", exact: true }).tap();
        await expect(pager).toHaveValue(String(nextPage - 1));
        await proof.getByRole("button", { name: "在纸面编辑", exact: true }).tap();
        await expect(proof).toBeHidden();
        await expect(pager).toHaveValue(String(nextPage - 1));
      }
      await page.reload();
      const after = (await rows<Resume>(page, "resumes"))[0]!;
      expect(after.content.projects).toEqual(master.content.projects);
      await writeFile(info.outputPath("long-entry-pagination.json"), JSON.stringify({ template: sample.template, paper: sample.paper, pages, markers, paperSlices }, null, 2));
    });
  });
}

for (const sample of [
  { template: "inkline-ats", paper: "A4", viewport: { width: 1440, height: 900 }, touch: false },
  { template: "arch-blueprint", paper: "Letter", viewport: { width: 390, height: 844 }, touch: true },
] as const) {
  test.describe(`return to the same point after repagination on ${sample.paper}`, () => {
    test.use({ viewport: sample.viewport, hasTouch: sample.touch, isMobile: sample.touch });

    test("keeps the original reading position after adding earlier points", async ({ page }, info) => {
      test.setTimeout(120_000);
      const entryId = "50800000-0000-4000-8000-000000000123";
      const title = "分页回看项目";
      const bullet = (marker: string) => marker + " 负责整理上线过程的记录，核对需求、执行和验收结果。"
        + " Reviewed requirements and recorded the delivery notes for every stage.";
      const original = Array.from({ length: 54 }, (_, index) => bullet("READBACK" + String(index + 1).padStart(2, "0")));
      const added = Array.from({ length: 32 }, (_, index) => bullet("NEWPREFIX" + String(index + 1).padStart(2, "0")));
      const updated = original.map((text, index) => sample.touch && index === 36 ? text + " 手机回看补充了验收记录。" : text);
      await seed(page, 2, draft => {
        draft.presentation.templateId = sample.template;
        draft.presentation.paper = sample.paper;
        draft.presentation.appearance = { density: "standard", fontSize: 14, margin: 16 };
        draft.content.projects = [{ ...draft.content.work[0]!, itemId: entryId, title, bullets: original }];
      });
      if (sample.touch) await page.getByRole("button", { name: "预览", exact: true }).tap();
      const pane = page.getByRole("region", { name: "实时预览滚动区" });
      const point = pane.locator(".pp-sheets [data-paper-point]").filter({ hasText: "READBACK37" });
      const position = () => point.evaluate(node => {
        const stage = node.closest<HTMLElement>(".rs2-preview-stage")!;
        const view = stage.getBoundingClientRect();
        const rect = node.getBoundingClientRect();
        return {
          page: Number(node.closest<HTMLElement>("[data-page]")!.dataset.page),
          offset: rect.top - view.top,
          height: rect.height,
          viewportHeight: stage.clientHeight,
          scroll: stage.scrollTop,
          documentScroll: window.scrollY,
          visible: rect.bottom > view.top && rect.top < view.bottom,
        };
      });
      await point.scrollIntoViewIfNeeded();
      const before = await position();
      expect(before.page).toBeGreaterThan(1);
      if (sample.touch) {
        await point.tap();
        await page.getByRole("button", { name: "编辑纸面所选：" + title }).tap();
      } else {
        await point.click();
      }
      const field = page.locator(`[data-editor-entry="${entryId}"]`).getByRole("textbox", { name: "要点（每行一条）" });
      await field.fill([...added, ...updated].join("\n"));
      const back = page.getByRole("button", { name: sample.touch ? "返回纸面" : "返回全部内容" });
      if (sample.touch) await back.tap();
      else await back.click();
      await expect.poll(async () => (await position()).page).toBeGreaterThan(before.page + 1);
      const after = await position();
      await writeFile(info.outputPath("repagination-return.json"), JSON.stringify({ paper: sample.paper, before, after }, null, 2));
      await expect(point).toBeInViewport({ ratio: .2 });
      await expect(sample.touch ? page.getByRole("button", { name: "编辑纸面所选：" + title }) : pane).toBeFocused();
      expect(Math.abs(after.offset - before.offset)).toBeLessThanOrEqual(5);
      expect(after.documentScroll).toBe(before.documentScroll);
      await page.screenshot({ path: info.outputPath("return-to-reading-position.png") });
      const bytes = await exportPdf(page, info, "return-after-repagination-" + sample.paper);
      if (sample.touch) expect(pdfText(bytes)).toContain("手机回看补充了验收记录。");
      expect(pdfText(bytes).match(/(?:READBACK|NEWPREFIX)\d{2}/g)).toEqual(
        [...added, ...original].map(text => text.split(" ")[0]),
      );
    });
  });
}

test("leadership statistics stay ahead of a continued work entry in the A4 PDF", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const markers = Array.from({ length: 58 }, (_, i) => String(i + 1).padStart(2, "0"));
  await seed(page, 2, draft => {
    const source = { ...draft.content.work[0]!, subtitle: "", startDate: null, endDate: null, current: false, keywords: [] };
    draft.content.basics = {
      ...draft.content.basics,
      fullName: "陆知行 Alex Lu", headline: "产品数据工程师 Data Engineer",
      email: null, phone: null, location: null,
      summary: "青石校验 **原始** [括号]。 SummaryTrace review records. 交付与归档验证真实字段。",
      links: [{ label: "作品集 Portfolio", url: "https://example.invalid/format-matrix/contact" }],
    };
    draft.content.work = [{ ...source, title: "数据平台 Data Platform", bullets: [
      "WORKSTABLE English review evidence for published handover.",
      "复核专记 双人签收与后续归档。",
      "样本交接 WORKANCHOR 对照原文。 Known source wording remains searchable.",
      ...markers.map(n => "册录" + n + " 校核交付依据与变更记录。 LEADPOINT" + n + " Reconciled release evidence and archived notes."),
    ] }];
    draft.content.projects = [
      { ...draft.content.projects[0]!, title: "档案项目 Records Project", bullets: ["项目原文 PROJECTANCHOR", "复核节省 30 分钟 CASEMETRIC，保留原始指标。"] },
      { ...source, itemId: "13000000-0000-4000-8000-000000000096", title: "追加项目 Supplement", bullets: ["SECONDPROJECT 归档补充说明。"] },
    ];
    draft.content.languages = [];
    draft.presentation = {
      templateId: "lead-vista", paper: "A4", appearance: { density: "standard" },
      sectionOrder: ["basics", "summary", "work", "projects"], hiddenSections: [],
    };
  });

  const sheets = page.locator(".pp-sheets .resume-page");
  const stats = page.getByRole("group", { name: "领导力速览" });
  await expect(stats).toHaveCount(1);
  await expect(sheets.first()).toContainText("LEADPOINT01");
  await expect(sheets.nth(1)).toContainText("LEADPOINT58");
  const first = (await sheets.first().textContent())!;
  expect(first.indexOf("段任职")).toBeLessThan(first.indexOf("青石校验"));

  // A template can place a numbered suffix in a separate PDF text run.
  const text = pdfText(await exportPdf(page, info, "leadership-ordered-a4")).replace(/\s+/gu, "");
  expect(text).toContain("段任职");
  expect(text).toContain("青石校验");
  expect(text.indexOf("段任职")).toBeLessThan(text.indexOf("青石校验"));
  expect(text.match(/LEADPOINT\d{2}/g)).toEqual(markers.map(n => "LEADPOINT" + n));
});

test("splitter clamps both pointer directions and clears cancel, blur and navigation capture", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await seed(page, 2);
  const splitter = page.getByRole("separator", { name: "编辑与预览分栏" });
  const workspace = page.locator(".rs2-workspace");
  const begin = async () => { const box = (await splitter.boundingBox())!; await page.mouse.move(box.x + box.width / 2, box.y + 100); await page.mouse.down(); return box; };
  const host = (await workspace.boundingBox())!;
  let box = await begin(); await page.mouse.move(host.x + host.width - 2, box.y + 100, { steps: 8 }); await page.mouse.up();
  await expect(splitter).toHaveAttribute("aria-valuenow", (await splitter.getAttribute("aria-valuemax"))!);
  box = await begin(); await page.mouse.move(host.x + 2, box.y + 100, { steps: 8 }); await page.mouse.up();
  await expect(splitter).toHaveAttribute("aria-valuenow", (await splitter.getAttribute("aria-valuemin"))!);
  await openEditorMenuAction(page, "简历操作", "重置布局");
  const initial = (await splitter.getAttribute("aria-valuenow"))!;
  box = await begin(); await page.mouse.move(box.x + 60, box.y + 100, { steps: 5 });
  await splitter.dispatchEvent("pointercancel", { pointerId: 1 }); await page.mouse.up();
  await expect(splitter).toHaveAttribute("aria-valuenow", initial); await expect(workspace).not.toHaveAttribute("data-resizing");
  box = await begin(); await page.mouse.move(box.x + 60, box.y + 100, { steps: 5 });
  await page.evaluate(() => window.dispatchEvent(new Event("blur"))); await page.mouse.up();
  await expect(splitter).toHaveAttribute("aria-valuenow", initial); await expect(workspace).not.toHaveAttribute("data-resizing");
  await begin(); await page.goto("/app/resumes"); await page.mouse.up();
  await expect(page.getByRole("heading", { name: "简历资产库" })).toBeVisible();
  await expect(page.locator("[data-resizing]")).toHaveCount(0);
  await page.goto(`/app/resumes/${ID}/edit`); await expect(splitter).toBeVisible();
  await splitter.press("ArrowRight"); await expect(workspace).not.toHaveAttribute("data-resizing");
});

for (const width of [1440, 390]) {
  test(`trial footer keyboard actions keep visible focus at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    await seed(page, 2);
    const before = (await rows<Resume>(page, "resumes"))[0]!;
    await openEditorDesign(page, "模板");
    const inspector = page.getByRole("complementary", { name: "样式快捷栏" });
    const template = inspector.getByRole("button", { name: "试穿作品集式简历（陶土配色）", exact: true });
    const collapse = page.getByRole("button", { name: "收起纸面", exact: true });
    const activeTab = inspector.getByRole("button", { name: "模板", exact: true });
    await template.click();
    await expect(inspector.getByRole("button", { name: "取消试穿", exact: true })).toBeEnabled();
    if (width === 390) await page.getByRole("button", { name: "展开纸面", exact: true }).click();
    const cancel = inspector.getByRole("button", { name: "取消试穿", exact: true });
    await cancel.focus();
    const scrollBefore = await page.evaluate(() => window.scrollY);
    await cancel.press("Enter");
    await expect(width === 390 ? collapse : activeTab).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore);
    expect((await rows<Resume>(page, "resumes"))[0]).toEqual(before);
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toBeVisible();
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);

    if (width === 390) await collapse.click();
    await template.click();
    const apply = inspector.getByRole("button", { name: "应用样式", exact: true });
    await expect(apply).toBeEnabled();
    if (width === 390) await page.getByRole("button", { name: "展开纸面", exact: true }).click();
    await apply.focus();
    await apply.press("Enter");
    await expect(width === 390 ? collapse : activeTab).toBeFocused();
    await expect.poll(async () => (await rows<Resume>(page, "resumes"))[0]!.presentation.templateId).not.toBe(before.presentation.templateId);
    expect((await rows<Resume>(page, "resumes"))[0]!.content).toEqual(before.content);
    await page.keyboard.press("Escape");
    await expect(inspector).toBeHidden();
    await expect(page.getByRole("button", { name: "排版", exact: true })).toBeFocused();
  });
}

test("all template candidates are zero-write; apply, undo, save and reload preserve facts", async ({ page }, info) => {
  await page.setViewportSize({ width: 1920, height: 1080 }); const master = await seed(page);
  const before = (await rows<Resume>(page, "resumes"))[0]!;
  const pages = await page.locator(".pp-sheets .resume-page").count();
  await page.screenshot({ path: info.outputPath("default.png") });
  await expect(page.getByTestId("asset-identity")).toHaveText("母版");
  await openEditorDesign(page, "模板");
  const cards = page.locator("[data-template-card]"); await expect(cards).toHaveCount(22);
  for (const card of await cards.all()) {
    await card.click();
    const paper = page.locator(".rs2-preview-stage .pp-sheets");
    await expect(paper.locator('[data-paper-section="basics"] h1')).toHaveCount(1);
    await expect(paper.locator('[data-paper-section="summary"]').first()).toBeAttached();
    await expect(paper.locator(`[data-paper-section="projects"] [data-paper-entry="${master.content.projects[0]!.itemId}"]`).first()).toBeAttached();
  }
  const options = page.locator(".rs2-style-inspector__body");
  const templateScroll = await options.evaluate(element => element.scrollTop);
  expect(templateScroll).toBeGreaterThan(0);
  await openEditorDesign(page, "样式");
  await expect(page.getByRole("group", { name: "纸张与适页", exact: true })).toBeVisible();
  await expect(cards).toHaveCount(0);
  await openEditorDesign(page, "模板");
  await expect.poll(() => options.evaluate(element => element.scrollTop)).toBe(templateScroll);
  expect((await rows<Resume>(page, "resumes"))[0]).toEqual(before);
  await expect(page.getByRole("button", { name: "导出 PDF", exact: true })).toBeDisabled();
  await page.screenshot({ path: info.outputPath("template-trying.png") });
  await page.getByRole("button", { name: "取消试穿", exact: true }).click();
  expect((await rows<Resume>(page, "resumes"))[0]).toEqual(before);
  await page.screenshot({ path: info.outputPath("template-cancelled.png") });
  await page.getByRole("button", { name: "关闭样式快捷栏" }).click();
  await expect(page.locator(".pp-sheets .resume-page")).toHaveCount(pages);
  await openEditorDesign(page, "模板");
  await page.getByRole("button", { name: /试穿技档清单/ }).click();
  await page.getByRole("button", { name: "应用样式", exact: true }).click();
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
  const applied = (await rows<Resume>(page, "resumes"))[0]!; expect(applied.content).toEqual(before.content); expect(applied.meta.revision).toBe(before.meta.revision + 1);
  await page.getByRole("button", { name: "关闭样式快捷栏" }).click();
  await page.getByRole("button", { name: /^撤销/ }).click();
  await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
  expect((await rows<Resume>(page, "resumes"))[0]!.presentation).toEqual(before.presentation);
  await page.reload(); await expect(page.getByRole("complementary", { name: "样式快捷栏" })).toHaveCount(0);
  expect((await rows<Resume>(page, "resumes"))[0]!.content).toEqual(before.content);
});

for (const width of [1440, 390]) {
  test(`design shelf shows a complete paper and filters current templates at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 1440 ? 900 : 844 });
    await seed(page, 2);
    const before = (await rows<Resume>(page, "resumes"))[0]!;
    await openEditorDesign(page, "模板");
    const shelf = page.getByRole("complementary", { name: "样式快捷栏" });
    const stage = page.getByRole("region", { name: "实时预览滚动区" });
    const sheet = stage.locator(".pp-sheets .resume-page").first();
    await expect(page.getByRole("button", { name: "适合整页" })).toHaveAttribute("aria-pressed", "true");
    await shelf.getByLabel("按栏数筛选模板").selectOption("2");
    await shelf.getByLabel("按用途筛选模板").selectOption("creative-product");
    await shelf.getByLabel("按 ATS 风险筛选模板").selectOption("medium");
    const candidates = shelf.locator("[data-template-card]");
    expect(await candidates.count()).toBeGreaterThanOrEqual(2);
    expect(await candidates.count()).toBeLessThan(22);
    const fitsInside = async () => {
      const [visibleStage, pageBox, shelfBox] = await Promise.all([stage.boundingBox(), sheet.boundingBox(), shelf.boundingBox()]);
      if (!visibleStage || !pageBox || !shelfBox) return false;
      const inside = pageBox.x >= visibleStage.x && pageBox.x + pageBox.width <= visibleStage.x + visibleStage.width + 1 &&
        pageBox.y >= visibleStage.y && pageBox.y + pageBox.height <= visibleStage.y + visibleStage.height + 1;
      return inside && (width === 1440 ? shelfBox.x >= visibleStage.x + visibleStage.width - 1 : shelfBox.y >= visibleStage.y + visibleStage.height - 1);
    };
    for (const [title, result] of [
      ["试穿作品集式简历（白底）", "white"],
      ["试穿作品集式简历（陶土配色）", "clay"],
    ]) {
      await shelf.getByRole("button", { name: title, exact: true }).click();
      await expect(sheet.locator(`[data-designer-portfolio="${result}"]`)).toBeAttached();
      await expect.poll(fitsInside).toBe(true);
      await expect.poll(() => sheet.locator("h1").evaluate(heading => {
        const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const text = walker.currentNode as Text;
          const start = text.data.indexOf("Alex Chen");
          if (start < 0) continue;
          const range = document.createRange();
          range.setStart(text, start);
          range.setEnd(text, start + "Alex Chen".length);
          return new Set(Array.from(range.getClientRects(), rect => Math.round(rect.top))).size;
        }
        return 0;
      })).toBe(1);
      await page.screenshot({ path: info.outputPath(`full-paper-${result}.png`) });
    }
    await expect(shelf.getByRole("status")).toContainText("作品集式简历（陶土配色）");
    if (width === 390) {
      let compactWidth = 0;
      await expect.poll(async () => {
        compactWidth = (await sheet.boundingBox())?.width ?? 0;
        return compactWidth;
      }).toBeGreaterThan(0);
      await page.getByRole("button", { name: "展开纸面" }).click();
      await expect.poll(async () => (await sheet.boundingBox())?.width ?? 0).toBeGreaterThan(Math.max(280, compactWidth * 1.5));
      await expect.poll(fitsInside).toBe(true);
      await expect(page.getByRole("status", { name: "纸面状态" })).toBeInViewport({ ratio: 1 });
      await expect(shelf.getByRole("button", { name: "应用样式", exact: true })).toBeInViewport({ ratio: 1 });
      await expect(shelf.getByRole("button", { name: "取消试穿", exact: true })).toBeInViewport({ ratio: 1 });
      await page.screenshot({ path: info.outputPath("phone-paper-expanded.png") });
      await page.setViewportSize({ width: 320, height: 740 });
      await expect.poll(async () => (await sheet.boundingBox())?.width ?? 0).toBeGreaterThan(230);
      await expect.poll(fitsInside).toBe(true);
      await shelf.getByRole("button", { name: "应用样式", exact: true }).click({ trial: true });
      await page.screenshot({ path: info.outputPath("narrow-paper-expanded.png") });
      await page.setViewportSize({ width, height: 844 });
      await page.getByRole("button", { name: "收起纸面" }).click();
      const tasks = page.getByRole("navigation", { name: "简历工作区视图", exact: true });
      await expect(tasks).toBeInViewport({ ratio: 1 });
      await expect(tasks.getByRole("button", { name: "排版", exact: true })).toHaveAttribute("aria-pressed", "true");
    }
    expect((await rows<Resume>(page, "resumes"))[0]).toEqual(before);
    await shelf.getByRole("button", { name: "取消试穿" }).click();
    await expect(sheet.locator("[data-designer-portfolio]")).toHaveCount(0);
    expect((await rows<Resume>(page, "resumes"))[0]).toEqual(before);
    await shelf.getByRole("button", { name: "关闭样式快捷栏" }).click();
    await expect(page.getByRole("button", { name: "排版", exact: true })).toBeFocused();
  });
}

test("作品集式简历试穿、保存并导出带宋体和对应色块的矢量 PDF", async ({ page }, info) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  const master = mixedMaster();
  master.meta.id = ID;
  master.content.basics.fullName = "周映宁";
  const url = "https://portfolio.example.invalid/zhou";
  const result = "14 → 8 分钟　单次巡检用时中位数";
  master.content.basics.links = [{ label: "作品集", url }];
  master.content.projects[0]!.bullets = ["整合巡检流程，验证离线草稿。", result];
  await seedMaster(page, master);

  for (const [template, name, variant, paper] of [
    ["designer-portfolio", "作品集式简历（白底）", "white", "A4"],
    ["designer-portfolio-clay", "作品集式简历（陶土配色）", "clay", "Letter"],
  ] as const) {
    await page.goto(`/app/resumes/${ID}/edit`);
    await openEditorDesign(page, "模板");
    await page.getByRole("button", { name: `试穿${name}`, exact: true }).click();
    await expect(page.locator(`.pp-sheets [data-designer-portfolio="${variant}"]`).first()).toBeAttached();
    expect((await rows<Resume>(page, "resumes"))[0]!.presentation.templateId).not.toBe(template);
    await openEditorDesign(page, "样式");
    await page.getByRole("combobox", { name: "纸张", exact: true }).selectOption(paper);
    await page.getByRole("button", { name: "应用样式", exact: true }).click();
    await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
    const saved = (await rows<Resume>(page, "resumes"))[0]!;
    expect(saved.presentation).toMatchObject({ templateId: template, paper });
    expect(saved.content).toEqual(master.content);

    await page.goto(`/app/resumes/${ID}/preview`);
    const preview = page.locator(`.pp-sheets [data-designer-portfolio="${variant}"]`).first();
    await expect(preview.getByRole("heading", { name: "周映宁" })).toHaveCSS("font-family", /JDLens Noto Serif SC/);
    await expect(preview.locator("[data-portfolio-result]")).toHaveCSS("background-color", variant === "clay" ? "rgb(243, 231, 223)" : "rgba(0, 0, 0, 0)");
    const bytes = await exportPdf(page, info, `designer-portfolio-${variant}`);
    const pdf = bytes.toString("latin1");
    expect(pdf).toContain("/BaseFont /JDLENS+NotoSerifSC-SemiBold");
    expect(pdf).toMatch(/BT \/F3 \d/);
    expect(pdf).toContain(paper === "A4" ? "/MediaBox [0 0 595.28 841.89]" : "/MediaBox [0 0 612 792]");
    expect(pdf).not.toContain("/Subtype /Image");
    expect(pdf.includes("0.412 0.235 0.192 rg")).toBe(variant === "clay");
    const compact = (value: string) => value.replace(/\s/g, "");
    const extracted = compact(pdfText(bytes));
    expect(extracted).toContain(compact(result));
    expect(extracted.split(url)).toHaveLength(2);
  }
});

for (const [template, paper] of [["墨线 ATS", "A4"], ["技档清单", "Letter"]] as const) test(`formal style reaches real ${template} ${paper} PDF with all facts`, async ({ page }, info) => {
  await page.setViewportSize({ width: 1920, height: 1080 }); await seed(page);
  const before = (await rows<Resume>(page, "resumes"))[0]!;
  await openEditorDesign(page, "模板"); await page.getByRole("button", { name: `试穿${template}`, exact: true }).click();
  await openEditorDesign(page, "样式");
  await page.getByRole("combobox", { name: "字体", exact: true }).selectOption("noto-sans-sc");
  await page.getByRole("combobox", { name: "字号", exact: true }).selectOption("13");
  await page.getByRole("combobox", { name: "行距", exact: true }).selectOption("1.7");
  await page.getByRole("combobox", { name: "模块间距", exact: true }).selectOption("1.2");
  await page.getByRole("combobox", { name: "页边距", exact: true }).selectOption("18");
  await page.getByRole("combobox", { name: "主题色", exact: true }).selectOption("#24489c");
  await page.getByRole("combobox", { name: "纸张", exact: true }).selectOption(paper);
  await page.getByRole("combobox", { name: "预览密度", exact: true }).selectOption("standard");
  await expect.poll(() => page.locator(".pp-sheets .resume-page").first().evaluate(el => parseFloat(getComputedStyle(el).paddingTop))).toBeCloseTo(68.03, 1);
  await expect(page.locator(".pp-sheets h1").first()).toHaveCSS("color", "rgb(36, 72, 156)");
  await page.screenshot({ path: info.outputPath("style-inspector-open.png") });
  await page.getByRole("button", { name: "应用样式", exact: true }).click(); await expect(page.locator(".rs2-save-state")).toHaveText("已保存");
  const stored = (await rows<Resume>(page, "resumes"))[0]!; expect(stored.content).toEqual(before.content); expect(stored.meta.revision).toBe(before.meta.revision + 1);
  await page.getByRole("button", { name: "关闭样式快捷栏" }).click();
  await page.getByRole("link", { name: "独立预览", exact: true }).click();
  await expect(page.locator(".pp-sheets .resume-page").first()).toBeVisible();
  await expect(page.locator(".pp-root")).toHaveAttribute("data-density", "standard");
  await expect(page.locator(".pp-sheets h1").first()).toHaveCSS("font-family", '"JDLens Noto Sans SC", "JDLens Han Sans", sans-serif');
  expect(await page.locator(".pp-sheets").evaluate(root => Array.from(root.querySelectorAll("h2")).filter(heading => {
    const list = heading.parentElement?.querySelector(":scope > ol");
    return list && list.children.length === 0;
  }).map(heading => heading.textContent))).toEqual([]);
  await page.getByRole("button", { name: "版式检查", exact: true }).click();
  await info.attach("style-layout-check", { body: JSON.stringify(await page.evaluate(() => ({ issues: document.querySelector('[aria-label="布局检查"]')?.textContent, pages: Array.from(document.querySelectorAll<HTMLElement>(".pp-sheets .resume-page")).map(sheet => {
    const inner = sheet.querySelector<HTMLElement>("article")!; const top = inner.getBoundingClientRect().top, bottom = top + inner.clientHeight;
    return { page: sheet.dataset.page, top, bottom, height: inner.clientHeight, width: sheet.clientWidth, scrollWidth: sheet.scrollWidth, overflow: Array.from(inner.querySelectorAll<HTMLElement>("*")).filter(el => el.getBoundingClientRect().bottom > bottom + 1).map(el => ({ tag: el.tagName, class: el.className, text: el.textContent?.slice(0, 60), top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom, marginTop: getComputedStyle(el).marginTop })) };
  }) })), null, 2), contentType: "application/json" });
  await expect(page.getByRole("button", { name: "导出 PDF", exact: true })).toBeEnabled();
  const count = await page.locator(".pp-sheets .resume-page").count();
  const bytes = await exportPdf(page, info, `styled-${paper}`);
  expect([...bytes.toString("latin1").matchAll(/\/Type\s*\/Page\b/g)]).toHaveLength(count);
  expect(bytes.toString("latin1")).toContain("0.141 0.282 0.612 rg");
  const box = bytes.toString("latin1").match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/)!;
  expect(Number(box[1])).toBeCloseTo(paper === "A4" ? 595.28 : 612, 0); expect(Number(box[2])).toBeCloseTo(paper === "A4" ? 841.89 : 792, 0);
  const extracted = pdfText(bytes); expect(extracted).toContain("组装用户"); expect(extracted).toContain("Alex Chen");
  const continuous = extracted.replace(/\n/g, "");
  for (let index = 1; index <= 12; index++) {
    expect(continuous).toContain(`多页事实 ${index}`);
    for (let bullet = 1; bullet <= 5; bullet++) expect(continuous).toContain(`事实 ${index}-${bullet}`);
  }
  for (const fact of ["合成大学", "工程项目", "TypeScript", "英语 English"]) expect(continuous).toContain(fact);
  await page.locator(".pp-sheets .resume-page").first().screenshot({ path: info.outputPath(`styled-${paper}.png`) });
});

for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }, { width: 768, height: 1024 }, { width: 390, height: 844 }]) test(`workspace responsive ${viewport.width} with keyboard style close`, async ({ page }, info) => {
  await page.setViewportSize(viewport); await page.emulateMedia({ reducedMotion: "reduce" }); await seed(page, 2);
  if (viewport.width < 1280) await page.getByRole("button", { name: "预览", exact: true }).click();
  await expect(page.getByRole("region", { name: "实时预览滚动区" })).toBeVisible();
  const button = page.getByRole("button", { name: "排版", exact: true }); await button.focus(); await button.press("Enter");
  await expect(page.getByRole("complementary", { name: "样式快捷栏" })).toBeVisible(); await page.keyboard.press("Escape"); await expect(button).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  await page.screenshot({ path: info.outputPath(`workspace-${viewport.width}.png`) });
  if (viewport.width === 1440) expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()).violations).toEqual([]);
});

test("125 percent equivalent uses a 1536 CSS pixel viewport and 1.25 device scale", async ({ browser }, info) => {
  const context = await browser.newContext({ viewport: { width: 1536, height: 864 }, deviceScaleFactor: 1.25, baseURL: "http://127.0.0.1:3100", locale: "zh-CN", serviceWorkers: "block" });
  try {
    const page = await context.newPage(); await seed(page, 2);
    expect(await page.evaluate(() => devicePixelRatio)).toBe(1.25);
    await expect(page.getByRole("separator", { name: "编辑与预览分栏" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    await page.screenshot({ path: info.outputPath("workspace-125-percent-equivalent.png") });
  } finally { await context.close(); }
});

export { seed as seedWorkspaceResume, coordinates as workspaceCoordinates, ID as WORKSPACE_RESUME_ID };
