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

export interface RenderEntry {
  itemId: string;
  title: string;
  subtitle?: string;
  dateRange?: string;
  bullets: string[];
  keywords: string[];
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
  summary: string;
  sections: RenderSection[];
  paper: "A4" | "Letter";
  templateId: string;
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

function formatPartialDate(date: PartialDate | null | undefined): string | null {
  if (!date) return null;
  const month = date.month ? `.${String(date.month).padStart(2, "0")}` : "";
  return `${date.year}${month}`;
}

function formatDateRange(entry: Entry): string | undefined {
  const start = formatPartialDate(entry.startDate);
  const end = entry.current ? "至今" : formatPartialDate(entry.endDate);
  if (!start && !end) return undefined;
  return `${start ?? "?"} – ${end ?? "?"}`;
}

function toRenderEntry(entry: Entry): RenderEntry {
  return {
    itemId: entry.itemId,
    title: entry.title,
    ...(entry.subtitle ? { subtitle: entry.subtitle } : {}),
    ...(formatDateRange(entry) ? { dateRange: formatDateRange(entry) } : {}),
    bullets: entry.bullets.filter((line) => line.trim().length > 0),
    keywords: (entry.keywords ?? []).filter((word) => word.trim().length > 0),
  };
}

function sectionEntries(content: ResumeContent, sectionId: string): RenderEntry[] {
  const builtIn = ["work", "projects", "education", "skills", "certifications", "awards", "languages"] as const;
  if ((builtIn as readonly string[]).includes(sectionId)) {
    const entries = content[sectionId as (typeof builtIn)[number]] ?? [];
    return entries.map(toRenderEntry);
  }
  const custom = (content.customSections ?? []).find((section) => section.sectionId === sectionId);
  return custom ? custom.items.map(toRenderEntry) : [];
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
  presentation: Pick<ResumePresentation, "templateId" | "paper" | "sectionOrder" | "hiddenSections">,
): RenderModel {
  const canonical = [
    "work",
    "projects",
    "education",
    "skills",
    "certifications",
    "awards",
    "languages",
    ...(content.customSections ?? []).map((section) => section.sectionId),
  ];
  const declared = presentation.sectionOrder.filter((id) => canonical.includes(id));
  const missing = canonical.filter((id) => !declared.includes(id));
  const ordered = [...declared, ...missing];
  const hidden = new Set(presentation.hiddenSections);

  const sections: RenderSection[] = [];
  for (const sectionId of ordered) {
    if (hidden.has(sectionId)) continue;
    const entries = sectionEntries(content, sectionId);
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

  return {
    fullName: basics.fullName,
    headline: basics.headline ?? "",
    contact,
    summary: basics.summary,
    sections,
    paper: presentation.paper === "Letter" ? "Letter" : "A4",
    templateId: presentation.templateId,
  };
}
