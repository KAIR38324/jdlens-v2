import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { assertValid } from "@jdlens/contract-client";
import type { JD, Resume } from "@jdlens/contract-client/generated";
import { openEditorMenuAction } from "./editor-chrome";

// UX-only regression: only synthetic frozen-fixture writes. No AI calls,
// secret writes, real user data, or production test hooks.
test.use({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block" });

type Box = { x: number; y: number; width: number; height: number };
type Frame = {
  time: number; path: string; scrollY: number; overflow: number;
  skeletons: Box[]; columns: Box[]; paper: Box | null; outer: Box | null;
  metrics: Box | null; continuePanel: Box | null; heading: string | null;
  emptyStates: string[];
};
type ProbeWindow = Window & { __uxFrames?: Frame[] };

async function installFrameProbe(page: Page) {
  await page.addInitScript(() => {
    const probe = window as ProbeWindow;
    const frames: Frame[] = [];
    probe.__uxFrames = frames;
    const box = (element: Element | null): Box | null => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0 || getComputedStyle(element).visibility === "hidden") return null;
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    };
    const emptyTexts = ["还没有简历", "还没有 JD", "还没有投递", "暂无题目", "未配置 AI"];
    const sample = (time: number) => {
      const main = document.getElementById("main");
      const visibleText = main?.innerText ?? "";
      const outer = document.querySelector(".resume-zoom-outer");
      // Retain zero-height geometry as well: absolutely positioned paper can
      // be visible while its containing layout reserves no height.
      const outerRect = outer?.getBoundingClientRect();
      frames.push({
        time, path: location.pathname, scrollY: window.scrollY,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        skeletons: Array.from(document.querySelectorAll("#main .jd-skeleton")).map(box).filter((value): value is Box => value !== null),
        columns: Array.from(document.querySelectorAll(".rs2-workspace > *")).map(box).filter((value): value is Box => value !== null),
        paper: box(document.querySelector(".pp-sheets .resume-page")),
        outer: outerRect ? { x: outerRect.x, y: outerRect.y, width: outerRect.width, height: outerRect.height } : null,
        metrics: box(main?.querySelector("dl") ?? null),
        continuePanel: box(document.querySelector('[aria-label="继续上次任务"]')),
        heading: main?.querySelector("h1")?.textContent ?? null,
        emptyStates: emptyTexts.filter((text) => visibleText.includes(text)),
      });
      if (frames.length < 300) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
}

async function evidence(page: Page, info: TestInfo, label: string) {
  const frames = await page.evaluate(() => (window as ProbeWindow).__uxFrames ?? []);
  await info.attach(`${label}-frames`, { body: JSON.stringify(frames, null, 2), contentType: "application/json" });
  await page.screenshot({ path: info.outputPath(`${label}.png`), fullPage: false });
  return frames;
}

async function ready(page: Page) {
  await expect(page.locator("#main .jd-skeleton")).toHaveCount(0);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
  });
}

async function libraryScrollPosition(page: Page, setTop?: number) {
  return page.getByRole("list", { name: "简历列表" }).evaluate((list, top) => {
    let candidate = list.parentElement;
    while (candidate) {
      if (/(auto|scroll)/.test(getComputedStyle(candidate).overflowY) && candidate.scrollHeight > candidate.clientHeight) break;
      candidate = candidate.parentElement;
    }
    const owner = candidate ?? document.scrollingElement!;
    if (top !== undefined) owner.scrollTo({ top, behavior: "instant" });
    return { top: owner.scrollTop, owner: `${owner.tagName}#${owner.id}` };
  }, setTop);
}

async function seedAssets(page: Page, count = 1, longEditor = false) {
  await page.goto("/app/resumes");
  await expect(page.getByRole("heading", { name: "简历资产库" })).toBeVisible();
  const fixture = JSON.parse(readFileSync(new URL("../../../packages/contracts/fixtures/v2/common/zh-tech-resume.json", import.meta.url), "utf8")) as Resume;
  const now = "2026-10-09T02:00:00.000Z";
  const resumes = Array.from({ length: count }, (_, index) => {
    const resume = structuredClone(fixture);
    resume.meta = { ...resume.meta, id: randomUUID(), revision: 1, createdAt: now, updatedAt: now, archivedAt: null };
    resume.name = `UX 合成母版 ${String(index + 1).padStart(2, "0")}`;
    resume.presentation.templateId = "inkline-ats";
    if (longEditor) resume.content.work = Array.from({ length: 8 }, (_, i) => ({ ...structuredClone(fixture.content.work[0]!), itemId: randomUUID(), title: `合成公司 ${i + 1}` }));
    assertValid("Resume", resume);
    return resume;
  });
  const jd = JSON.parse(readFileSync(new URL("../../../packages/contracts/fixtures/v2/common/jd-complete.json", import.meta.url), "utf8")) as JD;
  jd.meta = { ...jd.meta, id: randomUUID(), revision: 1, createdAt: now, updatedAt: now };
  jd.title = "UX 合成岗位";
  assertValid("JD", jd);
  await page.evaluate(async ({ resumes, jd }) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("jdlens-business-v2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(["resumes", "jds"], "readwrite");
        for (const resume of resumes) tx.objectStore("resumes").put({ ...resume, ...resume.meta });
        tx.objectStore("jds").put({ ...jd, ...jd.meta, sourceUrlHash: "" });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  }, { resumes, jd });
  return { resumes, jd };
}

test("UX01 九个工作台路径：首访和键盘返回保留主导航状态", async ({ page }, info) => {
  await installFrameProbe(page);
  await seedAssets(page);
  const routes = [
    ["/app", "总览"], ["/app/resumes", "简历资产库"], ["/app/jds", "JD 库"],
    ["/app/match", "匹配工作区"], ["/app/applications", "投递管理"],
    ["/app/interview", "面试准备"], ["/app/settings", "AI 状态与设置"], ["/app/data", "本地数据与备份"],
    ["/app/help", "帮助 / 隐私 / 版本"],
  ] as const;
  for (const [href, heading] of routes) {
    await page.goto(href);
    await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    await ready(page);
    const active = page.locator(`nav a[href="${href}"][aria-current="page"]:visible`);
    await expect(active).toHaveCount(1);
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), href).toBeLessThanOrEqual(1);
    const frames = await evidence(page, info, href.replaceAll("/", "-"));
    if (href === "/app/resumes") expect.soft(frames.flatMap((frame) => frame.emptyStates)).not.toContain("还没有简历");
    if (href === "/app/jds") expect.soft(frames.flatMap((frame) => frame.emptyStates)).not.toContain("还没有 JD");
  }
  const resumeLink = page.getByRole("navigation", { name: "工作台主导航" }).getByRole("link", { name: "简历", exact: true });
  await resumeLink.focus();
  await resumeLink.press("Enter");
  await expect(page.getByRole("heading", { name: "简历资产库" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "帮助 / 隐私 / 版本" })).toBeVisible();
  await expect(page.locator('nav a[href="/app/help"]:visible')).toHaveAttribute("aria-current", "page");
});

