"use client";

/**
 * RS1 纸张分页渲染器（真实分页底座）。
 *
 * - A4/Letter 物理纸张：无论内容多少都渲染固定高度纸张；内容不足一页
 *   保留整页（专业留白），超出自然分页；
 * - 分页事实来自同一次 DOM 测量：页码、页数、溢出提示与版式问题同源，
 *   杜绝「1/1 页却提示第 2 页问题」的估算矛盾；
 * - 普通条目整体移页，超页条目可在完整要点之间续排，栏目跨页补「（续）」；
 * - 双栏模板按列分页（列在续页延续，首页与页眉共享剩余容量）；
 * - 密度：自动（舒展/标准/紧凑，两次同向评估 + 去抖滞回防跳变）或手动覆盖，
 *   只调表现不动事实；字体就绪后自动重测并推进评估；
 * - 测量失败不清空内容：进入错误面板可重试。
 *
 * 实现方式：模板以真实 DOM 渲染进隐藏测量容器（自然高度、外边距感知的
 * 位置增量测量）→ 按「纸张高度 − 上下页边距」得到可写容量 → 纯函数
 * （paginate-core）分配页切片 → 把原 DOM 节点搬运进可见纸张（React 通过
 * key 重挂载保证每次测量都是全新树，不做增量协调）→ 对每张纸做最终可见
 * 边界校验（纵向/横向溢出一律 blocking，禁止错误导出）。
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { TemplateBody } from "./ResumePaper";
import { getTemplate } from "../_lib/templates";
import type { RenderModel } from "../_lib/render/model";
import { entryLocationKey, paperTargets, readPaperLocation, type ResumeLocation } from "../_lib/render/paper-location";
import { appearanceAttributes, appearanceStyle } from "../_lib/render/appearance";
import { usePaperFonts } from "../_lib/render/paper-fonts";
import { consecutivePaperPoints, splitPaperEntry } from "../_lib/paper/entry-continuations";
import {
  DENSITY_SPEC,
  evaluateDensity,
  initialDensityState,
  paginate,
  type AutoDensityState,
  type Density,
  type CellRef,
  type MeasuredUnit,
  type PaginationIssue,
} from "../_lib/paper/paginate-core";

const PAPER_MM = { A4: { width: 210, height: 297 }, Letter: { width: 215.9, height: 279.4 } } as const;
const MM_TO_PX = 96 / 25.4;
const BASE_FONT_MM = 3.4;
const BASE_PADDING_MM = { vertical: 14, horizontal: 16 } as const;

export type DensityMode = "auto" | Density;
export type PaperLayoutIssue = (
  PaginationIssue | (Omit<PaginationIssue, "type" | "severity"> & { type: "split-item"; severity: "warning" })
) & { location?: ResumeLocation };
export type PaperPageStart = { page: number; locations: Array<ResumeLocation & { lane?: "main" | "sidebar" }> };

export interface PaperLayoutInfo {
  modelKey: string;
  pageCount: number;
  currentPage?: number;
  issues: PaperLayoutIssue[];
  pageStarts: PaperPageStart[];
  lastPageFill: number;
  /** 自动模式实际生效的密度（手动模式即所选值）。 */
  resolvedDensity: Density;
  waitingForFonts?: true;
  settlingDensity?: true;
  /** 布局失败（可重试）。 */
  error: string | null;
}

export function isPaperLayoutReady(info: PaperLayoutInfo | null): boolean {
  return !!info && !info.error && info.pageCount > 0;
}

interface MeasuredElUnit {
  id: string;
  kind: "block" | "section" | "columns";
  height: number;
  headerHeight?: number;
  entries?: Array<{ id: string; height: number; el: HTMLElement }>;
  columns?: MeasuredElUnit[][];
  synchronizeColumns?: boolean;
  el: HTMLElement;
}

const CONTINUED_MARK = "（续）";

function px(el: HTMLElement): number {
  return el.getBoundingClientRect().height;
}

/**
 * 元素在流中的真实占位高度：border-box 高度 + 上下外边距。
 * 测量容器内的 article 为 flex 纵列（外边距不折叠），逐块 marginBox 之和
 * 即自然内容高度；忽略外边距会系统性低估占用，是 A01 纸张底部裁切的根因之一。
 */
function marginBox(el: HTMLElement): number {
  const cs = getComputedStyle(el);
  const mt = parseFloat(cs.marginTop) || 0;
  const mb = parseFloat(cs.marginBottom) || 0;
  return px(el) + mt + mb;
}

function measureGridItems<T>(list: HTMLElement, read: () => T): T {
  // Grid normally stretches both cards to the height of the taller card.
  const alignment = list.style.alignItems;
  list.style.alignItems = "start";
  try {
    return read();
  } finally {
    list.style.alignItems = alignment;
  }
}

