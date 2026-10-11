"use client";

import type { ResumeAssetData } from "../../../_lib/resume-asset";

import type { ResumeContent } from "@jdlens/contract-client/generated";
import type { EditorCommand, EditorDocument } from "@jdlens/domain";
import { createReorderCommand } from "@jdlens/domain";
import { inputClassName } from "../../../../_components/Field";
import { PartialDateInput } from "../../../new/_components/PartialDateInput";
import {
  createAddEntryCommand,
  createRemoveEntryCommand,
  newEmptyEntry,
} from "../_lib/commands-ext";
import { DraftField } from "./DraftField";

type EntryArrayKey =
  | "work"
  | "projects"
  | "education"
  | "skills"
  | "certifications"
  | "awards"
  | "languages";

type Entry = ResumeContent["work"][number];

export interface EditorActions<T extends EditorDocument = ResumeAssetData> {
  runCommand: (command: EditorCommand<T>) => void;
  editField: (path: string, value: unknown) => void;
  commitField: (path: string, previous: unknown, next: unknown) => void;
}

/**
 * Structured editor for one entry-list section. Reordering uses explicit
 * 上移/下移 buttons (keyboard-accessible equivalent of drag, F05 a11y);
 * add/remove are revertable commands.
 */
export function EntryListEditor({
  sectionKey,
  heading,
  titleLabel,
  subtitleLabel,
  showDates = true,
  entries,
  actions,
}: {
  sectionKey: EntryArrayKey;
  heading: string;
  titleLabel: string;
  subtitleLabel?: string;
  showDates?: boolean;
  entries: Entry[];
  actions: EditorActions;
}) {
  const { runCommand, editField, commitField } = actions;
  const path = (index: number, field: string) => `/content/${sectionKey}/${index}/${field}`;

  return (
    <div className="space-y-3">
      {entries.map((entry, index) => (
        <fieldset
          key={entry.itemId}
          className="space-y-3 rounded-[var(--radius)] border border-hairline bg-surface p-3"
        >
          <legend className="sr-only">
            {heading} 第 {index + 1} 条
          </legend>
          <div className="flex items-center justify-between gap-2">
            <span className="jd-eyebrow">
              {index + 1} / {entries.length}
            </span>
            <div className="flex gap-1">
              <button
                type="button"
                className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                aria-label={`上移${heading}第 ${index + 1} 条`}
                disabled={index === 0}
                onClick={() => runCommand(createReorderCommand(sectionKey, index, index - 1))}
              >
                上移
              </button>
              <button
                type="button"
                className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                aria-label={`下移${heading}第 ${index + 1} 条`}
                disabled={index === entries.length - 1}
                onClick={() => runCommand(createReorderCommand(sectionKey, index, index + 1))}
              >
                下移
              </button>
              <button
                type="button"
                className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                aria-label={`删除${heading}第 ${index + 1} 条`}
                onClick={() => runCommand(createRemoveEntryCommand(sectionKey, index, entry))}
              >
                删除
              </button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <DraftField
              label={titleLabel}
              path={path(index, "title")}
              value={entry.title}
              required
              onEdit={editField}
              onCommit={commitField}
            />
            {subtitleLabel ? (
              <DraftField
                label={subtitleLabel}
                path={path(index, "subtitle")}
                value={entry.subtitle ?? ""}
                onEdit={editField}
                onCommit={commitField}
              />
            ) : null}
          </div>

          {showDates ? (
            <div className="grid gap-3 md:grid-cols-2">
              <PartialDateInput
                label="开始时间"
                value={entry.startDate}
                onChange={(value) => {
                  const previous = entry.startDate ?? null;
                  editField(path(index, "startDate"), value);
                  commitField(path(index, "startDate"), previous, value);
                }}
              />
              <div className="space-y-1.5">
                <PartialDateInput
                  label="结束时间"
                  value={entry.endDate}
                  onChange={(value) => {
                    const previous = entry.endDate ?? null;
                    editField(path(index, "endDate"), value);
                    commitField(path(index, "endDate"), previous, value);
                  }}
                />
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={entry.current ?? false}
                    onChange={(event) => {
                      const previous = entry.current ?? false;
                      editField(path(index, "current"), event.target.checked);
                      commitField(path(index, "current"), previous, event.target.checked);
                      if (event.target.checked && entry.endDate) {
                        editField(path(index, "endDate"), null);
                        commitField(path(index, "endDate"), entry.endDate, null);
                      }
                    }}
                  />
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
            onEdit={(p, value) =>
              editField(p, value.split("\n").filter((line) => line.trim().length > 0))
            }
            onCommit={(p, previous, next) =>
              commitField(
                p,
                previous.split("\n").filter((line) => line.trim().length > 0),
                next.split("\n").filter((line) => line.trim().length > 0),
              )
            }
          />

          <label className="block space-y-1.5">
            <span className="block text-sm font-medium">关键词（逗号分隔，可选）</span>
            <input
              className={inputClassName}
              value={(entry.keywords ?? []).join("，")}
              onChange={(event) =>
                editField(
                  path(index, "keywords"),
                  event.target.value.split(/[，,]/).map((w) => w.trim()).filter(Boolean),
                )
              }
              onBlur={(event) =>
                commitField(
                  path(index, "keywords"),
                  entry.keywords ?? [],
                  event.target.value.split(/[，,]/).map((w) => w.trim()).filter(Boolean),
                )
              }
            />
          </label>
        </fieldset>
      ))}
      <button
        type="button"
        className="jd-btn jd-btn--secondary"
        onClick={() => runCommand(createAddEntryCommand(sectionKey, newEmptyEntry()))}
      >
        添加{heading}条目
      </button>
    </div>
  );
}
