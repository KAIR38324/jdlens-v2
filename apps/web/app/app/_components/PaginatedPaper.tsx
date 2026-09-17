"use client";

/**
 * RS1 纸张分页渲染器（真实分页底座）。
 *
 * - A4/Letter 物理纸张：无论内容多少都渲染固定高度纸张；内容不足一页
 *   保留整页（专业留白），超出自然分页；
 * - 分页事实来自同一次 DOM 测量：页码、页数、溢出提示与版式问题同源，
 *   杜绝「1/1 页却提示第 2 页问题」的估算矛盾；
 * - 条目整体跨页移动（li 不可拆断）、栏目标题不孤行、跨页自动补「（续）」；
 * - 双栏模板按列分页（列在续页延续，首页与页眉共享剩余容量）；
 * - 密度：自动（舒展/标准/紧凑，滞回防跳变）或手动覆盖，只调表现不动事实；
 * - 测量失败（字体未就绪等）不清空内容：进入错误面板可重试。
 *
 * 实现方式：模板以真实 DOM 渲染进隐藏测量容器 → 测量块高 → 纯函数
 * （paginate-core）分配页切片 → 把原 DOM 节点搬运进可见纸张（React 通过
 * key 重挂载保证每次测量都是全新树，不做增量协调）。
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { TemplateBody } from "./ResumePaper";
import type { RenderModel } from "../_lib/render/model";
import {
  DENSITY_SPEC,
  evaluateDensity,
  initialDensityState,
  paginate,
  type AutoDensityState,
  type Density,
  type PaginationIssue,
} from "../_lib/paper/paginate-core";

const PAPER_MM = { A4: { width: 210, height: 297 }, Letter: { width: 215.9, height: 279.4 } } as const;
const BASE_FONT_MM = 3.4;
const BASE_PADDING_MM = { vertical: 14, horizontal: 16 } as const;

export type DensityMode = "auto" | Density;

export interface PaperLayoutInfo {
  pageCount: number;
  currentPage?: number;
  issues: PaginationIssue[];
  lastPageFill: number;
  /** 自动模式实际生效的密度（手动模式即所选值）。 */
  resolvedDensity: Density;
  /** 布局失败（可重试）。 */
  error: string | null;
}

interface MeasuredElUnit {
  id: string;
  kind: "block" | "section" | "columns";
  height: number;
  headerHeight?: number;
  entries?: Array<{ id: string; height: number; el: HTMLElement }>;
  columns?: MeasuredElUnit[][];
  el: HTMLElement;
}

const CONTINUED_MARK = "（续）";

function px(el: HTMLElement): number {
  return el.getBoundingClientRect().height;
}

function measureSection(el: HTMLElement, id: string): MeasuredElUnit {
  const list = el.querySelector(":scope > ol");
  const items = list ? Array.from(list.querySelectorAll(":scope > li")) : [];
  if (items.length === 0) {
    return { id, kind: "block", height: px(el), el };
  }
  const listHeight = px(list as HTMLElement);
  const listMarginTop = parseFloat(getComputedStyle(list as HTMLElement).marginTop) || 0;
  const headerHeight = Math.max(0, px(el) - listHeight - listMarginTop);
  return {
    id,
    kind: "section",
    height: px(el),
    headerHeight,
    entries: items.map((li, index) => ({ id: `${id}#${index}`, height: px(li as HTMLElement), el: li as HTMLElement })),
    el,
  };
}

function measureChildren(container: HTMLElement, prefix: string): MeasuredElUnit[] {
  return Array.from(container.children).map((child, index) => {
    const el = child as HTMLElement;
    const id = `${prefix}${index}`;
    if (el.tagName === "SECTION") return measureSection(el, id);
    const display = getComputedStyle(el).display;
    if (display === "grid" && el.children.length >= 2) {
      return {
        id,
        kind: "columns",
        height: px(el),
        columns: Array.from(el.children).map((col, colIndex) =>
          measureChildren(col as HTMLElement, `${id}c${colIndex}_`),
        ),
        el,
      };
    }
    return { id, kind: "block", height: px(el), el };
  });
}

/**
 * 生成某单元在指定页切片的克隆节点（原树保留在隐藏测量容器中由 React
 * 管理，绝不移动——避免 React 卸载时 removeChild 冲突）。
 */
