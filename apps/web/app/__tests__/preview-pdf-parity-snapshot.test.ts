// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { generateResumePdf } from "../app/_lib/pdf/export";
import { resetPdfFontCache, type PdfFontSource } from "../app/_lib/pdf/fonts";
import type { RenderModel } from "../app/_lib/render/model";

const source: PdfFontSource = {
  async json() { return JSON.parse(readFileSync("public/fonts/pdf/metrics.json", "utf8")); },
  async bytes(url) { return new Uint8Array(readFileSync(`public${url}`)); },
};
const model: RenderModel = {
  templateId: "portfolio-folio", paper: "A4", fullName: "测试用户", headline: "", summary: "", contact: [],
  sections: [], targetRoles: [], facts: { workYears: 0, workCount: 0, projectCount: 0, languageCount: 0 },
};
function box(x: number, y: number, width: number, height: number): DOMRect {
  return { x, y, left: x, top: y, right: x + width, bottom: y + height, width, height, toJSON() {} } as DOMRect;
}
/** Controlled DOM geometry, not browser evidence. Each page has real text and a card border. */
function paperHost(scale = 1) {
  const host = document.createElement("div");
  host.innerHTML = '<div class="pp-root" data-density="relaxed"><div class="pp-measure" aria-hidden="true">SECRET HIDDEN</div><div class="pp-sheets"></div></div>';
  const sheets = host.querySelector(".pp-sheets")!;
  for (let i = 0; i < 3; i++) {
    const sheet = document.createElement("div");
    sheet.className = "resume-page"; sheet.dataset.paper = "A4"; sheet.dataset.page = String(i + 1);
    sheet.style.cssText = "width:793.7px;height:1122.52px;padding:52.91px 60.47px;background-color:white";
    const text = document.createElement("p"); text.textContent = ["测试用户", "设计项目 1", "English last fact"][i]!;
    text.style.cssText = "font-size:12px;font-weight:700;color:rgb(27,30,35);border:1px solid rgb(217,221,227)";
    sheet.appendChild(text); sheets.appendChild(sheet);
    sheet.getBoundingClientRect = () => box(20, i * 1200 * scale, 793.7 * scale, 1122.52 * scale);
    text.getBoundingClientRect = () => box(80 * scale + 20, (i * 1200 + 70) * scale, 400 * scale, 20 * scale);
  }
  document.body.appendChild(host);
  Object.defineProperty(Range.prototype, "getClientRects", { configurable: true, value: function (this: Range) {
    const rect = this.startContainer.parentElement!.getBoundingClientRect();
    return [box(rect.left + this.startOffset * 6 * scale, rect.top, (this.endOffset - this.startOffset) * 6 * scale, 16 * scale)] as unknown as DOMRectList;
  } });
  return host;
}
function textOf(bytes: Uint8Array) {
  return [...Buffer.from(bytes).toString("latin1").matchAll(/<([\da-f]+)> Tj/gi)].map(match =>
    match[1]!.match(/.{4}/g)!.map(cp => String.fromCodePoint(parseInt(cp, 16))).join("")).join("\n");
}
function options(host: HTMLElement, isCurrent = () => true) {
  return { source, preview: { root: host, isCurrent, stableMs: 0 } };
}
beforeEach(() => resetPdfFontCache());
afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren(); });

describe("preview PDF uses immutable visible paper geometry", () => {
  it("keeps every actual page, selectable Chinese/English and vector card borders, excluding measurement text", async () => {
    const bytes = await generateResumePdf(model, options(paperHost()));
    const ascii = Buffer.from(bytes).toString("latin1");
    expect([...ascii.matchAll(/\/Type\s*\/Page\b/g)]).toHaveLength(3);
    expect(textOf(bytes)).toBe("测试用户\n设计项目 1\nEnglish last fact");
    expect(ascii).toContain("/FontFile2"); expect(ascii).toContain(" re S");
    expect(ascii).not.toContain("/Subtype /Image");
  });
  it("cancels screen zoom in physical text and page geometry", async () => {
    const first = await generateResumePdf(model, options(paperHost(0.75)));
    vi.restoreAllMocks(); document.body.replaceChildren();
    const second = await generateResumePdf(model, options(paperHost(1.5)));
    expect(Buffer.compare(Buffer.from(second), Buffer.from(first))).toBe(0);
  });
  it("refuses missing, hidden or out-of-page measurements instead of falling back to model layout", async () => {
    const host = paperHost();
    host.querySelector(".pp-sheets")!.setAttribute("aria-hidden", "true");
    expect(await generateResumePdf(model, options(host)).then(() => "resolved", error => error.message)).toMatch(/可见|隐藏/);
    host.querySelector(".pp-sheets")!.removeAttribute("aria-hidden");
    host.querySelector("p")!.getBoundingClientRect = () => box(80, 1300, 400, 20);
    expect(await generateResumePdf(model, options(host)).then(() => "resolved", error => error.message)).toMatch(/越界|边界/);
    host.querySelector(".pp-sheets")!.replaceChildren();
    expect(await generateResumePdf(model, options(host)).then(() => "resolved", error => error.message)).toMatch(/纸页|纸张/);
  });
  it("rejects a late asset change while loading embedded fonts", async () => {
    let current = true;
    let finish!: () => void;
    const pending = new Promise<void>(resolve => { finish = resolve; });
    let entered!: () => void;
    const loading = new Promise<void>(resolve => { entered = resolve; });
    const delayed: PdfFontSource = { ...source, async json(url) { entered(); await pending; return source.json(url); } };
    const generating = generateResumePdf(model, { ...options(paperHost(), () => current), source: delayed });
    await loading; current = false; finish();
    expect(await generating.then(() => "resolved", error => error.message)).toMatch(/改变|变化|重新/);
  });
  it("freezes the paper tree before fonts load and rejects changed text rather than mixing pages", async () => {
    const host = paperHost();
    let finish!: () => void, entered!: () => void;
    const pending = new Promise<void>(resolve => { finish = resolve; });
    const loading = new Promise<void>(resolve => { entered = resolve; });
    const delayed: PdfFontSource = { ...source, async json(url) { entered(); await pending; return source.json(url); } };
    const generating = generateResumePdf(model, { ...options(host), source: delayed });
    await loading; host.querySelector("p")!.textContent = "Late different content"; finish();
    expect(await generating.then(() => "resolved", error => error.message)).toMatch(/改变|变化|重新/);
  });
});
