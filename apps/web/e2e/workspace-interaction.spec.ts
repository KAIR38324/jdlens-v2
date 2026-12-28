import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { Application } from "@jdlens/contract-client/generated/current";

test.use({ serviceWorkers: "block", viewport: { width: 1440, height: 900 } });
const sidebar = (page: Page) => page.locator(".jd-app-sidebar");

async function seedApplications(page: Page, count: number) {
  await page.goto("/app/applications");
  await expect(page.getByLabel("搜索投递")).toBeVisible();
  const fixture = JSON.parse(readFileSync("../../packages/contracts/fixtures/v2.1/application-custom.json", "utf8")) as Application;
  const rows = Array.from({ length: count }, (_, index) => {
    const app = structuredClone(fixture);
    app.meta.id = "ba000000-0000-4000-8000-" + String(index).padStart(12, "0");
    app.meta.updatedAt = new Date(Date.UTC(2026, 9, 1) - index * 60_000).toISOString();
    app.company = "合成公司" + String(index).padStart(4, "0");
    app.position = "产品设计师";
    app.customResumeId = null;
    app.customResumeSnapshot!.deleted = true;
    return { ...app, ...app.meta };
  });
  await page.evaluate(async items => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction("applications", "readwrite");
        for (const row of items) tx.objectStore("applications").put(row);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } finally { db.close(); }
  }, rows);
  await page.reload();
  await expect(page.getByRole("table", { name: "投递表格" })).toBeVisible();
}

test("a late navigation cannot take over the last selection or allow actions on the old page", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/app/jds?**", async route => { await held; await route.continue().catch(() => {}); });
  await page.goto("/app");
  const nav = sidebar(page);
  const surface = page.locator(".jd-route-surface");
  const old = page.getByRole("link", { name: "新建母版简历" });
  await expect(old).toBeVisible();
  const box = await old.boundingBox();
  try {
    await nav.getByRole("link", { name: "JD", exact: true }).click();
    await expect(nav.locator("[data-selected]")).toHaveText("JD");
    await expect(surface).toHaveAttribute("inert", "");
    await expect(surface).toHaveCSS("opacity", "1");
    await expect(surface.locator("h1")).toHaveText("总览");
    await expect(page.getByText("正在打开JD…")).toBeVisible();
    await page.mouse.click(box!.x + 10, box!.y + 10);
    await expect(page).toHaveURL(/\/app$/);
    await nav.getByRole("link", { name: "投递", exact: true }).click();
    await expect(page.getByRole("heading", { name: "投递管理" })).toBeVisible();
  } finally { release(); }
  await page.waitForLoadState("networkidle");
  await expect(page).toHaveURL(/\/app\/applications$/);
  await expect(nav.locator("[data-selected]")).toHaveText("投递");
  await expect(surface).not.toHaveAttribute("inert", "");
  await expect(page.locator(".desk-route-progress")).toHaveCount(0);
});

test("collapsed layout settings stay reachable in a short viewport", async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 360 });
  await page.goto("/app");
  const nav = sidebar(page);
  await nav.getByRole("button", { name: "收起侧栏" }).click();
  const layout = nav.getByRole("button", { name: "工作台布局" });
  await layout.press("ArrowUp");
  const reset = nav.getByRole("button", { name: "恢复默认布局" });
  await expect(reset).toBeFocused();
  await expect(reset).toBeInViewport({ ratio: 0.99 });
  await reset.press("Home");
  const first = nav.getByRole("button", { name: "紧凑密度" });
  await expect(first).toBeFocused();
  await expect(first).toBeInViewport({ ratio: 0.99 });
  await first.press("Escape");
  await expect(layout).toBeFocused();
  await expect(first).toBeHidden();
});

