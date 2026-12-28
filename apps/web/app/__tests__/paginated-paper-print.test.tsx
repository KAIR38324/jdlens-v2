// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { PaginatedPaper, type PaperLayoutInfo } from "../app/_components/PaginatedPaper";
import type { RenderModel } from "../app/_lib/render/model";

let printing = false;
let resolveFonts: () => void;
let media: MediaQueryList & { matches: boolean };
let style: HTMLStyleElement;
const originalFonts = Object.getOwnPropertyDescriptor(document, "fonts");

function model(prefix = "原始", count = 9): RenderModel {
  return {
    templateId: "inkline-ats", paper: "A4", fullName: "分页测试", headline: "", summary: "", contact: [],
    targetRoles: [], facts: { workYears: 0, workCount: count, projectCount: 0, languageCount: 0 },
    sections: [{ sectionId: "work", title: "工作经历", entries: Array.from({ length: count }, (_, i) => ({
      itemId: `work-${i}`, title: `${prefix}经历 ${i + 1}`, bullets: ["事实内容"], keywords: [],
    })) }],
  };
}

// jsdom has no layout engine. Model the actual print contract at the browser
// boundary: hidden measurement boxes are zero while CSS margins remain nonzero.
// The real TemplateBody, DOM slicing and paginate core remain unmocked.
function height(el: HTMLElement): number {
  if (printing && el.closest(".pp-measure")) return 0;
  if (el.tagName === "HEADER") return 40;
  if (el.tagName === "SECTION") return 20 + (el.querySelector(":scope > ol")?.children.length ?? 0) * 234;
  if (el.tagName === "OL") return el.children.length * 234;
  if (el.tagName === "LI" && el.parentElement?.tagName === "OL") return 234;
  return [...el.children].reduce((total, child) => total + height(child as HTMLElement), 0);
}

function print(active: boolean, via: "media" | "events" = "media") {
  printing = active;
  document.documentElement.classList.toggle("test-print", active);
  act(() => {
    if (via === "media") {
      media.matches = active;
      media.dispatchEvent(new Event("change"));
    } else window.dispatchEvent(new Event(active ? "beforeprint" : "afterprint"));
  });
}

async function advance(ms: number) {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
}

function sheets(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLElement>(".pp-sheets .resume-page")];
}

function expectPreserved(container: HTMLElement, before: HTMLElement[]) {
  const now = sheets(container);
  expect(now.length).toBeGreaterThan(1);
  expect(now.length).toBe(before.length);
  expect(now.every((node, i) => node === before[i])).toBe(true);
}

beforeEach(() => {
  vi.useFakeTimers();
  printing = false;
  const ready = new Promise<void>(resolve => { resolveFonts = resolve; });
  Object.defineProperty(document, "fonts", { configurable: true, value: { ready } });
  media = Object.assign(new EventTarget(), { matches: false, media: "print", onchange: null }) as unknown as typeof media;
  vi.stubGlobal("matchMedia", vi.fn(() => media));
  style = document.createElement("style");
  style.textContent = "section { margin-top:12px } html.test-print .pp-measure { display:none!important }";
  document.head.appendChild(style);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    const hidden = printing && this.closest(".pp-measure");
    const top = !hidden && this.tagName === "LI" && this.parentElement?.tagName === "OL"
      ? [...this.parentElement.children].indexOf(this) * 234 : 0;
    const h = height(this);
    return { x: 0, y: top, top, left: 0, right: hidden ? 0 : 794, bottom: top + h, width: hidden ? 0 : 794, height: h, toJSON() {} };
  });
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (this: HTMLElement) { return height(this); });
});

