"use client";

import { useState } from "react";
import type { ResumeContent } from "@jdlens/contract-client/generated";
import { createReorderCommand } from "@jdlens/domain";
import { inputClassName } from "../../../../_components/Field";
import { PartialDateInput } from "../../../new/_components/PartialDateInput";
import { createAddEntryCommand, createRemoveEntryCommand, newEmptyEntry } from "../_lib/commands-ext";
import { entryLocationKey } from "../../../../_lib/render/paper-location";
import type { EntryArrayKey } from "../_lib/section-meta";
import { DraftField } from "./DraftField";
import type { EditorActions } from "./EntryListEditor";

type Entry = ResumeContent["work"][number];

/** Entry editor with native drag, Alt-key reorder and a menu backed by one command. */
export function EntryListEditorRS2({
  sectionKey,
  heading,
  titleLabel,
  subtitleLabel,
  showDates = true,
  entries,
  actions,
  collapsedEntries,
  onToggleEntry,
  selectedItemId,
}: {
  sectionKey: EntryArrayKey;
  heading: string;
  titleLabel: string;
  subtitleLabel?: string;
  showDates?: boolean;
  entries: Entry[];
  actions: EditorActions;
  collapsedEntries: ReadonlySet<string>;
  onToggleEntry: (sectionId: string, itemId: string) => void;
  selectedItemId: string | undefined;
}) {
  const [dragOver, setDragOver] = useState<string | null>(null);
  const { runCommand, editField, commitField } = actions;
  const path = (index: number, field: string) => `/content/${sectionKey}/${index}/${field}`;
  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= entries.length) return;
    runCommand(createReorderCommand(sectionKey, from, to, `调整${heading}条目顺序`));
  };
  return (
    <div className="space-y-3">
      {entries.map((entry, index) => {
        const isCollapsed = collapsedEntries.has(entryLocationKey(sectionKey, entry.itemId));
        return (
          <fieldset
            key={entry.itemId}
            data-editor-entry={entry.itemId}
            data-editor-current={selectedItemId === entry.itemId || undefined}
            className={`rs2-entry ${dragOver === entry.itemId ? "rs2-entry--drop-target" : ""}`}
            draggable
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("application/x-jdlens-entry", entry.itemId);
            }}
            onDragEnd={() => setDragOver(null)}
            onDragOver={(event) => {
              event.preventDefault();
              setDragOver(entry.itemId);
            }}
            onDrop={(event) => {
              event.preventDefault();
              const sourceId = event.dataTransfer.getData("application/x-jdlens-entry");
              move(entries.findIndex((item) => item.itemId === sourceId), index);
              setDragOver(null);
            }}
          >
            <legend className="sr-only">{heading} 第 {index + 1} 条</legend>
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("application/x-jdlens-entry", entry.itemId);
                  }}
                  className="rs2-drag-handle"
                  aria-label={`拖拽或使用 Alt 加方向键调整${heading}第 ${index + 1} 条顺序`}
                  title="拖拽；Alt + ↑/↓/Home/End 调整顺序"
                  onKeyDown={(event) => {
                    if (!event.altKey) return;
                    const target = event.key === "ArrowUp" ? index - 1 : event.key === "ArrowDown" ? index + 1 : event.key === "Home" ? 0 : event.key === "End" ? entries.length - 1 : null;
                    if (target === null) return;
                    event.preventDefault();
                    move(index, target);
                  }}
                >
                  ⠿
                </button>
                <span className="jd-eyebrow">{index + 1} / {entries.length}</span>
                <span className="truncate text-sm text-ink-soft">{entry.title || "未命名条目"}</span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <details className="rs2-action-menu">
                  <summary aria-label={`更多${heading}第 ${index + 1} 条操作`}>⋯</summary>
                  <div role="menu" className="rs2-action-menu__list">
                    <button type="button" role="menuitem" disabled={index === 0} onClick={() => move(index, index - 1)}>上移</button>
                    <button type="button" role="menuitem" disabled={index === entries.length - 1} onClick={() => move(index, index + 1)}>下移</button>
                    <button type="button" role="menuitem" disabled={index === 0} onClick={() => move(index, 0)}>移至顶部</button>
                    <button type="button" role="menuitem" disabled={index === entries.length - 1} onClick={() => move(index, entries.length - 1)}>移至底部</button>
                    <button type="button" role="menuitem" className="text-[var(--danger)]" onClick={() => runCommand(createRemoveEntryCommand(sectionKey, index, entry))}>删除（可撤销）</button>
                  </div>
                </details>
                <button type="button" className="rs2-icon-button rs2-icon-button--small" aria-label={`${isCollapsed ? "展开" : "折叠"}${heading}第 ${index + 1} 条`} aria-expanded={!isCollapsed} onClick={() => onToggleEntry(sectionKey, entry.itemId)}>{isCollapsed ? "⌄" : "⌃"}</button>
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
                  onEdit={(fieldPath, value) => editField(fieldPath, value.split("\n").filter((line) => line.trim().length > 0))}
                  onCommit={(fieldPath, previous, next) => commitField(fieldPath, previous.split("\n").filter((line) => line.trim().length > 0), next.split("\n").filter((line) => line.trim().length > 0))}
                />
                <label className="block space-y-1.5">
                  <span className="block text-sm font-medium">关键词（逗号分隔，可选）</span>
                  <input className={inputClassName} value={(entry.keywords ?? []).join("，")} onChange={(event) => editField(path(index, "keywords"), event.target.value.split(/[，,]/).map((word) => word.trim()).filter(Boolean))} onBlur={(event) => commitField(path(index, "keywords"), entry.keywords ?? [], event.target.value.split(/[，,]/).map((word) => word.trim()).filter(Boolean))} />
                </label>
              </div>
            ) : null}
          </fieldset>
        );
      })}
      <button type="button" className="jd-btn jd-btn--secondary" onClick={() => runCommand(createAddEntryCommand(sectionKey, newEmptyEntry()))}>添加{heading}条目</button>
    </div>
  );
}