test("status feedback uses a uniform surface and keeps undo available in reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedApplications(page, 1);
  const select = page.getByLabel("状态：合成公司0000").first();
  const previous = await select.inputValue();
  await select.selectOption(previous === "interview" ? "applied" : "interview");
  const toast = page.locator(".jd-toast").filter({ hasText: "撤销" });
  await expect(toast).toBeVisible();
  await expect(toast).toHaveCSS("background-image", "none");
  await expect(toast).toHaveCSS("background-color", "rgb(32, 34, 39)");
  await toast.getByRole("button", { name: "撤销" }).click();
  await expect(select).toHaveValue(previous);
});

test("keyboard navigation, density and sidebar width survive collapse and reload", async ({ page }) => {
  await page.goto("/app");
  const nav = sidebar(page);
  const resize = page.getByRole("separator", { name: "调整侧栏宽度" });
  await resize.press("ArrowRight");
  await expect(resize).toHaveAttribute("aria-valuenow", "248");
  await nav.getByRole("button", { name: "工作台布局" }).press("ArrowDown");
  await expect(nav.getByRole("button", { name: "紧凑密度" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(nav.getByRole("link", { name: "总览" })).toHaveCSS("height", "36px");
  await nav.getByRole("button", { name: "收起侧栏" }).click();
  await page.reload();
  await expect(nav).toHaveCSS("width", "68px");
  await nav.getByRole("button", { name: "展开侧栏" }).click();
  await expect(nav).toHaveCSS("width", "248px");
  await expect(nav.getByRole("link", { name: "总览" })).toHaveCSS("height", "36px");
  await page.keyboard.press("Control+k");
  const field = page.getByRole("combobox", { name: "搜索页面和操作" });
  await expect(field).toBeFocused();
  await field.fill("投递");
  await field.press("ArrowDown");
  await expect(page.getByRole("option", { selected: true })).toHaveText("新增投递");
  await field.press("Enter");
  await expect(page.getByRole("dialog", { name: "新增投递" })).toBeVisible();
  await page.keyboard.press("Escape");
  const search = page.getByLabel("搜索投递");
  await search.press("Control+k");
  await expect(page.getByRole("dialog", { name: "快速跳转" })).toHaveCount(0);
});

test("create preserves partial input, protects a drag on the backdrop, and submits only once", async ({ page }) => {
  await page.goto("/app");
  await page.getByRole("link", { name: "去记录" }).click();
  const modal = page.getByRole("dialog", { name: "新增投递" });
  const company = modal.getByLabel(/^公司/);
  await expect(company).toBeFocused();
  await company.fill("白桦科技");
  const rect = await modal.boundingBox();
  await page.mouse.move(16, 16);
  await page.mouse.down();
  await page.mouse.move(rect!.x + 15, rect!.y + 12);
  await page.mouse.up();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await page.mouse.click(15, 16);
  const confirm = page.getByRole("dialog", { name: "放弃这次投递？" });
  await expect(confirm).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(confirm).toHaveCount(0);
  await expect(company).toHaveValue("白桦科技");
  await company.press("Control+Enter");
  await expect(modal.getByLabel(/^职位/)).toBeFocused();
  await modal.getByLabel(/^职位/).fill("设计师");
  await page.keyboard.press("Control+Enter");
  await expect(modal).toHaveCount(0);
  await expect(page.getByRole("button", { name: "打开详情：白桦科技" })).toBeVisible();
  await expect(page.getByText("共 1 条")).toBeVisible();
});

test("virtual rows match density and selection, then reset cleanly after filtering", async ({ page }) => {
  await seedApplications(page, 500);
  const table = page.getByRole("table", { name: "投递表格" });
  const rows = table.locator('[role="row"][aria-selected]');
  expect(await rows.count()).toBeLessThan(60);
  expect(await table.evaluate(element => element.scrollWidth - element.clientWidth)).toBe(0);
  for (const [mode, height] of [["标准", 44], ["紧凑", 36], ["宽松", 52]] as const) {
    await sidebar(page).getByRole("button", { name: "工作台布局" }).click();
    await page.getByRole("button", { name: mode + "密度" }).click();
    await expect(rows.first()).toHaveCSS("height", height + "px");
    await table.evaluate(el => { el.scrollTop = el.scrollHeight; });
    // The last mounted row can be recycled between resolving the locator
    // and reading its bounds. Read both rectangles within one browser task.
    await expect.poll(() => table.evaluate(el => {
      const rendered = el.querySelectorAll('[role="row"][aria-selected]');
      const last = rendered[rendered.length - 1];
      return last ? Math.abs(last.getBoundingClientRect().bottom - el.getBoundingClientRect().bottom) : Infinity;
    })).toBeLessThan(2);
  }
  await page.getByLabel("搜索投递").fill("不存在的岗位");
  await page.getByRole("button", { name: "清除搜索和筛选" }).click();
  await expect(page.getByLabel("搜索投递")).toBeFocused();
  await expect(table).toBeVisible();
  await expect(rows.first()).toBeInViewport();
});

test("detail restores the opener, protects event drafts and clears its URL before the exit finishes", async ({ page }) => {
  await seedApplications(page, 4);
  const opener = page.getByRole("button", { name: "打开详情：合成公司0000" });
  await opener.click();
  const panel = page.getByRole("complementary", { name: "投递详情：合成公司0000" });
  const event = panel.getByLabel("事件标题");
  await event.fill("面试复盘");
  await page.keyboard.press("Escape");
  const confirm = page.getByRole("dialog", { name: "放弃未保存的内容？" });
  await expect(confirm).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(event).toBeFocused();
  await expect(event).toHaveValue("面试复盘");
  await page.mouse.click(15, 15);
  await confirm.getByRole("button", { name: "放弃并关闭" }).click();
  expect(new URL(page.url()).searchParams.has("id")).toBe(false);
  await expect(opener).toBeFocused();
  await opener.click();
  await panel.getByRole("button", { name: "关闭详情" }).click();
  await page.reload();
  await expect(opener).toBeVisible();
  await expect(panel).toHaveCount(0);
});

test("dragging a sidebar can be cancelled, clamped and restored with a double click", async ({ page }) => {
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "总览" })).toBeVisible();
  const rail = sidebar(page);
  const grip = page.getByRole("separator", { name: "调整侧栏宽度" });
  await grip.hover();
  await page.mouse.down();
  await page.mouse.move(418, 260);
  await expect(rail).toHaveCSS("width", "304px");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(rail).toHaveCSS("width", "240px");
  await grip.hover();
  await page.mouse.down();
  await page.mouse.move(50, 340);
  await page.mouse.up();
  await expect(grip).toHaveAttribute("aria-valuenow", "196");
  await grip.dblclick();
  await expect(rail).toHaveCSS("width", "240px");
});