test("UX02 编辑器首个可见纸张预留尺寸，加载结构与桌面三栏一致", async ({ page }, info) => {
  const { resumes } = await seedAssets(page);
  await installFrameProbe(page);
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto(`/app/resumes/${resumes[0]!.meta.id}/edit`);
  await expect(page.getByRole("group", { name: "简历内容编辑" })).toBeVisible();
  await expect(page.locator(".pp-sheets .resume-page").first()).toBeVisible();
  await ready(page);
  await page.waitForTimeout(900); // sampling window includes the automatic density settling pass
  const frames = await evidence(page, info, "editor-first-paint");
  const visible = frames.filter((frame) => frame.paper);
  expect(visible.length).toBeGreaterThan(3);
  expect.soft(visible.filter((frame) => (frame.outer?.height ?? 0) < 100), "可见纸张不能位于零高度占位中").toEqual([]);
  const widths = visible.map((frame) => frame.paper!.width);
  expect.soft(Math.max(...widths) - Math.min(...widths), "首个可见纸张适宽尺寸不应跳变").toBeLessThanOrEqual(2);
  const loading = frames.filter((frame) => frame.skeletons.length > 0 && (frame.columns.length > 0 || frame.skeletons.some((rect) => rect.width > 180 && rect.height > 150)));
  expect(loading.length, "应采到真实加载布局").toBeGreaterThan(0);
  // A pane may contain many small skeletons. Count actual visible workspace
  // panes when present; the baseline's older two-panel loader has no workspace.
  const columnCounts = [...new Set(loading.map((frame) => frame.columns.length || frame.skeletons.filter((rect) => rect.width > 180 && rect.height > 150).length))];
  expect.soft(columnCounts, "真实加载占位应预留三个桌面栏位").toEqual([3]);
  expect.soft(Math.max(...visible.map((frame) => frame.overflow)), "桌面编辑器页面级横向溢出").toBeLessThanOrEqual(1);
  await session.detach();
});

