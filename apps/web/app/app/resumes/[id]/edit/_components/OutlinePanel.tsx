"use client";

import type { ResumeAssetData } from "../../../_lib/resume-asset";

import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { createPortal } from "react-dom";
import type { LayoutIssue } from "@jdlens/contract-client/generated";
import { createSetHiddenCommand, hiddenResumeSectionIds } from "@jdlens/domain";
import { WorkIcon } from "../../../../_components/WorkIcon";
import { createSectionReorderCommand } from "../_lib/commands-ext";
import type { EditorActions } from "./EntryListEditor";
import { resolveEditorSections } from "../_lib/section-meta";

const SECTION_DND_TYPE = "application/x-jdlens-section";
const REORDER_FEEDBACK_MS = 2_800;
const SETTLE_FEEDBACK_MS = 220;

function dismissSectionMenu(menu: HTMLDetailsElement) {
  menu.open = false;
  menu.querySelector("summary")?.focus({ preventScroll: true });
}

type OutlineDropTarget = {
  sectionId: string;
  placement: "before" | "after";
};

type OutlineDrag = {
  sectionId: string;
  title: string;
  isHidden: boolean;
  x: number;
  y: number;
};

interface OutlinePanelProps {
  draft: ResumeAssetData;
  actions: EditorActions;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onDismiss?: () => void;
  onLocate: (sectionId: string) => void;
  onIssue: (issue: LayoutIssue) => void;
  issues: LayoutIssue[];
  selectedSectionId: string | null;
}

/**
 * The left structure and proof desk. Every reorder route calls the same
 * domain command used by the editing cards, so drag, keyboard and menu never
 * drift into a DOM-only order.
 */
