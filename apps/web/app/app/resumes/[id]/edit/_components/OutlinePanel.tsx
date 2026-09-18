"use client";

import type { LayoutIssue, Resume } from "@jdlens/contract-client/generated";
import { createReorderCommand, createSetHiddenCommand } from "@jdlens/domain";
import type { EditorActions } from "./EntryListEditor";
import { resolveEditorSections } from "../_lib/section-meta";

interface OutlinePanelProps {
  draft: Resume;
  actions: EditorActions;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onLocate: (sectionId: string) => void;
  onIssue: (issue: LayoutIssue) => void;
  issues: LayoutIssue[];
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
  onLocate,
  onIssue,
  issues,
}: OutlinePanelProps) {
  const sections = resolveEditorSections(draft);
  const hidden = new Set(draft.presentation.hiddenSections);
  const blocking = issues.filter((issue) => issue.severity === "blocking").length;
  const warnings = issues.length - blocking;

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= sections.length) return;
    actions.runCommand(createReorderCommand("sectionOrder", from, to, "调整栏目顺序"));
  };

  return (
    <aside
      className={`rs2-outline ${collapsed ? "rs2-outline--collapsed" : ""}`}
      aria-label="结构与校样台"
    >
      <div className="rs2-outline__header">
        <div className="min-w-0">
          <p className="jd-eyebrow">结构与校样台</p>
          {!collapsed ? <p className="mt-1 text-xs text-ink-soft">栏目、显隐与版式问题</p> : null}
        </div>
        <button
          type="button"
          className="rs2-icon-button"
          aria-label={collapsed ? "展开结构与校样台" : "折叠结构与校样台"}
          aria-pressed={collapsed}
          onClick={onToggleCollapsed}
        >
          {collapsed ? "»" : "«"}
        </button>
      </div>

      <nav className="rs2-outline__nav" aria-label="简历栏目">
        <OutlineStaticItem
          collapsed={collapsed}
          label="基本信息"
          count="资料"
          onClick={() => onLocate("basics")}
        />
        <OutlineStaticItem
          collapsed={collapsed}
          label="个人总结"
          count={draft.content.basics.summary.trim() ? "已填写" : "待填写"}
          onClick={() => onLocate("summary")}
        />
        {sections.map((section, index) => {
          const isHidden = hidden.has(section.id);
          return (
            <div
              key={section.id}
              className={`rs2-outline-item ${isHidden ? "rs2-outline-item--hidden" : ""}`}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("application/x-jdlens-section", section.id);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const sourceId = event.dataTransfer.getData("application/x-jdlens-section");
                const from = sections.findIndex((item) => item.id === sourceId);
                move(from, index);
              }}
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
              <button
                type="button"
                draggable
                onDragStart={(event) => {
                  event.dataTransfer.effectAllowed = "move";
                  event.dataTransfer.setData("application/x-jdlens-section", section.id);
                }}
                className="rs2-drag-handle"
                aria-label={`拖拽或使用 Alt 加方向键调整「${section.title}」顺序`}
                title="拖拽；Alt + ↑/↓/Home/End 调整顺序"
              >
                ⠿
              </button>
              <button
                type="button"
                className="rs2-outline-item__target"
                onClick={() => onLocate(section.id)}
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
                    {isHidden ? "◉" : "◌"}
                  </button>
                  <details className="rs2-action-menu">
                    <summary aria-label={`更多「${section.title}」操作`}>⋯</summary>
                    <div role="menu" className="rs2-action-menu__list">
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
    </aside>
  );
}

function OutlineStaticItem({
  collapsed,
  label,
  count,
  onClick,
}: {
  collapsed: boolean;
  label: string;
  count: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="rs2-outline-item rs2-outline-item--static" onClick={onClick}>
      <span className="rs2-outline-item__target">
        <span className="truncate">{collapsed ? label.slice(0, 1) : label}</span>
        {!collapsed ? <span className="rs2-static-count">{count}</span> : null}
      </span>
    </button>
  );
}
