"use client";

import { DateField } from "../../_components/fields/DateField";
import { SelectField } from "../../_components/fields/SelectField";
import { ObjectMark } from "../../../_ui/Elements";

/**
 * F10 表格视图：
 * - 手写虚拟滚动（按密度固定行高，overscan 10，绝对定位窗口；1000 行保持流畅）；
 * - 行内编辑：状态（与看板/详情同一 changeApplicationStatus 命令路径）、优先级、
 *   公司/职位文本、下一步时间；Enter/失焦保存，Esc 取消；CAS 冲突由命令层提示；
 * - 列配置：显示/隐藏、上下移动重排（键盘可达）、宽度、冻结核心列（首列）、密度；
 * - 分组：按状态/来源/月份/公司分组，组头可折叠；
 * - 批量操作：状态变更（逐条带事件）、加标签、归档/恢复、删除（图级原子，报告 X/Y）。
 * 移动端（<768px）降级为字段摘要卡片列表（渲染上限 + 「显示更多」，无横向溢出）。
 */
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Application, ViewConfig } from "@jdlens/contract-client/generated";
import {
  APPLICATION_STATUS_LABELS,
  APPLICATION_STATUSES,
  decodeCustomFieldValue,
  groupApplications,
  nextStepTypeLabel,
  sortApplications,
  type ApplicationGroupBy,
  type ApplicationSort,
  type ApplicationStatus,
  type CustomFieldDef,
} from "@jdlens/domain";
import { Dialog } from "../../_components/Dialog";
import { inputClassName } from "../../_components/Field";
import { WorkIcon } from "../../_components/WorkIcon";
import type { ApplicationCommandApi } from "./ApplicationsClient";
import {
  CUSTOM_COLUMN_PREFIX,
  formatDate,
  formatDateTime,
  PRIORITY_LABELS,
} from "../_lib/view-config";

interface BuiltinColumn {
  id: string;
  label: string;
  width: number;
}

const BUILTIN_COLUMNS: readonly BuiltinColumn[] = [
  { id: "company", label: "公司", width: 152 },
  { id: "position", label: "职位", width: 142 },
  { id: "status", label: "状态", width: 110 },
  { id: "priority", label: "优先级", width: 86 },
  { id: "source", label: "来源", width: 76 },
  { id: "appliedAt", label: "投递时间", width: 98 },
  { id: "nextStepAt", label: "下一步", width: 148 },
  { id: "tags", label: "标签", width: 82 },
  { id: "updatedAt", label: "更新于", width: 150 },
];

const SORTABLE = new Set(["company", "position", "status", "priority", "source", "appliedAt", "nextStepAt", "updatedAt", "createdAt"]);

const DENSITY_LABELS: Readonly<Record<ViewConfig["density"], string>> = {
  compact: "紧凑",
  comfortable: "跟随工作台",
  spacious: "宽松",
};

const OVERSCAN = 10;
const CHECKBOX_WIDTH = 36;

type FlatRow =
  | { kind: "group"; key: string; label: string; count: number }
  | { kind: "app"; app: Application };

