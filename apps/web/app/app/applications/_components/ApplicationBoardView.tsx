"use client";

/**
 * F10 看板视图：按 状态（默认）/来源/公司/单选自定义字段 分列。
 * - 拖拽（原生 HTML5 DnD）与键盘（移动到… 菜单、Ctrl+←/→）执行同一条命令
 *   路径：分组为状态时走 changeApplicationStatus（带事件、可撤销）；按其他
 *   字段分组时拖拽仅改写该分组字段（source/company/custom 值），不产生事件
 *   —— 事件只记录状态变更。
 * - 非法目标列（同列、unknown 列）拒绝并内联提示；移动经 aria-live 播报。
 * - 空列可折叠；筛选后 0 条的列如实显示「0 条」；每列渲染上限 + 「显示更多」
 *   保护 300+ 卡片的渲染安全，拖拽不受影响。
 * 列顺序/显隐持久化在 board ViewConfig 的 columns，分组在 grouping，
 * 折叠集合在 filters["board.folded"]。
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Application, ViewConfig } from "@jdlens/contract-client/generated";
import {
  APPLICATION_STATUS_ORDER,
  decodeCustomFieldValue,
  encodeCustomFieldValue,
  groupApplications,
  nextStepTypeLabel,
  type ApplicationGroupBy,
  type ApplicationStatus,
  type CustomFieldDef,
} from "@jdlens/domain";
import { Dialog } from "../../_components/Dialog";
import { inputClassName } from "../../_components/Field";
import type { ApplicationCommandApi } from "./ApplicationsClient";
import {
  CUSTOM_COLUMN_PREFIX,
  formatDate,
  PRIORITY_LABELS,
  statusColorVar,
} from "../_lib/view-config";

const COLUMN_CAP = 50;

const CARD_FIELD_OPTIONS = [
  { id: "priority", label: "优先级" },
  { id: "nextStep", label: "下一步" },
  { id: "source", label: "来源" },
  { id: "appliedAt", label: "投递时间" },
  { id: "tags", label: "标签" },
] as const;

function readFolded(row: ViewConfig): Set<string> {
  const raw = row.filters["board.folded"];
  if (typeof raw !== "string") return new Set();
  try {
    const parsed: unknown = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []);
  } catch {
    return new Set();
  }
}

export function ApplicationBoardView({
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
  // 看板不允许「不分组」：缺省按状态。
  type BoardGroupBy = Exclude<ApplicationGroupBy, null>;
  const groupBy = (row.grouping ?? "status") as BoardGroupBy;
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [caps, setCaps] = useState<Record<string, number>>({});
  const [columnsOpen, setColumnsOpen] = useState(false);

  const groups = useMemo(() => groupApplications(apps, groupBy), [apps, groupBy]);
  const folded = useMemo(() => readFolded(row), [row]);

  // 列顺序/显隐：row.columns 的 id 即分组键；新分组自动以可见追加在后。
  const orderedGroups = useMemo(() => {
    const byKey = new Map(groups.map((group) => [group.key, group]));
    const ordered: { key: string; label: string; items: Application[]; visible: boolean }[] = [];
    const seen = new Set<string>();
    for (const column of row.columns) {
      const group = byKey.get(column.id);
      if (!group) continue;
      seen.add(column.id);
      ordered.push({ ...group, visible: column.visible });
    }
    for (const group of groups) {
      if (!seen.has(group.key)) ordered.push({ ...group, visible: true });
    }
    return ordered;
  }, [groups, row.columns]);

  const cardFields = row.boardCardFields.length > 0 ? row.boardCardFields : ["priority", "nextStep"];
  const customSelectDefs = defs.filter((def) => def.type === "select");

  const refuse = (message: string) => setHint(message);

  /**
   * 移动执行：拖拽、菜单、快捷键共用。分组为状态时走状态命令（事件留痕）；
   * 其他分组仅改字段，不写事件。
   */
  const moveTo = async (app: Application, targetKey: string): Promise<boolean> => {
    if (groupBy === "status") {
      const target = targetKey as ApplicationStatus;
      if (!(APPLICATION_STATUS_ORDER as readonly string[]).includes(target) || target === "unknown") {
        refuse(`无法移动到「${targetKey}」列`);
        return false;
      }
      if (app.status === target) {
        refuse("已在该列");
        return false;
      }
      return api.changeStatus(app, target);
    }
    const value = targetKey === "" ? null : targetKey;
    if (groupBy === "source") {
      if ((app.source ?? null) === value) {
        refuse("已在该列");
        return false;
      }
      return api.updateFields(app, { source: value });
    }
    if (groupBy === "company") {
      if (app.company === targetKey) {
        refuse("已在该列");
        return false;
      }
      return api.updateFields(app, { company: targetKey });
    }
    if (groupBy.startsWith("custom:")) {
      const key = groupBy.slice("custom:".length);
      const def = defs.find((item) => item.key === key);
      if (!def) {
        refuse("分组字段已不存在");
        return false;
      }
      const current = String(app.customFields[key] ?? "") === targetKey || (targetKey === "" && (app.customFields[key] ?? null) === null);
      if (current) {
        refuse("已在该列");
        return false;
      }
      return api.updateFields(app, {
        customFields: { ...app.customFields, [key]: encodeCustomFieldValue(def, value) },
      });
    }
    return false;
  };

  const legalTargets = (app: Application): { key: string; label: string }[] => {
    if (groupBy === "status") {
      return orderedGroups
        .filter((group) => group.visible && group.key !== app.status && group.key !== "unknown")
        .map((group) => ({ key: group.key, label: group.label }));
    }
    return orderedGroups
      .filter((group) => group.visible)
      .filter((group) => {
        if (groupBy === "source") return group.key !== (app.source ?? "");
        if (groupBy === "company") return group.key !== app.company;
        return group.key !== String(app.customFields[groupBy.slice("custom:".length)] ?? "");
      })
      .map((group) => ({ key: group.key, label: group.label }));
  };

  const moveByOffset = async (app: Application, offset: -1 | 1) => {
    const visible = orderedGroups.filter((group) => group.visible);
    const currentKey =
      groupBy === "status"
        ? app.status
        : groupBy === "source"
          ? (app.source ?? "")
          : groupBy === "company"
            ? app.company
            : String(app.customFields[groupBy.slice("custom:".length)] ?? "");
    const index = visible.findIndex((group) => group.key === currentKey);
    const target = visible[index + offset];
    if (!target) {
      refuse(offset === -1 ? "左侧没有可移动的列" : "右侧没有可移动的列");
      return;
    }
    await moveTo(app, target.key);
  };

  const onDrop = (event: React.DragEvent, groupKey: string) => {
    event.preventDefault();
    const id = event.dataTransfer.getData("text/plain");
    const app = apps.find((item) => item.meta.id === id);
    if (!app) {
      refuse("拖拽目标无效");
      return;
    }
    void moveTo(app, groupKey);
  };

  const setGroupVisible = (key: string, visible: boolean) => {
    onRowChange((current) => {
      const existing = current.columns.find((column) => column.id === key);
      const next = existing
        ? current.columns.map((column) => (column.id === key ? { ...column, visible } : column))
        : [...current.columns, { id: key, visible, width: null, frozen: "none" as const }];
      return { ...current, columns: next };
    });
  };

  const moveColumn = (key: string, delta: -1 | 1) => {
    onRowChange((current) => {
      const ordered = orderedGroups.map((group) => group.key);
      const index = ordered.indexOf(key);
      const targetIndex = index + delta;
      if (index < 0 || targetIndex < 0 || targetIndex >= ordered.length) return current;
      [ordered[index], ordered[targetIndex]] = [ordered[targetIndex]!, ordered[index]!];
      const visibleOf = new Map(current.columns.map((column) => [column.id, column.visible]));
      return {
        ...current,
        columns: ordered.map((id) => ({
          id,
          visible: visibleOf.get(id) ?? orderedGroups.find((group) => group.key === id)?.visible ?? true,
          width: null,
          frozen: "none" as const,
        })),
      };
    });
  };

  const toggleFold = (key: string) => {
    onRowChange((current) => {
      const next = new Set(readFolded(current));
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return { ...current, filters: { ...current.filters, "board.folded": JSON.stringify([...next]) } };
    });
  };

  const toggleCardField = (id: string) => {
    onRowChange((current) => {
      const base = current.boardCardFields.length > 0 ? current.boardCardFields : ["priority", "nextStep"];
      const next = base.includes(id) ? base.filter((item) => item !== id) : [...base, id];
      return { ...current, boardCardFields: next.slice(0, 100) };
    });
  };

  const renderCardField = (app: Application, field: string) => {
    switch (field) {
      case "priority":
        return `优先级 ${PRIORITY_LABELS[app.priority]}`;
      case "nextStep":
        return app.nextStepAt ? `下一步 ${formatDate(app.nextStepAt)} ${nextStepTypeLabel(app.nextStepType)}` : "下一步 未设置";
      case "source":
        return `来源 ${app.source ?? "—"}`;
      case "appliedAt":
        return `投递 ${formatDate(app.appliedAt)}`;
      case "tags":
        return app.tags.length > 0 ? app.tags.join("、") : "无标签";
      default: {
        if (!field.startsWith(CUSTOM_COLUMN_PREFIX)) return null;
        const key = field.slice(CUSTOM_COLUMN_PREFIX.length);
        const def = defs.find((item) => item.key === key);
        const raw = app.customFields[key] ?? null;
        if (!def || raw === null) return `${def?.label ?? key} —`;
        const decoded = decodeCustomFieldValue(def, raw);
        return `${def.label} ${Array.isArray(decoded) ? decoded.join("、") : String(decoded ?? "—")}`;
      }
    }
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        <select
          aria-label="看板分组"
          className={`${inputClassName} w-40`}
          value={groupBy}
          onChange={(event) => onRowChange((current) => ({ ...current, grouping: event.target.value }))}
        >
          <option value="status">按状态</option>
          <option value="source">按来源</option>
          <option value="company">按公司</option>
          {customSelectDefs.map((def) => (
            <option key={def.key} value={`custom:${def.key}`}>
              按{def.label}
            </option>
          ))}
        </select>
        <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={() => setColumnsOpen(true)}>
          列与卡片设置
        </button>
        <span className="text-xs text-ink-soft">共 {apps.length} 条 · 拖拽或用 Ctrl+←/→ 移动卡片</span>
      </div>

      <div aria-live="polite" className="sr-only">
        {hint ?? ""}
      </div>
      {hint ? (
        <p role="status" className="mb-2 text-xs text-[var(--warning)]">
          {hint}
        </p>
      ) : null}

      {apps.length === 0 ? (
        <div className="rounded-[var(--radius)] border border-dashed border-hairline px-6 py-10 text-center">
          <p className="font-display text-lg font-semibold">没有符合条件的投递</p>
          <p className="mt-2 text-sm text-ink-soft">当前筛选下没有记录；列语义保留，调整筛选即可恢复。</p>
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {orderedGroups
            .filter((group) => group.visible)
            .map((group) => {
              const cap = caps[group.key] ?? COLUMN_CAP;
              const isFolded = folded.has(group.key) && group.items.length === 0;
              return (
                <section
                  key={group.key || "(unset)"}
                  aria-label={`看板列：${group.label}`}
                  className="w-60 shrink-0 rounded-[var(--radius)] border border-hairline bg-[var(--paper)]"
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => onDrop(event, group.key)}
                >
                  <header className="flex items-center justify-between border-b border-hairline px-3 py-2">
                    <h3 className="text-sm font-medium">
                      {groupBy === "status" ? (
                        <span style={{ color: statusColorVar(group.key as ApplicationStatus) }}>{group.label}</span>
                      ) : (
                        group.label
                      )}
                      <span className="ml-1 text-xs text-ink-soft">{group.items.length} 条</span>
                    </h3>
                    {group.items.length === 0 ? (
                      <button
                        type="button"
                        aria-expanded={!isFolded}
                        className="text-xs text-ink-soft"
                        onClick={() => toggleFold(group.key)}
                      >
                        {isFolded ? "展开" : "折叠"}
                      </button>
                    ) : null}
                  </header>
                  {isFolded ? null : (
                    <ul className="max-h-[60vh] space-y-2 overflow-y-auto p-2">
                      {group.items.slice(0, cap).map((app) => (
                        <li
                          key={app.meta.id}
                          draggable
                          tabIndex={0}
                          aria-label={`投递卡片：${app.company} ${app.position}`}
                          className="rounded-[var(--radius)] border border-hairline bg-surface p-2 text-sm outline-none focus-visible:border-accent"
                          onDragStart={(event) => {
                            event.dataTransfer.setData("text/plain", app.meta.id);
                            event.dataTransfer.effectAllowed = "move";
                          }}
                          onKeyDown={(event) => {
                            if (event.ctrlKey && event.key === "ArrowLeft") {
                              event.preventDefault();
                              void moveByOffset(app, -1);
                            } else if (event.ctrlKey && event.key === "ArrowRight") {
                              event.preventDefault();
                              void moveByOffset(app, 1);
                            }
                          }}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <button
                              type="button"
                              className="min-w-0 flex-1 truncate text-left font-medium"
                              data-application-open-id={app.meta.id}
                              onClick={event => onOpenDetail(app.meta.id, event.currentTarget)}
                            >
                              {app.company}
                            </button>
                            <div className="relative shrink-0">
                              <CardMoveMenu
                                company={app.company}
                                open={menuFor === app.meta.id}
                                targets={legalTargets(app)}
                                onToggle={() =>
                                  setMenuFor((current) => (current === app.meta.id ? null : app.meta.id))
                                }
                                onClose={() => setMenuFor(null)}
                                onMove={(key) => {
                                  setMenuFor(null);
                                  void moveTo(app, key);
                                }}
                              />
                            </div>
                          </div>
                          <p className="truncate text-xs text-ink-soft">{app.position}</p>
                          <div className="mt-1 space-y-0.5 text-xs text-ink-soft">
                            {cardFields.map((field) => {
                              const text = renderCardField(app, field);
                              return text ? <p key={field} className="truncate">{text}</p> : null;
                            })}
                          </div>
                        </li>
                      ))}
                      {group.items.length > cap ? (
                        <li>
                          <button
                            type="button"
                            className="jd-btn jd-btn--secondary w-full px-2 py-1 text-xs"
                            onClick={() => setCaps((current) => ({ ...current, [group.key]: cap + COLUMN_CAP }))}
                          >
                            显示更多（剩余 {group.items.length - cap}）
                          </button>
                        </li>
                      ) : null}
                    </ul>
                  )}
                </section>
              );
            })}
        </div>
      )}

      <Dialog open={columnsOpen} title="看板列与卡片设置" onClose={() => setColumnsOpen(false)}>
        <h3 className="text-sm font-semibold">列显示与顺序</h3>
        <ul className="mt-2 space-y-1.5">
          {orderedGroups.map((group, index) => (
            <li key={group.key || "(unset)"} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                aria-label={`显示列：${group.label}`}
                checked={group.visible}
                onChange={(event) => setGroupVisible(group.key, event.target.checked)}
              />
              <span className="w-24 truncate">{group.label}</span>
              <button
                type="button"
                aria-label={`左移列：${group.label}`}
                className="jd-btn jd-btn--secondary px-1.5 py-0.5 text-xs"
                disabled={index === 0}
                onClick={() => moveColumn(group.key, -1)}
              >
                ←
              </button>
              <button
                type="button"
                aria-label={`右移列：${group.label}`}
                className="jd-btn jd-btn--secondary px-1.5 py-0.5 text-xs"
                disabled={index === orderedGroups.length - 1}
                onClick={() => moveColumn(group.key, 1)}
              >
                →
              </button>
            </li>
          ))}
        </ul>
        <h3 className="mt-4 text-sm font-semibold">卡片字段</h3>
        <ul className="mt-2 space-y-1.5">
          {CARD_FIELD_OPTIONS.map((option) => (
            <li key={option.id}>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={cardFields.includes(option.id)}
                  onChange={() => toggleCardField(option.id)}
                />
                {option.label}
              </label>
            </li>
          ))}
          {defs.map((def) => (
            <li key={def.key}>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={cardFields.includes(`${CUSTOM_COLUMN_PREFIX}${def.key}`)}
                  onChange={() => toggleCardField(`${CUSTOM_COLUMN_PREFIX}${def.key}`)}
                />
                {def.label}
              </label>
            </li>
          ))}
        </ul>
      </Dialog>
    </div>
  );
}

