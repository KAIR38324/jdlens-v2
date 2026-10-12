// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { capturePreviewPdfLayout } from "../app/_lib/pdf/preview-layout";
import type { RenderModel } from "../app/_lib/render/model";

const model: RenderModel = {
  templateId: "template-ats", paper: "A4", fullName: "测试用户", headline: "", summary: "", contact: [],
  sections: [], targetRoles: [], facts: { workYears: 0, workCount: 0, projectCount: 0, languageCount: 0 },
};
function box(x: number, y: number, width: number, height: number): DOMRect {
  return { x, y, left: x, top: y, right: x + width, bottom: y + height, width, height, toJSON() {} } as DOMRect;
}
function paperHost() {
  const root = document.createElement("div");
  root.innerHTML = '<div class="pp-root" data-density="standard"><div class="pp-sheets"><div class="resume-page" data-paper="A4" data-page="1"><p style="font-size:12px">当前事实</p></div></div></div>';
  const sheet = root.querySelector(".resume-page")!;
  const text = root.querySelector("p")!;
  sheet.getBoundingClientRect = vi.fn(() => box(0, 0, 210 * 96 / 25.4, 297 * 96 / 25.4));
  text.getBoundingClientRect = vi.fn(() => box(60, 60, 200, 16));
  Object.defineProperty(Range.prototype, "getClientRects", { configurable: true, value: function (this: Range) {
    const rect = this.startContainer.parentElement!.getBoundingClientRect();
    return [box(rect.left + this.startOffset * 6, rect.top, (this.endOffset - this.startOffset) * 6, 16)];
  } });
  document.body.appendChild(root);
  return { root, text, sheet };
}
async function capture(root: HTMLElement, isCurrent = () => true, renderModel = model) {
  const started = performance.now();
  const pending = capturePreviewPdfLayout(structuredClone(renderModel), { root, isCurrent });
  // Drive only the production timers; no waiting override is passed to capture.
  await vi.runAllTimersAsync();
  return { layout: await pending, elapsed: performance.now() - started };
}
beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] }));
afterEach(() => {
  vi.useRealTimers(); vi.restoreAllMocks(); document.body.replaceChildren();
  delete (document as unknown as { fonts?: FontFaceSet }).fonts;
});

it("reads current paper again but reuses its completed stability window on a warm export", async () => {
  const { root, text } = paperHost();
  const first = await capture(root);
  expect(first.elapsed).toBeGreaterThanOrEqual(600);
  const reads = vi.mocked(text.getBoundingClientRect).mock.calls.length;
  const warm = await capture(root);
  expect(warm.elapsed).toBe(0);
  expect(vi.mocked(text.getBoundingClientRect).mock.calls.length).toBeGreaterThan(reads);
  expect(warm.layout).toEqual(first.layout);
  expect(warm.layout).not.toBe(first.layout);
});

it("settles changed content again and returns the new facts", async () => {
  const { root, text } = paperHost();
  await capture(root);
  text.textContent = "新的事实";
  const next = await capture(root);
  expect(next.elapsed).toBeGreaterThanOrEqual(600);
  expect(next.layout.pages[0]!.text.map(run => run.text).join("")).toBe("新的事实");
});

it("invalidates the proof even when a DOM change is restored before the next capture", async () => {
  const { root, text } = paperHost();
  await capture(root);
  text.textContent = "暂时修改";
  text.textContent = "当前事实";
  expect((await capture(root)).elapsed).toBeGreaterThanOrEqual(600);
});

it("refuses hidden paper, then requires a new stability window after restoring it", async () => {
  const { root, sheet } = paperHost();
  await capture(root);
  sheet.setAttribute("aria-hidden", "true");
  root.style.display = "none";
  await expect(capturePreviewPdfLayout(model, { root, isCurrent: () => true })).rejects.toThrow(/可见|隐藏/);
  root.style.display = "";
  sheet.removeAttribute("aria-hidden");
  expect((await capture(root)).elapsed).toBeGreaterThanOrEqual(600);
});

it("never reuses an old export identity or paper geometry after warming", async () => {
  const { root, text } = paperHost();
  await capture(root);
  await expect(capturePreviewPdfLayout(model, { root, isCurrent: () => false })).rejects.toThrow(/改变/);
  text.getBoundingClientRect = () => box(60, 1200, 200, 16);
  await expect(capturePreviewPdfLayout(model, { root, isCurrent: () => true })).rejects.toThrow(/越界|边界/);
});

it("invalidates a warm proof after font loading or replacement, even with identical geometry", async () => {
  const { root } = paperHost();
  let face = { family: "Local", style: "normal", weight: "400", stretch: "normal", unicodeRange: "U+0-FFFF", status: "loaded" };
  const fonts = Object.assign(new EventTarget(), {
    ready: Promise.resolve(), status: "loaded",
    *[Symbol.iterator]() { yield face; },
  });
  Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
  await capture(root);
  expect((await capture(root)).elapsed).toBe(0);
  fonts.dispatchEvent(new Event("loading"));
  fonts.dispatchEvent(new Event("loadingdone"));
  expect((await capture(root)).elapsed).toBeGreaterThanOrEqual(600);
  face = { ...face };
  expect((await capture(root)).elapsed).toBeGreaterThanOrEqual(600);
});

it("invalidates template/model and density changes instead of reusing the previous selection", async () => {
  const { root } = paperHost();
  await capture(root);
  const selected = { ...model, templateId: "portfolio-folio", summary: "新输入" };
  expect((await capture(root, () => true, selected)).elapsed).toBeGreaterThanOrEqual(600);
  expect((await capture(root, () => true, selected)).elapsed).toBe(0);
  root.querySelector(".pp-root")!.setAttribute("data-density", "compact");
  const next = await capture(root, () => true, selected);
  expect(next.elapsed).toBeGreaterThanOrEqual(600);
  expect(next.layout.density).toBe("compact");
});

it("does not treat a controlled zero-wait capture as proof of production stability", async () => {
  const { root } = paperHost();
  await capturePreviewPdfLayout(model, { root, isCurrent: () => true, stableMs: 0 });
  expect((await capture(root)).elapsed).toBeGreaterThanOrEqual(600);
});
