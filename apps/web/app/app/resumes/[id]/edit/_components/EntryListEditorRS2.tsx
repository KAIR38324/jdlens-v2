"use client";

import { Fragment } from "react";
import type { ResumeContent } from "@jdlens/contract-client/generated";
import { createReorderCommand } from "@jdlens/domain";
import { PartialDateInput } from "../../../new/_components/PartialDateInput";
import { entryLocationKey } from "../../../../_lib/render/paper-location";
import type { EntryArrayKey } from "../_lib/section-meta";
import type { WritingTarget } from "../_lib/writing";
import { DraftField } from "./DraftField";
import type { EditorActions } from "./EntryListEditor";
import { EntryOrderGrip, EntryOrderMenu, EntryOrderStatus, useEntryOrdering } from "./EntryOrdering";
import { WorkIcon } from "../../../../_components/WorkIcon";
import type { EntryListControls } from "./useEntryChanges";

type Entry = ResumeContent["work"][number];

const bulletLines = (text: string) => text.split("\n").filter(line => line.trim().length > 0);
const keywords = (text: string) => text.split(/[，,]/).map(word => word.trim()).filter(Boolean);

/** Entry editor with native drag, Alt-key reorder and a menu backed by one command. */
export function EntryListEditorRS2({
  sectionKey,
  heading,
  titleLabel,
  subtitleLabel,
  showDates = true,
  entries,
  actions,
  entryControls,
  collapsedEntries,
  onToggleEntry,
  selectedItemId,
  focusedItemId,
  onFocusEntry,
  onWritingAssist,
}: {
  sectionKey: EntryArrayKey;
  heading: string;
  titleLabel: string;
  subtitleLabel?: string;
  showDates?: boolean;
  entries: Entry[];
  actions: EditorActions;
  entryControls: EntryListControls;
  collapsedEntries: ReadonlySet<string>;
  onToggleEntry: (sectionId: string, itemId: string) => void;
  selectedItemId: string | undefined;
  focusedItemId: string | undefined;
  onFocusEntry: (sectionId: string, itemId: string, trigger: HTMLElement) => void;
  onWritingAssist: (target: WritingTarget) => void;
}) {
  const { runCommand, editField, commitField } = actions;
  const writingSection = sectionKey === "work" || sectionKey === "projects" ? sectionKey : null;
  const path = (index: number, field: string) => `/content/${sectionKey}/${index}/${field}`;
  const ordering = useEntryOrdering(entries, (from, to) => {
    runCommand(createReorderCommand(sectionKey, from, to, `调整${heading}条目顺序`));
  });
  return (
    <div className="space-y-3" {...ordering.listProps}>
      {!focusedItemId ? <EntryOrderStatus section={heading} message={ordering.status} /> : null}
      {entries.map((entry, index) => {
        const focused = focusedItemId === entry.itemId;
        const isCollapsed = !focused && collapsedEntries.has(entryLocationKey(sectionKey, entry.itemId));
        return (
          <Fragment key={entry.itemId}>
            {!focusedItemId ? entryControls.recoveryAt(index) : null}
            <fieldset
              data-editor-entry={entry.itemId}
              data-editor-current={selectedItemId === entry.itemId || undefined}
              className="rs2-entry"
              data-entry-focused={focused || undefined}
              hidden={!!focusedItemId && !focused}
              {...ordering.rowProps(entry.itemId)}
            >
              <legend className="sr-only">{heading} 第 {index + 1} 条</legend>
              <div className="flex items-center justify-between gap-2" hidden={focused}>
                <div className="flex min-w-0 items-center gap-2">
                  <EntryOrderGrip ordering={ordering} index={index} items={entries} label={`拖拽或使用 Alt 加方向键调整${heading}第 ${index + 1} 条顺序`} />
                  <span className="rs2-entry-position">{index + 1} / {entries.length}</span>
                  <span className="truncate text-sm text-ink-soft">{entry.title || "未命名条目"}</span>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button type="button" className="rs2-entry-focus-link" aria-label={`单独编辑${heading}第 ${index + 1} 条`} onClick={event => onFocusEntry(sectionKey, entry.itemId, event.currentTarget)}>单独编辑</button>
                  <EntryOrderMenu
                    ordering={ordering}
                    index={index}
                    items={entries}
                    label={`更多${heading}第 ${index + 1} 条操作`}
                    copyDisabled={entryControls.full}
                    onCopy={trigger => entryControls.copy(index, trigger)}
                    onDelete={() => entryControls.remove(index)}
                  />
                  <button type="button" className="rs2-icon-button rs2-icon-button--small" aria-label={`${isCollapsed ? "展开" : "折叠"}${heading}第 ${index + 1} 条`} aria-expanded={!isCollapsed} onClick={() => onToggleEntry(sectionKey, entry.itemId)}><WorkIcon name={isCollapsed ? "down" : "up"} /></button>
                </div>
              </div>

              {!isCollapsed ? (
                <div className="mt-3 space-y-3">
                  <div className="grid gap-3 md:grid-cols-2">
                    <DraftField label={titleLabel} path={path(index, "title")} value={entry.title} required onEdit={editField} onCommit={commitField} />
                    {subtitleLabel ? <DraftField label={subtitleLabel} path={path(index, "subtitle")} value={entry.subtitle ?? ""} onEdit={editField} onCommit={commitField} /> : null}
                  </div>
                  {showDates ? (
                    <div className="grid gap-3 md:grid-cols-2">
                      <PartialDateInput label="开始时间" value={entry.startDate} onChange={(value) => {
                        const previous = entry.startDate ?? null;
                        editField(path(index, "startDate"), value);
                        commitField(path(index, "startDate"), previous, value);
                      }} />
                      <div className="space-y-1.5">
                        <PartialDateInput label="结束时间" value={entry.endDate} onChange={(value) => {
                          const previous = entry.endDate ?? null;
                          editField(path(index, "endDate"), value);
                          commitField(path(index, "endDate"), previous, value);
                        }} />
                        <label className="flex items-center gap-2 text-sm">
                          <input type="checkbox" checked={entry.current ?? false} onChange={(event) => {
                            const previous = entry.current ?? false;
                            editField(path(index, "current"), event.target.checked);
                            commitField(path(index, "current"), previous, event.target.checked);
                            if (event.target.checked && entry.endDate) {
                              editField(path(index, "endDate"), null);
                              commitField(path(index, "endDate"), entry.endDate, null);
                            }
                          }} />
                          至今（进行中）
                        </label>
                      </div>
                    </div>
                  ) : null}
                  <DraftField
                    label="要点（每行一条）"
                    path={path(index, "bullets")}
                    value={entry.bullets.join("\n")}
                    multiline
                    bufferInput
                    onEdit={(fieldPath, value) => editField(fieldPath, bulletLines(value))}
                    onCommit={(fieldPath, previous, next) => commitField(fieldPath, bulletLines(previous), bulletLines(next))}
                  />
                  {writingSection ? (
                    <button type="button" className="rs2-entry-focus-link justify-self-start" aria-label={`${heading}第 ${index + 1} 条的岗位对照与写作建议`}
                      onClick={() => onWritingAssist({ sectionId: writingSection, itemId: entry.itemId })}>
                      岗位对照与写作建议
                    </button>
                  ) : null}
                  <DraftField
                    label="关键词（逗号分隔，可选）"
                    path={path(index, "keywords")}
                    value={(entry.keywords ?? []).join("，")}
                    bufferInput
                    onEdit={(fieldPath, value) => editField(fieldPath, keywords(value))}
                    onCommit={(fieldPath, previous, next) => commitField(fieldPath, keywords(previous), keywords(next))}
                  />
                </div>
              ) : null}
            </fieldset>
          </Fragment>
        );
      })}
      {!focusedItemId ? <>
        {entryControls.recoveryAt(entries.length)}
        <button type="button" className="jd-btn jd-btn--secondary" data-entry-add="" disabled={entryControls.full} onClick={entryControls.add}>添加{heading}条目</button>
        {entryControls.full ? <p className="text-xs text-ink-soft">本栏最多 {entryControls.limit} 条。</p> : null}
      </> : null}
    </div>
  );
}