export function OutlinePanel({
  draft,
  actions,
  collapsed,
  onToggleCollapsed,
  onDismiss,
  onLocate,
  onIssue,
  issues,
  selectedSectionId,
}: OutlinePanelProps) {
  const sections = resolveEditorSections(draft);
  const hidden = hiddenResumeSectionIds(draft.content, draft.presentation.hiddenSections);
  const [drag, setDrag] = useState<OutlineDrag | null>(null);
  const [dropTarget, setDropTarget] = useState<OutlineDropTarget | null>(null);
  const [settledSectionId, setSettledSectionId] = useState<string | null>(null);
  const [reorderFeedback, setReorderFeedback] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);
  const dragSectionIdRef = useRef<string | null>(null);
  const didDropRef = useRef(false);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const blocking = issues.filter((issue) => issue.severity === "blocking").length;
  const warnings = issues.length - blocking;

  const showFeedback = useCallback((message: string) => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    setReorderFeedback(message);
    feedbackTimerRef.current = setTimeout(() => setReorderFeedback(null), REORDER_FEEDBACK_MS);
  }, []);

  const clearDrag = useCallback((message?: string) => {
    dragSectionIdRef.current = null;
    didDropRef.current = false;
    setDrag(null);
    setDropTarget(null);
    if (message) showFeedback(message);
  }, [showFeedback]);

  useEffect(() => {
    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (dragSectionIdRef.current) {
        event.preventDefault();
        clearDrag("已取消栏目排序");
        return;
      }
      const target = event.target;
      if (!(target instanceof Element) || !panel.current?.contains(target)) return;
      const menu = target.closest<HTMLDetailsElement>(".rs2-action-menu[open]");
      if (menu) {
        event.preventDefault();
        dismissSectionMenu(menu);
      } else if (onDismiss) {
        event.preventDefault();
        onDismiss();
      }
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [clearDrag, onDismiss]);

  useEffect(() => () => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
  }, []);

  const confirmMove = useCallback((sectionId: string, title: string, position: number) => {
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    setSettledSectionId(sectionId);
    settleTimerRef.current = setTimeout(() => setSettledSectionId(null), SETTLE_FEEDBACK_MS);
    showFeedback(`「${title}」已移到第 ${position} 项，可撤销`);
  }, [showFeedback]);

  const move = (from: number, to: number) => {
    if (from < 0 || from >= sections.length || from === to || to < 0 || to >= sections.length) return false;
    const movedSection = sections[from];
    if (!movedSection) return false;
    actions.runCommand(createSectionReorderCommand(from, to));
    confirmMove(movedSection.id, movedSection.title, to + 1);
    return true;
  };

  const isCurrentSectionDrag = (event: DragEvent) => {
    const sourceId = dragSectionIdRef.current;
    // Browsers deliberately protect drag data during `dragover`; use the
    // in-memory source plus the exposed MIME type until the final drop.
    return Boolean(sourceId && Array.from(event.dataTransfer.types).includes(SECTION_DND_TYPE) && sections.some((section) => section.id === sourceId));
  };

  const updateDragPosition = (event: DragEvent) => {
    if (!dragSectionIdRef.current) return;
    const x = event.clientX || 136;
    const y = event.clientY || 48;
    setDrag((current) => current ? { ...current, x, y } : current);
  };

  const destinationForDrop = (from: number, target: number, placement: OutlineDropTarget["placement"]) => {
    if (placement === "before") return from < target ? target - 1 : target;
    return from < target ? target : target + 1;
  };

  return (
    <aside
      ref={panel}
      className={`rs2-outline ${collapsed ? "rs2-outline--collapsed" : ""}`}
      aria-label="结构与校样台"
    >
      <div className="rs2-outline__header">
        <div className="min-w-0">
          <p className="text-sm font-semibold">简历目录</p>
        </div>
        <button
          type="button"
          className="rs2-icon-button"
          aria-label={collapsed ? "展开结构与校样台" : "折叠结构与校样台"}
          aria-expanded={!collapsed}
          title={collapsed ? "展开目录" : "收起目录"}
          onClick={onToggleCollapsed}
        >
          <WorkIcon name={collapsed ? "outline" : "left"} />
        </button>
      </div>

      <nav
        className="rs2-outline__nav"
        aria-label="简历栏目"
        onDragLeave={(event) => {
          const nextTarget = event.relatedTarget as Node | null;
          if (!nextTarget || !event.currentTarget.contains(nextTarget)) setDropTarget(null);
        }}
      >
        <OutlineStaticItem
          collapsed={collapsed}
          label="基本信息"
          count="资料"
          selected={selectedSectionId === "basics"}
          onClick={() => onLocate("basics")}
        />
        <OutlineStaticItem
          collapsed={collapsed}
          label="个人总结"
          count={hidden.has("summary") ? "已隐藏" : draft.content.basics.summary.trim() ? "已填写" : "待填写"}
          selected={selectedSectionId === "summary"}
          onClick={() => onLocate("summary")}
        />
        {sections.map((section, index) => {
          const isHidden = hidden.has(section.id);
          return (
            <div
              key={section.id}
              className={`rs2-outline-item ${isHidden ? "rs2-outline-item--hidden" : ""} ${drag?.sectionId === section.id ? "rs2-outline-item--dragging" : ""} ${settledSectionId === section.id ? "rs2-outline-item--settled" : ""}`}
              data-testid={`outline-section-${section.id}`}
              onDragOver={(event) => {
                if (!isCurrentSectionDrag(event)) {
                  setDropTarget(null);
                  return;
                }
                event.preventDefault();
                updateDragPosition(event);
                const sourceId = dragSectionIdRef.current;
                if (sourceId === section.id) {
                  setDropTarget(null);
                  return;
                }
                const bounds = event.currentTarget.getBoundingClientRect();
                setDropTarget({
                  sectionId: section.id,
                  placement: event.clientY < bounds.top + bounds.height / 2 ? "before" : "after",
                });
              }}
              onDragLeave={(event) => {
                const nextTarget = event.relatedTarget as Node | null;
                if ((!nextTarget || !event.currentTarget.contains(nextTarget)) && dropTarget?.sectionId === section.id) {
                  setDropTarget(null);
                }
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (!isCurrentSectionDrag(event) || !dropTarget || dropTarget.sectionId !== section.id) {
                  clearDrag("已取消栏目排序");
                  return;
                }
                event.stopPropagation();
                const sourceId = dragSectionIdRef.current;
                const from = sections.findIndex((item) => item.id === sourceId);
                const to = destinationForDrop(from, index, dropTarget.placement);
                didDropRef.current = true;
                dragSectionIdRef.current = null;
                setDrag(null);
                setDropTarget(null);
                if (!move(from, to)) showFeedback("已取消栏目排序");
              }}
            >
              {dropTarget?.sectionId === section.id ? <span className={`rs2-outline-drop-slot rs2-outline-drop-slot--${dropTarget.placement}`} aria-hidden="true">插入到此处</span> : null}
              <button
                type="button"
                draggable
                onDragStart={(event) => {
                  event.stopPropagation();
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData(SECTION_DND_TYPE, section.id);
                  didDropRef.current = false;
                  dragSectionIdRef.current = section.id;
                  setDropTarget(null);
                  if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
                  setReorderFeedback(null);
                  setDrag({ sectionId: section.id, title: section.title, isHidden, x: event.clientX || 136, y: event.clientY || 48 });
                }}
                onDrag={(event) => updateDragPosition(event)}
                onDragEnd={() => {
                  if (didDropRef.current) {
                    didDropRef.current = false;
                    return;
                  }
                  clearDrag("已取消栏目排序");
                }}
                className="rs2-drag-handle"
                aria-label={`拖拽或使用 Alt 加方向键调整「${section.title}」顺序`}
                title="拖拽；Alt + ↑/↓/Home/End 调整顺序"
                onKeyDown={(event) => {
                  if (!event.altKey) return;
                  const target =
                    event.key === "ArrowUp" ? index - 1 :
                      event.key === "ArrowDown" ? index + 1 :
                        event.key === "Home" ? 0 :
                          event.key === "End" ? sections.length - 1 : null;
                  if (target === null) return;
                  event.preventDefault();
                  move(index, target);
                }}
              >
                <WorkIcon name="grip" />
              </button>
              <button
                type="button"
                className="rs2-outline-item__target"
                onClick={() => onLocate(section.id)}
                aria-current={selectedSectionId === section.id ? "location" : undefined}
                aria-label={collapsed ? section.title : undefined}
                title={section.title}
              >
                <span className="truncate">{collapsed ? section.title.slice(0, 1) : section.title}</span>
                {!collapsed ? <span className="rs2-count">{section.count}</span> : null}
              </button>
              {!collapsed ? (
                <>
                  <button
                    type="button"
                    className="rs2-icon-button rs2-icon-button--small"
                    aria-label={isHidden ? `恢复显示「${section.title}」模块` : `隐藏「${section.title}」模块`}
                    title={isHidden ? "恢复到简历" : "在简历中隐藏"}
                    onClick={() => actions.runCommand(createSetHiddenCommand(section.id, !isHidden))}
                  >
                    <WorkIcon name={isHidden ? "eyeOff" : "eye"} />
                  </button>
                  <details className="rs2-action-menu">
                    <summary aria-label={`更多「${section.title}」操作`}><WorkIcon name="more" /></summary>
                    <div role="menu" className="rs2-action-menu__list" onClick={event => {
                      if (!(event.target instanceof Element) || !event.target.closest("button:not(:disabled)")) return;
                      const menu = event.currentTarget.closest("details");
                      if (menu) dismissSectionMenu(menu);
                    }}>
                      <button type="button" role="menuitem" disabled={index === 0} onClick={() => move(index, index - 1)}>上移</button>
                      <button type="button" role="menuitem" disabled={index === sections.length - 1} onClick={() => move(index, index + 1)}>下移</button>
                      <button type="button" role="menuitem" disabled={index === 0} onClick={() => move(index, 0)}>移至顶部</button>
                      <button type="button" role="menuitem" disabled={index === sections.length - 1} onClick={() => move(index, sections.length - 1)}>移至底部</button>
                    </div>
                  </details>
                </>
              ) : null}
            </div>
          );
        })}
      </nav>

      {reorderFeedback ? <p className="rs2-outline-reorder-feedback" role="status" aria-live="polite" data-testid="outline-reorder-feedback">{reorderFeedback}</p> : null}

      <section className="rs2-proof-desk" aria-label="版式问题">
        <div className="flex items-center justify-between gap-2">
          <p className="jd-eyebrow">版式检查</p>
          {!collapsed ? (
            <span className={`rs2-issue-badge ${blocking ? "rs2-issue-badge--blocking" : ""}`}>
              {blocking ? `${blocking} 项阻断` : warnings ? `${warnings} 项提示` : "未发现问题"}
            </span>
          ) : <span aria-label={`${issues.length} 项版式问题`}>!</span>}
        </div>
        {!collapsed ? (
          issues.length ? (
            <ul className="mt-2 space-y-1.5">
              {issues.slice(0, 4).map((issue) => (
                <li key={issue.issueId}>
                  <button
                    type="button"
                    className={`rs2-issue ${issue.severity === "blocking" ? "rs2-issue--blocking" : ""}`}
                    onClick={() => onIssue(issue)}
                  >
                    <span>{issue.severity === "blocking" ? "阻断" : "提示"}</span>
                    <span className="truncate">{issue.message}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : <p className="mt-2 text-xs text-ink-soft">纸张预览完成后会在这里显示可处理问题。</p>
        ) : null}
      </section>
      {drag ? createPortal(<div className={`rs2-outline-drag-ghost ${drag.isHidden ? "rs2-outline-drag-ghost--hidden" : ""}`} data-testid="outline-drag-ghost" aria-hidden="true" style={{ left: drag.x, top: drag.y }}><span className="rs2-outline-drag-ghost__handle"><WorkIcon name="grip" /></span><span>{drag.title}</span><span className="rs2-outline-drag-ghost__hint">拖动栏目</span></div>, document.body) : null}
    </aside>
  );
}

function OutlineStaticItem({
  collapsed,
  label,
  count,
  selected,
  onClick,
}: {
  collapsed: boolean;
  label: string;
  count: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className="rs2-outline-item rs2-outline-item--static" onClick={onClick} aria-current={selected ? "location" : undefined} aria-label={collapsed ? label : undefined}>
      <span className="rs2-outline-item__target">
        <span className="truncate">{collapsed ? label.slice(0, 1) : label}</span>
        {!collapsed ? <span className="rs2-static-count">{count}</span> : null}
      </span>
    </button>
  );
}
