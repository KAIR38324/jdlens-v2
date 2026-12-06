// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ArchBlueprintTemplate } from "../app/_components/templates/ArchBlueprintTemplate";
import { generateResumePdf } from "../app/_lib/pdf/export";
import { PdfUnsupportedCharsError, resetPdfFontCache, type PdfFontSource } from "../app/_lib/pdf/fonts";
import { readPreviewPdfLayout } from "../app/_lib/pdf/preview-layout";
import { readGeneratedPdfText } from "../app/_lib/pdf/read-generated-text";
import type { RenderModel } from "../app/_lib/render/model";

const fonts: PdfFontSource = {
  async json(url) { return JSON.parse(readFileSync(`public${url}`, "utf8")); },
  async bytes(url) { return new Uint8Array(readFileSync(`public${url}`)); },
};
const model: RenderModel = {
  templateId: "arch-blueprint", paper: "A4", fullName: "测试用户", headline: "", summary: "", contact: [],
  sections: [{ sectionId: "work", title: "工作经历", entries: [{ itemId: "one", title: "事实", bullets: ["正文 English"], keywords: [] }] }],
  targetRoles: [], facts: { workYears: 0, workCount: 1, projectCount: 0, languageCount: 0 },
};
function box(left: number, top: number, width: number, height: number): DOMRect {
  return { x: left, y: top, left, top, right: left + width, bottom: top + height, width, height, toJSON() {} } as DOMRect;
}
/** Actual template markup with controlled unit geometry; real browser proof is separate. */
function host(scale = 1) {
  const root = document.createElement("div");
  root.innerHTML = `<div class="pp-root" data-density="standard"><div class="pp-sheets"><div class="resume-page" data-paper="A4" data-page="1">${renderToStaticMarkup(createElement(ArchBlueprintTemplate, { model }))}</div></div></div>`;
  document.body.append(root);
  const sheet = root.querySelector<HTMLElement>(".resume-page")!;
  sheet.getBoundingClientRect = () => box(20, 30, 210 * 96 / 25.4 * scale, 297 * 96 / 25.4 * scale);
  for (const element of sheet.querySelectorAll<HTMLElement>("*")) {
    element.style.fontSize = "12px";
    element.getBoundingClientRect = () => box(20 + 80 * scale, 30 + 80 * scale, 300 * scale, 20 * scale);
  }
  const marker = root.querySelector<HTMLElement>('h2 > span[aria-hidden="true"]')!;
  marker.style.fontSize = "10px";
  marker.style.color = "rgb(27,30,35)";
  marker.getBoundingClientRect = () => box(20 + 80 * scale, 30 + 80 * scale, 9 * scale, 16 * scale);
  Object.defineProperty(Range.prototype, "getClientRects", { configurable: true, value: function (this: Range) {
    const rect = this.startContainer.parentElement!.getBoundingClientRect();
    const advance = this.startContainer.parentElement === marker ? 9 : 6;
    return [box(rect.left + this.startOffset * advance * scale, rect.top, (this.endOffset - this.startOffset) * advance * scale, 16 * scale)] as unknown as DOMRectList;
  } });
  return { root, marker, sheet };
}
const preview = (root: HTMLElement) => ({ root, isCurrent: () => true, stableMs: 0 });
function pdfText(bytes: Uint8Array) {
  return [...Buffer.from(bytes).toString("latin1").matchAll(/<([\da-f]+)> Tj/gi)].map(match =>
    match[1]!.match(/.{4}/g)!.map(cp => String.fromCodePoint(parseInt(cp, 16))).join("")).join("\n");
}
beforeEach(() => resetPdfFontCache());
afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren(); });