/** Preserve the end of a clipped identity without changing the stored value. */
function IdentityCell({ value, label, onEdit }: { value: string; label: string; onEdit: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const measureText = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(false);
  useLayoutEffect(() => {
    let active = true;
    const measure = () => {
      if (!active || !button.current || !measureText.current) return;
      const width = button.current.clientWidth;
      setOverflow(width > 0 && measureText.current.getBoundingClientRect().width > width);
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    if (button.current) observer?.observe(button.current);
    void document.fonts?.ready.then(measure);
    return () => { active = false; observer?.disconnect(); };
  }, [value]);

  // Segmenter avoids splitting a combining sequence or emoji where supported.
  const Segmenter = (Intl as typeof Intl & { Segmenter?: new (locale?: string, options?: { granularity: "grapheme" }) => { segment: (input: string) => Iterable<{ segment: string }> } }).Segmenter;
  const characters = overflow ? (Segmenter ? Array.from(new Segmenter(undefined, { granularity: "grapheme" }).segment(value), (item) => item.segment) : Array.from(value)) : [];
  const split = overflow && characters.length > 4;
  return (
    <button ref={button} type="button" className="relative flex w-full min-w-0 text-left" aria-label={value} title={`点击编辑${label}`} onClick={onEdit}>
      <span ref={measureText} aria-hidden="true" data-identity-measure={value} className="jd-identity-measure pointer-events-none invisible absolute w-max whitespace-nowrap" />
      {split ? <>
        <span aria-hidden="true" className="min-w-0 flex-1 truncate">{characters.slice(0, -4).join("")}</span>
        <span aria-hidden="true" data-identity-tail className="max-w-[65%] shrink-0 overflow-hidden whitespace-nowrap">{characters.slice(-4).join("")}</span>
      </> : <span aria-hidden="true" className="truncate">{value}</span>}
    </button>
  );
}

function readCollapsed(row: ViewConfig): Set<string> {
  const raw = row.filters["table.collapsed"];
  if (typeof raw !== "string") return new Set();
  try {
    const parsed: unknown = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []);
  } catch {
    return new Set();
  }
}

export function ApplicationTableView({
  apps,
  initialDetailId,
  row,
  defs,
  onRowChange,
  api,
  onOpenDetail,
  empty,
}: {
  apps: readonly Application[];
  initialDetailId?: string | null;
  row: ViewConfig;
  defs: readonly CustomFieldDef[];
  onRowChange: (updater: (row: ViewConfig) => ViewConfig) => void;
  api: ApplicationCommandApi;
  onOpenDetail: (id: string, trigger: HTMLElement) => void;
  empty: React.ReactNode;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<{ appId: string; columnId: string; draft: string } | null>(null);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [batchStatus, setBatchStatus] = useState<ApplicationStatus | "">("");
  const [batchTag, setBatchTag] = useState("");
  const [summaryVisible, setSummaryVisible] = useState<boolean | null>(null);
  const initialRow = useRef(initialDetailId);
  const moreRecords = useRef<HTMLButtonElement>(null);
  const summaryList = useRef<HTMLUListElement>(null);
  const focusNextRecord = useRef<number | null>(null);

  // ------------------------------------------------------------------
  // 列定义（内建 + 自定义字段可选列），按持久化顺序排列
  // ------------------------------------------------------------------

  const allColumns = useMemo(() => {
    const customs: BuiltinColumn[] = defs.map((def) => ({
      id: `${CUSTOM_COLUMN_PREFIX}${def.key}`,
      label: def.label,
      width: 120,
    }));
    const base = [...BUILTIN_COLUMNS, ...customs];
    const byId = new Map(base.map((column) => [column.id, column]));
    const ordered: { column: BuiltinColumn; visible: boolean; width: number }[] = [];
    const seen = new Set<string>();
    for (const persisted of row.columns) {
      const column = byId.get(persisted.id);
      if (!column) continue;
      seen.add(persisted.id);
      ordered.push({ column, visible: persisted.visible, width: persisted.width ?? column.width });
    }
    for (const column of base) {
      if (!seen.has(column.id)) {
        ordered.push({ column, visible: BUILTIN_COLUMNS.some((b) => b.id === column.id) , width: column.width });
      }
    }
    return ordered;
  }, [row.columns, defs]);

  const visibleColumns = useMemo(() => {
    const columns = allColumns.filter(entry => entry.visible);
    // Even older configurations that hid every column must retain a path to details.
    return columns.length ? columns : allColumns.slice(0, 1);
  }, [allColumns]);
  const detailColumn = visibleColumns.find(entry => entry.column.id === "company") ?? visibleColumns[0];
  const frozenFirst = row.columns.find((column) => column.id === "company")?.frozen === "left";

  const sort = useMemo<ApplicationSort[]>(
    () => row.sort.map((item) => ({ field: item.field, direction: item.direction })),
    [row.sort],
  );
  const groupBy = (row.grouping ?? null) as ApplicationGroupBy;
  const collapsed = useMemo(() => readCollapsed(row), [row]);

  const sorted = useMemo(() => sortApplications(apps, sort), [apps, sort]);
  const [mobileCap, setMobileCap] = useState(() => {
    const index = initialDetailId ? sorted.findIndex(app => app.meta.id === initialDetailId) : -1;
    return index < 24 ? 24 : Math.ceil((index + 1) / 100) * 100;
  });

  const flatRows = useMemo<FlatRow[]>(() => {
    if (groupBy === null) return sorted.map((app) => ({ kind: "app", app }));
    const groups = groupApplications(sorted, groupBy);
    const flat: FlatRow[] = [];
    for (const group of groups) {
      flat.push({ kind: "group", key: group.key, label: group.label, count: group.items.length });
      if (!collapsed.has(group.key)) {
        for (const app of group.items) flat.push({ kind: "app", app });
      }
    }
    return flat;
  }, [sorted, groupBy, collapsed]);

  // ------------------------------------------------------------------
  // 虚拟滚动窗口（桌面表格）
  // ------------------------------------------------------------------

  const [{ rowHeight, groupHeight }, setMetrics] = useState({ rowHeight: 44, groupHeight: 40 });
  const metricsRef = useRef<HTMLSpanElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState(600);

  const hasRows = apps.length > 0;
  useLayoutEffect(() => {
    const el = containerRef.current;
    const metrics = metricsRef.current;
    if (!el || !metrics) return;
    // Read the resolved CSS lengths, including the touch minimum. A change in
    // workspace density must update the offsets before virtualized rows paint.
    const measure = () => {
      // CSS owns both the window and the container breakpoints. Avoid building
      // a second set of controls for the layout that is currently hidden.
      setSummaryVisible(getComputedStyle(el).display === "none");
      const height = metrics.offsetHeight;
      const group = metrics.offsetWidth;
      if (height && group) setMetrics(previous => previous.rowHeight === height && previous.groupHeight === group
        ? previous : { rowHeight: height, groupHeight: group });
      setViewport(el.clientHeight || 600);
      setScrollTop(el.scrollTop);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    observer.observe(metrics);
    return () => observer.disconnect();
  }, [hasRows, row.density]);

  // Keep the existing 100-record first page. Mount the rest of that page
  // when scrolling approaches the end of the first three to four screens.
  useEffect(() => {
    const button = moreRecords.current;
    if (!summaryVisible || !button || mobileCap >= 100) return;
    if (typeof IntersectionObserver === "undefined") {
      setMobileCap(100);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      if (document.activeElement !== button && entries.some(entry => entry.isIntersecting)) {
        setMobileCap(cap => Math.max(cap, 100));
      }
    }, { rootMargin: "600px 0px" });
    observer.observe(button);
    return () => observer.disconnect();
  }, [summaryVisible, mobileCap, sorted.length]);

  // A keyboard user activating “more” should continue at the first new
  // entry, even when the button itself disappears on the last page.
  useLayoutEffect(() => {
    const index = focusNextRecord.current;
    if (index === null) return;
    focusNextRecord.current = null;
    const entry = summaryList.current?.children[index];
    entry?.querySelector<HTMLElement>("[data-application-open-id]")?.focus();
  }, [mobileCap]);

  // 分组标题与数据行使用各自的实际高度。
  const offsets = useMemo(() => {
    const tops: number[] = [];
    let top = 0;
    for (const item of flatRows) {
      tops.push(top);
      top += item.kind === "group" ? groupHeight : rowHeight;
    }
    return { tops, total: top };
  }, [flatRows, rowHeight, groupHeight]);

  // Returning from a separate preview may target a row outside the first
  // window. Materialize it before the drawer hands focus back to its list.
  useLayoutEffect(() => {
    const id = initialRow.current;
    if (!id || summaryVisible === null || !containerRef.current) return;
    initialRow.current = null;
    if (summaryVisible) return;
    const index = flatRows.findIndex(item => item.kind === "app" && item.app.meta.id === id);
    const top = offsets.tops[index];
    if (top === undefined || top + rowHeight + 36 <= viewport) return;
    const element = containerRef.current;
    element.scrollTop = Math.max(0, top - (viewport - 36 - rowHeight) / 2);
    setScrollTop(element.scrollTop);
  }, [flatRows, offsets, rowHeight, summaryVisible, viewport]);

  const windowRange = useMemo(() => {
    const { tops } = offsets;
    function at(y: number) {
      let lo = 0;
      let hi = tops.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (tops[mid]! <= y) lo = mid + 1;
        else hi = mid;
      }
      return Math.max(0, lo - 1);
    }
    return { start: Math.max(0, at(scrollTop) - OVERSCAN), end: Math.min(tops.length - 1, at(scrollTop + viewport) + OVERSCAN) };
  }, [offsets, scrollTop, viewport]);

  // ------------------------------------------------------------------
  // 行内编辑
  // ------------------------------------------------------------------

  const commitEdit = async (app: Application, columnId: string, draft: string) => {
    setEditing(null);
    if (columnId === "company" && draft.trim() && draft.trim() !== app.company) {
      await api.updateFields(app, { company: draft.trim() });
    } else if (columnId === "position" && draft.trim() && draft.trim() !== app.position) {
      await api.updateFields(app, { position: draft.trim() });
    } else if (columnId === "nextStepAt") {
      const current = app.nextStepAt?.slice(0, 10) ?? "";
      if (draft === current) return;
      if (draft === "") {
        await api.clearNextStep(app);
      } else {
        await api.updateFields(app, {
          nextStepAt: `${draft}T09:00:00.000Z`,
          nextStepType: app.nextStepType ?? "follow_up",
        });
      }
    }
  };

  const startEdit = (app: Application, columnId: string, draft: string) => setEditing({ appId: app.meta.id, columnId, draft });

  const editKeyDown = (event: React.KeyboardEvent, app: Application, columnId: string) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      void commitEdit(app, columnId, editing?.draft ?? "");
    } else if (event.key === "Escape") {
      setEditing(null);
    }
  };

  // ------------------------------------------------------------------
  // 列配置 / 排序 / 分组 / 密度（持久化进 table ViewConfig 行）
  // ------------------------------------------------------------------

  const setSortFor = (field: string) => {
    onRowChange((current) => {
      const existing = current.sort[0];
      const direction = existing?.field === field && existing.direction === "desc" ? "asc" : "desc";
      return { ...current, sort: [{ field, direction }] };
    });
  };

  const moveColumn = (id: string, delta: -1 | 1) => {
    onRowChange((current) => {
      const ordered = allColumns.map((entry) => entry.column.id);
      const index = ordered.indexOf(id);
      const target = index + delta;
      if (index < 0 || target < 0 || target >= ordered.length) return current;
      [ordered[index], ordered[target]] = [ordered[target]!, ordered[index]!];
      const byId = new Map(allColumns.map((entry) => [entry.column.id, entry]));
      return {
        ...current,
        columns: ordered.map((columnId) => {
          const entry = byId.get(columnId)!;
          const persisted = current.columns.find((column) => column.id === columnId);
          return {
            id: columnId,
            visible: persisted?.visible ?? entry.visible,
            width: persisted?.width ?? entry.width,
            frozen: persisted?.frozen ?? ("none" as const),
          };
        }),
      };
    });
  };

  const setColumnVisible = (id: string, visible: boolean) => {
    onRowChange((current) => {
      const existing = current.columns.find((column) => column.id === id);
      const base = allColumns.find((entry) => entry.column.id === id);
      const next = existing
        ? current.columns.map((column) => (column.id === id ? { ...column, visible } : column))
        : [
            ...current.columns,
            { id, visible, width: base?.width ?? 120, frozen: "none" as const },
          ];
      return { ...current, columns: next };
    });
  };

  const toggleFrozenFirst = () => {
    onRowChange((current) => {
      const existing = current.columns.find((column) => column.id === "company");
      const frozen = frozenFirst ? ("none" as const) : ("left" as const);
      const next = existing
        ? current.columns.map((column) => (column.id === "company" ? { ...column, frozen } : column))
        : [...current.columns, { id: "company", visible: true, width: 140, frozen }];
      return { ...current, columns: next };
    });
  };

  const toggleGroup = (key: string) => {
    onRowChange((current) => {
      const next = new Set(readCollapsed(current));
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return { ...current, filters: { ...current.filters, "table.collapsed": JSON.stringify([...next]) } };
    });
  };

  // ------------------------------------------------------------------
  // 批量操作
  // ------------------------------------------------------------------

  const selectedApps = useMemo(() => apps.filter((app) => selected.has(app.meta.id)), [apps, selected]);
  const clearSelection = () => setSelected(new Set());

  // ------------------------------------------------------------------
  // 单元格渲染
  // ------------------------------------------------------------------

  const renderCell = (app: Application, columnId: string) => {
    const isEditing = editing?.appId === app.meta.id && editing.columnId === columnId;
    switch (columnId) {
      case "company":
        return isEditing ? (
          <input
            type="text"
            aria-label="编辑公司"
            className={`${inputClassName} px-1 py-0.5`}
            autoFocus
            value={editing.draft}
            onChange={(event) => setEditing({ ...editing, draft: event.target.value })}
            onKeyDown={(event) => editKeyDown(event, app, columnId)}
            onBlur={() => void commitEdit(app, columnId, editing.draft)}
          />
        ) : (
          <IdentityCell value={app.company} label="公司" onEdit={() => startEdit(app, columnId, app.company)} />
        );
      case "position":
        return isEditing ? (
          <input
            type="text"
            aria-label="编辑职位"
            className={`${inputClassName} px-1 py-0.5`}
            autoFocus
            value={editing.draft}
            onChange={(event) => setEditing({ ...editing, draft: event.target.value })}
            onKeyDown={(event) => editKeyDown(event, app, columnId)}
            onBlur={() => void commitEdit(app, columnId, editing.draft)}
          />
        ) : (
          <IdentityCell value={app.position} label="职位" onEdit={() => startEdit(app, columnId, app.position)} />
        );
      case "status":
        // 与看板拖拽、详情页同一条 changeApplicationStatus 命令路径（AC02）。
        return (
          <SelectField
            aria-label={`状态：${app.company}`}
            className="jd-input w-auto"
            data-status={app.status}
            value={app.status}
            onChange={(event) => void api.changeStatus(app, event.target.value as ApplicationStatus)}
          >
            {APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {APPLICATION_STATUS_LABELS[status]}
              </option>
            ))}
          </SelectField>
        );
      case "priority":
        return (
          <SelectField
            aria-label={`优先级：${app.company}`}
            className="jd-input w-auto"
            value={app.priority}
            onChange={(event) => void api.updateFields(app, { priority: event.target.value as Application["priority"] })}
          >
            {(Object.keys(PRIORITY_LABELS) as (keyof typeof PRIORITY_LABELS)[]).map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </option>
            ))}
          </SelectField>
        );
      case "source":
        return <span className="truncate">{app.source ?? "—"}</span>;
      case "appliedAt":
        return <span>{formatDate(app.appliedAt)}</span>;
      case "nextStepAt":
        return isEditing ? (
          <DateField
            aria-label="编辑下一步时间"
            className={`${inputClassName} px-1 py-0.5`}
            autoFocus
            value={editing.draft}
            onChange={(event) => setEditing({ ...editing, draft: event.target.value })}
            onKeyDown={(event) => editKeyDown(event, app, columnId)}
            onBlur={() => void commitEdit(app, columnId, editing.draft)}
          />
        ) : (
          <button
            type="button"
            className="w-full truncate text-left"
            title="点击编辑下一步时间"
            onClick={() => startEdit(app, columnId, app.nextStepAt?.slice(0, 10) ?? "")}
          >
            {app.nextStepAt ? `${formatDate(app.nextStepAt)} · ${nextStepTypeLabel(app.nextStepType)}` : "—"}
          </button>
        );
      case "tags":
        return <span className="truncate">{app.tags.join("、") || "—"}</span>;
      case "updatedAt":
        return <span>{formatDateTime(app.meta.updatedAt)}</span>;
      default: {
        if (!columnId.startsWith(CUSTOM_COLUMN_PREFIX)) return null;
        const key = columnId.slice(CUSTOM_COLUMN_PREFIX.length);
        const def = defs.find((item) => item.key === key);
        const raw = app.customFields[key] ?? null;
        if (!def || raw === null) return <span>—</span>;
        const decoded = decodeCustomFieldValue(def, raw);
        if (Array.isArray(decoded)) return <span className="truncate">{decoded.join("、") || "—"}</span>;
        if (typeof decoded === "boolean") return <span>{decoded ? "✓" : "—"}</span>;
        return <span className="truncate">{String(decoded ?? "—")}</span>;
      }
    }
  };

  const gridTemplate = `${CHECKBOX_WIDTH}px ${visibleColumns.map(({ width, column }) =>
    row.columns.some(item => item.id === column.id && item.width != null)
      ? `${width}px` : `minmax(${width}px, ${width}fr)`).join(" ")}`;
  const totalWidth = CHECKBOX_WIDTH + visibleColumns.reduce((sum, entry) => sum + entry.width, 0);

  const renderRow = (app: Application, style: React.CSSProperties, key?: React.Key) => (
    <div
      key={key ?? app.meta.id}
      role="row"
      className="grid items-center text-sm"
      aria-selected={selected.has(app.meta.id)}
      style={{ ...style, gridTemplateColumns: gridTemplate, width: "100%", height: rowHeight }}
      onClick={event => {
        if (!(event.target instanceof Element) || event.target.closest("button, input, select, label, a") ||
          window.getSelection()?.toString()) return;
        const trigger = event.currentTarget.querySelector<HTMLElement>("[data-application-open-id]");
        if (trigger) onOpenDetail(app.meta.id, trigger);
      }}
    >
      <div role="cell">
        <label className="desk-checkzone"><input
          type="checkbox"
          aria-label={`选择 ${app.company}`}
          checked={selected.has(app.meta.id)}
          onChange={(event) => {
            setSelected((current) => {
              const next = new Set(current);
              if (event.target.checked) next.add(app.meta.id);
              else next.delete(app.meta.id);
              return next;
            });
          }}
        /></label>
      </div>
      {visibleColumns.map((entry, index) => (
        <div
          key={entry.column.id}
          role="cell"
          data-field={entry.column.id}
          className="truncate px-2"
          style={
            index === 0 && frozenFirst
              ? { position: "sticky", left: CHECKBOX_WIDTH, backgroundColor: "var(--surface)", zIndex: 1 }
              : undefined
          }
        >
          {entry === detailColumn ? (
            <span className="flex items-center gap-1">
              <button
                type="button"
                aria-label={`打开详情：${app.company}`}
                data-application-open-id={app.meta.id}
                className="desk-open-detail inline-flex shrink-0 items-center justify-center text-ink-soft"
                onClick={event => onOpenDetail(app.meta.id, event.currentTarget)}
              >
                <ObjectMark label={app.company} />
                <WorkIcon name="right" />
              </button>
              <span className="min-w-0 flex-1">{renderCell(app, entry.column.id)}</span>
            </span>
          ) : (
            renderCell(app, entry.column.id)
          )}
        </div>
      ))}
    </div>
  );

  // ------------------------------------------------------------------
  // 渲染
  // ------------------------------------------------------------------

  if (!hasRows) return empty;

  return (
    <div className="desk-grid-view" data-table-density={row.density}>
      <span aria-hidden="true" className="desk-row-metrics" ref={metricsRef} />
      {/* 表格工具行：分组 / 列配置 / 批量操作 */}
      <div className="jd-application-view-controls hidden flex-wrap items-center gap-2 text-sm md:flex">
        <SelectField
          aria-label="分组方式"
          className={`${inputClassName} w-32`}
          value={groupBy ?? ""}
          onChange={(event) =>
            onRowChange((current) => ({ ...current, grouping: (event.target.value || null) as ViewConfig["grouping"] }))
          }
        >
          <option value="">不分组</option>
          <option value="status">按状态</option>
          <option value="source">按来源</option>
          <option value="company">按公司</option>
          <option value="month">按月份</option>
        </SelectField>
        <button type="button" className="jd-work-button" onClick={() => setColumnsOpen(true)}>
          <WorkIcon name="settings" />列设置
        </button>
        {selected.size > 0 ? (
          <div className="desk-batch-actions">
            <span className="text-xs">已选 {selected.size} 条</span>
            <SelectField
              aria-label="批量状态"
              className="jd-input w-auto"
              value={batchStatus}
              onChange={(event) => setBatchStatus(event.target.value as ApplicationStatus | "")}
            >
              <option value="">状态…</option>
              {APPLICATION_STATUSES.filter((status) => status !== "unknown").map((status) => (
                <option key={status} value={status}>
                  {APPLICATION_STATUS_LABELS[status]}
                </option>
              ))}
            </SelectField>
            <button
              type="button"
              className="jd-btn jd-btn--secondary px-2 py-0.5 text-xs"
              disabled={batchStatus === ""}
              onClick={() => {
                if (batchStatus === "") return;
                void api.batchChangeStatus(selectedApps, batchStatus).then(clearSelection);
              }}
            >
              应用状态
            </button>
            <input
              type="text"
              aria-label="批量标签"
              placeholder="标签…"
              className="jd-input w-20"
              value={batchTag}
              onChange={(event) => setBatchTag(event.target.value)}
            />
            <button
              type="button"
              className="jd-btn jd-btn--secondary px-2 py-0.5 text-xs"
              disabled={!batchTag.trim()}
              onClick={() => {
                void api.batchAddTag(selectedApps, batchTag).then(() => {
                  setBatchTag("");
                });
              }}
            >
              加标签
            </button>
            <button type="button" className="jd-btn jd-btn--secondary px-2 py-0.5 text-xs" onClick={() => void api.batchSetArchived(selectedApps, true)}>
              归档
            </button>
            <button type="button" className="jd-btn jd-btn--secondary px-2 py-0.5 text-xs" onClick={() => void api.batchSetArchived(selectedApps, false)}>
              恢复
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--secondary px-2 py-0.5 text-xs text-[var(--danger)]"
              onClick={() => api.requestBatchDelete(selectedApps)}
            >
              删除
            </button>
            <button type="button" className="px-1 text-xs text-ink-soft underline" onClick={clearSelection}>
              清除选择
            </button>
          </div>
        ) : null}
      </div>

      {/* 桌面：虚拟滚动表格 */}
      <div
        ref={containerRef}
        role="table"
        aria-label="投递表格"
        aria-rowcount={flatRows.length}
        className="jd-application-table hidden overflow-auto bg-surface md:block"
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      >
        <div role="rowgroup" className="sticky top-0 z-10 bg-surface">
          <div role="row" className="grid items-center text-xs font-medium text-ink-soft" style={{ gridTemplateColumns: gridTemplate, minWidth: totalWidth, height: 36 }}>
            <div role="columnheader">
              <label className="desk-checkzone"><input
                type="checkbox"
                aria-label="全选"
                checked={selected.size > 0 && selectedApps.length === apps.length}
                onChange={(event) => setSelected(event.target.checked ? new Set(apps.map((app) => app.meta.id)) : new Set())}
              /></label>
            </div>
            {visibleColumns.map((entry, index) => (
              <div
                key={entry.column.id}
                role="columnheader"
                aria-sort={
                  sort[0]?.field === entry.column.id ? (sort[0].direction === "asc" ? "ascending" : "descending") : undefined
                }
                className="truncate px-2"
                style={
                  index === 0 && frozenFirst
                    ? { position: "sticky", left: CHECKBOX_WIDTH, backgroundColor: "var(--surface)", zIndex: 1 }
                    : undefined
                }
              >
                {SORTABLE.has(entry.column.id) ? (
                  <button type="button" className="hover:text-ink" onClick={() => setSortFor(entry.column.id)}>
                    {entry.column.label}
                    {sort[0]?.field === entry.column.id && <WorkIcon name={sort[0].direction === "asc" ? "up" : "down"} size={15} />}
                  </button>
                ) : (
                  entry.column.label
                )}
              </div>
            ))}
          </div>
        </div>
        <div role="rowgroup" style={{ position: "relative", height: offsets.total, minWidth: totalWidth }}>
          {summaryVisible === false && flatRows.slice(windowRange.start, windowRange.end + 1).map((item, offset) => {
            const index = windowRange.start + offset;
            const top = offsets.tops[index]!;
            if (item.kind === "group") {
              return (
                <div
                  key={`group:${item.key}`}
                  className="desk-table-group"
                  style={{ position: "absolute", top, height: groupHeight, width: "100%" }}
                >
                  <button
                    type="button"
                    aria-expanded={!collapsed.has(item.key)}
                    className="flex items-center gap-1"
                    onClick={() => toggleGroup(item.key)}
                  >
                    <WorkIcon name={collapsed.has(item.key) ? "right" : "down"} size={16} />
                    {item.label}
                    <span className="text-ink-soft">（{item.count}）</span>
                  </button>
                </div>
              );
            }
            return (
              <Fragment key={item.app.meta.id}>
                {renderRow(item.app, { position: "absolute", top, left: 0 })}
              </Fragment>
            );
          })}
        </div>
      </div>

      {/* 移动端：字段摘要卡片列表（渲染上限保护，无横向溢出） */}
      {summaryVisible && <ul ref={summaryList} className="jd-application-summary space-y-2 md:hidden" aria-label="投递摘要">
        {sorted.slice(0, mobileCap).map((app) => (
            <li key={app.meta.id} className="jd-application-mobile-record">
            <div className="flex items-center justify-between gap-2">
              <button type="button" className="jd-application-mobile-record__open"
                data-application-open-id={app.meta.id}
                aria-label={`${app.company} · ${app.position}`}
                onClick={event => onOpenDetail(app.meta.id, event.currentTarget)}>
                <ObjectMark label={app.company} />
                <div><b>{app.position}</b><span>{app.company}</span></div>
                <WorkIcon name="right" />
              </button>
              <SelectField
                aria-label={`状态：${app.company}`}
                className="shrink-0 rounded-lg bg-surface px-1.5 text-xs"
                data-status={app.status}
                value={app.status}
                onChange={(event) => void api.changeStatus(app, event.target.value as ApplicationStatus)}
              >
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {APPLICATION_STATUS_LABELS[status]}
                  </option>
                ))}
              </SelectField>
            </div>
              <p className="mt-1">
                {[
                  app.priority === "high" ? PRIORITY_LABELS[app.priority] : null,
                  app.source,
                  app.appliedAt ? `投递 ${formatDate(app.appliedAt)}` : null,
                  app.nextStepAt ? `下一步 ${formatDate(app.nextStepAt)} ${nextStepTypeLabel(app.nextStepType)}` : null,
                ].filter(Boolean).join(" · ")}
              </p>
            </li>
        ))}
        {sorted.length > mobileCap ? (
          <li>
            <button ref={moreRecords} type="button" className="jd-btn jd-btn--secondary w-full" onClick={() => {
              focusNextRecord.current = mobileCap;
              setMobileCap(cap => cap < 100 ? 100 : cap + 100);
            }}>
              显示更多（剩余 {sorted.length - mobileCap} 条）
            </button>
          </li>
        ) : null}
      </ul>}

      {/* 列设置对话框 */}
      <Dialog open={columnsOpen} title="列设置" scrollBodyLabel="调整表格列" onClose={() => setColumnsOpen(false)}>
        <ul className="desk-column-options space-y-1.5">
          {allColumns.map((entry, index) => (
            <li key={entry.column.id} className="flex items-center gap-2 text-sm">
              <label className="desk-checkzone">
                <input
                  type="checkbox"
                  aria-label={`显示列：${entry.column.label}`}
                  checked={visibleColumns.includes(entry)}
                  disabled={visibleColumns.length === 1 && visibleColumns[0] === entry}
                  onChange={(event) => setColumnVisible(entry.column.id, event.target.checked)}
                />
                <span>{entry.column.label}</span>
              </label>
              <button
                type="button"
                aria-label={`上移列：${entry.column.label}`}
                className="jd-btn jd-btn--secondary px-1.5 py-0.5 text-xs"
                disabled={index === 0}
                onClick={() => moveColumn(entry.column.id, -1)}
              >
                <WorkIcon name="up" />
              </button>
              <button
                type="button"
                aria-label={`下移列：${entry.column.label}`}
                className="jd-btn jd-btn--secondary px-1.5 py-0.5 text-xs"
                disabled={index === allColumns.length - 1}
                onClick={() => moveColumn(entry.column.id, 1)}
              >
                <WorkIcon name="down" />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-3 rounded-xl bg-[var(--desk-soft)] p-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={frozenFirst} onChange={toggleFrozenFirst} />
            冻结核心列（公司列固定在最左）
          </label>
          <fieldset>
            <legend className="text-xs font-medium text-ink-soft">行密度</legend>
            <div className="mt-1 flex gap-3">
              {(Object.keys(DENSITY_LABELS) as ViewConfig["density"][]).map((density) => (
                <label key={density} className="flex items-center gap-1 text-sm">
                  <input
                    type="radio"
                    name="table-density"
                    checked={row.density === density}
                    onChange={() => onRowChange((current) => ({ ...current, density }))}
                  />
                  {DENSITY_LABELS[density]}
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </Dialog>
    </div>
  );
}
