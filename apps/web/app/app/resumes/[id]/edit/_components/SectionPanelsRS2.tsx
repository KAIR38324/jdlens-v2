"use client";

import type { ResumeAssetData } from "../../../_lib/resume-asset";

import { useRef, useState, type DragEvent } from "react";
import type { LayoutIssue } from "@jdlens/contract-client/generated";
import { createSetHiddenCommand } from "@jdlens/domain";
import { inputClassName } from "../../../../_components/Field";
import { createAddCustomSectionCommand, createRemoveCustomSectionCommand, createSectionReorderCommand } from "../_lib/commands-ext";
import type { ResumeLocation } from "../../../../_lib/render/paper-location";
import { createSetValueCommand } from "../_lib/paths";
import { SECTION_META, type CustomSection, type EntryArrayKey, resolveEditorSections } from "../_lib/section-meta";
import { DraftField } from "./DraftField";
import type { EditorActions } from "./EntryListEditor";
import { EntryListEditorRS2 } from "./EntryListEditorRS2";

const SECTION_DND_TYPE = "application/x-jdlens-section";
const CUSTOM_ENTRY_DND_TYPE = "application/x-jdlens-custom-entry";

interface SectionPanelsRS2Props {
  draft: ResumeAssetData;
  actions: EditorActions;
  collapsedSectionIds: ReadonlySet<string>;
  onToggleCollapsed: (sectionId: string) => void;
  collapsedEntries: ReadonlySet<string>;
  onToggleEntry: (sectionId: string, itemId: string) => void;
  selection: ResumeLocation | null;
  issueForSection: (sectionId: string) => LayoutIssue | undefined;
}

