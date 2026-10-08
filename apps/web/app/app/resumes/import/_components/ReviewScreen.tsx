"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type {
  EvidenceRef,
  FileParseResult,
  PartialDate,
  ResumeContent,
  TextBlock,
  Warning,
} from "@jdlens/contract-client/generated";
import {
  decisionForFragment,
  FRAGMENT_TARGET_FIELDS,
  IMPORT_EXTRA_SECTION_TITLE,
  resolveImportEvidence,
  validateImportCommit,
  type FragmentDecision,
  type ReviewFragment,
} from "@jdlens/domain";
import { Field, inputClassName } from "../../../_components/Field";

type SectionKey =
  | "work"
  | "projects"
  | "education"
  | "skills"
  | "certifications"
  | "awards"
  | "languages";

type Entry = ResumeContent["work"][number];

const SECTIONS: readonly {
  key: SectionKey;
  label: string;
  titleLabel: string;
  subtitleLabel: string;
}[] = [
  { key: "work", label: "工作经历", titleLabel: "公司 / 组织", subtitleLabel: "职位" },
  { key: "projects", label: "项目经历", titleLabel: "项目名称", subtitleLabel: "角色 / 技术栈" },
  { key: "education", label: "教育经历", titleLabel: "学校", subtitleLabel: "专业 / 学位" },
  { key: "skills", label: "技能", titleLabel: "技能或技能组", subtitleLabel: "说明（可选）" },
  { key: "certifications", label: "证书", titleLabel: "证书名称", subtitleLabel: "颁发方（可选）" },
  { key: "awards", label: "奖项", titleLabel: "奖项名称", subtitleLabel: "颁发方（可选）" },
  { key: "languages", label: "语言", titleLabel: "语言", subtitleLabel: "熟练度（可选）" },
];

function formatPartialDate(date: PartialDate | null | undefined): string {
  if (!date) return "";
  const month = date.month ? `-${String(date.month).padStart(2, "0")}` : "";
  const day = date.month && date.day ? `-${String(date.day).padStart(2, "0")}` : "";
  return `${date.year}${month}${day}`;
}

