/**
 * Semantic render model shared by thumbnails, preview and PDF (F05/F06).
 *
 * Templates read ONLY this model — built from ResumeContent + presentation —
 * so switching templates never touches the content, and preview/export share
 * exactly one layout source (F05: 预览与导出基于同一语义模型).
 */
import type {
  PartialDate,
  ResumeContent,
  ResumePresentation,
} from "@jdlens/contract-client/generated";
import { hiddenResumeSectionIds, orderedResumeSectionIds } from "@jdlens/domain";
import { normalizeAppearance, type PaperAppearance, type PaperDateFormat } from "./appearance";
import { formatDateRangeEn } from "./lang";
import { getTemplate } from "../templates";

export interface RenderEntry {
  itemId: string;
  title: string;
  subtitle?: string;
  dateRange?: string;
  bullets: string[];
  keywords: string[];
  /** 原始日期（由统一 ResumeContent 派生），供需要 locale 日期格式的模板使用。 */
  startDate?: PartialDate | null;
  endDate?: PartialDate | null;
  current?: boolean;
}

export interface RenderSection {
  /** "work" | "projects" | ... | custom sectionId */
  sectionId: string;
  title: string;
  entries: RenderEntry[];
}

export interface RenderModel {
  fullName: string;
  headline: string;
  /** Contact facts in display order (email/phone/location/links). */
  contact: string[];
  /** Explicit link destinations, separate from labels and other contact text. */
  contactUrls?: readonly string[];
  /** Existing link explicitly labelled as a portfolio. */
  portfolio?: NonNullable<ResumeContent["basics"]["links"]>[number];
  summary: string;
  sections: RenderSection[];
  /** 求职意向（源自 content.targetRoles，不虚构）。 */
  targetRoles: string[];
  /**
   * 由现有字段实时计算的统计（RS3 06 领御等模板的速览带）。
   * 全部可追溯；没有数据时为 null/0，模板据此隐藏对应单元。
   */
  facts: RenderFacts;
  paper: "A4" | "Letter";
  templateId: string;
  appearance?: PaperAppearance;
}

export interface RenderFacts {
  /** 从业年限（最早工作开始 → 最新结束/至今；无日期条目时为 null）。 */
  workYears: number | null;
  workCount: number;
  projectCount: number;
  languageCount: number;
}

/** User text available to the templates, after the model applies visibility. */
export function renderTextParts(model: RenderModel): string[] {
  return [
    model.fullName,
    model.headline,
    model.summary,
    ...model.contact,
    ...model.targetRoles,
    model.portfolio?.label ?? "",
    model.portfolio?.url ?? "",
    ...model.sections.flatMap(section => [
      section.title,
      ...section.entries.flatMap(entry => [entry.title, entry.subtitle ?? "", ...entry.bullets, ...entry.keywords]),
    ]),
  ];
}

const SECTION_TITLES: Record<string, string> = {
  work: "工作经历",
  projects: "项目经历",
  education: "教育经历",
  skills: "技能",
  certifications: "证书",
  awards: "获奖",
  languages: "语言",
};

type Entry = ResumeContent["work"][number];

function formatPartialDate(date: PartialDate | null | undefined, format?: PaperDateFormat): string | null {
  if (!date) return null;
  if (format === "chinese") {
    const month = date.month ? `${date.month}月` : "";
    const day = date.month && date.day ? `${date.day}日` : "";
    return `${date.year}年${month}${day}`;
  }
  const month = date.month ? `.${String(date.month).padStart(2, "0")}` : "";
  const day = format === "numeric" && date.month && date.day ? `.${String(date.day).padStart(2, "0")}` : "";
  return `${date.year}${month}${day}`;
}

function formatDateRange(entry: Entry, format?: PaperDateFormat): string | undefined {
  if (format === "english") return formatDateRangeEn(entry, true);
  const start = formatPartialDate(entry.startDate, format);
  const end = entry.current ? "至今" : formatPartialDate(entry.endDate, format);
  if (!start && !end) return undefined;
  return `${start ?? "?"} – ${end ?? "?"}`;
}

function toRenderEntry(entry: Entry, dateFormat?: PaperDateFormat): RenderEntry {
  const dateRange = formatDateRange(entry, dateFormat);
  return {
    itemId: entry.itemId,
    title: entry.title,
    ...(entry.subtitle ? { subtitle: entry.subtitle } : {}),
    ...(dateRange ? { dateRange } : {}),
    bullets: entry.bullets.filter((line) => line.trim().length > 0),
    keywords: (entry.keywords ?? []).filter((word) => word.trim().length > 0),
    startDate: entry.startDate ?? null,
    endDate: entry.endDate ?? null,
    current: entry.current,
  };
}