/**
 * 卡片「移动到…」菜单（M4-C5 键盘可达）：方向键循环导航、Home/End 跳首尾、
 * Esc 关闭并焦点回到触发按钮、外点关闭；打开时焦点落到第一个菜单项。
 */
function CardMoveMenu({
  company,
  open,
  targets,
  onToggle,
  onClose,
  onMove,
}: {
  company: string;
  open: boolean;
  targets: { key: string; label: string }[];
  onToggle: () => void;
  onClose: () => void;
  onMove: (key: string) => void;
}) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!open) return;
    const first = listRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]');
    first?.focus();
    const onDocMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!listRef.current?.contains(target) && !triggerRef.current?.contains(target)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [open, onClose]);

  const onMenuKeyDown = (event: React.KeyboardEvent) => {
    const items = Array.from(
      listRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
    );
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      triggerRef.current?.focus();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`移动 ${company} 到…`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="rounded border border-hairline px-1 text-xs text-ink-soft"
        onClick={onToggle}
        onKeyDown={(event) => {
          if (event.key === "Escape" && open) {
            event.preventDefault();
            onClose();
          }
        }}
      >
        移动
      </button>
      {open ? (
        <ul
          ref={listRef}
          role="menu"
          aria-label={`移动 ${company} 到目标列`}
          className="absolute right-0 z-20 mt-1 w-32 rounded-[var(--radius)] border border-hairline bg-surface py-1 shadow-[var(--shadow-popover)]"
          onKeyDown={onMenuKeyDown}
        >
          {targets.map((target) => (
            <li key={target.key || "(unset)"}>
              <button
                type="button"
                role="menuitem"
                className="block w-full px-3 py-1 text-left text-xs hover:bg-[var(--accent-wash)] focus-visible:bg-[var(--accent-wash)] focus-visible:outline-none"
                onClick={() => onMove(target.key)}
              >
                {target.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