function parsePartialDate(text: string): PartialDate | null | "invalid" {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const match = trimmed.match(/^(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?$/);
  if (!match) return "invalid";
  const year = Number(match[1]);
  const month = match[2] ? Number(match[2]) : undefined;
  const day = match[3] ? Number(match[3]) : undefined;
  if (month !== undefined && (month < 1 || month > 12)) return "invalid";
  if (day !== undefined && (day < 1 || day > 31)) return "invalid";
  return { year, ...(month !== undefined ? { month } : {}), ...(day !== undefined ? { day } : {}) };
}

const DISPOSITION_LABEL: Record<FragmentDecision["disposition"], string> = {
  pending: "待归类",
  included: "已并入附加信息",
  excluded: "已排除",
  mapped: "已归类",
};

export interface ReviewScreenProps {
  draft: ResumeContent;
  parseResult: FileParseResult;
  /** fieldEvidence from the validated API-04 completed payload. */
  structureEvidence: EvidenceRef[];
  fragments: ReviewFragment[];
  decisions: FragmentDecision[];
  resumeName: string;
  aiAvailable: boolean;
  /** Network gate affects only AI; manual proofreading remains available. */
  structureDisabled?: boolean;
  hasStructureResult: boolean;
  /** committing / conflicted — every write entry point is frozen. */
  disabled: boolean;
  onNameChange: (name: string) => void;
  onPatchDraft: (fn: (draft: ResumeContent) => ResumeContent) => void;
  onDecide: (
    fragment: ReviewFragment,
    disposition: FragmentDecision["disposition"],
    targetField: string | null,
  ) => void;
  onCommit: () => void;
  onCancel: () => void;
  onStructure: () => void;
}

/**
 * Side-by-side proofreading UI (F03-AC03/AC04): source text blocks with page
 * numbers and warnings on the left; the fully editable structured draft on
 * the right; verifiable field evidence and the unclassified-fragment panel
 * below. No fragment is ever silently dropped — pending ones are included
 * into 导入附加信息 at commit.
 */
export function ReviewScreen(props: ReviewScreenProps) {
  const { draft, parseResult, fragments, decisions, disabled } = props;
  const [highlight, setHighlight] = useState<{ blockId: string; excerpt: string } | null>(null);
  const highlightRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    highlightRef.current?.scrollIntoView({ block: "center" });
  }, [highlight]);

  const blockingIssues = useMemo(() => validateImportCommit(draft), [draft]);
  const pendingCount = fragments.filter(
    (fragment) =>
      (decisionForFragment(decisions, fragment.fragmentId)?.disposition ?? "pending") === "pending",
  ).length;

  const reviewWarnings = parseResult.warnings.filter(
    (warning) => warning.severity === "review_required",
  );

  const locateBlock = (blockId: string, excerpt: string) => {
    setHighlight({ blockId, excerpt });
  };

  return (
    <fieldset disabled={disabled} className="min-w-0">
      {/* 结果级警告（多栏错序等 review_required 显著提示重点校对） */}
      {parseResult.warnings.length > 0 ? (
        <div
          className="jd-alert mb-6"
          data-tone={reviewWarnings.length > 0 ? "warning" : "info"}
          role="status"
        >
          <span className="jd-alert__label">
            解析警告{reviewWarnings.length > 0 ? "（需要重点校对）" : ""}
          </span>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {parseResult.warnings.map((warning, index) => (
              <li key={index}>
                <WarningText warning={warning} />
              </li>
            ))}
          </ul>
          {reviewWarnings.length > 0 ? (
            <p className="mt-2 text-sm">文本块阅读顺序可信度较低，请按页码与块序重点校对。</p>
          ) : null}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 左列：原文块（页码 / 块序 / 置信度 / 块级警告） */}
        <section aria-label="解析原文" className="min-w-0">
          <h2 className="font-display text-lg font-semibold">
            解析原文（{parseResult.blocks.length} 块
            {parseResult.pageCount ? ` · ${parseResult.pageCount} 页` : ""}）
          </h2>
          <ol className="mt-3 space-y-3">
            {parseResult.blocks.map((block) => (
              <BlockCard
                key={block.blockId}
                block={block}
                highlight={highlight?.blockId === block.blockId ? highlight.excerpt : null}
                highlightRef={highlight?.blockId === block.blockId ? highlightRef : undefined}
              />
            ))}
          </ol>

          {/* 字段证据 */}
          {props.structureEvidence.length > 0 ? (
            <section aria-label="字段证据" className="mt-6">
              <h3 className="font-display text-base font-semibold">
                字段证据（{props.structureEvidence.length}）
              </h3>
              <ul className="mt-2 space-y-2">
                {props.structureEvidence.map((ref, index) => {
                  const resolution = resolveImportEvidence(ref, parseResult.blocks);
                  return (
                    <li key={index} className="jd-evidence text-sm">
                      <code className="jd-evidence__path">{ref.fieldPath}</code>
                      {resolution.resolved ? (
                        <span className="ml-2">
                          命中原文：{resolution.excerpt.slice(0, 60)}
                          {resolution.excerpt.length > 60 ? "…" : ""}
                          <button
                            type="button"
                            className="jd-btn jd-btn--secondary ml-2 px-2 py-0.5 text-xs"
                            onClick={() => locateBlock(resolution.blockId, resolution.excerpt)}
                          >
                            定位原文{resolution.pageNumber ? `（第 ${resolution.pageNumber} 页）` : ""}
                          </button>
                        </span>
                      ) : (
                        <span className="ml-2 text-[var(--danger)]">
                          无法解析的证据引用：{resolution.reason}（已如实标记，不影响字段本身）
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}
        </section>

        {/* 右列：可编辑的结构化草稿 */}
        <section aria-label="结构化草稿" className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">结构化草稿（全部可编辑）</h2>
            {!props.hasStructureResult && props.aiAvailable ? (
              <button
                type="button"
                className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                onClick={props.onStructure}
                disabled={disabled || props.structureDisabled}
              >
                使用 AI 重新结构化
              </button>
            ) : null}
          </div>
          {!props.hasStructureResult ? (
            <div className="jd-alert mt-3" data-tone="info" role="status">
              <span className="jd-alert__label">
                {props.aiAvailable ? "人工归类模式" : "未配置 AI"}
              </span>
              <p className="mt-1 text-sm">
                {props.aiAvailable
                  ? "当前草稿由人工归类产生：左侧原文全部进入「待归类片段」，请逐项归类或直接编辑字段。"
                  : "本设备还没有配置 AI 提供方，已直接进入人工归类：左侧原文全部进入「待归类片段」，你可以逐项归类或直接编辑字段，全部流程不依赖 AI。"}
              </p>
            </div>
          ) : null}

          <div className="mt-4 space-y-4">
            <Field label="母版名称" required>
              {(fieldProps) => (
                <input
                  {...fieldProps}
                  className={inputClassName}
                  value={props.resumeName}
                  onChange={(event) => props.onNameChange(event.target.value)}
                />
              )}
            </Field>
            <Field label="姓名" required>
              {(fieldProps) => (
                <input
                  {...fieldProps}
                  className={inputClassName}
                  value={draft.basics.fullName}
                  onChange={(event) =>
                    props.onPatchDraft((d) => ({
                      ...d,
                      basics: { ...d.basics, fullName: event.target.value },
                    }))
                  }
                />
              )}
            </Field>
            <Field label="职业头衔">
              {(fieldProps) => (
                <input
                  {...fieldProps}
                  className={inputClassName}
                  value={draft.basics.headline ?? ""}
                  onChange={(event) =>
                    props.onPatchDraft((d) => ({
                      ...d,
                      basics: { ...d.basics, headline: event.target.value },
                    }))
                  }
                />
              )}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="邮箱">
                {(fieldProps) => (
                  <input
                    {...fieldProps}
                    className={inputClassName}
                    value={draft.basics.email ?? ""}
                    onChange={(event) =>
                      props.onPatchDraft((d) => ({
                        ...d,
                        basics: { ...d.basics, email: event.target.value || null },
                      }))
                    }
                  />
                )}
              </Field>
              <Field label="电话">
                {(fieldProps) => (
                  <input
                    {...fieldProps}
                    className={inputClassName}
                    value={draft.basics.phone ?? ""}
                    onChange={(event) =>
                      props.onPatchDraft((d) => ({
                        ...d,
                        basics: { ...d.basics, phone: event.target.value || null },
                      }))
                    }
                  />
                )}
              </Field>
            </div>
            <Field label="城市">
              {(fieldProps) => (
                <input
                  {...fieldProps}
                  className={inputClassName}
                  value={draft.basics.location ?? ""}
                  onChange={(event) =>
                    props.onPatchDraft((d) => ({
                      ...d,
                      basics: { ...d.basics, location: event.target.value || null },
                    }))
                  }
                />
              )}
            </Field>
            <Field label="个人总结">
              {(fieldProps) => (
                <textarea
                  {...fieldProps}
                  className={`${inputClassName} min-h-24`}
                  value={draft.basics.summary}
                  onChange={(event) =>
                    props.onPatchDraft((d) => ({
                      ...d,
                      basics: { ...d.basics, summary: event.target.value },
                    }))
                  }
                />
              )}
            </Field>

            {SECTIONS.map((section) => (
              <SectionEditor
                key={section.key}
                section={section}
                entries={(draft[section.key] ?? []) as Entry[]}
                onPatch={(fn) =>
                  props.onPatchDraft((d) => ({
                    ...d,
                    [section.key]: fn((d[section.key] ?? []) as Entry[]),
                  }))
                }
              />
            ))}

            {(draft.customSections ?? []).map((custom) => (
              <section key={custom.sectionId} aria-label={custom.title} className="space-y-2">
                <h3 className="text-sm font-medium">{custom.title}</h3>
                {custom.items.map((item, index) => (
                  <div
                    key={item.itemId}
                    className="rounded-[var(--radius)] border border-hairline bg-surface p-3"
                  >
                    <Field label={`内容 ${index + 1}`}>
                      {(fieldProps) => (
                        <textarea
                          {...fieldProps}
                          className={`${inputClassName} min-h-16`}
                          value={item.bullets.join("\n")}
                          onChange={(event) =>
                            props.onPatchDraft((d) => ({
                              ...d,
                              customSections: (d.customSections ?? []).map((s) =>
                                s.sectionId === custom.sectionId
                                  ? {
                                      ...s,
                                      items: s.items.map((it) =>
                                        it.itemId === item.itemId
                                          ? { ...it, bullets: event.target.value.split("\n") }
                                          : it,
                                      ),
                                    }
                                  : s,
                              ),
                            }))
                          }
                        />
                      )}
                    </Field>
                    <button
                      type="button"
                      className="jd-btn jd-btn--secondary mt-2 px-2 py-1 text-xs text-[var(--danger)]"
                      onClick={() =>
                        props.onPatchDraft((d) => ({
                          ...d,
                          customSections: (d.customSections ?? [])
                            .map((s) =>
                              s.sectionId === custom.sectionId
                                ? { ...s, items: s.items.filter((it) => it.itemId !== item.itemId) }
                                : s,
                            )
                            .filter((s) => s.items.length > 0),
                        }))
                      }
                    >
                      删除此条
                    </button>
                  </div>
                ))}
              </section>
            ))}
          </div>
        </section>
      </div>

      {/* 待归类片段面板：任何片段不得静默丢失 */}
      {fragments.length > 0 ? (
        <section aria-label="待归类片段" className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold">
              待归类片段（{fragments.length}，待处理 {pendingCount}）
            </h2>
            {pendingCount > 1 ? (
              <button
                type="button"
                className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                onClick={() => {
                  for (const fragment of fragments) {
                    const current = decisionForFragment(decisions, fragment.fragmentId);
                    if (!current || current.disposition === "pending") {
                      props.onDecide(fragment, "included", null);
                    }
                  }
                }}
              >
                全部并入附加信息
              </button>
            ) : null}
          </div>
          <p className="mt-1 text-xs text-ink-soft">
            未处理的片段在创建母版时会自动并入「{IMPORT_EXTRA_SECTION_TITLE}」小节，不会被丢弃。
          </p>
          <ul className="mt-3 space-y-3">
            {fragments.map((fragment, index) => {
              const decision = decisionForFragment(decisions, fragment.fragmentId);
              const disposition = decision?.disposition ?? "pending";
              return (
                <li
                  key={fragment.fragmentId}
                  className="rounded-[var(--radius)] border border-hairline bg-surface p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-ink-soft">片段 {index + 1}</span>
                    <span className="jd-m1-badge">{DISPOSITION_LABEL[disposition]}</span>
                    {disposition === "mapped" && decision?.targetField ? (
                      <span className="text-xs text-ink-soft">
                        →{" "}
                        {FRAGMENT_TARGET_FIELDS.find((t) => t.field === decision.targetField)
                          ?.label ?? decision.targetField}
                      </span>
                    ) : null}
                    <span className="flex flex-wrap gap-1.5">
                      {fragment.sourceBlockIds.map((blockId) => {
                        const block = parseResult.blocks.find((b) => b.blockId === blockId);
                        return (
                          <button
                            key={blockId}
                            type="button"
                            className="jd-btn jd-btn--secondary px-2 py-0.5 text-xs"
                            onClick={() => locateBlock(blockId, "")}
                          >
                            来源块{block ? ` #${block.blockIndex + 1}` : ""}
                            {block?.pageNumber ? `（第 ${block.pageNumber} 页）` : ""}
                          </button>
                        );
                      })}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm">{fragment.text}</p>
                  <div
                    className="mt-3 flex flex-wrap items-center gap-2"
                    role="group"
                    aria-label={`片段 ${index + 1} 归类`}
                  >
                    <button
                      type="button"
                      aria-pressed={disposition === "included"}
                      className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                      onClick={() =>
                        props.onDecide(
                          fragment,
                          disposition === "included" ? "pending" : "included",
                          null,
                        )
                      }
                    >
                      并入附加信息
                    </button>
                    <button
                      type="button"
                      aria-pressed={disposition === "excluded"}
                      className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                      onClick={() =>
                        props.onDecide(
                          fragment,
                          disposition === "excluded" ? "pending" : "excluded",
                          null,
                        )
                      }
                    >
                      排除
                    </button>
                    <select
                      aria-label={`片段 ${index + 1} 归类到字段`}
                      className={`${inputClassName} w-auto px-2 py-1 text-xs`}
                      value={disposition === "mapped" ? (decision?.targetField ?? "") : ""}
                      onChange={(event) => {
                        const target = event.target.value;
                        if (target) props.onDecide(fragment, "mapped", target);
                      }}
                    >
                      <option value="">归类到字段…</option>
                      {FRAGMENT_TARGET_FIELDS.map((target) => (
                        <option key={target.field} value={target.field}>
                          {target.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* 提交区：阻塞问题清单 + 创建 / 取消 */}
      <div className="mt-8 border-t border-hairline pt-6">
        {blockingIssues.length > 0 ? (
          <div className="jd-alert mb-4" data-tone="warning" role="status">
            <span className="jd-alert__label">必须先解决 {blockingIssues.length} 个问题才能创建</span>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
              {blockingIssues.map((issue, index) => (
                <li key={index}>
                  <code>{issue.fieldPath}</code> {issue.message}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            className="jd-btn jd-btn--secondary"
            onClick={props.onCancel}
            disabled={disabled}
          >
            取消导入
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--primary"
            disabled={disabled || blockingIssues.length > 0 || props.resumeName.trim().length === 0}
            onClick={props.onCommit}
          >
            确认并创建母版
          </button>
        </div>
      </div>
    </fieldset>
  );
}

function WarningText({ warning }: { warning: Warning }) {
  return (
    <span>
      <code className="text-xs">{warning.code}</code> {warning.message}
      {warning.action ? <span className="text-ink-soft">（{warning.action}）</span> : null}
    </span>
  );
}

function BlockCard({
  block,
  highlight,
  highlightRef,
}: {
  block: TextBlock;
  highlight: string | null;
  highlightRef?: React.RefObject<HTMLElement | null>;
}) {
  const excerpt = highlight && highlight.length > 0 ? highlight : null;
  const parts = excerpt ? splitOnce(block.text, excerpt) : null;
  return (
    <li
      id={`import-block-${block.blockId}`}
      ref={highlightRef as React.RefObject<HTMLLIElement>}
      className={`rounded-[var(--radius)] border bg-surface p-3 ${
        highlight !== null ? "border-accent" : "border-hairline"
      }`}
      data-highlighted={highlight !== null || undefined}
    >
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-soft">
        <span>
          块 #{block.blockIndex + 1}
          {block.pageNumber ? ` · 第 ${block.pageNumber} 页` : " · 页码未知"}
        </span>
        <span>置信度 {Math.round(block.confidence * 100)}%</span>
        {block.warnings.map((warning, index) => (
          <span key={index} className="jd-m1-badge" data-tone={warning.severity}>
            {warning.code}
          </span>
        ))}
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm">
        {parts ? (
          <>
            {parts[0]}
            <mark className="jd-evidence">{excerpt}</mark>
            {parts[1]}
          </>
        ) : (
          block.text
        )}
      </p>
    </li>
  );
}

function splitOnce(text: string, needle: string): [string, string] | null {
  const index = text.indexOf(needle);
  if (index < 0) return null;
  return [text.slice(0, index), text.slice(index + needle.length)];
}

function SectionEditor({
  section,
  entries,
  onPatch,
}: {
  section: (typeof SECTIONS)[number];
  entries: Entry[];
  onPatch: (fn: (entries: Entry[]) => Entry[]) => void;
}) {
  const patchEntry = (itemId: string, patch: Partial<Entry>) => {
    onPatch((list) => list.map((entry) => (entry.itemId === itemId ? { ...entry, ...patch } : entry)));
  };
  return (
    <section aria-label={section.label} className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">
          {section.label}（{entries.length}）
        </h3>
        <button
          type="button"
          className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
          onClick={() =>
            onPatch((list) => [
              ...list,
              {
                itemId: crypto.randomUUID(),
                title: "",
                subtitle: "",
                startDate: null,
                endDate: null,
                current: false,
                bullets: [],
                keywords: [],
                details: {},
              },
            ])
          }
        >
          添加{section.label}
        </button>
      </div>
      {entries.length === 0 ? (
        <p className="text-xs text-ink-soft">暂无条目。</p>
      ) : (
        entries.map((entry, index) => (
          <div
            key={entry.itemId}
            className="space-y-2 rounded-[var(--radius)] border border-hairline bg-surface p-3"
          >
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label={section.titleLabel}>
                {(fieldProps) => (
                  <input
                    {...fieldProps}
                    aria-label={`${section.label} ${index + 1} ${section.titleLabel}`}
                    className={inputClassName}
                    value={entry.title}
                    onChange={(event) => patchEntry(entry.itemId, { title: event.target.value })}
                  />
                )}
              </Field>
              <Field label={section.subtitleLabel}>
                {(fieldProps) => (
                  <input
                    {...fieldProps}
                    aria-label={`${section.label} ${index + 1} ${section.subtitleLabel}`}
                    className={inputClassName}
                    value={entry.subtitle ?? ""}
                    onChange={(event) => patchEntry(entry.itemId, { subtitle: event.target.value })}
                  />
                )}
              </Field>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Field label="开始时间" description="格式 YYYY 或 YYYY-MM">
                {(fieldProps) => (
                  <input
                    {...fieldProps}
                    aria-label={`${section.label} ${index + 1} 开始时间`}
                    className={inputClassName}
                    placeholder="2023-01"
                    defaultValue={formatPartialDate(entry.startDate)}
                    onBlur={(event) => {
                      const parsed = parsePartialDate(event.target.value);
                      if (parsed !== "invalid") patchEntry(entry.itemId, { startDate: parsed });
                    }}
                  />
                )}
              </Field>
              <Field label="结束时间">
                {(fieldProps) => (
                  <input
                    {...fieldProps}
                    aria-label={`${section.label} ${index + 1} 结束时间`}
                    className={inputClassName}
                    placeholder="2024-06"
                    defaultValue={formatPartialDate(entry.endDate)}
                    disabled={entry.current ?? false}
                    onBlur={(event) => {
                      const parsed = parsePartialDate(event.target.value);
                      if (parsed !== "invalid") patchEntry(entry.itemId, { endDate: parsed });
                    }}
                  />
                )}
              </Field>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={entry.current ?? false}
                onChange={(event) =>
                  patchEntry(entry.itemId, {
                    current: event.target.checked,
                    ...(event.target.checked ? { endDate: null } : {}),
                  })
                }
              />
              至今
            </label>
            <Field label="要点（每行一条）">
              {(fieldProps) => (
                <textarea
                  {...fieldProps}
                  aria-label={`${section.label} ${index + 1} 要点`}
                  className={`${inputClassName} min-h-16`}
                  value={entry.bullets.join("\n")}
                  onChange={(event) =>
                    patchEntry(entry.itemId, { bullets: event.target.value.split("\n") })
                  }
                />
              )}
            </Field>
            <button
              type="button"
              className="jd-btn jd-btn--secondary px-2 py-1 text-xs text-[var(--danger)]"
              onClick={() => onPatch((list) => list.filter((item) => item.itemId !== entry.itemId))}
            >
              删除此{section.label}
            </button>
          </div>
        ))
      )}
    </section>
  );
}