function measureSection(el: HTMLElement, id: string): MeasuredElUnit {
  if (el.closest('[data-custom-appearance="true"]')) {
    // Formal section spacing must also exist on partial page clones. Keeping
    // it inside the section's measured header prevents an all-entry slice
    // from leaving an empty continuation heading for its external margin.
    const style = getComputedStyle(el);
    const top = parseFloat(style.marginTop) || 0;
    const bottom = parseFloat(style.marginBottom) || 0;
    el.style.setProperty("padding-top", `${(parseFloat(style.paddingTop) || 0) + top}px`, "important");
    el.style.setProperty("padding-bottom", `${(parseFloat(style.paddingBottom) || 0) + bottom}px`, "important");
    el.style.setProperty("margin-top", "0px", "important");
    el.style.setProperty("margin-bottom", "0px", "important");
    el.dataset.measuredSpacing = "true";
  }
  const list = el.querySelector(":scope > ol") as HTMLElement | null;
  const items = list ? Array.from(list.querySelectorAll(":scope > li")) : [];
  if (items.length === 0 || !list) {
    return { id, kind: "block", height: marginBox(el), el };
  }
  const listBox = (list as HTMLElement).getBoundingClientRect();
  // 标题区 = section 盒高 − 列表盒高（含 ol 自身的 margin-top，克隆体保留该类，
  // 因此切片页渲染高度与模型 placedHeight 一致）
  const headerHeight = Math.max(0, px(el) - listBox.height);
  const listStyle = getComputedStyle(list);
  // 网格列表（作品辑两列卡片等）：li 按 border-box + 行距测量——位置增量法在
  // 网格下会因同行 li 同 top 而得到 0 高；行距计入每条目（末行多估一行距，
  // 方向安全：只会提前分页，不会溢出）。
  const isGrid = (listStyle.display ?? "").indexOf("grid") >= 0;
  if (isGrid) {
    const rowGap = parseFloat(listStyle.rowGap || listStyle.gap) || 0;
    const entries = measureGridItems(list, () => items.map((li, index) => {
      const liEl = li as HTMLElement;
      return { id: `${id}#${index}`, height: marginBox(liEl) + rowGap, el: liEl };
    }));
    return {
      id,
      kind: "section",
      height: marginBox(el),
      headerHeight,
      entries,
      el,
    };
  }
  // 条目高度用列表内的位置增量测量：精确包含 space-y 条目间距等折叠外边距，
  // 避免累加 border-box 高度时低估切片占用
  const entries = items.map((li, index) => {
    const liEl = li as HTMLElement;
    const top = liEl.getBoundingClientRect().top - listBox.top;
    const next = items[index + 1] as HTMLElement | undefined;
    const bottom = next ? next.getBoundingClientRect().top - listBox.top : listBox.height;
    return { id: `${id}#${index}`, height: bottom - top, el: liEl };
  });
  return {
    id,
    kind: "section",
    height: marginBox(el),
    headerHeight,
    entries,
    el,
  };
}

function measureChildren(container: HTMLElement, prefix: string): MeasuredElUnit[] {
  return Array.from(container.children).map((child, index) => {
    const el = child as HTMLElement;
    const id = `${prefix}${index}`;
    if (el.tagName === "SECTION") return measureSection(el, id);
    // Templates mark the grids whose columns can flow across pages. A grid
    // such as the leadership statistics stays in the document's block order.
    const pageColumns = el.hasAttribute("data-paper-columns") || el.dataset.synchronizeColumns === "true";
    if (pageColumns && el.children.length >= 2 && getComputedStyle(el).display === "grid") {
      return {
        id,
        kind: "columns",
        height: marginBox(el),
        columns: Array.from(el.children).map((col, colIndex) =>
          measureChildren(col as HTMLElement, `${id}c${colIndex}_`),
        ),
        synchronizeColumns: el.dataset.synchronizeColumns === "true",
        el,
      };
    }
    return { id, kind: "block", height: marginBox(el), el };
  });
}

function overlongEntries(units: MeasuredElUnit[], capacity: number) {
  const candidates = new Map<string, { unit: MeasuredElUnit; row: HTMLElement; points: Element[]; fullPageHeight: number }>();
  function visit(list: MeasuredElUnit[], budget: number) {
    for (const unit of list) {
      for (const column of unit.columns ?? []) visit(column, budget - (unit.synchronizeColumns ? 3 : 0));
      const header = unit.headerHeight ?? 0;
      for (const entry of unit.entries ?? []) {
        if (entry.height + header <= budget) continue;
        const points = consecutivePaperPoints(entry.el);
        if (!points.length) continue;
        candidates.set(entry.id, { unit, row: entry.el, points, fullPageHeight: budget - header });
      }
    }
  }
  visit(units, capacity);
  return candidates;
}

