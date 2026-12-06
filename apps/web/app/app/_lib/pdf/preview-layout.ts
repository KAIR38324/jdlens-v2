/** Visible paper -> immutable vector layout. No second pagination or hidden measurement. */
import type { RenderModel } from "../render/model";
import { findUnsupportedChars, measureWidth, PDF_SERIF_FAMILY, PdfUnsupportedCharsError, type PdfFonts, type PdfFontWeight } from "./fonts";
import { buildPdf, createPdfTextEncoding } from "./writer";

const PX_TO_PT = 72 / 96;
const PAPER = { A4: [210, 297], Letter: [215.9, 279.4] } as const;
type Color = [number, number, number];
interface TextRun {
  text: string; x: number; top: number; width: number; height: number;
  size: number; bold: boolean; color: Color; spacing: number;
  serif?: true;
  uri?: string;
}
interface VectorShape { path: string; fill: Color | null; stroke: Color | null; strokeWidth: number }
interface PreviewPage { width: number; height: number; shapes: VectorShape[]; text: TextRun[] }
export interface PreviewPdfLayout { density: string; pages: PreviewPage[] }
export interface PreviewPdfSource {
  /** The current preview's stage; reads only its direct visible pp-sheets. */
  root: HTMLElement;
  /** Asset/render model/density selection must still be the captured export input. */
  isCurrent: () => boolean;
  /** Controlled unit geometry may skip settling. New production layouts use 600ms. */
  stableMs?: number;
}
const n = (value: number) => Math.round(value * 1000) / 1000;
const changed = () => new Error("导出期间简历或排版已改变，请等待当前预览稳定后重新导出。");

interface FontState {
  set: FontFaceSet | undefined; ready: Promise<FontFaceSet> | undefined;
  revision: number; faces: FontFace[]; signature: string;
}
interface StablePaper {
  signature: string; modelSignature: string; revision: number; fonts: FontState; stableMs: number;
}
interface PaperObservation { observer: MutationObserver; revision: number; stable?: StablePaper }
// These maps retain a stability proof only, never PDF bytes or a previous layout.
// Observer callbacks do not capture the stage; unmounted paper can be collected.
const observations = new WeakMap<HTMLElement, PaperObservation>();
const fontRevisions = new WeakMap<FontFaceSet, { revision: number }>();
function observePaper(root: HTMLElement): PaperObservation {
  let observation = observations.get(root);
  if (!observation) {
    const state: PaperObservation = { observer: new MutationObserver(() => { state.revision++; state.stable = undefined; }), revision: 0 };
    state.observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true });
    observations.set(root, state);
    observation = state;
  }
  if (observation.observer.takeRecords().length) { observation.revision++; observation.stable = undefined; }
  return observation;
}
function readFontState(): FontState {
  const set = document.fonts;
  if (!set) return { set, ready: undefined, revision: 0, faces: [], signature: "" };
  let state = fontRevisions.get(set);
  if (!state) {
    const tracked = { revision: 0 };
    for (const event of ["loading", "loadingdone", "loadingerror"]) set.addEventListener(event, () => { tracked.revision++; });
    fontRevisions.set(set, tracked);
    state = tracked;
  }
  const faces = Array.from(set);
  return {
    set, ready: set.ready, revision: state.revision, faces,
    signature: JSON.stringify([set.status, ...faces.map(face => [face.family, face.style, face.weight, face.stretch,
      face.unicodeRange, face.status, face.featureSettings, face.display, face.ascentOverride, face.descentOverride, face.lineGapOverride])]),
  };
}
function sameFonts(a: FontState, b: FontState): boolean {
  return a.set === b.set && a.ready === b.ready && a.revision === b.revision && a.signature === b.signature &&
    a.faces.length === b.faces.length && a.faces.every((face, index) => face === b.faces[index]);
}

function visible(element: Element): boolean {
  for (let node: Element | null = element; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse" || (style.opacity !== "" && Number(style.opacity) === 0)) return false;
  }
  return true;
}
function color(value: string): Color | null {
  if (!value || value === "none" || value === "transparent") return null;
  const parts = value.match(/[\d.]+/g)?.map(Number);
  if (!parts || parts.length < 3 || (parts.length > 3 && parts[3] === 0)) return null;
  const alpha = parts[3] ?? 1;
  return parts.slice(0, 3).map(channel => n((channel * alpha + 255 * (1 - alpha)) / 255)) as Color;
}
function assertBox(rect: DOMRect, sheet: DOMRect, scale: number) {
  const tolerance = scale * 1.5;
  if (rect.left < sheet.left - tolerance || rect.top < sheet.top - tolerance || rect.right > sheet.right + tolerance || rect.bottom > sheet.bottom + tolerance) {
    throw new Error("预览内容超出纸张可见边界，请处理越界内容后重新导出。");
  }
}

