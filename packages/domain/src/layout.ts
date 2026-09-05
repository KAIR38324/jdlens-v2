/**
 * Basic LayoutIssue rules (F05, TRD §6.5).
 *
 * A deterministic, documented line-estimation model paginates the semantic
 * ResumeContent and reports actionable issues: missing contact, long links,
 * unbreakable overflow, orphan section titles and items split across page
 * boundaries, plus an optional accent-colour contrast check. It is a
 * pre-export heuristic — the DOM preview stays the visual source of truth.
 */

import type {
  LayoutIssue,
  ResumeContent,
  ResumePresentation,
} from "@jdlens/contract-client/generated";

export interface LayoutOptions {
  /** Estimated text lines per page (content area, default margins). */
  linesPerPage?: { A4: number; Letter: number };
  /** Line capacity in CJK-equivalent units; a latin char counts 0.5. */
  cjkUnitsPerLine?: number;
  /** URL length above which a link is reported as long-link. */
  longLinkThreshold?: number;
  /** Deterministic id factory for tests; defaults to crypto.randomUUID. */
  createId?: () => string;
}

const DEFAULT_LINES_PER_PAGE = { A4: 46, Letter: 44 };
const DEFAULT_CJK_UNITS_PER_LINE = 28;
const DEFAULT_LONG_LINK_THRESHOLD = 60;

const CJK_RE = /[㐀-䶿一-鿿豈-﫿]/;

/** CJK-equivalent length of a text (latin/digit chars count half). */
export function textUnits(text: string): number {
  let units = 0;
  for (const ch of text) {
    units += CJK_RE.test(ch) ? 1 : 0.5;
  }
  return units;
}

/** Estimated wrapped line count of one paragraph/bullet. */
export function estimateLines(text: string, unitsPerLine = DEFAULT_CJK_UNITS_PER_LINE): number {
  return Math.max(1, Math.ceil(textUnits(text) / unitsPerLine));
}

/** Longest unbreakable token (no whitespace) in CJK-equivalent units. */
function longestTokenUnits(text: string): number {
  let longest = 0;
  for (const token of text.split(/\s+/)) {
    longest = Math.max(longest, textUnits(token));
  }
  return longest;
}

type Entry = ResumeContent["work"][number];

interface FlowNode {
  /** "header" = section title line, "entry" = whole entry block. */
  kind: "header" | "entry";
  sectionKey: string;
  fieldPath: string | null;
  lines: number;
  /** True when any single token cannot wrap inside one line. */
  unbreakable: boolean;
}

const SECTION_LABELS: Record<string, string> = {
  work: "工作经历",
  projects: "项目经历",
  education: "教育经历",
  skills: "技能",
  certifications: "证书",
  awards: "奖项",
  languages: "语言",
};

function entryNodes(entries: readonly Entry[], sectionKey: string): FlowNode[] {
  return entries.map((entry, index) => {
    const bullets = entry.bullets.filter((b) => b.trim().length > 0);
    const bulletLines = bullets.reduce((sum, b) => sum + estimateLines(b), 0);
    const lines = 1 + bulletLines; // title line + bullets
    const unbreakable =
      longestTokenUnits(entry.title) > DEFAULT_CJK_UNITS_PER_LINE ||
      bullets.some((b) => longestTokenUnits(b) > DEFAULT_CJK_UNITS_PER_LINE * 1.5);
    return {
      kind: "entry" as const,
      sectionKey,
      fieldPath: `/${sectionKey}/${index}`,
      lines,
      unbreakable,
    };
  });
}

/**
 * Flatten content into the paginated flow following sectionOrder. Sections in
 * hiddenSections are skipped; custom sections flow after built-in ones.
 */
export function buildLayoutFlow(
  content: ResumeContent,
  presentation: ResumePresentation,
): FlowNode[] {
  const hidden = new Set(presentation.hiddenSections);
  const nodes: FlowNode[] = [];
  const seen = new Set<string>();

  const pushSection = (sectionKey: string, title: string, entries: readonly Entry[]) => {
    if (hidden.has(sectionKey) || entries.length === 0) return;
    seen.add(sectionKey);
    nodes.push({ kind: "header", sectionKey, fieldPath: `/${sectionKey}`, lines: 1, unbreakable: false });
    nodes.push(...entryNodes(entries, sectionKey));
    void title;
  };

  for (const key of presentation.sectionOrder) {
    const builtIn = content[key as keyof ResumeContent];
    if (Array.isArray(builtIn)) {
      pushSection(key, SECTION_LABELS[key] ?? key, builtIn as Entry[]);
      continue;
    }
    const custom = (content.customSections ?? []).find((section) => section.sectionId === key);
    if (custom) pushSection(key, custom.title, custom.items);
  }
  // Sections missing from sectionOrder still render (defensive default).
  for (const key of Object.keys(SECTION_LABELS)) {
    if (seen.has(key)) continue;
    const entries = content[key as keyof ResumeContent];
    if (Array.isArray(entries)) pushSection(key, SECTION_LABELS[key] as string, entries as Entry[]);
  }
  return nodes;
}