test("board menu is usable outside its clipping column and returns focus to the moved card", async ({ page }) => {
  await seedApplications(page, 1);
  await page.setViewportSize({ width: 390, height: 700 });
  await page.getByRole("tab", { name: "看板" }).click();
  const opener = page.getByRole("button", { name: "移动 合成公司0000 到…" });
  await opener.press("ArrowDown");
  const menu = page.getByRole("menu", { name: "移动 合成公司0000 到目标列" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitem").first()).toBeFocused();
  await expect.poll(() => menu.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const bottom = document.querySelector(".jd-app-sidebar")!.getBoundingClientRect().top;
    return rect.top >= 0 && rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= bottom &&
      element.contains(document.elementFromPoint(rect.left + 16, rect.bottom - 14));
  })).toBe(true);
  await page.keyboard.press("Escape");
  await expect(opener).toBeFocused();
  await opener.click();
  await menu.getByRole("menuitem", { name: "已投递", exact: true }).click();
  const moved = page.locator('[data-lane="applied"] [data-card-id]');
  await expect(moved).toBeFocused();
  await expect(moved).toBeInViewport();
  await page.keyboard.press("Control+ArrowLeft");
  await expect(page.locator('[data-lane="saved"] [data-card-id]')).toBeFocused();
});

test.describe("local day across the UTC month boundary", () => {
  test.use({ timezoneId: "Asia/Shanghai" });
  test("calendar has one keyboard date and restores it after dismissing a next step", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-10-31T18:30:00.000Z"));
    await seedApplications(page, 1);
    await page.getByRole("tab", { name: "日历" }).click();
    const grid = page.getByRole("grid", { name: "投递日历" });
    const dates = grid.locator(".desk-calendar-date");
    await expect(grid.locator('.desk-calendar-date[tabindex="0"]')).toHaveCount(1);
    await expect(grid.locator('[aria-current="date"]')).toHaveAccessibleName("2026-11-01：设定下一步");
    await grid.locator('[aria-current="date"]').press("ArrowDown");
    const next = grid.getByRole("button", { name: "2026-11-08：设定下一步" });
    await expect(next).toBeFocused();
    await next.press("Enter");
    await expect(page.getByRole("dialog", { name: /设定下一步.*2026-11-08/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(next).toBeFocused();
    await page.keyboard.press("Home");
    await expect(dates.nth(7)).toBeFocused();
    await page.getByRole("button", { name: "周", exact: true }).click();
    await expect(grid.getByRole("gridcell")).toHaveCount(7);
    await page.getByRole("button", { name: "日", exact: true }).click();
    await expect(grid.getByRole("gridcell")).toHaveCount(1);
    await page.getByRole("button", { name: "下一日", exact: true }).click();
    await expect(dates).toHaveAccessibleName("2026-11-02：设定下一步");
  });
});

test("a prevented leave also blocks a keyboard palette action", async ({ page }) => {
  await page.goto("/app");
  await page.getByRole("button", { name: "快速跳转" }).click();
  const field = page.getByRole("combobox", { name: "搜索页面和操作" });
  await field.fill("新建 JD");
  await page.evaluate(() => {
    document.addEventListener("click", event => {
      if (event.target instanceof Element && event.target.closest('a[href="/app/jds/new"]')) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, { capture: true, once: true });
  });
  await field.press("Enter");
  await expect(field).toBeFocused();
  await expect(page).toHaveURL(/\/app$/);
  await field.press("Enter");
  await expect(page.getByRole("heading", { name: "新建 JD" })).toBeVisible();
  await expect(field).toHaveCount(0);
});

test("switching table widths mounts just one set of records and keeps the next page accessible", async ({ page }) => {
  await seedApplications(page, 150);
  const cards = page.locator(".jd-application-mobile-record");
  const desktop = page.getByRole("table", { name: "投递表格" });
  await expect(cards).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(desktop).toBeHidden();
  await expect(cards).toHaveCount(24);
  await expect(page.locator('[role="table"] [data-application-open-id]')).toHaveCount(0);
  await cards.nth(23).scrollIntoViewIfNeeded();
  await expect(cards).toHaveCount(100);
  await page.getByRole("button", { name: "显示更多（剩余 50 条）" }).press("Enter");
  await expect(cards).toHaveCount(150);
  await expect(cards.nth(100).locator("[data-application-open-id]")).toBeFocused();
  await cards.last().scrollIntoViewIfNeeded();
  await expect(cards.last()).toBeInViewport();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(cards).toHaveCount(0);
  await expect(desktop).toBeVisible();
  await expect(desktop.locator("[data-application-open-id]").first()).toBeVisible();
});

test("narrow statistics retain every figure and column heading without horizontal scrolling", async ({ page }) => {
  await seedApplications(page, 8);
  await page.getByRole("tab", { name: "统计", exact: true }).click();
  const tables = page.locator(".desk-stat-breakdown");
  await expect(tables.getByRole("table", { name: "渠道转化明细" })).toBeVisible();
  await expect(tables.getByRole("table", { name: "阶段停留明细" })).toBeVisible();
  const rows = tables.locator("tbody tr");
  const figures = await rows.allTextContents();
  expect(figures.length).toBeGreaterThan(1);
  await page.setViewportSize({ width: 320, height: 660 });
  await expect(tables.getByRole("columnheader")).toHaveCount(8);
  await expect(rows).toHaveText(figures);
  await expect.poll(() => tables.evaluateAll(nodes => nodes.every(node => node.scrollWidth <= node.clientWidth + 1))).toBe(true);
});

test("a deep-linked drawer returns focus to the requested record beyond the initial window", async ({ page }) => {
  await seedApplications(page, 150);
  const id = "ba000000-0000-4000-8000-000000000125";
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/app/applications?view=table&id=" + id);
    const detail = page.getByRole("complementary", { name: "投递详情：合成公司0125" });
    await detail.getByRole("button", { name: "关闭详情" }).click();
    const opener = page.locator(`[data-application-open-id="${id}"]`);
    await expect(opener).toBeFocused();
    await expect(opener).toBeInViewport({ ratio: 1 });
    await expect.poll(() => opener.evaluate(el => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.left + r.width / 2, r.bottom - 4));
    })).toBe(true);
  }
});