test("UX03 返回用户总览：续作区域加载不推动已可见统计", async ({ page }, info) => {
  await seedAssets(page);
  await installFrameProbe(page);
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto("/app");
  await expect(page.getByRole("region", { name: "继续上次任务" })).toBeVisible();
  await expect(page.locator("main dl dd").first()).toHaveText("1");
  await ready(page);
  const frames = await evidence(page, info, "overview-returning-user");
  const tops = frames.filter((frame) => frame.metrics).map((frame) => frame.metrics!.y);
  expect(tops.length).toBeGreaterThan(1);
  expect.soft(Math.max(...tops) - Math.min(...tops), "统计在续作卡出现时的纵向位移").toBeLessThanOrEqual(4);
  await session.detach();
});

test("UX04 长资产库滚动时主导航和辅助入口保持在视口", async ({ page }, info) => {
  await seedAssets(page, 24);
  await page.reload();
  await expect(page.getByRole("list", { name: "简历列表" }).locator(":scope > li")).toHaveCount(24);
  await ready(page);
  await libraryScrollPosition(page, 900);
  await expect.poll(async () => (await libraryScrollPosition(page)).top).toBeGreaterThan(800);
  const nav = await page.getByRole("navigation", { name: "工作台主导航" }).boundingBox();
  const utility = await page.getByRole("navigation", { name: "工作台辅助导航" }).boundingBox();
  await page.screenshot({ path: info.outputPath("library-scroll-sidebar.png"), fullPage: false });
  await info.attach("navigation-positions", { body: JSON.stringify({ nav, utility, scroll: await libraryScrollPosition(page) }), contentType: "application/json" });
  expect.soft(nav?.y, "主导航滚出视口").toBeGreaterThanOrEqual(0);
  expect.soft((utility?.y ?? Infinity) + (utility?.height ?? 0), "辅助入口应可见").toBeLessThanOrEqual(900);
});

test("UX05 从资产库预览后浏览器返回：筛选与滚动上下文恢复", async ({ page }, info) => {
  await seedAssets(page, 24);
  await page.reload();
  await expect(page.getByRole("list", { name: "简历列表" }).locator(":scope > li")).toHaveCount(24);
  const masterFilter = page.getByRole("navigation", { name: "简历资产类型" }).getByRole("button", { name: /^母版/ });
  await masterFilter.click();
  const card = page.getByRole("list", { name: "简历列表" }).locator(":scope > li").nth(14);
  await card.scrollIntoViewIfNeeded();
  const targetName = await card.getByRole("heading", { level: 2 }).innerText();
  const targetHref = await card.getByRole("link", { name: "预览", exact: true }).getAttribute("href");
  const before = { scroll: await libraryScrollPosition(page), box: await card.boundingBox() };
  await card.getByRole("link", { name: "预览", exact: true }).click();
  await expect(page.locator(".pp-sheets .resume-page").first()).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "简历资产库" })).toBeVisible();
  await expect(page.getByRole("list", { name: "简历列表" }).locator(":scope > li")).toHaveCount(24);
  await ready(page);
  const returnedCard = page.getByRole("list", { name: "简历列表" }).locator(":scope > li").filter({ has: page.getByRole("heading", { name: targetName, exact: true }) });
  await expect(returnedCard).toHaveCount(1);
  await expect(returnedCard.getByRole("link", { name: "预览", exact: true })).toHaveAttribute("href", targetHref!);
  const after = { scroll: await libraryScrollPosition(page), box: await returnedCard.boundingBox() };
  await info.attach("library-return-context", { body: JSON.stringify({ targetName, targetHref, before, after, masterFilterSelected: await masterFilter.getAttribute("aria-pressed") }), contentType: "application/json" });
  await expect.soft(masterFilter).toHaveAttribute("aria-pressed", "true");
  expect.soft(Math.abs(after.box!.y - before.box!.y), "浏览器返回资产库后同一条目应恢复视口位置").toBeLessThanOrEqual(24);
});

