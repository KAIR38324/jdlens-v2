import { expect, test, type Locator, type Page } from "@playwright/test";
import { mixedMaster } from "./resume-assembly-fixtures";
import { seedMaster } from "./resume-assembly-helper";

test.use({ serviceWorkers: "block" });
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
});

// Stretch the selection motion for deterministic sampling on slow CI machines.
// Neither the page lifecycle nor click/keyboard handling depends on its completion.
async function slowSelection(page: Page) {
  await page.addStyleTag({
    content: `
      :root, .jd-workspace { --jd-time-travel: 8000ms; }
      .jd-dialog-panel { --jd-time-control: 8000ms; --desk-modal: 8000ms; }
    `,
  });
}

async function sample(mark: Locator, at: number) {
  return mark.evaluate((element, time) => {
    const animation = element.getAnimations()[0];
    if (!animation) throw Error("Expected the active selection to be moving");
    animation.pause();
    animation.currentTime = time;
    const { x, y, width } = element.getBoundingClientRect();
    return { x, y, width };
  }, at);
}

for (const screen of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  test(`sidebar moves on the correct axis and keeps focus targets stationary at ${screen.width}px`, async ({ page }) => {
    await page.setViewportSize(screen);
    await page.goto("/app");
    await expect(page.getByRole("heading", { name: "总览", exact: true })).toBeVisible();
    await slowSelection(page);
    const nav = page.locator(".jd-app-sidebar");
    const before = await nav.locator('[aria-current="page"] .jd-selection-mark').boundingBox();
    const target = nav.locator('.jd-nav-link[href="/app/jds"]');
    const targetBox = await target.boundingBox();
    await target.click();
    await expect(target).toHaveAttribute("aria-current", "page");
    const mark = target.locator(".jd-selection-mark");
    const start = await sample(mark, 0);
    const middle = await sample(mark, 1200);
    const axis = screen.width < 768 ? "x" : "y";
    expect(start[axis]).toBeCloseTo(before![axis], 0);
    expect(middle[axis]).toBeGreaterThan(start[axis]);
    expect(middle[axis]).toBeLessThan(targetBox![axis]);
    expect(await target.boundingBox()).toEqual(targetBox);
    await expect(page.locator(".jd-route-surface")).toHaveCSS("opacity", "1");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect.poll(() => mark.evaluate(el => el.getAnimations().length)).toBe(0);
    expect((await mark.boundingBox())![axis]).toBeCloseTo(targetBox![axis], 0);
    await expect(mark).toHaveCSS("visibility", "visible");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test("a different-width filter can reverse in flight without snapping or losing keyboard access", async ({ page }) => {
  await page.goto("/app/resumes");
  const filters = page.getByRole("navigation", { name: "简历资产类型" });
  const choices = filters.getByRole("button");
  await expect(choices.first()).toHaveAttribute("aria-pressed", "true");
  await slowSelection(page);
  await choices.last().click();
  const oldMark = choices.last().locator(".jd-selection-mark");
  const interrupted = await sample(oldMark, 920);
  await choices.nth(1).press("Enter");
  const current = choices.nth(1);
  await expect(current).toHaveAttribute("aria-pressed", "true");
  await expect(current).toBeFocused();
  const start = await sample(current.locator(".jd-selection-mark"), 0);
  expect(start.x).toBeCloseTo(interrupted.x, 0);
  expect(start.width).toBeCloseTo(interrupted.width, 0);
  expect(await oldMark.evaluate(el => el.getAnimations().length)).toBe(0);
});

test("keyboard tabs, menu exit and dialog focus work with motion enabled", async ({ page }) => {
  await page.goto("/app/applications");
  await slowSelection(page);
  await page.getByRole("tab", { name: "表格" }).press("ArrowRight");
  const board = page.getByRole("tab", { name: "看板" });
  await expect(board).toBeFocused();
  await expect(board).toHaveAttribute("aria-selected", "true");
  await sample(board.locator(".jd-selection-mark"), 600);
  await expect(page.getByRole("tabpanel", { name: "看板" })).toBeVisible();

  await page.locator('.jd-app-sidebar a.jd-nav-link[href="/app/resumes"]').click();
  const menu = page.getByRole("button", { name: "导入简历", exact: true });
  await menu.click();
  const panel = page.locator(".jd-collection-menu--start .jd-work-menu__panel").first();
  await expect(panel).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(panel).toHaveAttribute("inert", "");
  await expect(panel).toBeHidden();

  await page.locator('.jd-app-sidebar a.jd-nav-link[href="/app/settings"]').click();
  const add = page.getByRole("button", { name: "新增配置" }).first();
  await add.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveCSS("animation-name", "jd-dialog");
  // A moving parent also moves every action inside it, delaying fast confirmation.
  const frames = await dialog.evaluate(el => {
    const animation = el.getAnimations().find(item => item instanceof CSSAnimation && item.animationName === "jd-dialog");
    const button = el.querySelector("button")!;
    if (!animation) throw Error("Missing dialog entry");
    animation.pause();
    return [0, 0.55, 1].map(fraction => {
      animation.currentTime = fraction * Number(animation.effect!.getTiming().duration);
      const { x, y, width, height } = button.getBoundingClientRect();
      return { x, y, width, height };
    });
  });
  expect(frames[0]).toEqual(frames[2]);
  expect(frames[1]).toEqual(frames[2]);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(add).toBeFocused();
});

test("wizard entry has direction, while typing leaves the active field mounted", async ({ page }) => {
  await page.goto("/app/resumes/new");
  const body = page.locator(".jd-resume-entry__content > :first-child");
  const name = page.getByLabel("母版名称");
  await name.fill("动效验收");
  await page.getByRole("button", { name: "下一步", exact: true }).click();
  await expect(body).toHaveCSS("--jd-offset-x", "30px");
  await page.getByRole("button", { name: "上一步", exact: true }).click();
  await expect(body).toHaveCSS("--jd-offset-x", "-30px");
  await expect(name).toHaveValue("动效验收");
  await name.focus();
  await body.evaluate(el => el.getAnimations().forEach(animation => animation.finish()));
  await name.pressSequentially("123");
  await expect(name).toBeFocused();
  expect(await body.evaluate(el => el.getAnimations().length)).toBe(0);
});

test("editor tools move independently of the measured document", async ({ page }) => {
  const master = mixedMaster(false);
  await seedMaster(page, master);
  await page.goto(`/app/resumes/${master.meta.id}/edit`);
  const views = page.getByRole("navigation", { name: "简历工作区视图" });
  await expect(views).toBeVisible();
  await slowSelection(page);
  await views.getByRole("button", { name: "排版", exact: true }).click();
  await sample(views.locator('[aria-pressed="true"] .jd-selection-mark'), 900);
  const tabs = page.getByRole("group", { name: "排版选项" });
  await tabs.locator('button[aria-pressed="false"]').click();
  await sample(tabs.locator('[aria-pressed="true"] .jd-selection-mark'), 800);
  const paper = page.locator(".resume-page:visible").first();
  await expect(paper).toBeVisible();
  expect(await paper.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test("landing, docs, privacy and extension handoff animate without the collection header", async ({ page }) => {
  for (const route of ["/", "/docs", "/privacy", "/app/jds/handoff?handoffId=not-a-uuid"]) {
    await page.goto(route);
    const heading = page.getByRole("heading", { level: 1 }).first();
    await expect(heading).toHaveCSS("animation-name", "jd-reveal");
    await expect(heading).toBeVisible();
  }
});

test("backup headings enter without fading the primary action or any of its ancestors", async ({ page }) => {
  await page.goto("/app");
  await page.addStyleTag({ content: ":root { --jd-time-content: 8000ms; }" });
  await page.locator('.jd-app-sidebar .jd-nav-link[href="/app/data"]').click();
  const action = page.getByRole("button", { name: "导出备份 ZIP" });
  await expect(action).toBeVisible();
  const opacity = await action.evaluate(el => {
    const values = [1];
    for (let node: Element | null = el; node; node = node.parentElement) {
      values.push(Number(getComputedStyle(node).opacity));
      for (const animation of node.getAnimations()) {
        if (!(animation.effect instanceof KeyframeEffect)) continue;
        for (const frame of animation.effect.getKeyframes()) values.push(Number(frame.opacity ?? 1));
      }
    }
    return Math.min(...values);
  });
  expect(opacity).toBe(1);
  await expect(page.locator(".jd-backup .grid h2").first()).toHaveCSS("animation-name", "jd-reveal");
});

test("a narrow scrollable dialog keeps the initial focus outline visible during entry", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/app/applications");
  const open = page.getByRole("button", { name: "新增投递", exact: true }).first();
  await open.click();
  const company = page.getByRole("dialog").getByRole("textbox").first();
  await expect(company).toBeFocused();
  const space = await company.evaluate(el => {
    const body = el.closest(".jd-application-create-dialog")!.parentElement!;
    const { left, right } = el.getBoundingClientRect();
    const start = body.getBoundingClientRect().left;
    const style = getComputedStyle(el);
    const ring = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
    return { ring, left: left - start, right: start + body.clientWidth - right, overflow: body.scrollWidth - body.clientWidth };
  });
  expect(space.ring).toBeGreaterThan(0);
  expect(space.left).toBeGreaterThanOrEqual(space.ring);
  expect(space.right).toBeGreaterThanOrEqual(space.ring);
  expect(space.overflow).toBe(0);
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
});

test("reduced motion keeps all selections and status available without starting effects", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/app");
  await page.locator('.jd-app-sidebar a.jd-nav-link[href="/app/resumes"]').click();
  await page.getByRole("navigation", { name: "简历资产类型" }).getByRole("button").last().click();
  await expect(page.locator('.jd-collection-segment[aria-pressed="true"] .jd-selection-mark')).toBeVisible();
  await page.getByRole("button", { name: "导入简历", exact: true }).click();
  await expect(page.getByText("导入可编辑文件", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

test("import menu keeps pointer and keyboard actions available after dismissal", async ({ page }) => {
  await page.goto("/app/resumes");
  const trigger = page.getByRole("button", { name: "导入简历", exact: true });
  const link = page.getByRole("link", { name: "导入文件", exact: true });
  await trigger.click();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(link).toBeHidden();
  await trigger.press("Enter");
  await page.keyboard.press("Tab");
  // WebKit may skip links during Tab navigation depending on keyboard preferences.
  await expect(page.locator(".jd-work-menu__panel :focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(link).toBeHidden();

  await trigger.click();
  await page.getByRole("heading", { name: "简历资产库" }).click();
  await expect(link).toBeHidden();
  await trigger.click();
  await page.getByRole("button", { name: "导入可编辑文件" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await link.click();
  await expect(page).toHaveURL(/\/app\/resumes\/import$/);
});
