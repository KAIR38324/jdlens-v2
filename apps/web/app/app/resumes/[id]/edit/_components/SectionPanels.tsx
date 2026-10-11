"use client";

import type { ResumeAssetData } from "../../../_lib/resume-asset";

import type { ResumeContent } from "@jdlens/contract-client/generated";
import {
  createSetHiddenCommand,
  defaultSectionOrder,
} from "@jdlens/domain";
import { inputClassName } from "../../../../_components/Field";
import { createAddCustomSectionCommand, createRemoveCustomSectionCommand, createSectionReorderCommand } from "../_lib/commands-ext";
import { DraftField } from "./DraftField";
import { EntryListEditor, type EditorActions } from "./EntryListEditor";

type EntryArrayKey =
  | "work"
  | "projects"
  | "education"
  | "skills"
  | "certifications"
  | "awards"
  | "languages";

type CustomSection = NonNullable<ResumeContent["customSections"]>[number];

const SECTION_META: Record<
  EntryArrayKey,
  { title: string; titleLabel: string; subtitleLabel?: string; showDates: boolean }
> = {
  work: { title: "工作经历", titleLabel: "公司 / 组织", subtitleLabel: "职位", showDates: true },
  projects: { title: "项目经历", titleLabel: "项目名称", subtitleLabel: "角色 / 技术栈", showDates: true },
  education: { title: "教育经历", titleLabel: "学校", subtitleLabel: "专业 / 学位", showDates: true },
  skills: { title: "技能", titleLabel: "技能或技能组", subtitleLabel: "熟练程度（可选）", showDates: false },
  certifications: { title: "证书", titleLabel: "证书名称", subtitleLabel: "颁发机构（可选）", showDates: false },
  awards: { title: "获奖", titleLabel: "奖项名称", subtitleLabel: "颁发方 / 级别（可选）", showDates: false },
  languages: { title: "语言", titleLabel: "语言", subtitleLabel: "水平（可选）", showDates: false },
};

const BUILT_IN_KEYS = Object.keys(SECTION_META) as EntryArrayKey[];

/**
 * Section panels in presentation.sectionOrder with hide/restore and
 * keyboard reorder for both modules and entries (F05: 模块和条目支持排序、
 * 隐藏、恢复；拖拽必须有菜单或键盘等价操作).
 */
