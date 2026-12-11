"use client";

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
import { CollectionEmpty } from "../../_components/CollectionChrome";
import { WorkIcon } from "../../_components/WorkIcon";
import type { ApplicationCommandApi } from "./ApplicationsClient";
import {
  CUSTOM_COLUMN_PREFIX,
  formatDate,
  formatDateTime,
  PRIORITY_LABELS,
  statusColorVar,
} from "../_lib/view-config";

interface BuiltinColumn {
  id: string;
  label: string;
  width: number;
}

const BUILTIN_COLUMNS: readonly BuiltinColumn[] = [
  { id: "company", label: "公司", width: 140 },
  { id: "position", label: "职位", width: 160 },
  { id: "status", label: "状态", width: 110 },
  { id: "priority", label: "优先级", width: 80 },
  { id: "source", label: "来源", width: 110 },
  { id: "appliedAt", label: "投递时间", width: 110 },
  { id: "nextStepAt", label: "下一步", width: 150 },
  { id: "tags", label: "标签", width: 140 },
  { id: "updatedAt", label: "更新于", width: 150 },
];

const SORTABLE = new Set(["company", "position", "status", "priority", "source", "appliedAt", "nextStepAt", "updatedAt", "createdAt"]);

const DENSITY_HEIGHT: Readonly<Record<ViewConfig["density"], number>> = {
  compact: 36,
  comfortable: 48,
  spacious: 64,
};

const DENSITY_LABELS: Readonly<Record<ViewConfig["density"], string>> = {
  compact: "紧凑",
  comfortable: "舒适",
  spacious: "宽松",
};