test("resizing an open drawer restores focus to its equivalent mobile button", async ({ page }) => {
  await seedApplications(page, 8);
  await page.getByRole("button", { name: "打开详情：合成公司0002" }).click();
  const detail = page.getByRole("complementary", { name: "投递详情：合成公司0002" });
  await expect(detail).toBeVisible();
  await page.setViewportSize({ width: 390, height: 760 });
  await detail.getByRole("button", { name: "关闭详情" }).click();
  await expect(page.getByRole("button", { name: "合成公司0002 · 产品设计师" })).toBeFocused();
});

// A read/write transaction with no mutations keeps a local read waiting.
// This exercises the data handoff separately from a slow route/chunk fetch.
async function holdJdRead(page: Page) {
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const tx = db.transaction("jds", "readwrite");
    const store = tx.objectStore("jds");
    let released = false;
    const limit = performance.now() + 8_000;
    window.addEventListener("release-jds", () => { released = true; }, { once: true });
    tx.oncomplete = () => db.close();
    tx.onabort = () => db.close();
    await new Promise<void>(resolve => {
      const keepAlive = () => {
        store.count().onsuccess = () => {
          resolve();
          if (!released && performance.now() < limit) keepAlive();
        };
      };
      keepAlive();
    });
  });
}

for (const changeDestination of [false, true]) {
  test(`slow local reads keep the previous workspace visible until ${changeDestination ? "another page wins" : "the data arrives"}`, async ({ page }) => {
    await page.goto("/app");
    await expect(page.locator("#main h1")).toHaveText("总览");
    await holdJdRead(page);
    const content = page.locator(".jd-route-surface");
    try {
      await sidebar(page).getByRole("link", { name: "JD", exact: true }).click();
      await expect(page.locator(".desk-route-progress")).toBeVisible();
      await expect(content).toHaveAttribute("inert", "");
      await expect(content.locator("h1")).toHaveText("总览");
      await expect(content.locator(".jd-page-loading")).toHaveCount(0);
      if (changeDestination) {
        await sidebar(page).getByRole("link", { name: /帮助/ }).click();
        await expect(content.locator("h1")).toContainText("帮助", { timeout: 3000 });
      }
    } finally {
      await page.evaluate(() => { window.dispatchEvent(new Event("release-jds")); });
    }
    await expect(content.locator("h1")).toContainText(changeDestination ? "帮助" : "JD 库");
    await expect(content).not.toHaveAttribute("inert", "");
    await expect(page.locator(".desk-route-progress")).toHaveCount(0);
    await expect(sidebar(page).locator('[aria-current="page"]')).toHaveAttribute("href", changeDestination ? "/app/help" : "/app/jds");
  });
}