function toMeasuredUnit(unit: MeasuredElUnit): MeasuredUnit {
  return {
    id: unit.id,
    kind: unit.kind,
    height: unit.height,
    headerHeight: unit.headerHeight,
    entries: unit.entries?.map(({ id, height }) => ({ id, height })),
    columns: unit.columns?.map(column => column.map(toMeasuredUnit)),
    synchronizeColumns: unit.synchronizeColumns,
  };
}

function paginateMeasuredPaper(article: HTMLElement, units: MeasuredElUnit[], capacity: number, strictFit: boolean) {
  if (!overlongEntries(units, capacity).size) {
    return { article, units, result: paginate(units.map(toMeasuredUnit), capacity, undefined, { strictFit }) };
  }
  // The allocator supplies the actual space left after preceding content.
  // Measure cuts on a disposable tree while React keeps the original template.
  const copy = article.cloneNode(true) as HTMLElement;
  const previousDisplay = article.style.display;
  article.style.display = "none";
  article.after(copy);
  try {
    const measured = measureChildren(copy, "u");
    const candidates = overlongEntries(measured, capacity);
    const result = paginate(measured.map(toMeasuredUnit), capacity, (id, firstPageHeight) => {
      const candidate = candidates.get(id);
      if (!candidate || firstPageHeight <= 0) return [];
      const { unit, row, points, fullPageHeight } = candidate;
      const list = row.parentElement!;
      const listStyle = getComputedStyle(list);
      const grid = listStyle.display.includes("grid");
      const rowGap = parseFloat(listStyle.rowGap || listStyle.gap) || 0;
      // A last row acquires inter-entry spacing once it has a continuation.
      const spacer = !grid && !row.nextElementSibling ? row.cloneNode(false) as HTMLElement : null;
      if (spacer) row.after(spacer);
      const following = row.nextElementSibling;
      const measure = (slice: HTMLElement) => {
        if (grid) return marginBox(slice) + rowGap;
        const box = slice.getBoundingClientRect();
        return Math.max(box.height, following!.getBoundingClientRect().top - box.top);
      };
      const read = () => splitPaperEntry(row, points, firstPageHeight, fullPageHeight, measure);
      const slices = grid ? measureGridItems(list, read) : read();
      spacer?.remove();
      if (!slices.length) return [];

      const fragments = slices.map((slice, index) => ({ ...slice, id: `${id}:${index}` }));
      const entries = unit.entries!;
      entries.splice(entries.findIndex(entry => entry.id === id), 1, ...fragments);
      row.replaceWith(...fragments.map(fragment => fragment.el));
      candidates.delete(id);
      return fragments.map(({ id: fragmentId, height }) => ({ id: fragmentId, height }));
    }, { strictFit });
    return { article: copy, units: measured, result };
  } finally {
    copy.remove();
    article.style.display = previousDisplay;
  }
}

function entryContinuationIssues(sheets: HTMLElement[]): PaperLayoutIssue[] {
  const startPages = new Map<string, number>();
  const issues = new Map<string, PaperLayoutIssue>();
  sheets.forEach((sheet, index) => {
    const page = index + 1;
    for (const fragment of sheet.querySelectorAll<HTMLElement>("[data-paper-entry-fragment]")) {
      const location = readPaperLocation(fragment);
      if (!location?.itemId) continue;
      const key = entryLocationKey(location.sectionId, location.itemId);
      const first = startPages.get(key);
      if (first === undefined) startPages.set(key, page);
      else if (page > first && fragment.dataset.paperEntryFragment === "continued" && !issues.has(key)) issues.set(key, {
        type: "split-item",
        severity: "warning",
        fieldPath: "/" + key,
        message: "此条目按完整要点续到下一页",
        page,
        location,
      });
    }
  });
  return [...issues.values()];
}

/**
 * 生成某单元在指定页切片的克隆节点（原树保留在隐藏测量容器中由 React
 * 管理，绝不移动——避免 React 卸载时 removeChild 冲突）。
 */
