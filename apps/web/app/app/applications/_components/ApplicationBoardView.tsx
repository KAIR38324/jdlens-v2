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
import { SelectField } from "../../_components/fields/SelectField";
import { useMemo, useRef, useState } from "react";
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
import { WorkMenu } from "../../_components/WorkMenu";
import { ObjectMark } from "../../../_ui/Elements";
import { findBoardCard, useBoardMotion } from "./useBoardMotion";
import { WorkIcon } from "../../_components/WorkIcon";
import type { ApplicationCommandApi } from "./ApplicationsClient";
import {
  CUSTOM_COLUMN_PREFIX,
  formatDate,
  PRIORITY_LABELS,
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
  empty,
  row,
  defs,
  onRowChange,
  api,
  onOpenDetail,
}: {
  apps: readonly Application[];
  empty: React.ReactNode;
  row: ViewConfig;
  defs: readonly CustomFieldDef[];
  onRowChange: (updater: (row: ViewConfig) => ViewConfig) => void;
  api: ApplicationCommandApi;
  onOpenDetail: (id: string, trigger: HTMLElement) => void;
}) {
  // 看板不允许「不分组」：缺省按状态。
  type BoardGroupBy = Exclude<ApplicationGroupBy, null>;
  const groupBy = (row.grouping ?? "status") as BoardGroupBy;
  const board = useRef<HTMLDivElement>(null);
  const prepareMove = useBoardMotion(board, apps);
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

  const moveCard = async (app: Application, key: string, restoreFocus = true) => {
    const source = document.activeElement?.closest("[data-card-id]");
    const cancel = prepareMove(app.meta.id, key);
    if (!await moveTo(app, key)) {
      cancel?.();
      return;
    }
    setHint(null);
    if (!restoreFocus) return;
    // The moved card has a different parent and therefore a new DOM node.
    requestAnimationFrame(() => {
      if (!board.current || (document.activeElement !== document.body && !source?.contains(document.activeElement))) return;
      findBoardCard(board.current, app.meta.id)?.focus();
    });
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
    await moveCard(app, target.key);
  };

  const onDrop = (event: React.DragEvent<HTMLElement>, groupKey: string) => {
    event.preventDefault();
    delete event.currentTarget.dataset.drop;
    const id = event.dataTransfer.getData("text/plain");
    const app = apps.find((item) => item.meta.id === id);
    if (!app) {
      refuse("拖拽目标无效");
      return;
    }
    void moveCard(app, groupKey, false);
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
    <div className="desk-board" ref={board}>
      <div className="desk-board-tools">
        <SelectField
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
        </SelectField>
        <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={() => setColumnsOpen(true)}>
          <WorkIcon name="sliders" />列与卡片设置
        </button>
        <span className="desk-board-key-hint text-xs text-ink-soft">共 {apps.length} 条 · 拖拽或用 Ctrl+←/→ 移动卡片</span>
        <span className="desk-board-touch-hint text-xs text-ink-soft">共 {apps.length} 条 · 点卡片右上角可移动</span>
      </div>

      <div aria-live="polite" className="sr-only">
        {hint ?? ""}
      </div>
      {hint ? (
        <p role="status" className="mb-2 text-xs text-[var(--warning)]">
          {hint}
        </p>
      ) : null}

      {apps.length === 0 ? empty : (
        <div className="desk-board-lanes">
          {orderedGroups
            .filter((group) => group.visible)
            .map((group) => {
              const cap = caps[group.key] ?? COLUMN_CAP;
              const isFolded = folded.has(group.key) && group.items.length === 0;
              return (
                <section
                  key={group.key || "(unset)"}
                  aria-label={`看板列：${group.label}`}
                  className="desk-board-column"
                  data-lane={group.key}
                  onDragOver={event => {
                    event.preventDefault();
                    event.currentTarget.dataset.drop = "true";
                  }}
                  onDragLeave={event => {
                    if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
                      delete event.currentTarget.dataset.drop;
                    }
                  }}
                  onDrop={(event) => onDrop(event, group.key)}
                >
                  <header>
                    <h3 title={group.label}>
                      {groupBy === "status" ? (
                        <span className="desk-status" data-status={group.key}>{group.label}</span>
                      ) : (
                        <span className="truncate">{group.label}</span>
                      )}
                      <span className="shrink-0 text-xs text-ink-soft">{group.items.length} 条</span>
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
                    <ul className="desk-board-list">
                      {group.items.slice(0, cap).map((app) => (
                        <li
                          key={app.meta.id}
                          draggable
                          tabIndex={0}
                          aria-label={`投递卡片：${app.company} ${app.position}`}
                          data-card-id={app.meta.id}
                          className="desk-board-card"
                          onDragEnd={() => {
                            board.current?.querySelectorAll<HTMLElement>("[data-drop]").forEach(lane => delete lane.dataset.drop);
                          }}
                          onDragStart={(event) => {
                            event.dataTransfer.setData("text/plain", app.meta.id);
                            event.dataTransfer.effectAllowed = "move";
                          }}
                          onKeyDown={(event) => {
                            if (event.target !== event.currentTarget) return;
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              onOpenDetail(app.meta.id, event.currentTarget);
                              return;
                            }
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
                              title={app.company}
                              data-application-open-id={app.meta.id}
                              onClick={event => onOpenDetail(app.meta.id, event.currentTarget)}
                            >
                              <ObjectMark label={app.company} /><span className="truncate">{app.company}</span>
                            </button>
                            <WorkMenu label={`移动 ${app.company} 到…`} icon="move" menuLabel={`移动 ${app.company} 到目标列`}>
                              {() => {
                                const targets = legalTargets(app);
                                return targets.length ? targets.map(target => (
                                  <button type="button" role="menuitem" key={target.key} tabIndex={-1}
                                    onClick={() => void moveCard(app, target.key)}>{target.label}</button>
                                )) : <button type="button" role="menuitem" disabled>没有其他可用列</button>;
                              }}
                            </WorkMenu>
                          </div>
                          <p className="truncate text-sm text-ink-soft" title={app.position}>{app.position}</p>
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

      <Dialog open={columnsOpen} title="看板列与卡片设置" scrollBodyLabel="调整看板列和卡片字段" onClose={() => setColumnsOpen(false)}>
        <h3 className="text-sm font-semibold">列显示与顺序</h3>
        <ul className="desk-column-options mt-2 space-y-1.5">
          {orderedGroups.map((group, index) => (
            <li key={group.key || "(unset)"} className="flex items-center gap-2 text-sm">
              <label className="desk-checkzone">
                <input
                  type="checkbox"
                  aria-label={`显示列：${group.label}`}
                  checked={group.visible}
                  onChange={(event) => setGroupVisible(group.key, event.target.checked)}
                />
                <span>{group.label}</span>
              </label>
              <button
                type="button"
                aria-label={`左移列：${group.label}`}
                className="jd-btn jd-btn--secondary px-1.5 py-0.5 text-xs"
                disabled={index === 0}
                onClick={() => moveColumn(group.key, -1)}
              >
                <WorkIcon name="left" />
              </button>
              <button
                type="button"
                aria-label={`右移列：${group.label}`}
                className="jd-btn jd-btn--secondary px-1.5 py-0.5 text-xs"
                disabled={index === orderedGroups.length - 1}
                onClick={() => moveColumn(group.key, 1)}
              >
                <WorkIcon name="right" />
              </button>
            </li>
          ))}
        </ul>
        <h3 className="mt-4 text-sm font-semibold">卡片字段</h3>
        <ul className="desk-card-options mt-2">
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