/** Editing cards for the RS2 workbench. UI collapse never changes the resume. */
export function SectionPanelsRS2({
  draft,
  actions,
  collapsedSectionIds,
  onToggleCollapsed,
  collapsedEntries,
  onToggleEntry,
  selection,
  issueForSection,
}: SectionPanelsRS2Props) {
  const sections = resolveEditorSections(draft);
  const hidden = new Set(draft.presentation.hiddenSections);
  const move = (from: number, to: number) => {
    if (from < 0 || from >= sections.length || from === to || to < 0 || to >= sections.length) return;
    actions.runCommand(createSectionReorderCommand(from, to));
  };

  return (
    <div className="space-y-4">
      {sections.map((section, orderIndex) => {
        const isHidden = hidden.has(section.id);
        const isCollapsed = collapsedSectionIds.has(section.id);
        const isCurrent = selection?.sectionId === section.id;
        const selectedItemId = isCurrent ? selection.itemId : undefined;
        const issue = issueForSection(section.id);
        if (isHidden) {
          return (
            <section id={`editor-section-${section.id}`} key={section.id} data-editor-section={section.id} data-editor-current={isCurrent || undefined} className="rs2-restore-strip" aria-label={`${section.title} 已隐藏`} tabIndex={-1}>
              <div><p className="font-medium">{section.title}（已隐藏，{section.count} 条）</p><p className="mt-1 text-xs text-ink-soft">内容仍保留，可恢复或撤销。</p></div>
              <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" aria-label={`恢复显示「${section.title}」模块`} onClick={() => actions.runCommand(createSetHiddenCommand(section.id, false))}>恢复显示</button>
            </section>
          );
        }
        return (
          <section
            id={`editor-section-${section.id}`}
            key={section.id}
            data-editor-section={section.id}
            data-editor-current={(isCurrent && !selectedItemId) || undefined}
            className={`rs2-editor-card ${isCollapsed ? "rs2-editor-card--collapsed" : ""} ${issue ? "rs2-editor-card--issue" : ""}`}
            aria-label={section.title}
            tabIndex={-1}
            draggable
            onDragStart={(event) => {
              if (event.target !== event.currentTarget) return;
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData(SECTION_DND_TYPE, section.id);
            }}
            onDragOver={(event) => {
              if (Array.from(event.dataTransfer.types).includes(SECTION_DND_TYPE)) event.preventDefault();
            }}
            onDrop={(event) => {
              const sourceId = event.dataTransfer.getData(SECTION_DND_TYPE);
              const sourceIndex = sections.findIndex((item) => item.id === sourceId);
              if (sourceIndex < 0) return;
              event.preventDefault();
              event.stopPropagation();
              move(sourceIndex, orderIndex);
            }}
          >
            <header className="rs2-editor-card__header">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    draggable
                    onDragStart={(event) => {
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData(SECTION_DND_TYPE, section.id);
                    }}
                    className="rs2-drag-handle"
                    aria-label={`拖拽或使用 Alt 加方向键调整「${section.title}」顺序`}
                    title="拖拽；Alt + ↑/↓/Home/End 调整顺序"
                    onKeyDown={(event) => {
                      if (!event.altKey) return;
                      const target = event.key === "ArrowUp" ? orderIndex - 1 : event.key === "ArrowDown" ? orderIndex + 1 : event.key === "Home" ? 0 : event.key === "End" ? sections.length - 1 : null;
                      if (target === null) return;
                      event.preventDefault(); move(orderIndex, target);
                    }}
                  >⠿</button>
                  <h2 className="truncate text-base font-semibold">{section.title}</h2>
                  <span className="rs2-count">{section.count} 条</span>
                  <span className={`rs2-completeness ${section.count ? "rs2-completeness--ready" : ""}`}>{section.count ? "已填写" : "待补充"}</span>
                </div>
                {issue ? <p className="mt-2 rounded-[var(--radius-sm)] bg-[var(--danger-soft)] px-2 py-1 text-xs text-[var(--danger)]" role="status">版式提示：{issue.message}</p> : null}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button type="button" className="rs2-icon-button rs2-icon-button--small" aria-label={`隐藏「${section.title}」模块`} title="在简历中隐藏（不删除数据）" onClick={() => actions.runCommand(createSetHiddenCommand(section.id, true))}>◌</button>
                <details className="rs2-action-menu"><summary aria-label={`更多「${section.title}」操作`}>⋯</summary><div role="menu" className="rs2-action-menu__list">
                  <button type="button" role="menuitem" disabled={orderIndex === 0} onClick={() => move(orderIndex, orderIndex - 1)}>上移</button>
                  <button type="button" role="menuitem" disabled={orderIndex === sections.length - 1} onClick={() => move(orderIndex, orderIndex + 1)}>下移</button>
                  <button type="button" role="menuitem" disabled={orderIndex === 0} onClick={() => move(orderIndex, 0)}>移至顶部</button>
                  <button type="button" role="menuitem" disabled={orderIndex === sections.length - 1} onClick={() => move(orderIndex, sections.length - 1)}>移至底部</button>
                </div></details>
                <button type="button" className="rs2-icon-button rs2-icon-button--small" aria-label={`${isCollapsed ? "展开" : "折叠"}「${section.title}」编辑卡片`} aria-expanded={!isCollapsed} onClick={() => onToggleCollapsed(section.id)}>{isCollapsed ? "⌄" : "⌃"}</button>
              </div>
            </header>
            {!isCollapsed ? <div className="rs2-editor-card__body">
              {section.builtIn ? <EntryListEditorRS2
                sectionKey={section.id as EntryArrayKey}
                heading={SECTION_META[section.id as EntryArrayKey].title}
                titleLabel={SECTION_META[section.id as EntryArrayKey].titleLabel}
                {...(SECTION_META[section.id as EntryArrayKey].subtitleLabel ? { subtitleLabel: SECTION_META[section.id as EntryArrayKey].subtitleLabel } : {})}
                showDates={SECTION_META[section.id as EntryArrayKey].showDates}
                entries={draft.content[section.id as EntryArrayKey] ?? []}
                actions={actions}
                collapsedEntries={collapsedEntries}
                onToggleEntry={onToggleEntry}
                selectedItemId={selectedItemId}
              /> : section.custom ? <CustomSectionEditor section={section.custom} customIndex={(draft.content.customSections ?? []).findIndex((item) => item.sectionId === section.id)} actions={actions} selectedItemId={selectedItemId} /> : null}
            </div> : null}
          </section>
        );
      })}
      <button type="button" className="jd-btn jd-btn--secondary" onClick={() => actions.runCommand(createAddCustomSectionCommand({ sectionId: crypto.randomUUID(), title: "自定义小节", items: [] }))}>添加自定义小节</button>
    </div>
  );
}