afterEach(() => {
  cleanup();
  vi.clearAllTimers(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals();
  style.remove(); document.documentElement.classList.remove("test-print");
  if (originalFonts) Object.defineProperty(document, "fonts", originalFonts);
  else delete (document as unknown as { fonts?: FontFaceSet }).fonts;
});

it("preserves valid pages when fonts settle and the 60ms remeasure falls inside print, then resumes font and density work", async () => {
  const onLayout = vi.fn<(info: PaperLayoutInfo) => void>();
  const { container } = render(<PaginatedPaper model={model()} onLayout={onLayout} />);
  const before = sheets(container); expect(before.length).toBeGreaterThan(1);
  const calls = onLayout.mock.calls.length;
  print(true);
  await act(async () => { resolveFonts(); await Promise.resolve(); });
  await advance(60); await advance(500);
  expectPreserved(container, before);
  expect(onLayout).toHaveBeenCalledTimes(calls);
  print(false);
  await advance(60); await advance(500);
  expect(sheets(container).length).toBeGreaterThan(1);
  expect(container.querySelector(".pp-root")?.getAttribute("data-density")).toBe("relaxed");
  expect(onLayout.mock.lastCall?.[0].pageCount).toBe(sheets(container).length);
});

it("keeps a comparison target mounted across font measurement but refreshes changed content", async () => {
  const view = render(<PaginatedPaper model={model()} densityMode="standard" />);
  const page = sheets(view.container)[1]!;
  const entry = page.querySelector<HTMLElement>("[data-paper-entry]")!;
  entry.dataset.comparisonTarget = "true";
  await act(async () => { resolveFonts(); await Promise.resolve(); });
  await advance(80);
  expect(sheets(view.container)[1]).toBe(page);
  expect(page.querySelector("[data-comparison-target]")).toBe(entry);

  view.rerender(<PaginatedPaper model={model("更新")} densityMode="standard" />);
  await advance(80);
  expect(sheets(view.container)[1]?.textContent).toContain("更新经历");
  expect(entry.isConnected).toBe(false);
});

it("keeps automatic density provisional through reflow and cancels stale reports on manual selection", async () => {
  const onLayout = vi.fn<(info: PaperLayoutInfo) => void>();
  const view = render(<PaginatedPaper model={model()} onLayout={onLayout} />);
  await act(async () => { resolveFonts(); await Promise.resolve(); });
  await advance(60);
  expect(onLayout.mock.lastCall?.[0]).toMatchObject({ resolvedDensity: "standard", settlingDensity: true });
  await advance(400);
  expect(onLayout.mock.lastCall?.[0]).toMatchObject({ resolvedDensity: "relaxed", settlingDensity: true });
  await advance(400);
  expect(onLayout.mock.lastCall?.[0].settlingDensity).toBeUndefined();
  expect(onLayout.mock.lastCall?.[0].pageCount).toBe(sheets(view.container).length);

  view.rerender(<PaginatedPaper model={model("最新", 13)} onLayout={onLayout} />);
  expect(onLayout.mock.lastCall?.[0].settlingDensity).toBe(true);
  view.rerender(<PaginatedPaper model={model("最新", 13)} densityMode="relaxed" onLayout={onLayout} />);
  expect(onLayout.mock.lastCall?.[0].settlingDensity).toBeUndefined();
  const calls = onLayout.mock.calls.length;
  await advance(400);
  expect(onLayout).toHaveBeenCalledTimes(calls);
});

it("defers an already queued 400ms automatic-density flush until screen measurement can resume", async () => {
  const { container } = render(<PaginatedPaper model={model()} />);
  await act(async () => { resolveFonts(); await Promise.resolve(); });
  await advance(60);
  expect(container.querySelector(".pp-root")?.getAttribute("data-density")).toBe("standard");
  const before = sheets(container); expect(before.length).toBeGreaterThan(1);
  print(true); await advance(500);
  expectPreserved(container, before);
  expect(container.querySelector(".pp-root")?.getAttribute("data-density")).toBe("standard");
  print(false); await advance(500);
  expect(sheets(container).length).toBeGreaterThan(1);
  expect(container.querySelector(".pp-root")?.getAttribute("data-density")).toBe("relaxed");
});

it("keeps the last valid sheets across print-time edits and applies only the latest model after afterprint", () => {
  const onLayout = vi.fn<(info: PaperLayoutInfo) => void>();
  const view = render(<PaginatedPaper model={model()} densityMode="standard" onLayout={onLayout} />);
  const before = sheets(view.container); expect(before.length).toBeGreaterThan(1);
  print(true, "events");
  view.rerender(<PaginatedPaper model={model("中间", 11)} densityMode="standard" onLayout={onLayout} />);
  view.rerender(<PaginatedPaper model={model("最新", 13)} densityMode="standard" onLayout={onLayout} />);
  expectPreserved(view.container, before);
  expect(view.container.querySelector(".pp-sheets")?.textContent).not.toContain("最新经历");
  print(false, "events");
  const text = view.container.querySelector(".pp-sheets")?.textContent ?? "";
  for (let i = 1; i <= 13; i++) expect(text).toContain(`最新经历 ${i}`);
  expect(text).not.toMatch(/原始经历|中间经历/);
  expect(sheets(view.container).length).toBeGreaterThan(1);
  expect(onLayout.mock.lastCall?.[0].pageCount).toBe(sheets(view.container).length);
  expect(onLayout.mock.lastCall?.[0].error).toBeNull();
});

it("resumes a skipped latest model when print media is observed before its enter event arrives", () => {
  const view = render(<PaginatedPaper model={model()} densityMode="standard" />);
  const before = sheets(view.container); expect(before.length).toBeGreaterThan(1);
  // The CSS media state can be read synchronously before the queued change event.
  printing = true;
  media.matches = true;
  document.documentElement.classList.add("test-print");
  view.rerender(<PaginatedPaper model={model("最新", 13)} densityMode="standard" />);
  expectPreserved(view.container, before);
  expect(view.container.querySelector(".pp-sheets")?.textContent).not.toContain("最新经历");
  print(false);
  const text = view.container.querySelector(".pp-sheets")?.textContent ?? "";
  for (let i = 1; i <= 13; i++) expect(text).toContain(`最新经历 ${i}`);
  expect(text).not.toContain("原始经历");
  expect(sheets(view.container).length).toBeGreaterThan(1);
});