test("real choice controls dismiss one layer, preserve drafts and commit with the keyboard", async ({ page }) => {
  await page.goto("/app/applications");
  await page.getByRole("button", { name: "新增投递", exact: true }).first().click();
  const dialog = page.getByRole("dialog", { name: "新增投递" });
  const field = (name: string) => dialog.getByLabel(name, { exact: true });
  const variant = field("使用简历变体");
  await variant.click();
  const choices = page.locator('.jd-picker[data-state="open"]');
  await expect(choices.getByRole("option", { name: "不关联" })).toHaveAttribute("aria-selected", "true");
  await expect(choices.getByText("还没有可用的简历变体")).toBeVisible();
  await expect(variant).toHaveCSS("outline-style", "none");
  await page.keyboard.press("Escape");
  await expect(variant).toBeFocused();
  await expect(dialog).toBeVisible();
  const status = field("初始状态");
  const original = await status.inputValue();
  await status.press("Space");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  await expect(status).toHaveValue(original);
  await status.click();
  await page.mouse.click(8, 8);
  await expect(choices).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await status.click();
  await choices.getByRole("option", { name: "面试", exact: true }).click();
  await expect(status).toHaveValue("interview");
  const date = field("投递日期");
  await date.press("Alt+ArrowDown");
  await choices.getByRole("button", { name: "今天", exact: true }).click();
  const today = await date.inputValue();
  expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await date.click();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(date).not.toHaveValue(today);
  await expect(date).toBeFocused();
  await expect(dialog).toBeVisible();
});