function cloneSectionCell(unit: MeasuredElUnit, cell: {
  partial: boolean;
  entryIds: string[];
  continued?: boolean;
  headerless?: boolean;
}): HTMLElement {
  const el = unit.el;
  const list = el.querySelector(":scope > ol") as HTMLElement | null;
  const indexById = new Map((unit.entries ?? []).map((e, i) => [e.id, i]));
  const selected = cell.entryIds
    .map((id) => indexById.get(id))
    .filter((i): i is number => i !== undefined);

  // 整块且非续页：深克隆整个 section
  if (!list || (!cell.headerless && !cell.partial && !cell.continued && cell.entryIds.length === (unit.entries?.length ?? 0))) {
    return el.cloneNode(true) as HTMLElement;
  }

  const wrap = !cell.headerless && el.dataset.measuredSpacing === "true"
    ? el.cloneNode(false) as HTMLElement
    : document.createElement("div");
  if (el.dataset.paperSection) wrap.dataset.paperSection = el.dataset.paperSection;
  // 首条被迫独立成页时只保留条目。
  const headerEls = cell.headerless ? [] : Array.from(el.children).filter((c) => c !== list);

  // 标题：续页加「（续）」角标
  headerEls.forEach((headerEl, index) => {
    const clone = headerEl.cloneNode(true) as HTMLElement;
    if (cell.continued && index === 0) {
      const mark = document.createElement("span");
      mark.textContent = CONTINUED_MARK;
      mark.style.cssText = "font-size:0.78em;font-weight:400;margin-left:0.5em;color:inherit;opacity:0.7";
      clone.appendChild(mark);
    }
    wrap.appendChild(clone);
  });

  const listClone = list.cloneNode(false) as HTMLElement;
  for (const i of selected) {
    const entryEl = unit.entries![i]!.el;
    listClone.appendChild(entryEl.cloneNode(true) as HTMLElement);
  }
  wrap.appendChild(listClone);
  return wrap;
}

// Comparison and focus are transient UI states. Font remeasurement should
// never replace the currently highlighted entry just because it is selected.
function sameSheetContent(current: HTMLElement, next: HTMLElement) {
  if (current.isEqualNode(next)) return true;
  if (!current.querySelector("[data-comparison-target]")) return false;
  const plain = current.cloneNode(true) as HTMLElement;
  for (const target of plain.querySelectorAll("[data-comparison-target]")) {
    target.removeAttribute("data-comparison-target");
  }
  return plain.isEqualNode(next);
}

