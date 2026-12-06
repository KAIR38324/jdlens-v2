"use client";

import { Fragment } from "react";
import type { ResumeAssetData } from "../../../_lib/resume-asset";

import type { LayoutIssue } from "@jdlens/contract-client/generated";
import { createSetHiddenCommand, hiddenResumeSectionIds } from "@jdlens/domain";
import { createAddCustomSectionCommand, createRemoveCustomSectionCommand, createSectionReorderCommand } from "../_lib/commands-ext";
import type { ResumeLocation } from "../../../../_lib/render/paper-location";
import { WorkIcon } from "../../../../_components/WorkIcon";
import { createSetValueCommand } from "../_lib/paths";
import type { WritingTarget } from "../_lib/writing";
import { SECTION_META, type CustomSection, type EntryArrayKey, resolveEditorSections } from "../_lib/section-meta";
import { DraftField } from "./DraftField";
import type { EditorActions } from "./EntryListEditor";
import { EntryListEditorRS2 } from "./EntryListEditorRS2";
import { EntryOrderGrip, EntryOrderMenu, EntryOrderStatus, useEntryOrdering } from "./EntryOrdering";
import { useEntryChanges, type EntryListControls, type GetCommandState } from "./useEntryChanges";

const SECTION_DND_TYPE = "application/x-jdlens-section";
type FocusEntry = (sectionId: string, itemId: string, trigger: HTMLElement) => void;

export interface SectionPanelsRS2Props {
  draft: ResumeAssetData;
  actions: EditorActions;
  getCommandState: GetCommandState;
  collapsedSectionIds: ReadonlySet<string>;
  onToggleCollapsed: (sectionId: string) => void;
  collapsedEntries: ReadonlySet<string>;
  onToggleEntry: (sectionId: string, itemId: string) => void;
  selection: ResumeLocation | null;
  issueForSection: (sectionId: string) => LayoutIssue | undefined;
  focusedLocation: ResumeLocation | undefined;
  onFocusEntry: FocusEntry;
  onWritingAssist: (target: WritingTarget) => void;
  onSelectEntry: (location: ResumeLocation) => void;
}