/** Synchronous atomic read: result contains numbers/strings, never live nodes. */
export function readPreviewPdfLayout(model: RenderModel, source: PreviewPdfSource): PreviewPdfLayout {
  if (!source.isCurrent()) throw changed();
  const root = source.root;
  if (!root.isConnected || !visible(root) || root.closest('[aria-hidden="true"]')) throw new Error("没有可见的预览纸张，隐藏测量不能用于导出。");
  const paperRoot = root.querySelector(":scope > .resume-zoom-outer > .resume-zoom > .pp-root, :scope > .pp-root");
  const sheets = paperRoot?.querySelector(":scope > .pp-sheets");
  if (!sheets || !visible(sheets) || sheets.closest('[aria-hidden="true"]')) throw new Error("没有可见纸页，请等待预览完成后重试。");
  const elements = Array.from(sheets.children);
  if (!elements.length || elements.some(el => !el.classList.contains("resume-page"))) throw new Error("预览纸页尚未完成，请重试导出。");
  const [widthMm, heightMm] = PAPER[model.paper];
  const widthPx = widthMm * 96 / 25.4;
  const heightPx = heightMm * 96 / 25.4;
  const contactUrls = new Set(model.contactUrls);
  const pages = elements.map((sheet, index): PreviewPage => {
    if (!visible(sheet) || sheet.getAttribute("data-paper") !== model.paper || sheet.getAttribute("data-page") !== String(index + 1)) throw new Error("当前纸张布局尚未完成，请重新导出。");
    const sheetRect = sheet.getBoundingClientRect();
    const scale = sheetRect.width / widthPx;
    if (!Number.isFinite(scale) || scale <= 0 || Math.abs(sheetRect.height / scale - heightPx) > 1.5) throw new Error("预览纸张物理尺寸无效，请重试。");
    const x = (value: number) => n((value - sheetRect.left) / scale * PX_TO_PT);
    const y = (value: number) => n((value - sheetRect.top) / scale * PX_TO_PT);
    const width = n(widthMm * 72 / 25.4), height = n(heightMm * 72 / 25.4);
    const shapes: VectorShape[] = [];
    const text: TextRun[] = [];
    // Decorations are emitted behind text, with their actual visible geometry.
    for (const el of [sheet, ...Array.from(sheet.querySelectorAll(":not(wbr)"))]) {
      if (!visible(el)) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) continue;
      assertBox(rect, sheetRect, scale);
      const style = getComputedStyle(el);
      const left = x(rect.left), top = y(rect.top), w = n(rect.width / scale * PX_TO_PT), h = n(rect.height / scale * PX_TO_PT);
      const fill = color(style.backgroundColor);
      if (fill) shapes.push({ path: `${left} ${n(height - top - h)} ${w} ${h} re`, fill, stroke: null, strokeWidth: 0 });
      const borders = ["Top", "Right", "Bottom", "Left"] as const;
      const border = borders.map(side => ({ width: parseFloat(style[`border${side}Width`]) || 0, color: color(style[`border${side}Color`]), style: style[`border${side}Style`] }));
      if (border.every(edge => edge.width > 0 && edge.color && edge.style !== "none") && border.every(edge => edge.width === border[0]!.width && JSON.stringify(edge.color) === JSON.stringify(border[0]!.color))) {
        shapes.push({ path: `${left} ${n(height - top - h)} ${w} ${h} re`, fill: null, stroke: border[0]!.color, strokeWidth: n(border[0]!.width * PX_TO_PT) });
      } else border.forEach((edge, side) => {
        if (!edge.width || !edge.color || edge.style === "none") return;
        const coords = [[left, top, left + w, top], [left + w, top, left + w, top + h], [left, top + h, left + w, top + h], [left, top, left, top + h]][side]!;
        shapes.push({ path: `${n(coords[0]!)} ${n(height - coords[1]!)} m ${n(coords[2]!)} ${n(height - coords[3]!)} l`, fill: null, stroke: edge.color, strokeWidth: n(edge.width * PX_TO_PT) });
      });
      // Native SVG geometry is sampled as vector segments, never painted to an image.
      if (el instanceof SVGElement && "getTotalLength" in el && "getPointAtLength" in el) {
        const geometry = el as SVGGeometryElement;
        const matrix = geometry.getScreenCTM();
        if (matrix) {
          const length = geometry.getTotalLength();
          const steps = Math.max(8, Math.ceil(length / 1.5));
          const points = Array.from({ length: steps + 1 }, (_, step) => {
            const point = geometry.getPointAtLength(length * step / steps);
            return `${x(matrix.a * point.x + matrix.c * point.y + matrix.e)} ${n(height - y(matrix.b * point.x + matrix.d * point.y + matrix.f))} ${step ? "l" : "m"}`;
          });
          shapes.push({ path: points.join(" "), fill: color(style.fill), stroke: color(style.stroke), strokeWidth: n((parseFloat(style.strokeWidth) || 1) * Math.hypot(matrix.a, matrix.b) / scale * PX_TO_PT) });
        }
      }
    }
    const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
    let previousGroup: Element | null = null;
    let previousParent: Element | null = null;
    let run: TextRun | null = null;
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      const parent = node.parentElement;
      if (!parent || !visible(parent) || parent.closest("svg")) continue;
      const style = getComputedStyle(parent);
      const size = (parseFloat(style.fontSize) || 0) * PX_TO_PT;
      const family = style.fontFamily.split(",", 1)[0]?.trim().replace(/^['"]|['"]$/g, "");
      if (size <= 0) throw new Error("预览文字尺寸无效，请重试。");
      const ink: Color = color(style.color) ?? [0, 0, 0];
      const address = parent.hasAttribute("data-paper-url") ? parent.textContent : null;
      const textStyle = {
        size: n(size), bold: Number(style.fontWeight) >= 600 || style.fontWeight === "bold",
        color: ink, spacing: n((parseFloat(style.letterSpacing) || 0) * PX_TO_PT),
        ...(family === PDF_SERIF_FAMILY ? { serif: true as const } : {}),
        ...(address && contactUrls.has(address) ? { uri: address } : {}),
      };
      // Soft breaks and the inline English name group can split a logical line into nodes.
      const group = parent.classList.contains("resume-name-part") ? parent.parentElement : parent;
      if (group !== previousGroup) run = null;
      if (run && parent !== previousParent && (
        run.size !== textStyle.size || run.bold !== textStyle.bold || run.serif !== textStyle.serif ||
        run.spacing !== textStyle.spacing || ink.some((channel, index) => channel !== run?.color[index])
      )) run = null;
      previousGroup = group;
      previousParent = parent;
      // Only BlueprintHeading's explicit decorative marker is vectorized.
      // Other aria-hidden text and the same glyph in user content remain text.
      const blueprintCross = model.templateId === "arch-blueprint" && parent.tagName === "SPAN" &&
        parent.getAttribute("aria-hidden") === "true" && parent.parentElement?.tagName === "H2" &&
        parent.childElementCount === 0 && parent.textContent?.trim() === "✚";
      let offset = 0;
      for (const char of node.data) {
        const range = document.createRange();
        range.setStart(node, offset); offset += char.length; range.setEnd(node, offset);
        const rect = Array.from(range.getClientRects()).find(box => box.width > 0 && box.height > 0);
        if (!rect || char === "\n" || char === "\r") continue;
        assertBox(rect, sheetRect, scale);
        const top = y(rect.top), left = x(rect.left), right = x(rect.right);
        if (blueprintCross && char === "✚") {
          const glyphHeight = rect.height / scale * PX_TO_PT;
          const side = Math.min(right - left, glyphHeight, size * 0.8), bar = side / 3;
          const crossLeft = left + (right - left - side) / 2, crossTop = top + (glyphHeight - side) / 2;
          const fill = ink;
          shapes.push(
            { path: `${n(crossLeft)} ${n(height - crossTop - 2 * bar)} ${n(side)} ${n(bar)} re`, fill, stroke: null, strokeWidth: 0 },
            { path: `${n(crossLeft + bar)} ${n(height - crossTop - side)} ${n(bar)} ${n(side)} re`, fill, stroke: null, strokeWidth: 0 },
          );
          continue;
        }
        if (!run || Math.abs(run.top - top) > 0.75 || left < run.x - 0.75) {
          run = { text: char, x: left, top, width: n(right - left), height: n(rect.height / scale * PX_TO_PT), ...textStyle };
          text.push(run);
        } else {
          run.text += char; run.width = n(Math.max(run.width, right - run.x));
        }
      }
    }
    if (!text.some(run => run.text.trim())) throw new Error("预览纸页没有正文，不能导出空页。");
    return { width, height, shapes, text };
  });
  if (!source.isCurrent()) throw changed();
  return { density: paperRoot!.getAttribute("data-density") ?? "", pages };
}