test("compact touch fields keep a safe margin and honour reduced motion", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, serviceWorkers: "block", isMobile: true, hasTouch: true,
    viewport: { width: 320, height: 660 }, reducedMotion: "reduce" });
  try {
    const page = await context.newPage();
    await page.goto("/app/applications");
    await page.getByRole("button", { name: "新增投递", exact: true }).first().tap();
    const dialog = page.getByRole("dialog", { name: "新增投递" });
    for (const label of ["使用简历变体", "初始状态", "投递日期", "优先级"]) {
      await dialog.getByLabel(label, { exact: true }).tap();
      const menu = page.locator('.jd-picker[data-state="open"]');
      await expect(menu).toBeVisible();
      await expect.poll(() => menu.evaluate(node => {
        const r = node.getBoundingClientRect();
        return r.left >= 8 && r.top >= 8 && r.bottom <= innerHeight - 8 && r.right <= innerWidth - 8 &&
          node.scrollWidth <= node.clientWidth + 1 && !node.getAnimations().length;
      })).toBe(true);
      await page.keyboard.press("Escape");
      await expect(menu).toHaveCount(0);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  } finally { await context.close(); }
});

test("company marks connect table and board, then a drawer expands from the opener", async ({ page }) => {
  await seedApplications(page, 4);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.evaluate(() => {
    // Record lifecycle events, never individual animation frames.
    const watch = new MutationObserver(records => {
      if (records.some(change => [...change.addedNodes].some(node =>
        node instanceof HTMLElement && node.dataset.travel === "company"))) {
        document.body.dataset.sawTravel = "yes";
        watch.disconnect();
      }
    });
    watch.observe(document.body, { childList: true });
  });
  await page.getByRole("tab", { name: "看板" }).click();
  await expect(page.locator("body")).toHaveAttribute("data-saw-travel", "yes");
  await expect(page.locator("[data-travel]")).toHaveCount(0);
  const opener = page.locator("[data-application-open-id]:visible").first();
  await expect(opener.locator(".jd-object-mark")).toBeVisible();
  await opener.click();
  const panel = page.locator(".jd-application-drawer");
  await expect(panel).toHaveAttribute("data-motion", "shared");
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await expect(opener).toBeFocused();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("tab", { name: "表格" }).click();
  await expect(page.locator("[data-travel]")).toHaveCount(0);
  await opener.click();
  await expect(panel).toBeVisible();
  await expect(panel).not.toHaveAttribute("data-motion", "shared");
});