it("exports the blueprint's aria-hidden cross as filled vectors while keeping copyable body text", async () => {
  const { root } = host();
  const layout = readPreviewPdfLayout(model, preview(root));
  expect(layout.pages[0]!.text.map(run => run.text).join("")).not.toContain("✚");
  const crosses = layout.pages[0]!.shapes.filter(shape => shape.fill?.[0] === 0.106 && shape.path.endsWith(" re"));
  expect(crosses).toHaveLength(2);
  for (const shape of crosses) {
    const [left, bottom, width, height] = shape.path.split(" ").map(Number);
    expect(left).toBeGreaterThanOrEqual(60); expect(left! + width!).toBeLessThanOrEqual(66.75);
    expect(bottom).toBeGreaterThanOrEqual(769.89); expect(bottom! + height!).toBeLessThanOrEqual(781.89);
  }
  const bytes = await generateResumePdf(model, { source: fonts, preview: preview(root) });
  expect(pdfText(bytes)).toContain("正文 English"); expect(pdfText(bytes)).toContain("工作经历");
  expect(Buffer.from(bytes).toString("latin1")).toContain(" re f");
  expect(Buffer.from(bytes).toString("latin1")).not.toContain("/Subtype /Image");
});

it("still rejects the same unsupported cross when it occurs in user body text", async () => {
  const { root } = host(); root.querySelector("h3")!.append("✚");
  await expect(generateResumePdf(model, { source: fonts, preview: preview(root) })).rejects.toMatchObject({ name: "PdfUnsupportedCharsError", chars: ["✚"] });
});

it("keeps other visible aria-hidden text rather than treating accessibility hiding as PDF omission", async () => {
  const { root, marker } = host(); marker.textContent = "注";
  const bytes = await generateResumePdf(model, { source: fonts, preview: preview(root) });
  expect(pdfText(bytes)).toContain("注"); expect(pdfText(bytes)).toContain("正文 English");
});

it("rejects unknown aria-hidden glyphs and mixed marker content through the original font preflight", async () => {
  const { root, marker } = host(); marker.textContent = "✚正文";
  await expect(generateResumePdf(model, { source: fonts, preview: preview(root) })).rejects.toBeInstanceOf(PdfUnsupportedCharsError);
  marker.textContent = "𠀀";
  root.querySelector("h3")!.append("🦄");
  await expect(generateResumePdf(model, { source: fonts, preview: preview(root) })).rejects.toMatchObject({ chars: ["🦄", "𠀀"] });
});

it("does not convert an ordinary cross or a matching element from another template", async () => {
  const { root, marker } = host(); marker.removeAttribute("aria-hidden");
  await expect(generateResumePdf(model, { source: fonts, preview: preview(root) })).rejects.toMatchObject({ chars: ["✚"] });
  marker.setAttribute("aria-hidden", "true");
  await expect(generateResumePdf({ ...model, templateId: "inkline-ats" }, { source: fonts, preview: preview(root) })).rejects.toMatchObject({ chars: ["✚"] });
});

it("normalizes decorative vector coordinates with zoom along with body text", async () => {
  const first = await generateResumePdf(model, { source: fonts, preview: preview(host(0.75).root) });
  vi.restoreAllMocks(); document.body.replaceChildren();
  const second = await generateResumePdf(model, { source: fonts, preview: preview(host(1.5).root) });
  expect(Buffer.from(first).equals(Buffer.from(second))).toBe(true);
});

it("uses the local extended font only for the weight containing uncommon Han text", async () => {
  const { root } = host();
  const title = root.querySelector("h3")!;
  title.style.fontWeight = "700";
  const source = { json: vi.fn(fonts.json), bytes: vi.fn(fonts.bytes) };
  const options = { source, preview: preview(root) };
  const ordinary = await generateResumePdf(model, options);
  expect(source.bytes.mock.calls.some(([url]) => url.includes("han-extension"))).toBe(false);

  const name = document.createTextNode("張䶮𠅤𠮷");
  title.append(name);
  const extended = await generateResumePdf(model, options);
  expect(readGeneratedPdfText(extended).join("\n")).toContain("張䶮𠅤𠮷");
  expect(source.bytes.mock.calls.filter(([url]) => url.includes("han-extension"))).toEqual([
    ["/fonts/pdf/han-extension-v3-bold.ttf.z"],
  ]);
  name.remove();
  expect(Buffer.from(await generateResumePdf(model, options)).equals(ordinary)).toBe(true);
});