function CustomSectionEditor({ section, customIndex, actions, selectedItemId }: { section: CustomSection; customIndex: number; actions: EditorActions; selectedItemId: string | undefined }) {
  const [dragOver, setDragOver] = useState<string | null>(null);
  const path = `/content/customSections/${customIndex}/items`;
  const updateItems = (previous: CustomSection["items"], next: CustomSection["items"], label: string) => {
    actions.runCommand(createSetValueCommand(path, previous, next, label));
  };
  const move = (from: number, to: number) => {
    if (from < 0 || from >= section.items.length || from === to || to < 0 || to >= section.items.length) return;
    const next = [...section.items];
    const [item] = next.splice(from, 1);
    if (!item) return;
    next.splice(to, 0, item);
    updateItems(section.items, next, "调整自定义条目顺序");
  };
  return (
    <div className="space-y-3">
      <div className="flex items-end gap-2">
        <DraftField label="小节标题" path={`/content/customSections/${customIndex}/title`} value={section.title} onEdit={actions.editField} onCommit={actions.commitField} />
        <button type="button" className="jd-btn jd-btn--secondary shrink-0 px-2 py-1 text-xs text-[var(--danger)]" onClick={() => actions.runCommand(createRemoveCustomSectionCommand(section))}>删除小节（可撤销）</button>
      </div>
      {section.items.map((item, index) => (
        <CustomItemEditor key={item.itemId} item={item} items={section.items} index={index} total={section.items.length} selected={selectedItemId === item.itemId} dragOver={dragOver === item.itemId} onDragOver={() => setDragOver(item.itemId)} onDragEnd={() => setDragOver(null)} onMove={move} onChange={(next) => actions.editField(`${path}/${index}`, next)} onCommit={(previous, next) => actions.commitField(`${path}/${index}`, previous, next)} onDelete={() => updateItems(section.items, section.items.filter((candidate) => candidate.itemId !== item.itemId), "删除自定义条目")} />
      ))}
      <button type="button" className="jd-btn jd-btn--secondary" onClick={() => updateItems(section.items, [...section.items, { itemId: crypto.randomUUID(), title: "", bullets: [] }], "添加自定义条目")}>添加条目</button>
    </div>
  );
}

function CustomItemEditor({ item, items, index, total, selected, dragOver, onDragOver, onDragEnd, onMove, onChange, onCommit, onDelete }: {
  item: CustomSection["items"][number]; items: CustomSection["items"]; index: number; total: number; selected: boolean; dragOver: boolean; onDragOver: () => void; onDragEnd: () => void; onMove: (from: number, to: number) => void; onChange: (next: CustomSection["items"][number]) => void; onCommit: (previous: CustomSection["items"][number], next: CustomSection["items"][number]) => void; onDelete: () => void;
}) {
  const initial = useRef(item);
  const moveForKey = (key: string) => key === "ArrowUp" ? index - 1 : key === "ArrowDown" ? index + 1 : key === "Home" ? 0 : key === "End" ? total - 1 : null;
  const setCustomEntryDragData = (event: DragEvent) => {
    event.stopPropagation();
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(CUSTOM_ENTRY_DND_TYPE, item.itemId);
  };
  return (
    <div className={`rs2-entry ${dragOver ? "rs2-entry--drop-target" : ""}`} data-editor-entry={item.itemId} data-editor-current={selected || undefined} draggable onDragStart={setCustomEntryDragData} onDragOver={(event) => { if (!Array.from(event.dataTransfer.types).includes(CUSTOM_ENTRY_DND_TYPE)) return; event.preventDefault(); event.stopPropagation(); onDragOver(); }} onDrop={(event) => { event.preventDefault(); event.stopPropagation(); const sourceId = event.dataTransfer.getData(CUSTOM_ENTRY_DND_TYPE); const sourceIndex = items.findIndex((candidate) => candidate.itemId === sourceId); if (sourceIndex < 0) return; onMove(sourceIndex, index); }} onDragEnd={onDragEnd}>
      <div className="flex items-center justify-between gap-2"><div className="flex items-center gap-2"><button type="button" draggable className="rs2-drag-handle" aria-label={`拖拽或使用 Alt 加方向键调整自定义条目 ${index + 1} 顺序`} onDragStart={setCustomEntryDragData} onKeyDown={(event) => { if (!event.altKey) return; const target = moveForKey(event.key); if (target === null) return; event.preventDefault(); onMove(index, target); }}>⠿</button><span className="jd-eyebrow">{index + 1} / {total}</span></div><button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={onDelete}>删除（可撤销）</button></div>
      <label className="mt-3 block space-y-1.5"><span className="block text-sm font-medium">条目内容（首行为标题）</span><textarea className={`${inputClassName} min-h-16`} value={[item.title, ...item.bullets].filter(Boolean).join("\n")} onFocus={() => { initial.current = item; }} onChange={(event) => { const [title = "", ...bullets] = event.target.value.split("\n"); onChange({ ...item, title, bullets: bullets.filter((line) => line.trim()) }); }} onBlur={(event) => { const [title = "", ...bullets] = event.target.value.split("\n"); onCommit(initial.current, { ...item, title, bullets: bullets.filter((line) => line.trim()) }); }} /></label>
    </div>
  );
}