/** Editing cards for the RS2 workbench. UI collapse never changes the resume. */
export function SectionPanelsRS2({
  draft,
  actions,
  getCommandState,
  collapsedSectionIds,
  onToggleCollapsed,
  collapsedEntries,
  onToggleEntry,
  selection,
  issueForSection,
  focusedLocation,
  onFocusEntry,
  onWritingAssist,
  onSelectEntry,
}: SectionPanelsRS2Props) {
  const sections = resolveEditorSections(draft);
  const controlsFor = useEntryChanges({ content: draft.content, actions, getCommandState, onFocusEntry, onSelectEntry });
  const hidden = hiddenResumeSectionIds(draft.content, draft.presentation.hiddenSections);
  const move = (from: number, to: number) => {
    if (from < 0 || from >= sections.length || from === to || to < 0 || to >= sections.length) return;
    actions.runCommand(createSectionReorderCommand(from, to));
  };

  return (
    <div className="space-y-4">
      {sections.map((section, orderIndex) => {
        const isHidden = hidden.has(section.id);
        const focusedItemId = focusedLocation?.sectionId === section.id ? focusedLocation.itemId : undefined;
        const parked = !!focusedLocation && !focusedItemId;
        const isCollapsed = !focusedItemId && collapsedSectionIds.has(section.id);
        const isCurrent = selection?.sectionId === section.id;
        const selectedItemId = isCurrent ? selection.itemId : undefined;
        const issue = issueForSection(section.id);
        const sectionKey = section.id as EntryArrayKey;
        const builtIn = section.builtIn ? SECTION_META[sectionKey] : undefined;
        const customIndex = section.custom ? (draft.content.customSections ?? []).findIndex(item => item.sectionId === section.id) : -1;
        const customPath = `/content/customSections/${customIndex}/items`;
        if (isHidden) {
          return (
            <section id={`editor-section-${section.id}`} key={section.id} data-editor-section={section.id} data-editor-current={isCurrent || undefined} className="rs2-restore-strip" aria-label={`${section.title} 已隐藏`} tabIndex={-1} hidden={parked}>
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
            data-entry-focus-panel={!!focusedItemId || undefined}
            className={`rs2-editor-card ${isCollapsed ? "rs2-editor-card--collapsed" : ""} ${issue ? "rs2-editor-card--issue" : ""}`}
            aria-label={section.title}
            tabIndex={-1}
            hidden={parked}
            draggable={!focusedItemId}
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
            <header className="rs2-editor-card__header" hidden={!!focusedItemId}>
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
                  ><WorkIcon name="grip" /></button>
                  <h2 className="truncate text-base font-semibold">{section.title}</h2>
                  <span className="rs2-count">{section.count} 条</span>
                  <span className={`rs2-completeness ${section.count ? "rs2-completeness--ready" : ""}`}>{section.count ? "已填写" : "待补充"}</span>
                </div>
                {issue ? <p className="mt-2 rounded-[var(--radius-sm)] bg-[var(--danger-soft)] px-2 py-1 text-xs text-[var(--danger)]" role="status">版式提示：{issue.message}</p> : null}
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button type="button" className="rs2-icon-button rs2-icon-button--small" aria-label={`隐藏「${section.title}」模块`} title="在简历中隐藏该栏目" onClick={() => actions.runCommand(createSetHiddenCommand(section.id, true))}><WorkIcon name="eye" /></button>
                <details className="rs2-action-menu"><summary aria-label={`更多「${section.title}」操作`}><WorkIcon name="more" /></summary><div role="menu" className="rs2-action-menu__list">
                  <button type="button" role="menuitem" disabled={orderIndex === 0} onClick={() => move(orderIndex, orderIndex - 1)}>上移</button>
                  <button type="button" role="menuitem" disabled={orderIndex === sections.length - 1} onClick={() => move(orderIndex, orderIndex + 1)}>下移</button>
                  <button type="button" role="menuitem" disabled={orderIndex === 0} onClick={() => move(orderIndex, 0)}>移至顶部</button>
                  <button type="button" role="menuitem" disabled={orderIndex === sections.length - 1} onClick={() => move(orderIndex, sections.length - 1)}>移至底部</button>
                </div></details>
                <button type="button" className="rs2-icon-button rs2-icon-button--small" aria-label={`${isCollapsed ? "展开" : "折叠"}「${section.title}」编辑卡片`} aria-expanded={!isCollapsed} onClick={() => onToggleCollapsed(section.id)}><WorkIcon name={isCollapsed ? "down" : "up"} /></button>
              </div>
            </header>
            {!isCollapsed ? <div className="rs2-editor-card__body">
              {builtIn ? <EntryListEditorRS2
                sectionKey={sectionKey}
                heading={builtIn.title}
                titleLabel={builtIn.titleLabel}
                {...(builtIn.subtitleLabel ? { subtitleLabel: builtIn.subtitleLabel } : {})}
                showDates={builtIn.showDates}
                entries={draft.content[sectionKey] ?? []}
                actions={actions}
                entryControls={controlsFor(section.id, sectionKey, `/content/${sectionKey}`, draft.content[sectionKey])}
                collapsedEntries={collapsedEntries}
                onToggleEntry={onToggleEntry}
                selectedItemId={selectedItemId}
                focusedItemId={focusedItemId}
                onFocusEntry={onFocusEntry}
                onWritingAssist={onWritingAssist}
              /> : section.custom ? <CustomSectionEditor
                section={section.custom}
                customIndex={customIndex}
                actions={actions}
                entryControls={controlsFor(section.id, "custom", customPath, section.custom.items)}
                selectedItemId={selectedItemId}
                focusedItemId={focusedItemId}
                onFocusEntry={onFocusEntry}
              /> : null}
            </div> : null}
          </section>
        );
      })}
      {!focusedLocation ? <button type="button" className="jd-btn jd-btn--secondary" onClick={() => actions.runCommand(createAddCustomSectionCommand({ sectionId: crypto.randomUUID(), title: "自定义小节", items: [] }))}>添加自定义小节</button> : null}
    </div>
  );
}

function CustomSectionEditor({ section, customIndex, actions, entryControls, selectedItemId, focusedItemId, onFocusEntry }: {
  section: CustomSection;
  customIndex: number;
  actions: EditorActions;
  entryControls: EntryListControls;
  selectedItemId: string | undefined;
  focusedItemId: string | undefined;
  onFocusEntry: FocusEntry;
}) {
  const path = `/content/customSections/${customIndex}/items`;
  const updateItems = (previous: CustomSection["items"], next: CustomSection["items"], label: string) => {
    actions.runCommand(createSetValueCommand(path, previous, next, label));
  };
  const ordering = useEntryOrdering(section.items, (from, to) => {
    const next = [...section.items];
    const [item] = next.splice(from, 1);
    if (!item) return;
    next.splice(to, 0, item);
    updateItems(section.items, next, "调整自定义条目顺序");
  });
  return (
    <div className="space-y-3" {...ordering.listProps}>
      {!focusedItemId ? <EntryOrderStatus section={section.title || "自定义小节"} message={ordering.status} /> : null}
      <div className="flex items-end gap-2" hidden={!!focusedItemId}>
        <DraftField label="小节标题" path={`/content/customSections/${customIndex}/title`} value={section.title} onEdit={actions.editField} onCommit={actions.commitField} />
        <button type="button" className="jd-btn jd-btn--secondary shrink-0 px-2 py-1 text-xs text-[var(--danger)]" onClick={() => actions.runCommand(createRemoveCustomSectionCommand(section))}>删除小节（可撤销）</button>
      </div>
      {section.items.map((item, index) => {
        const focused = focusedItemId === item.itemId;
        const parse = (text: string) => {
          const [title = "", ...bullets] = text.split("\n");
          return { ...item, title, bullets: bullets.filter(line => line.trim()) };
        };
        return (
          <Fragment key={item.itemId}>
            {!focusedItemId ? entryControls.recoveryAt(index) : null}
            <div className="rs2-entry" data-editor-entry={item.itemId} data-editor-current={selectedItemId === item.itemId || undefined} data-entry-focused={focused || undefined} hidden={!!focusedItemId && !focused} {...ordering.rowProps(item.itemId)}>
              <div className="mb-3 flex items-center justify-between gap-2" hidden={focused}>
                <div className="flex min-w-0 items-center gap-2">
                  <EntryOrderGrip ordering={ordering} index={index} items={section.items} label={`拖拽或使用 Alt 加方向键调整自定义条目 ${index + 1} 顺序`} />
                  <span className="rs2-entry-position">{index + 1} / {section.items.length}</span>
                  <span className="truncate text-sm text-ink-soft">{item.title || "未命名条目"}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" className="rs2-entry-focus-link" aria-label={`单独编辑自定义条目第 ${index + 1} 条`} onClick={event => onFocusEntry(section.sectionId, item.itemId, event.currentTarget)}>单独编辑</button>
                  <EntryOrderMenu
                    ordering={ordering}
                    index={index}
                    items={section.items}
                    label={`更多自定义条目第 ${index + 1} 条操作`}
                    copyDisabled={entryControls.full}
                    onCopy={trigger => entryControls.copy(index, trigger)}
                    onDelete={() => entryControls.remove(index)}
                  />
                </div>
              </div>
              <DraftField
                label="条目内容（首行为标题）"
                path={`${path}/${index}`}
                value={[item.title, ...item.bullets].join("\n")}
                multiline
                bufferInput
                onEdit={(fieldPath, text) => actions.editField(fieldPath, parse(text))}
                onCommit={(fieldPath, previous, next) => actions.commitField(fieldPath, parse(previous), parse(next))}
              />
            </div>
          </Fragment>
        );
      })}
      {!focusedItemId ? <>
        {entryControls.recoveryAt(section.items.length)}
        <button type="button" className="jd-btn jd-btn--secondary" data-entry-add="" disabled={entryControls.full} onClick={entryControls.add}>添加条目</button>
        {entryControls.full ? <p className="text-xs text-ink-soft">本栏最多 {entryControls.limit} 条。</p> : null}
      </> : null}
    </div>
  );
}