test("UX06 对话框键盘焦点闭环与背景滚动保护", async ({ page }, info) => {
  await page.goto("/app/settings");
  const trigger = page.getByRole("button", { name: "新增配置", exact: true });
  await expect(trigger).toBeVisible();
  await trigger.focus();
  await trigger.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  for (let index = 0; index < 10; index += 1) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await seedAssets(page, 24);
  await page.reload();
  const list = page.getByRole("list", { name: "简历列表" });
  await expect(list.locator(":scope > li")).toHaveCount(24);
  const record = list.locator(":scope > li").nth(8);
  const recordMenu = record.getByRole("button", { name: /^操作：/ });
  await recordMenu.scrollIntoViewIfNeeded();
  await recordMenu.focus();
  await recordMenu.press("Enter");
  const rename = record.getByRole("button", { name: "重命名", exact: true });
  await rename.focus();
  await rename.press("Enter");
  await expect(dialog).toBeVisible();
  const name = dialog.getByRole("textbox", { name: "新名称" });
  await expect(name).toBeFocused();
  const originalName = await name.inputValue();
  let typed = "";
  for (const character of " UX输入") {
    await name.pressSequentially(character);
    typed += character;
    expect.soft(await name.inputValue(), "每个按键应进入当前对话框字段").toBe(originalName + typed);
    await expect.soft(name, "重渲染后焦点应留在当前字段").toBeFocused();
  }
  const before = await libraryScrollPosition(page);
  expect(before.top, "背景必须确实是可滚动长列表").toBeGreaterThan(300);
  await page.mouse.move(260, 15);
  await page.mouse.wheel(0, 700);
  await page.waitForTimeout(250); // allow the native wheel gesture to finish
  const after = await libraryScrollPosition(page);
  await info.attach("dialog-background-scroll", { body: JSON.stringify({ before, after }), contentType: "application/json" });
  expect.soft(after.top, "模态打开期间背景不应随滚轮移动").toBe(before.top);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(recordMenu).toBeFocused();
});