export function SectionPanels({ draft, actions }: { draft: ResumeAssetData; actions: EditorActions }) {
  const { runCommand, editField, commitField } = actions;
  const declared = draft.presentation.sectionOrder;
  const canonical = defaultSectionOrder(draft.content);
  const ordered = [
    ...declared.filter((key) => canonical.includes(key)),
    ...canonical.filter((key) => !declared.includes(key)),
  ];
  const hidden = new Set(draft.presentation.hiddenSections);

  const customOf = (sectionId: string): CustomSection | undefined =>
    (draft.content.customSections ?? []).find((section) => section.sectionId === sectionId);

  return (
    <div className="space-y-6">
      {ordered.map((sectionId, orderIndex) => {
        const isBuiltIn = BUILT_IN_KEYS.includes(sectionId as EntryArrayKey);
        const meta = SECTION_META[sectionId as EntryArrayKey];
        const custom = isBuiltIn ? undefined : customOf(sectionId);
        const title = isBuiltIn ? meta.title : (custom?.title || "自定义小节");
        const isHidden = hidden.has(sectionId);
        const entriesCount = isBuiltIn
          ? ((draft.content[sectionId as EntryArrayKey] ?? []) as unknown[]).length
          : (custom?.items.length ?? 0);

        if (isHidden) {
          return (
            <div
              key={sectionId}
              className="flex items-center justify-between rounded-[var(--radius)] border border-dashed border-hairline px-4 py-3"
            >
              <span className="text-sm text-ink-soft">
                {title}（已隐藏，{entriesCount} 条）
              </span>
              <button
                type="button"
                className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                aria-label={`恢复显示「${title}」模块`}
                onClick={() => runCommand(createSetHiddenCommand(sectionId, false))}
              >
                恢复显示
              </button>
            </div>
          );
        }

        return (
          <section
            key={sectionId}
            aria-label={title}
            className="rounded-[var(--radius)] border border-hairline bg-surface p-4"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">{title}</h2>
              <div className="flex gap-1">
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                  aria-label={`上移「${title}」模块`}
                  disabled={orderIndex === 0}
                  onClick={() =>
                    runCommand(createSectionReorderCommand(orderIndex, orderIndex - 1))
                  }
                >
                  上移
                </button>
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                  aria-label={`下移「${title}」模块`}
                  disabled={orderIndex === ordered.length - 1}
                  onClick={() =>
                    runCommand(createSectionReorderCommand(orderIndex, orderIndex + 1))
                  }
                >
                  下移
                </button>
                <button
                  type="button"
                  className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
                  aria-label={`隐藏「${title}」模块`}
                  onClick={() => runCommand(createSetHiddenCommand(sectionId, true))}
                >
                  隐藏
                </button>
              </div>
            </div>

            {isBuiltIn ? (
              <EntryListEditor
                sectionKey={sectionId as EntryArrayKey}
                heading={meta.title}
                titleLabel={meta.titleLabel}
                {...(meta.subtitleLabel ? { subtitleLabel: meta.subtitleLabel } : {})}
                showDates={meta.showDates}
                entries={draft.content[sectionId as EntryArrayKey] ?? []}
                actions={actions}
              />
            ) : custom ? (
              <CustomSectionEditor
                section={custom}
                onRename={(previous, next) => {
                  const path = `/content/customSections`;
                  const updated = (draft.content.customSections ?? []).map((s) =>
                    s.sectionId === custom.sectionId ? { ...s, title: next } : s,
                  );
                  editField(path, updated);
                  commitField(
                    path,
                    (draft.content.customSections ?? []).map((s) =>
                      s.sectionId === custom.sectionId ? { ...s, title: previous } : s,
                    ),
                    updated,
                  );
                }}
                onItemsChange={(previous, next) => {
                  const path = `/content/customSections`;
                  const build = (items: CustomSection["items"]) =>
                    (draft.content.customSections ?? []).map((s) =>
                      s.sectionId === custom.sectionId ? { ...s, items } : s,
                    );
                  editField(path, build(next));
                  commitField(path, build(previous), build(next));
                }}
                onRemove={() => runCommand(createRemoveCustomSectionCommand(custom))}
              />
            ) : null}
          </section>
        );
      })}

      <button
        type="button"
        className="jd-btn jd-btn--secondary"
        onClick={() =>
          runCommand(
            createAddCustomSectionCommand({
              sectionId: crypto.randomUUID(),
              title: "自定义小节",
              items: [],
            }),
          )
        }
      >
        添加自定义小节
      </button>
    </div>
  );
}

function CustomSectionEditor({
  section,
  onRename,
  onItemsChange,
  onRemove,
}: {
  section: CustomSection;
  onRename: (previous: string, next: string) => void;
  onItemsChange: (previous: CustomSection["items"], next: CustomSection["items"]) => void;
  onRemove: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-end gap-2">
        <DraftField
          label="小节标题"
          path={`/customSections/${section.sectionId}/title`}
          value={section.title}
          onEdit={(_path, value) => onRename(section.title, value)}
          onCommit={(_path, previous, next) => onRename(previous, next)}
        />
        <button
          type="button"
          className="jd-btn jd-btn--secondary shrink-0 px-2 py-1 text-xs text-[var(--danger)]"
          onClick={onRemove}
        >
          删除小节
        </button>
      </div>
      {section.items.map((item, index) => (
        <div key={item.itemId} className="flex items-start gap-2">
          <label className="flex-1 space-y-1.5">
            <span className="block text-sm font-medium">条目 {index + 1}（首行为标题）</span>
            <textarea
              className={`${inputClassName} min-h-16`}
              value={[item.title, ...item.bullets].filter(Boolean).join("\n")}
              onChange={(event) => {
                const lines = event.target.value.split("\n");
                const [title = "", ...bullets] = lines;
                const next = section.items.map((it, i) =>
                  i === index ? { ...it, title, bullets: bullets.filter((b) => b.trim()) } : it,
                );
                onItemsChange(section.items, next);
              }}
            />
          </label>
          <button
            type="button"
            className="jd-btn jd-btn--secondary mt-6 shrink-0 px-2 py-1 text-xs"
            aria-label={`删除条目 ${index + 1}`}
            onClick={() => onItemsChange(section.items, section.items.filter((_, i) => i !== index))}
          >
            删除
          </button>
        </div>
      ))}
      <button
        type="button"
        className="jd-btn jd-btn--secondary"
        onClick={() =>
          onItemsChange(section.items, [
            ...section.items,
            { itemId: crypto.randomUUID(), title: "", bullets: [] },
          ])
        }
      >
        添加条目
      </button>
    </div>
  );
}