/** 从业年限：最早 start → 最新 end/current（月精度，年向下取整至少 1）。 */
function computeWorkYears(work: ResumeContent["work"], now: Date): number | null {
  const nowDate: PartialDate = { year: now.getFullYear(), month: now.getMonth() + 1 };
  const ranges = work
    .map((entry) => {
      if (!entry.startDate?.year) return null;
      const start = entry.startDate.year * 12 + (entry.startDate.month ?? 1) - 1;
      const endDate = entry.current ? nowDate : entry.endDate;
      if (!endDate?.year) return null;
      const end = endDate.year * 12 + (endDate.month ?? 12) - 1;
      return end >= start ? { start, end } : null;
    })
    .filter((range): range is { start: number; end: number } => range !== null);
  if (ranges.length === 0) return null;
  const earliest = Math.min(...ranges.map((range) => range.start));
  const latest = Math.max(...ranges.map((range) => range.end));
  return Math.max(1, Math.floor((latest - earliest) / 12));
}

function sectionEntries(content: ResumeContent, sectionId: string, dateFormat?: PaperDateFormat): RenderEntry[] {
  const builtIn = ["work", "projects", "education", "skills", "certifications", "awards", "languages"] as const;
  if ((builtIn as readonly string[]).includes(sectionId)) {
    const entries = content[sectionId as (typeof builtIn)[number]] ?? [];
    return entries.map(entry => toRenderEntry(entry, dateFormat));
  }
  const custom = (content.customSections ?? []).find((section) => section.sectionId === sectionId);
  return custom ? custom.items.map(entry => toRenderEntry(entry, dateFormat)) : [];
}

function sectionTitle(content: ResumeContent, sectionId: string): string {
  return (
    SECTION_TITLES[sectionId] ??
    (content.customSections ?? []).find((section) => section.sectionId === sectionId)?.title ??
    "其他"
  );
}

/**
 * Builds the render model honoring presentation.sectionOrder and
 * presentation.hiddenSections. Empty sections are dropped so templates never
 * render hollow headings; sectionOrder gaps fall back to the canonical order.
 */
export function buildRenderModel(
  content: ResumeContent,
  presentation: Pick<ResumePresentation, "templateId" | "paper" | "sectionOrder" | "hiddenSections"> & Partial<Pick<ResumePresentation, "appearance">>,
): RenderModel {
  const ordered = orderedResumeSectionIds(content, presentation.sectionOrder);
  const hidden = hiddenResumeSectionIds(content, presentation.hiddenSections);
  const appearance = presentation.appearance && Object.keys(presentation.appearance).length
    ? normalizeAppearance(presentation.appearance, !!getTemplate(presentation.templateId)?.sidebar)
    : undefined;

  const sections: RenderSection[] = [];
  for (const sectionId of ordered) {
    if (hidden.has(sectionId)) continue;
    const entries = sectionEntries(content, sectionId, appearance?.dateFormat);
    if (entries.length === 0) continue;
    sections.push({ sectionId, title: sectionTitle(content, sectionId), entries });
  }

  const { basics } = content;
  const contact = [
    basics.email,
    basics.phone,
    basics.location,
    ...(basics.links ?? []).map((link) => `${link.label}: ${link.url}`),
  ].filter((value): value is string => Boolean(value && value.trim()));
  const portfolio = basics.links?.find(({ label }) => /作品集|\bportfolio\b/iu.test(label));

  return {
    fullName: basics.fullName,
    headline: basics.headline ?? "",
    contact,
    ...(basics.links?.length ? { contactUrls: basics.links.map(link => link.url) } : {}),
    ...(portfolio ? { portfolio } : {}),
    summary: hidden.has("summary") ? "" : basics.summary,
    sections,
    targetRoles: content.targetRoles ?? [],
    facts: {
      workYears: hidden.has("work") ? null : computeWorkYears(content.work, new Date()),
      workCount: hidden.has("work") ? 0 : content.work.length,
      projectCount: hidden.has("projects") ? 0 : content.projects.length,
      languageCount: hidden.has("languages") ? 0 : (content.languages ?? []).length,
    },
    paper: presentation.paper === "Letter" ? "Letter" : "A4",
    templateId: presentation.templateId,
    ...(appearance ? { appearance } : {}),
  };
}
