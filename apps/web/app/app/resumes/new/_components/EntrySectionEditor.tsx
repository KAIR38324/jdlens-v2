"use client";

import type { ResumeContent } from "@jdlens/contract-client/generated";
import { Field, inputClassName } from "../../../_components/Field";
import { PartialDateInput } from "./PartialDateInput";
import { issueAt, type WizardStepProps } from "./step-props";

type Entry = ResumeContent["work"][number];

export function createBlankEntry(): Entry {
  return { itemId: crypto.randomUUID(), title: "", bullets: [] };
}

function patchEntry(entries: Entry[], index: number, patch: Partial<Entry>): Entry[] {
  return entries.map((entry, i) => (i === index ? { ...entry, ...patch } : entry));
}

function moveEntry(entries: Entry[], index: number, delta: -1 | 1): Entry[] {
  const target = index + delta;
  if (target < 0 || target >= entries.length) return entries;
  const next = [...entries];
  const current = next[index]!;
  next[index] = next[target]!;
  next[target] = current;
  return next;
}

/**
 * Generic editor for entry-list sections (work / projects / education /
 * skills / certifications / awards / languages — all share the frozen entry
 * shape). Ordering is done with explicit 上移/下移 buttons so every
 * operation has a keyboard-accessible equivalent (F02/F05 a11y).
 */
export function EntrySectionEditor({
  section,
  heading,
  titleLabel,
  subtitleLabel,
  addLabel,
  showDates = true,
  aiAssist = false,
  emptyNote,
  draft,
  issues,
  patchContent,
  requestAssist,
}: {
  section: "work" | "projects" | "education" | "skills" | "certifications" | "awards" | "languages";
  heading: string;
  titleLabel: string;
  subtitleLabel?: string;
  addLabel: string;
  showDates?: boolean;
  /** Whether bullets get an AI 候选 button. */
  aiAssist?: boolean;
  emptyNote?: string;
} & Pick<WizardStepProps, "draft" | "issues" | "patchContent" | "requestAssist">) {
  const entries = (draft.content[section] ?? []) as Entry[];
  const setEntries = (next: Entry[]) =>
    patchContent((content) => ({ ...content, [section]: next }));

  return (
    <section aria-label={heading} className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-base font-semibold">{heading}</h3>
        <button
          type="button"
          className="jd-btn jd-btn--secondary"
          onClick={() => setEntries([...entries, createBlankEntry()])}
        >
          {addLabel}
        </button>
      </div>
      {entries.length === 0 ? (
        <p className="rounded-[var(--radius)] border border-dashed border-hairline px-4 py-6 text-sm text-ink-soft">
          {emptyNote ?? `还没有${heading}。点击「${addLabel}」添加第一条。`}
        </p>
      ) : null}
      {issueAt(issues, `/${section}`) ? (
        <p role="alert" className="text-xs text-[var(--danger)]">
          {issueAt(issues, `/${section}`)}
        </p>
      ) : null}

      {entries.map((entry, index) => {
        const prefix = `/${section}/${index}`;
        return (
          <fieldset
            key={entry.itemId}
            className="space-y-3 rounded-[var(--radius)] border border-hairline bg-surface p-4"
          >
            <legend className="sr-only">
              {heading} 第 {index + 1} 条
            </legend>
            <div className="flex items-center justify-between gap-2">
              <span className="jd-eyebrow">
                {heading} · {index + 1}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                  aria-label={`上移第 ${index + 1} 条${heading}`}
                  disabled={index === 0}
                  onClick={() => setEntries(moveEntry(entries, index, -1))}
                >
                  上移
                </button>
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                  aria-label={`下移第 ${index + 1} 条${heading}`}
                  disabled={index === entries.length - 1}
                  onClick={() => setEntries(moveEntry(entries, index, 1))}
                >
                  下移
                </button>
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                  aria-label={`删除第 ${index + 1} 条${heading}`}
                  onClick={() => setEntries(entries.filter((_, i) => i !== index))}
                >
                  删除
                </button>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <Field label={titleLabel} required error={issueAt(issues, `${prefix}/title`)}>
                {(props) => (
                  <input
                    {...props}
                    className={inputClassName}
                    value={entry.title}
                    onChange={(event) =>
                      setEntries(patchEntry(entries, index, { title: event.target.value }))
                    }
                  />
                )}
              </Field>
              {subtitleLabel ? (
                <Field label={subtitleLabel}>
                  {(props) => (
                    <input
                      {...props}
                      className={inputClassName}
                      value={entry.subtitle ?? ""}
                      onChange={(event) =>
                        setEntries(patchEntry(entries, index, { subtitle: event.target.value }))
                      }
                    />
                  )}
                </Field>
              ) : null}
            </div>

            {showDates ? (
              <div className="grid gap-3 md:grid-cols-2">
                <PartialDateInput
                  label="开始时间"
                  value={entry.startDate}
                  onChange={(value) => setEntries(patchEntry(entries, index, { startDate: value }))}
                />
                <div className="space-y-1.5">
                  <PartialDateInput
                    label="结束时间"
                    value={entry.endDate}
                    error={issueAt(issues, `${prefix}/endDate`)}
                    onChange={(value) => setEntries(patchEntry(entries, index, { endDate: value }))}
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={entry.current ?? false}
                      onChange={(event) =>
                        setEntries(
                          patchEntry(entries, index, {
                            current: event.target.checked,
                            ...(event.target.checked ? { endDate: null } : {}),
                          }),
                        )
                      }
                    />
                    至今（进行中）
                  </label>
                </div>
              </div>
            ) : null}

            <Field
              label="要点（每行一条）"
              error={issueAt(issues, `${prefix}/bullets`)}
              description="写事实：做了什么、用什么方法、量化结果。AI 候选经你确认后才会写入。"
            >
              {(props) => (
                <textarea
                  {...props}
                  className={`${inputClassName} min-h-24`}
                  value={entry.bullets.join("\n")}
                  onChange={(event) =>
                    setEntries(
                      patchEntry(entries, index, {
                        bullets: event.target.value.split("\n").filter((line) => line.trim().length > 0),
                      }),
                    )
                  }
                />
              )}
            </Field>

            {aiAssist ? (
              <p>
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary"
                  onClick={() =>
                    requestAssist({
                      fieldPath: `/${section}/${index}/bullets`,
                      currentValue: entry.bullets.join("\n"),
                      contextLabel: `${heading}「${entry.title || `第 ${index + 1} 条`}」的要点`,
                      itemId: entry.itemId,
                      onAccept: (text) =>
                        setEntries(
                          patchEntry(entries, index, {
                            bullets: text.split("\n").filter((line) => line.trim().length > 0),
                          }),
                        ),
                    })
                  }
                >
                  让 AI 给出候选
                </button>
              </p>
            ) : null}
          </fieldset>
        );
      })}
    </section>
  );
}