const GROUP_HEADER_HEIGHT = 32;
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
  row,
  defs,
  onRowChange,
  api,
  onOpenDetail,
}: {
  apps: readonly Application[];
  row: ViewConfig;
  defs: readonly CustomFieldDef[];
  onRowChange: (updater: (row: ViewConfig) => ViewConfig) => void;
  api: ApplicationCommandApi;
  onOpenDetail: (id: string, trigger: HTMLElement) => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<{ appId: string; columnId: string; draft: string } | null>(null);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [batchStatus, setBatchStatus] = useState<ApplicationStatus | "">("");
  const [batchTag, setBatchTag] = useState("");
  const [mobileCap, setMobileCap] = useState(100);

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

  const visibleColumns = useMemo(() => allColumns.filter((entry) => entry.visible), [allColumns]);
  const frozenFirst = row.columns.find((column) => column.id === "company")?.frozen === "left";

  const sort = useMemo<ApplicationSort[]>(
    () => row.sort.map((item) => ({ field: item.field, direction: item.direction })),
    [row.sort],
  );
  const groupBy = (row.grouping ?? null) as ApplicationGroupBy;
  const collapsed = useMemo(() => readCollapsed(row), [row]);

  const sorted = useMemo(() => sortApplications(apps, sort), [apps, sort]);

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

  const rowHeight = DENSITY_HEIGHT[row.density];
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState(600);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    setViewport(el.clientHeight || 600);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setViewport(el.clientHeight || 600));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 行高不固定（组头 32px）时，用前缀高度近似：组头与数据行分别计高。
  const offsets = useMemo(() => {
    const tops: number[] = [];
    let top = 0;
    for (const item of flatRows) {
      tops.push(top);
      top += item.kind === "group" ? GROUP_HEADER_HEIGHT : rowHeight;
    }
    return { tops, total: top };
  }, [flatRows, rowHeight]);

  const windowRange = useMemo(() => {
    const { tops } = offsets;
    let start = 0;
    let end = flatRows.length;
    for (let index = 0; index < flatRows.length; index += 1) {
      const height = flatRows[index]!.kind === "group" ? GROUP_HEADER_HEIGHT : rowHeight;
      if (tops[index]! + height < scrollTop) start = index;
      if (tops[index]! <= scrollTop + viewport) end = index;
    }
    return { start: Math.max(0, start - OVERSCAN), end: Math.min(flatRows.length - 1, end + OVERSCAN) };
  }, [offsets, flatRows, scrollTop, viewport, rowHeight]);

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
          <select
            aria-label={`状态：${app.company}`}
            className="rounded border border-hairline bg-surface px-1 py-0.5 text-xs"
            style={{ color: statusColorVar(app.status) }}
            value={app.status}
            onChange={(event) => void api.changeStatus(app, event.target.value as ApplicationStatus)}
          >
            {APPLICATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {APPLICATION_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        );
      case "priority":
        return (
          <select
            aria-label={`优先级：${app.company}`}
            className="rounded border border-hairline bg-surface px-1 py-0.5 text-xs"
            value={app.priority}
            onChange={(event) => void api.updateFields(app, { priority: event.target.value as Application["priority"] })}
          >
            {(Object.keys(PRIORITY_LABELS) as (keyof typeof PRIORITY_LABELS)[]).map((priority) => (
              <option key={priority} value={priority}>
                {PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>
        );
      case "source":
        return <span className="truncate">{app.source ?? "—"}</span>;
      case "appliedAt":
        return <span>{formatDate(app.appliedAt)}</span>;
      case "nextStepAt":
        return isEditing ? (
          <input
            type="date"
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

  const gridTemplate = `${CHECKBOX_WIDTH}px ${visibleColumns.map((entry) => `${entry.width}px`).join(" ")}`;
  const totalWidth = CHECKBOX_WIDTH + visibleColumns.reduce((sum, entry) => sum + entry.width, 0);

  const renderRow = (app: Application, style: React.CSSProperties, key?: React.Key) => (
    <div
      key={key ?? app.meta.id}
      role="row"
      className="grid items-center border-b border-hairline text-sm"
      style={{ ...style, gridTemplateColumns: gridTemplate, width: totalWidth, height: rowHeight }}
    >
      <div role="cell" className="px-2">
        <input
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
        />
      </div>
      {visibleColumns.map((entry, index) => (
        <div
          key={entry.column.id}
          role="cell"
          className="truncate px-2"
          style={
            index === 0 && frozenFirst
              ? { position: "sticky", left: CHECKBOX_WIDTH, backgroundColor: "var(--surface)", zIndex: 1 }
              : undefined
          }
        >
          {entry.column.id === "company" ? (
            <span className="flex items-center gap-1">
              <span className="min-w-0 flex-1">{renderCell(app, entry.column.id)}</span>
              <button
                type="button"
                aria-label={`打开详情：${app.company}`}
                data-application-open-id={app.meta.id}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-ink-soft hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                onClick={event => onOpenDetail(app.meta.id, event.currentTarget)}
              >
                <WorkIcon name="right" />
              </button>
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

  if (apps.length === 0) {
    return (
      <CollectionEmpty icon="applications" title="没有符合条件的投递" detail="调整筛选条件，或点击「新增投递」记录一次投递。" />
    );
  }

  return (
    <div>
      {/* 表格工具行：分组 / 列配置 / 批量操作 */}
      <div className="jd-application-view-controls hidden flex-wrap items-center gap-2 text-sm md:flex">
        <select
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
        </select>
        <button type="button" className="jd-work-button" onClick={() => setColumnsOpen(true)}>
          <WorkIcon name="settings" />列设置
        </button>
        {selected.size > 0 ? (
          <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius)] border border-hairline bg-surface px-2 py-1">
            <span className="text-xs">已选 {selected.size} 条</span>
            <select
              aria-label="批量状态"
              className="rounded border border-hairline bg-surface px-1 py-0.5 text-xs"
              value={batchStatus}
              onChange={(event) => setBatchStatus(event.target.value as ApplicationStatus | "")}
            >
              <option value="">状态…</option>
              {APPLICATION_STATUSES.filter((status) => status !== "unknown").map((status) => (
                <option key={status} value={status}>
                  {APPLICATION_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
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
              className="w-20 rounded border border-hairline bg-surface px-1 py-0.5 text-xs"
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
        className="jd-application-table hidden overflow-auto rounded-[var(--radius)] border border-hairline bg-surface md:block"
        style={{ maxHeight: "65vh" }}
        onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
      >
        <div role="rowgroup" className="sticky top-0 z-10 border-b border-hairline bg-surface">
          <div role="row" className="grid items-center text-xs font-medium text-ink-soft" style={{ gridTemplateColumns: gridTemplate, width: totalWidth, height: 36 }}>
            <div role="columnheader" className="px-2">
              <input
                type="checkbox"
                aria-label="全选"
                checked={selected.size > 0 && selectedApps.length === apps.length}
                onChange={(event) => setSelected(event.target.checked ? new Set(apps.map((app) => app.meta.id)) : new Set())}
              />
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
                    {sort[0]?.field === entry.column.id ? (sort[0].direction === "asc" ? " ↑" : " ↓") : ""}
                  </button>
                ) : (
                  entry.column.label
                )}
              </div>
            ))}
          </div>
        </div>
        <div role="rowgroup" style={{ position: "relative", height: offsets.total, width: totalWidth }}>
          {flatRows.slice(windowRange.start, windowRange.end + 1).map((item, offset) => {
            const index = windowRange.start + offset;
            const top = offsets.tops[index]!;
            if (item.kind === "group") {
              return (
                <div
                  key={`group:${item.key}`}
                  className="flex items-center border-b border-hairline bg-[var(--paper)] px-2 text-xs font-medium"
                  style={{ position: "absolute", top, height: GROUP_HEADER_HEIGHT, width: totalWidth }}
                >
                  <button
                    type="button"
                    aria-expanded={!collapsed.has(item.key)}
                    className="flex items-center gap-1"
                    onClick={() => toggleGroup(item.key)}
                  >
                    <span aria-hidden="true">{collapsed.has(item.key) ? "▸" : "▾"}</span>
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
      <ul className="jd-application-summary space-y-2 md:hidden" aria-label="投递摘要">
        {sorted.slice(0, mobileCap).map((app) => (
            <li key={app.meta.id} className="jd-application-mobile-record">
            <div className="flex items-center justify-between gap-2">
              <button type="button" className="jd-application-mobile-record__open"
                data-application-open-id={app.meta.id}
                aria-label={`${app.company} · ${app.position}`}
                onClick={event => onOpenDetail(app.meta.id, event.currentTarget)}>
                <div><b>{app.position}</b><span>{app.company}</span></div>
                <WorkIcon name="right" />
              </button>
              <select
                aria-label={`状态：${app.company}`}
                className="shrink-0 rounded border border-hairline bg-surface px-1.5 text-xs"
                style={{ color: statusColorVar(app.status) }}
                value={app.status}
                onChange={(event) => void api.changeStatus(app, event.target.value as ApplicationStatus)}
              >
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {APPLICATION_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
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
            <button type="button" className="jd-btn jd-btn--secondary w-full" onClick={() => setMobileCap((cap) => cap + 100)}>
              显示更多（剩余 {sorted.length - mobileCap} 条）
            </button>
          </li>
        ) : null}
      </ul>

      {/* 列设置对话框 */}
      <Dialog open={columnsOpen} title="列设置" onClose={() => setColumnsOpen(false)}>
        <ul className="space-y-1.5">
          {allColumns.map((entry, index) => (
            <li key={entry.column.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                aria-label={`显示列：${entry.column.label}`}
                checked={entry.visible}
                onChange={(event) => setColumnVisible(entry.column.id, event.target.checked)}
              />
              <span className="w-20 truncate">{entry.column.label}</span>
              <button
                type="button"
                aria-label={`上移列：${entry.column.label}`}
                className="jd-btn jd-btn--secondary px-1.5 py-0.5 text-xs"
                disabled={index === 0}
                onClick={() => moveColumn(entry.column.id, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                aria-label={`下移列：${entry.column.label}`}
                className="jd-btn jd-btn--secondary px-1.5 py-0.5 text-xs"
                disabled={index === allColumns.length - 1}
                onClick={() => moveColumn(entry.column.id, 1)}
              >
                ↓
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-3 border-t border-hairline pt-3">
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