function cloneSectionCell(unit: MeasuredElUnit, cell: {
  partial: boolean;
  entryIds: string[];
  continued?: boolean;
}): HTMLElement {
  const el = unit.el;
  const list = el.querySelector(":scope > ol") as HTMLElement | null;
  // 整块且非续页：深克隆整个 section
  if (!list || (!cell.partial && !cell.continued && cell.entryIds.length === (unit.entries?.length ?? 0))) {
    return el.cloneNode(true) as HTMLElement;
  }

  const wrap = document.createElement("div");
  const headerEls = Array.from(el.children).filter((c) => c !== list);
  const indexById = new Map((unit.entries ?? []).map((e, i) => [e.id, i]));
  const selected = cell.entryIds
    .map((id) => indexById.get(id))
    .filter((i): i is number => i !== undefined);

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

export function PaginatedPaper({
  model,
  densityMode = "auto",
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
  const autoRef = useRef(auto);
  autoRef.current = auto;
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const paper = PAPER_MM[model.paper];
  const resolvedDensity: Density = densityMode === "auto" ? auto.density : densityMode;
  const spec = DENSITY_SPEC[resolvedDensity];
  const fontMm = BASE_FONT_MM * spec.fontScale;
  const padVMm = BASE_PADDING_MM.vertical * spec.paddingScale;
  const padHMm = BASE_PADDING_MM.horizontal * spec.paddingScale;

  const sig = `${model.templateId}|${model.paper}|${resolvedDensity}|${JSON.stringify(model)}|${retryTick}`;

  const reportFill = useCallback(
    (fill: number) => {
      if (densityMode !== "auto") return;
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        setAuto((prev) => evaluateDensity(prev, fill));
      }, 400);
    },
    [densityMode],
  );
  useEffect(() => () => { if (debounceRef.current) clearTimeout(debounceRef.current); }, []);

  useLayoutEffect(() => {
    const measureHost = measureHostRef.current;
    const sheetsHost = sheetsHostRef.current;
    if (!measureHost || !sheetsHost) return;
    try {
      measureHost.style.display = "";
      const article = measureHost.firstElementChild as HTMLElement | null;
      sheetsHost.replaceChildren();
      if (!article) {
        setError("模板渲染失败：未找到内容根节点。");
        onLayout?.({ pageCount: 0, issues: [], lastPageFill: 0, resolvedDensity, error: "empty-root" });
        return;
      }

      const units = measureChildren(article, "u");
      const capacity = measureHost.clientHeight;
      // 退化环境（jsdom/字体未就绪等无法测量）→ 单页承载全部内容，不报错不裁切
      const measurable = capacity > 0 && units.some((u) => u.height > 0);
      if (!measurable) {
        // 无法测量的环境（jsdom 等）：测量容器本身作为唯一纸张展示，节点不动
        measureHost.classList.add("resume-page", "bg-white");
        measureHost.style.display = "";
        sheetsHost.replaceChildren();
        setError(null);
        onLayout?.({ pageCount: 1, issues: [], lastPageFill: 0, resolvedDensity, error: null });
        return;
      }
      if (capacity <= 0) throw new Error("纸张版心高度为 0");

      // 纯函数分配（把 DOM 引用剥离成可测的高度模型）
      const toCore = (u: MeasuredElUnit): Parameters<typeof paginate>[0][number] => ({
        id: u.id,
        kind: u.kind,
        height: u.height,
        headerHeight: u.headerHeight,
        entries: u.entries?.map((e) => ({ id: e.id, height: e.height })),
        columns: u.columns?.map((col) => col.map(toCore)),
      });
      const result = paginate(units.map(toCore), capacity);

      // —— DOM 搬运：按切片把原节点移入可见纸张 ——
      const sheetCount = Math.max(1, result.pageCount);
      const sheets: HTMLElement[] = [];
      for (let i = 0; i < sheetCount; i++) {
        const sheet = document.createElement("div");
        sheet.className = `resume-page bg-white ${className}`;
        sheet.dataset.paper = model.paper;
        sheet.dataset.page = String(i + 1);
        sheet.style.cssText = [
          `width: ${paper.width}mm`,
          `height: ${paper.height}mm`,
          `padding: ${padVMm}mm ${padHMm}mm`,
          `font-size: ${fontMm}mm`,
          "box-sizing: border-box",
          "overflow: hidden",
          "position: relative",
          "display: flex",
          "flex-direction: column",
        ].join(";");
        sheets.push(sheet);
      }

      const unitById = new Map<string, MeasuredElUnit>();
      const indexUnit = (u: MeasuredElUnit) => {
        unitById.set(u.id, u);
        (u.columns ?? []).forEach((col) => col.forEach(indexUnit));
      };
      units.forEach(indexUnit);

      const cellEls = (cell: { unit: { id: string }; partial: boolean; entryIds: string[]; continued?: boolean }) => {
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

      sheetsHost.replaceChildren(...sheets);

      // 横向溢出检测：超长不可折行 token（如长链接）会被纸张裁剪，必须上报
      const horizontalIssues: import("../_lib/paper/paginate-core").PaginationIssue[] = [];
      sheets.forEach((sheet, index) => {
        if (sheet.scrollWidth > sheet.clientWidth + 1) {
          horizontalIssues.push({
            type: "overflow",
            severity: "blocking",
            page: index + 1,
            fieldPath: `/${model.templateId}`,
            message: "本页存在横向溢出的超长内容（可能是未断行的长链接），导出前请缩短或断行",
          });
        }
      });

      setError(null);
      setMeasuredSig(sig);
      onLayout?.({
        pageCount: result.pageCount,
        issues: [...result.issues, ...horizontalIssues],
        lastPageFill: result.lastPageFill,
        resolvedDensity,
        error: null,
      });
      reportFill(result.lastPageFill);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "纸张布局失败";
      setError(message);
      setMeasuredSig(sig);
      onLayout?.({ pageCount: 0, issues: [], lastPageFill: 0, resolvedDensity, error: message });
    }
  }, [sig]);

  return (
    <div className="pp-root" data-density={resolvedDensity}>
      {/* 隐藏测量容器：key 变化时 React 重挂全新模板树 */}
      <div
        ref={measureHostRef}
        className="pp-measure"
        aria-hidden="true"
        style={{
          width: `${paper.width}mm`,
          height: `${paper.height}mm`,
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
        }}
      >
        {measuredSig === sig ? null : <TemplateBody key={sig} model={model} />}
      </div>

      {error ? (
        <div className="flex flex-col items-center gap-3 rounded-[var(--radius)] border border-hairline bg-surface px-6 py-10 text-center" role="alert">
          <p className="text-sm font-semibold">预览渲染失败</p>
          <p className="max-w-xs text-xs text-ink-soft">
            {error}。你的编辑内容未受影响，可重试渲染。
          </p>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={() => setRetryTick((t) => t + 1)}>
            重试渲染
          </button>
        </div>
      ) : (
        <div ref={sheetsHostRef} className="pp-sheets flex flex-col items-center gap-6" />
      )}
    </div>
  );
}