/** New layouts settle for 600ms; unchanged warm paper keeps that proof. Every call reads current geometry. */
export async function capturePreviewPdfLayout(model: RenderModel, source: PreviewPdfSource): Promise<PreviewPdfLayout> {
  const observation = observePaper(source.root);
  readFontState(); // Track font loading events while readiness is awaited.
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      document.fonts?.ready ?? Promise.resolve(),
      new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("预览字体尚未就绪，请稍后重试。")), 5000); }),
    ]);
  } catch (error) { observation.stable = undefined; throw error; }
  finally { if (timer) clearTimeout(timer); }
  const started = performance.now();
  const stableMs = source.stableMs ?? 600;
  const modelSignature = JSON.stringify(model);
  let sameSince = started, previous = "";
  let previousRevision = -1, previousFonts: FontState | undefined;
  try {
    for (;;) {
      const layout = readPreviewPdfLayout(model, source);
      const signature = JSON.stringify(layout);
      const fonts = readFontState();
      observePaper(source.root); // Drain synchronous mutations before considering reuse.
      const stable = observation.stable;
      if (stable && stable.stableMs >= stableMs && stable.revision === observation.revision &&
          stable.modelSignature === modelSignature && stable.signature === signature && sameFonts(stable.fonts, fonts)) return layout;
      observation.stable = undefined;
      const now = performance.now();
      if (signature !== previous || observation.revision !== previousRevision || !previousFonts || !sameFonts(previousFonts, fonts)) {
        previous = signature; previousRevision = observation.revision; previousFonts = fonts; sameSince = now;
      }
      if (fonts.set?.status !== "loading" && now - sameSince >= stableMs) {
        observation.stable = { signature, modelSignature, revision: observation.revision, fonts, stableMs };
        return layout;
      }
      if (now - started >= 5000) throw new Error("预览排版仍在变化，请稳定后重新导出。");
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  } catch (error) {
    observation.stable = undefined;
    throw error;
  }
}