test("UX07 减少动效：结构定位直接到位，不播放持续滚动", async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { resumes } = await seedAssets(page, 1, true);
  await page.goto(`/app/resumes/${resumes[0]!.meta.id}/edit`);
  await expect(page.getByRole("group", { name: "简历内容编辑" })).toBeVisible();
  await ready(page);
  const outline = page.getByRole("complementary", { name: "结构与校样台", exact: true });
  await outline.getByRole("button", { name: "展开结构与校样台", exact: true }).click();
  const target = outline.getByRole("button", { name: /^技能/ });
  await expect(target).toBeVisible();
  const trajectory = page.evaluate(async () => {
    const scroll = document.querySelector<HTMLElement>(".rs2-editor-column")!;
    const samples: { time: number; top: number }[] = [];
    await new Promise<void>((resolve) => {
      const sample = (time: number) => {
        samples.push({ time, top: scroll.scrollTop });
        if (samples.length >= 80) resolve(); else requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    return samples;
  });
  await target.click();
  const samples = await trajectory;
  await info.attach("reduced-motion-scroll-trajectory", { body: JSON.stringify(samples), contentType: "application/json" });
  const firstMovement = samples.findIndex((sample) => sample.top > 2);
  expect(firstMovement).toBeGreaterThanOrEqual(0);
  const finalTop = samples.at(-1)!.top;
  expect(finalTop).toBeGreaterThan(300);
  expect.soft(Math.abs(samples[Math.min(firstMovement + 2, samples.length - 1)]!.top - finalTop), "减少动效下开始定位后两帧应已到位").toBeLessThanOrEqual(2);
});

test("UX08 编辑与模板预览保持纸张容器尺寸、输入焦点及内容", async ({ page }, info) => {
  const { resumes } = await seedAssets(page);
  await page.goto(`/app/resumes/${resumes[0]!.meta.id}/edit`);
  const summary = page.getByRole("textbox", { name: "个人总结", exact: true });
  await expect(summary).toBeVisible();
  await ready(page);
  const columnBefore = await page.getByRole("region", { name: "内容编辑区" }).boundingBox();
  await summary.fill("UX 合成内容：专注可访问的本地优先产品。输入过程中保持布局和焦点。");
  await expect(summary).toBeFocused();
  await expect(page.locator(".pp-sheets .resume-page").first()).toContainText("UX 合成内容");
  const columnAfter = await page.getByRole("region", { name: "内容编辑区" }).boundingBox();
  expect(columnAfter).toEqual(columnBefore);
  await summary.press("Tab");
  await expect(page.getByText("已保存", { exact: true })).toBeVisible();
  await page.goto(`/app/resumes/${resumes[0]!.meta.id}/preview`);
  await expect(page.locator(".pp-sheets .resume-page").first()).toBeVisible();
  await ready(page);
  const initial = await page.locator(".resume-zoom-outer").boundingBox();
  await page.getByLabel("模板预览", { exact: true }).selectOption("classic-balance");
  await expect(page.locator(".pp-sheets .resume-page").first()).toContainText("UX 合成内容");
  await expect.poll(() => page.locator(".resume-zoom-outer").evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThan(500);
  const changed = await page.locator(".resume-zoom-outer").boundingBox();
  expect.soft(Math.abs(changed!.width - initial!.width)).toBeLessThanOrEqual(2);
  await page.screenshot({ path: info.outputPath("preview-template-stable.png"), fullPage: false });
});

test("UX09 减少动效三视口：主导航、编辑与完整预览保持可用且无页面横溢", async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { resumes } = await seedAssets(page);
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1024, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto(`/app/resumes/${resumes[0]!.meta.id}/edit`);
    await expect(page.getByRole("group", { name: "简历内容编辑" })).toBeVisible();
    await ready(page);
    await openEditorMenuAction(page, "简历操作", "工作台导航");
    const navigation = page.getByRole("navigation", { name: "工作台主导航" });
    await expect(navigation.getByRole("link")).toHaveCount(6);
    for (const link of await navigation.getByRole("link").all()) await expect.soft(link).toBeInViewport();
    await openEditorMenuAction(page, "简历操作", "工作台导航");
    const summary = page.getByRole("textbox", { name: "个人总结", exact: true });
    await expect(summary).toBeVisible();
    if (viewport.width < 1280) await page.getByRole("button", { name: "预览", exact: true }).click();
    const preview = page.getByRole("region", { name: "实时预览滚动区" });
    await expect(preview).toBeVisible();
    await expect(page.locator(".pp-sheets .resume-page").first()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const previewBox = await preview.boundingBox();
    const paper = await page.locator(".pp-sheets .resume-page").first().boundingBox();
    await info.attach(`responsive-${viewport.width}-geometry`, { body: JSON.stringify({ viewport, overflow, previewBox, paper }), contentType: "application/json" });
    await page.screenshot({ path: info.outputPath(`reduced-motion-${viewport.width}.png`), fullPage: false });
    expect.soft(overflow, `${viewport.width}px页面级横溢`).toBeLessThanOrEqual(1);
    expect.soft(previewBox!.height, "完整预览应具有可用滚动高度").toBeGreaterThan(200);
    if (viewport.width < 1280) {
      await page.getByRole("button", { name: "编辑", exact: true }).click();
      await expect(summary).toBeVisible();
    }
  }
});