export function PaginatedPaper({
  model,
  densityMode = model.appearance?.density ?? "auto",
  onLayout,
  className = "",
}: {
  model: RenderModel;
  /** 自动密度或手动档位（RS1 为会话态，不落库）。 */
  densityMode?: DensityMode;
  /** 同一次布局的页数/问题/填充率回传（页码、提示均以此为源）。 */
  onLayout?: (info: PaperLayoutInfo) => void;
  className?: string;
}) {
  const measureHostRef = useRef<HTMLDivElement>(null);
  const sheetsHostRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [retryTick, setRetryTick] = useState(0);
  const [auto, setAuto] = useState<AutoDensityState>(initialDensityState);
  /** 已完成测量并出片的签名：此后测量树由 React 移除，避免文本重复/干扰查找。 */
  const [measuredSig, setMeasuredSig] = useState<string | null>(null);
  /** 字体就绪门控：字体落地前的测量不稳定（回退字体度量不同），此时上报
   *  填充率会把死区噪声计入状态机、清零连续评估计数（A02 根因）。就绪后
   *  连续测量两轮并各上报一次，构成「连续两次同向评估」的真实输入。 */
  const [fontsReady, setFontsReady] = useState<boolean>(
    () => typeof document === "undefined" || !document.fonts,
  );
  const [fontsTick, setFontsTick] = useState(0);
  const [screenTick, setScreenTick] = useState(0);
  const printingRef = useRef(false);
  const pendingFontsRef = useRef(false);
  const fontTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // One stricter re-pagination per model/density/font measurement if the
  // rendered DOM disproves the allocator's normal fractional fit allowance.
  const strictFitKeyRef = useRef<string | null>(null);
  const autoRef = useRef(auto);
  autoRef.current = auto;
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const paper = PAPER_MM[model.paper];
  const localFonts = usePaperFonts(model, retryTick);
  const waitingForFonts = !localFonts.ready && !localFonts.error;
  const resolvedDensity: Density = densityMode === "auto" ? auto.density : densityMode;
  const spec = DENSITY_SPEC[resolvedDensity];
  const fontMm = model.appearance?.fontSize !== undefined ? model.appearance.fontSize * 25.4 / 72 : BASE_FONT_MM * spec.fontScale;
  const padVMm = model.appearance?.margin ?? BASE_PADDING_MM.vertical * spec.paddingScale;
  const padHMm = model.appearance?.margin ?? BASE_PADDING_MM.horizontal * spec.paddingScale;

  const modelKey = JSON.stringify(model);
  const sig = `${modelKey}|${densityMode}|${resolvedDensity}|${retryTick}|${fontsTick}|${screenTick}|${localFonts.ready}|${localFonts.error}`;
  const strictFitKey = `${modelKey}|${resolvedDensity}|${fontsTick}|${localFonts.ready}|${localFonts.error}`;

  const isPrinting = useCallback(() => {
    // Remember a synchronous media observation even before its change event.
    if (typeof window !== "undefined" && window.matchMedia?.("print").matches) printingRef.current = true;
    return printingRef.current;
  }, []);

  const measureFonts = useCallback(() => {
    if (isPrinting()) { pendingFontsRef.current = true; return; }
    pendingFontsRef.current = false;
    setFontsTick((t) => t + 1);
    if (fontTimerRef.current) clearTimeout(fontTimerRef.current);
    fontTimerRef.current = setTimeout(() => {
      fontTimerRef.current = null;
      if (isPrinting()) { pendingFontsRef.current = true; return; }
      setFontsTick((t) => t + 1);
    }, 60);
  }, [isPrinting]);

  // 仅在挂载时执行一次：字体落地后解锁评估并连测两轮（间隔一拍），为自动
  // 密度提供两次稳定评估。刻意不依赖 sig——fonts.ready 已 resolved 时若随
  // sig 重挂会再次 setState，造成无限重布局。
  useEffect(() => {
    if (typeof document === "undefined" || !document.fonts?.ready) return;
    let alive = true;
    void document.fonts.ready.then(() => {
      if (!alive) return;
      setFontsReady(true);
      measureFonts();
    });
    return () => {
      alive = false;
      if (fontTimerRef.current) clearTimeout(fontTimerRef.current);
      fontTimerRef.current = null;
    };
  }, [measureFonts]);

  useEffect(() => {
    const media = window.matchMedia?.("print");
    const enter = () => { printingRef.current = true; };
    const resume = () => {
      if (media?.matches || !printingRef.current) return;
      printingRef.current = false;
      // Printing hides .pp-measure. Keep the last valid sheets until screen
      // returns, then remount the latest model even if its signature is unchanged.
      setScreenTick((t) => t + 1);
      if (pendingFontsRef.current) measureFonts();
    };
    const change = () => { if (media?.matches) enter(); else resume(); };
    printingRef.current = media?.matches ?? false;
    media?.addEventListener("change", change);
    window.addEventListener("beforeprint", enter);
    window.addEventListener("afterprint", resume);
    return () => {
      media?.removeEventListener("change", change);
      window.removeEventListener("beforeprint", enter);
      window.removeEventListener("afterprint", resume);
    };
  }, [measureFonts]);

  // 每次布局的末页填充率先入队，去抖 flush 时按序过状态机：两次布局（挂载 +
  // 字体就绪重测）产生两次真实评估，满足「连续两次同向评估才切换」；输入
  // 抖动时按序评估仍受滞回保护。若只在去抖回调里记一次评估，快速连续两次
  // 布局会被合并，streak 永远达不到 2（A02 根因）。
  const pendingFillsRef = useRef<number[]>([]);
  const reportFill = useCallback(
    (fill: number, onSettled: () => void) => {
      pendingFillsRef.current.push(fill);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        debounceRef.current = null;
        // Retain queued evaluations; the next screen layout restarts the flush.
        if (isPrinting()) return;
        const fills = pendingFillsRef.current;
        pendingFillsRef.current = [];
        const next = fills.reduce((state, f) => evaluateDensity(state, f), auto);
        setAuto(next);
        // A density change needs a fresh measurement before PDF confirmation.
        if (next.density === auto.density) onSettled();
      }, 400);
    },
    [auto, isPrinting],
  );
  useLayoutEffect(() => {
    if (densityMode !== "auto") pendingFillsRef.current = [];
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = null;
    };
  }, [sig, densityMode]);

  useLayoutEffect(() => {
    if (isPrinting()) return;
    const measureHost = measureHostRef.current;
    const sheetsHost = sheetsHostRef.current;
    if (!measureHost || !sheetsHost) return;
    if (!localFonts.ready) {
      const message = localFonts.error;
      setError(message);
      onLayout?.({
        modelKey, pageCount: 0, issues: [], pageStarts: [], lastPageFill: 0, resolvedDensity, error: message,
        ...(waitingForFonts ? { waitingForFonts: true } : {}),
      });
      return;
    }
    try {
      measureHost.style.display = "";
      let article = measureHost.firstElementChild as HTMLElement | null;
      if (!article) {
        sheetsHost.replaceChildren();
        setError("模板渲染失败：未找到内容根节点。");
        onLayout?.({ modelKey, pageCount: 0, issues: [], pageStarts: [], lastPageFill: 0, resolvedDensity, error: "模板渲染失败，未找到内容根节点。" });
        return;
      }

      let units = measureChildren(article, "u");
      // 可写容量 = 纸张高度 − 上下页边距（与可见纸张同一 mm 口径）。
      // 不能用 measureHost.clientHeight：它包含页边距，会高估约 2×padV，把内容
      // 排到纸张下缘之外再被 overflow:hidden 裁切（A01 根因）。
      const columnInsets = Math.max(0, ...units.filter(unit => unit.kind === "columns").map(unit => {
        const style = getComputedStyle(unit.el);
        const margin = (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0);
        const padding = Math.max(0, ...Array.from(unit.el.children).map(column => {
          const columnStyle = getComputedStyle(column);
          return (parseFloat(columnStyle.paddingTop) || 0) + (parseFloat(columnStyle.paddingBottom) || 0);
        }));
        return margin + padding;
      }));
      // Column flows exclude their grid's margin and column padding. Reserve
      // that real container space on every page before using the unchanged
      // pagination allocator, including at 100% observation scale.
      const capacity = (paper.height - 2 * padVMm) * MM_TO_PX - columnInsets;
      // 退化环境（jsdom 等无法测量）→ 单页承载全部内容，不报错不裁切
      const measurable = units.some((u) => u.height > 0);
      if (!measurable) {
        // 无法测量的环境（jsdom 等）：测量容器本身作为唯一纸张展示，节点不动
        measureHost.classList.add("resume-page", "bg-white");
        measureHost.style.height = `${paper.height}mm`;
        measureHost.style.display = "";
        sheetsHost.replaceChildren();
        setError(null);
        onLayout?.({ modelKey, pageCount: 1, issues: [], pageStarts: [], lastPageFill: 0, resolvedDensity, error: null });
        return;
      }
      if (capacity <= 0) throw new Error("纸张版心高度为 0");
      const strictFit = strictFitKeyRef.current === strictFitKey;
      const layout = paginateMeasuredPaper(article, units, capacity, strictFit);
      article = layout.article;
      units = layout.units;
      const { result } = layout;

      // —— DOM 搬运：按切片把原节点移入可见纸张 ——
      const sheetCount = Math.max(1, result.pageCount);
      const sheets: HTMLElement[] = [];
      for (let i = 0; i < sheetCount; i++) {
        const sheet = document.createElement("div");
        sheet.className = `resume-page resume-appearance bg-white ${className}`;
        for (const [key, value] of Object.entries(appearanceAttributes(model.appearance))) if (value !== undefined) sheet.setAttribute(key, String(value));
        sheet.dataset.paper = model.paper;
        sheet.dataset.page = String(i + 1);
        sheet.style.cssText = [
          `width: ${paper.width}mm`,
          `height: ${paper.height}mm`,
          `padding: ${padVMm}mm ${padHMm}mm`,
          `font-size: ${fontMm}mm`,
          `line-height: ${spec.lineHeight}`,
          "box-sizing: border-box",
          "overflow: hidden",
          "position: relative",
          "display: flex",
          "flex-direction: column",
        ].join(";");
        const styles = appearanceStyle(model.appearance);
        for (const [key, value] of Object.entries(styles)) {
          if (key.startsWith("--")) sheet.style.setProperty(key, String(value));
          else if (key === "fontFamily") sheet.style.fontFamily = String(value);
        }
        sheets.push(sheet);
      }

      const unitById = new Map<string, MeasuredElUnit>();
      const indexUnit = (u: MeasuredElUnit) => {
        unitById.set(u.id, u);
        (u.columns ?? []).forEach((col) => col.forEach(indexUnit));
      };
      units.forEach(indexUnit);

      const firstLocation = (cells: CellRef[]): PaperPageStart["locations"][number] | null => {
        for (const cell of cells) {
          const unit = unitById.get(cell.unit.id);
          const entry = unit?.entries?.find(item => item.id === cell.entryIds[0]);
          const source = entry?.el ?? unit?.el ?? null;
          const location = readPaperLocation(source);
          if (location) {
            const lane = source?.closest<HTMLElement>("[data-paper-lane]")?.dataset.paperLane;
            return { ...location, ...(lane === "main" || lane === "sidebar" ? { lane } : {}) };
          }
        }
        return null;
      };
      const pageStarts = result.pages.slice(1).map((page, index) => ({
        page: index + 2,
        locations: [page.cells, ...(page.columns ?? [])].flatMap(cells => {
          const location = firstLocation(cells);
          return location ? [location] : [];
        }),
      }));

      const cellEls = (cell: { unit: { id: string }; partial: boolean; entryIds: string[]; continued?: boolean; headerless?: boolean }) => {
        const unit = unitById.get(cell.unit.id);
        if (!unit) return;
        if (unit.kind === "section") return cloneSectionCell(unit, cell);
        const host = document.createElement("div");
        host.appendChild(unit.el.cloneNode(true) as HTMLElement);
        return host;
      };

      result.pages.forEach((page, i) => {
        const sheet = sheets[i]!;
        const host = article.cloneNode(false) as HTMLElement;
        sheet.appendChild(host);
        for (const cell of page.cells) {
          const wrap = cellEls(cell);
          if (wrap) host.appendChild(wrap);
        }
        if (page.columns) {
          const gridUnit = units.find((u) => u.kind === "columns");
          if (gridUnit) {
            const gridClone = gridUnit.el.cloneNode(false) as HTMLElement;
            page.columns.forEach((colCells, colIndex) => {
              const colEl = (gridUnit.el.children[colIndex] ?? gridUnit.el.children[0]) as HTMLElement;
              const colClone = colEl.cloneNode(false) as HTMLElement;
              for (const cell of colCells) {
                const unit = unitById.get(cell.unit.id);
                if (!unit) continue;
                if (unit.kind === "section") colClone.appendChild(cloneSectionCell(unit, cell));
                else colClone.appendChild(unit.el.cloneNode(true) as HTMLElement);
              }
              gridClone.appendChild(colClone);
            });
            host.appendChild(gridClone);
          }
        }
      });

      // 模板页脚（析策等）：每页注入「第 X 页 / 共 Y 页」。页脚放在纸张下页边距
      // 区域内（绝对定位，不进入版心测量与边界校验），打印路径随纸张输出。
      if (getTemplate(model.templateId)?.pageFooter) {
        sheets.forEach((sheet, index) => {
          const footer = document.createElement("div");
          footer.textContent = `第 ${index + 1} 页 / 共 ${sheets.length} 页`;
          footer.setAttribute("aria-hidden", "true");
          footer.style.cssText = [
            "position: absolute",
            "bottom: 4mm",
            `right: ${padHMm}mm`,
            "font-size: 2.2mm",
            "line-height: 1.2",
            "letter-spacing: 0.08em",
            "color: #8a919c",
          ].join(";");
          sheet.appendChild(footer);
        });
      }

      // Fonts and automatic density can settle more than once. Keep a live
      // sheet mounted when its size and appearance are identical. Clearing the
      // whole host before measuring used to drop scroll anchors, even on a
      // second pass producing exactly the same paper.
      while (sheetsHost.childElementCount > sheets.length) sheetsHost.lastElementChild?.remove();
      sheets.forEach((sheet, index) => {
        const current = sheetsHost.children.item(index);
        if (!current) {
          sheetsHost.appendChild(sheet);
        } else if (current instanceof HTMLElement && current.cloneNode(false).isEqualNode(sheet.cloneNode(false))) {
          if (!sameSheetContent(current, sheet)) current.replaceChildren(...Array.from(sheet.childNodes));
          sheets[index] = current;
        } else {
          current.replaceWith(sheet);
        }
      });

      // 最终可见边界校验：把模板实际行高/外间距/栅格效果等未纳入测量的因素兜住。
      // 注意不能用 scrollHeight：固定高度的 flex 容器（article 为 h-full flex-col）
      // 在 Chromium 上 scrollHeight 会虚高（报告 flex 前的假想尺寸），导致误报。
      // 用几何事实——所有后代盒的最大底部 vs article 内容盒底部；横向沿用纸张
      // 级 scrollWidth（长链接阻断已由 E2E 实证）。任何可见溢出一律 blocking。
      const locatedIssues: PaperLayoutIssue[] = result.issues.map(issue => {
        const parts = issue.fieldPath.split("/");
        const last = parts.at(-1) ?? "";
        const unit = unitById.get(last) ?? unitById.get(parts.at(-2) ?? "");
        const entry = unit?.entries?.find(item => item.id === last);
        const location = readPaperLocation(entry?.el ?? unit?.el ?? null);
        // A heading can be placed on an earlier sheet than its entry.
        const matchingPages = location?.itemId
          ? paperTargets(sheetsHost, location).map(node => Number(node.closest<HTMLElement>("[data-page]")?.dataset.page)).filter(Number.isFinite)
          : [];
        const page = matchingPages.find(value => value >= issue.page) ?? matchingPages[0] ?? issue.page;
        return { ...issue, page, ...(location ? { location } : {}) };
      });
      locatedIssues.push(...entryContinuationIssues(sheets));
      let retryStrictFit = false;
      const irreducibleOverflow = result.issues.some(issue => issue.type === "overflow" && issue.severity === "blocking");
      sheets.forEach((sheet, index) => {
        const inner = sheet.querySelector("article") ?? sheet;
        const innerTop = inner.getBoundingClientRect().top;
        const contentBottom = innerTop + inner.clientHeight;
        let maxBottom = innerTop;
        let maxRight = sheet.getBoundingClientRect().right + 1;
        let bottomElement: Element | null = null;
        let rightElement: Element | null = null;
        // Soft URL breaks can report a zero box at the viewport origin. They
        // have no painted content, even when the containing sheet is offscreen.
        inner.querySelectorAll(":not(wbr)").forEach((el) => {
          const { bottom, right } = el.getBoundingClientRect();
          if (bottom > maxBottom) {
            maxBottom = bottom;
            bottomElement = el;
          }
          if (right > maxRight) {
            maxRight = right;
            rightElement = el;
          }
        });
        if (maxBottom > contentBottom + 1) {
          if (!strictFit && !irreducibleOverflow) retryStrictFit = true;
          const location = readPaperLocation(bottomElement);
          locatedIssues.push({
            type: "overflow",
            severity: "blocking",
            page: index + 1,
            fieldPath: `/${model.templateId}`,
            message: "本页内容超出纸张可见下边界（可能被裁切），导出前请精简内容",
            ...(location ? { location } : {}),
          });
        }
        if (sheet.scrollWidth > sheet.clientWidth + 1) {
          const location = readPaperLocation(rightElement);
          locatedIssues.push({
            type: "overflow",
            severity: "blocking",
            page: index + 1,
            fieldPath: `/${model.templateId}`,
            message: "本页存在横向溢出的超长内容（可能是未断行的长链接），导出前请缩短或断行",
            ...(location ? { location } : {}),
          });
        }
      });

      if (retryStrictFit) {
        strictFitKeyRef.current = strictFitKey;
        setScreenTick(t => t + 1);
        return;
      }

      setError(null);
      setMeasuredSig(sig);
      const info: PaperLayoutInfo = {
        modelKey,
        pageCount: result.pageCount,
        issues: locatedIssues,
        pageStarts,
        lastPageFill: result.lastPageFill,
        resolvedDensity,
        error: null,
      };
      if (densityMode === "auto") {
        onLayout?.({ ...info, settlingDensity: true });
        if (fontsReady) reportFill(result.lastPageFill, () => onLayout?.(info));
      } else {
        onLayout?.(info);
      }
    } catch (cause) {
      sheetsHost.replaceChildren();
      const message = cause instanceof Error ? cause.message : "纸张布局失败";
      setError(message);
      setMeasuredSig(sig);
      onLayout?.({ modelKey, pageCount: 0, issues: [], pageStarts: [], lastPageFill: 0, resolvedDensity, error: message });
    }
  }, [sig]);

  return (
    <div className="pp-root" data-density={resolvedDensity}>
      {/* 隐藏测量容器：key 变化时 React 重挂全新模板树 */}
      <div
        ref={measureHostRef}
        className="pp-measure resume-appearance"
        {...appearanceAttributes(model.appearance)}
        aria-hidden="true"
        style={{
          width: `${paper.width}mm`,
          // 高度不固定：模板的 h-full article 在自然高度下布局，避免固定高度
          // flex 纵列的 flex-shrink 在内容超页时压缩测量高度（A01 测量失真根因）
          padding: `${padVMm}mm ${padHMm}mm`,
          fontSize: `${fontMm}mm`,
          lineHeight: DENSITY_SPEC[resolvedDensity].lineHeight,
          boxSizing: "border-box",
          position: "absolute",
          left: -10000,
          top: 0,
          overflow: "hidden",
          visibility: "hidden",
          pointerEvents: "none",
          ...appearanceStyle(model.appearance),
        }}
      >
        {measuredSig === sig ? null : <TemplateBody key={sig} model={model} />}
      </div>

      {waitingForFonts && measuredSig === null ? (
        <div className={`grid place-items-center bg-white text-sm text-ink-soft ${className ?? ""}`} style={{ width: `${paper.width}mm`, height: `${paper.height}mm` }} role="status">
          正在加载本地字体
        </div>
      ) : null}
      {error ? (
        <div className="flex flex-col items-center gap-3 rounded-[var(--radius)] border border-hairline bg-surface px-6 py-10 text-center" role="alert">
          <p className="text-sm font-semibold">预览渲染失败</p>
          <p className="max-w-xs text-xs text-ink-soft">
            {error}
          </p>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={() => setRetryTick((t) => t + 1)}>
            重试渲染
          </button>
        </div>
      ) : null}
      <div ref={sheetsHostRef} hidden={!!error} style={{ display: error ? "none" : undefined }} className="pp-sheets flex flex-col items-center gap-6" />
    </div>
  );
}
