import type { ResumeEditableContent } from "../../../_lib/resume-asset";
import type { ResumeContent } from "@jdlens/contract-client/generated";
import { defaultSectionOrder } from "@jdlens/domain";

export type EntryArrayKey =
  | "work"
  | "projects"
  | "education"
  | "skills"
  | "certifications"
  | "awards"
  | "languages";

export type CustomSection = NonNullable<ResumeContent["customSections"]>[number];

export const SECTION_META: Record<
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

export const BUILT_IN_KEYS = Object.keys(SECTION_META) as EntryArrayKey[];

export interface EditorSection {
  id: string;
  title: string;
  count: number;
  builtIn: boolean;
  custom?: CustomSection;
}

/**
 * The structure desk, editing cards and render model all derive their order
 * from presentation.sectionOrder. Missing legacy keys are appended only as a
 * rendering fallback; actions still update the persisted presentation model.
 */
export function resolveEditorSections(resume: ResumeEditableContent): EditorSection[] {
  const canonical = defaultSectionOrder(resume.content);
  const declared = resume.presentation.sectionOrder;
  const ordered = [
    ...declared.filter((key) => canonical.includes(key)),
    ...canonical.filter((key) => !declared.includes(key)),
  ];

  return ordered.map((id) => {
    const builtIn = BUILT_IN_KEYS.includes(id as EntryArrayKey);
    const custom = builtIn
      ? undefined
      : (resume.content.customSections ?? []).find((section) => section.sectionId === id);
    return {
      id,
      title: builtIn ? SECTION_META[id as EntryArrayKey].title : (custom?.title || "自定义小节"),
      count: builtIn
        ? ((resume.content[id as EntryArrayKey] ?? []) as unknown[]).length
        : (custom?.items.length ?? 0),
      builtIn,
      custom,
    };
  });
}

export function sectionIdForFieldPath(fieldPath: string | null | undefined): string | null {
  if (!fieldPath) return null;
  const match = fieldPath.match(/(?:^|\/)(work|projects|education|skills|certifications|awards|languages)(?:\/|$)/);
  if (match) return match[1] ?? null;
  return fieldPath.includes("basics") ? "basics" : null;
}