/** Aggregate counts for the export gate and reports (F05 收尾统计口径). */
export interface LayoutIssueSummary {
  total: number;
  blocking: number;
  warnings: number;
  byType: Record<string, number>;
  hasBlocking: boolean;
}

/** Deterministic counting rules: one issue counts once, by its severity and type. */
export function summarizeLayoutIssues(issues: readonly LayoutIssue[]): LayoutIssueSummary {
  const byType: Record<string, number> = {};
  let blocking = 0;
  for (const issue of issues) {
    byType[issue.type] = (byType[issue.type] ?? 0) + 1;
    if (issue.severity === "blocking") blocking += 1;
  }
  return {
    total: issues.length,
    blocking,
    warnings: issues.length - blocking,
    byType,
    hasBlocking: blocking > 0,
  };
}

/** sRGB relative luminance contrast ratio of two #rrggbb colours. */
export function contrastRatio(hexA: string, hexB: string): number {
  const channel = (hex: string, i: number) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const luminance = (hex: string) =>
    0.2126 * channel(hex, 1) + 0.7152 * channel(hex, 3) + 0.0722 * channel(hex, 5);
  const [lighter, darker] = [luminance(hexA), luminance(hexB)].sort((a, b) => b - a);
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

/**
 * Run the basic layout rules. Issue severities: unbreakable overflow and
 * entry-larger-than-a-page are blocking; everything else is a warning.
 */
export function analyzeLayout(
  content: ResumeContent,
  presentation: ResumePresentation,
  options: LayoutOptions = {},
): LayoutIssue[] {
  const createId = options.createId ?? (() => crypto.randomUUID());
  const linesPerPage =
    presentation.paper === "Letter"
      ? (options.linesPerPage?.Letter ?? DEFAULT_LINES_PER_PAGE.Letter)
      : (options.linesPerPage?.A4 ?? DEFAULT_LINES_PER_PAGE.A4);
  const issues: LayoutIssue[] = [];
  const push = (issue: Omit<LayoutIssue, "issueId">) => issues.push({ issueId: createId(), ...issue });

  // missing-contact (F05 内容检查: 联系方式缺失)
  if (!content.basics.email && !content.basics.phone) {
    push({
      type: "missing-contact",
      severity: "warning",
      fieldPath: "/basics",
      message: "缺少邮箱和电话，大多数投递渠道要求至少一种联系方式",
    });
  }

  // long-link
  (content.basics.links ?? []).forEach((link, index) => {
    if (link.url.length > (options.longLinkThreshold ?? DEFAULT_LONG_LINK_THRESHOLD)) {
      push({
        type: "long-link",
        severity: "warning",
        fieldPath: `/basics/links/${index}/url`,
        message: `链接「${link.label}」过长（${link.url.length} 字符），打印件上难以辨认`,
      });
    }
  });

  // low-contrast: user-picked accent colour vs paper white
  const accent = presentation.appearance["accentColor"];
  if (typeof accent === "string" && HEX_RE.test(accent)) {
    const ratio = contrastRatio(accent, "#ffffff");
    if (ratio < 3) {
      push({
        type: "low-contrast",
        severity: "warning",
        fieldPath: "/presentation/appearance/accentColor",
        message: `主题色与纸面对比度 ${ratio.toFixed(2)}，低于 3.0，打印与投影下层级难以辨认`,
      });
    }
  }

  // Pagination model: walk the flow, tracking the line cursor per page.
  const flow = buildLayoutFlow(content, presentation);
  let cursor = 0; // lines used on the current page
  for (const node of flow) {
    const startLine = cursor % linesPerPage;
    if (node.kind === "header" && startLine === linesPerPage - 1) {
      push({
        type: "orphan",
        severity: "warning",
        fieldPath: node.fieldPath,
        message: `模块「${SECTION_LABELS[node.sectionKey] ?? node.sectionKey}」的标题落在页末，建议调整模块间距或顺序`,
      });
    }
    if (node.kind === "entry") {
      if (node.unbreakable) {
        push({
          type: "overflow",
          severity: "blocking",
          fieldPath: node.fieldPath,
          message: "存在无法折行的超长内容（如无空格长链接），导出前请手动断行",
        });
      }
      if (node.lines > linesPerPage) {
        push({
          type: "overflow",
          severity: "blocking",
          fieldPath: node.fieldPath,
          message: `单条经历预计 ${node.lines} 行，超过一页（${linesPerPage} 行），请拆分为多条`,
        });
      } else if (startLine + node.lines > linesPerPage) {
        push({
          type: "split-item",
          severity: "warning",
          fieldPath: node.fieldPath,
          message: "该条目可能跨页断开，可考虑调整顺序让条目完整落在一页内",
        });
      }
    }
    cursor += node.lines;
  }

  return issues;
}