export function previewLayoutToPdfBytes(layout: PreviewPdfLayout, fonts: PdfFonts, serif?: PdfFontWeight): Uint8Array {
  const regular = { tag: "F1", weight: fonts.regular, used: new Set<number>() };
  const bold = { tag: "F2", weight: fonts.bold, used: new Set<number>() };
  const serifHeading = serif ? { tag: "F3", weight: serif, used: new Set<number>() } : null;
  const embedded = serifHeading ? [regular, bold, serifHeading] : [regular, bold];
  const encoding = createPdfTextEncoding(embedded.map(font => font.weight));
  const unsupported = new Set<string>();
  const pages = layout.pages.map(page => {
    const commands = page.shapes.map(shape => [
      ...(shape.fill ? [`${shape.fill.join(" ")} rg`] : []),
      ...(shape.stroke ? [`${shape.stroke.join(" ")} RG ${shape.strokeWidth} w`] : []),
      `${shape.path} ${shape.fill && shape.stroke ? "B" : shape.fill ? "f" : "S"}`,
    ].join(" "));
    for (const run of page.text) {
      const font = run.serif ? serifHeading : run.bold ? bold : regular;
      if (!font) throw new Error("PDF 宋体尚未加载，请重新导出。");
      const { tag, weight, used } = font;
      const missing = findUnsupportedChars(weight, run.text);
      if (missing.length) {
        for (const character of missing) unsupported.add(character);
        continue;
      }
      const points = Array.from(run.text);
      for (const char of points) used.add(char.codePointAt(0)!);
      const measured = measureWidth(weight, run.text, run.size) + Math.max(0, points.length - 1) * run.spacing;
      const horizontal = measured > 0 ? run.width / measured * 100 : 100;
      const { ascent, descent, unitsPerEm } = weight.metrics;
      const fontHeight = (ascent - descent) / unitsPerEm * run.size;
      const baseline = run.top + (run.height - fontHeight) / 2 + ascent / unitsPerEm * run.size;
      const hex = encoding.encode(run.text);
      commands.push(`BT /${tag} ${run.size} Tf ${run.color.join(" ")} rg ${n(horizontal)} Tz ${run.spacing} Tc 1 0 0 1 ${run.x} ${n(page.height - baseline)} Tm <${hex}> Tj ET`);
    }
    const links = page.text.flatMap(run => run.uri ? [{
      uri: run.uri, left: run.x, top: run.top, right: run.x + run.width, bottom: run.top + run.height,
    }] : []);
    return {
      widthPt: Math.round(page.width * 100) / 100,
      heightPt: Math.round(page.height * 100) / 100,
      content: commands.join("\n"),
      links,
    };
  });
  if (unsupported.size) throw new PdfUnsupportedCharsError([...unsupported].sort());
  return buildPdf(pages, embedded.map(({ tag, weight, used }) => ({
    tag, weight, usedCodepoints: [...used].sort((a, b) => a - b),
  })), encoding);
}
