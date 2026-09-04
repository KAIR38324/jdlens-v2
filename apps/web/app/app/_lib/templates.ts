/**
 * M2 template registry (F06 六类场景完整注册表).
 *
 * The four M2 entries (consulting / campus-academic / creative-product /
 * international-bilingual) must match the frozen TemplateDescriptor fixtures
 * in packages/contracts/fixtures/v2/common/ field-by-field (id, version,
 * name, supportedLanguages, scenarios, supportedPaper, rendererVersion,
 * designRationale, columns, density, atsRisk); the type comes from the
 * generated contract types. The two M1 entries are kept untouched.
 */
import type { TemplateDescriptor } from "@jdlens/contract-client/generated";

export interface ResumeTemplate extends TemplateDescriptor {
  /** Short, factual fit note shown in pickers (no marketing claims). */
  fitNote: string;
}

export const TEMPLATES: readonly ResumeTemplate[] = [
  {
    id: "template-ats",
    version: "2.0.0",
    name: "克制单栏",
    supportedLanguages: ["zh-CN", "en-US"],
    scenarios: ["ats"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale: "ATS-friendly single-column hierarchy.",
    columns: 1,
    density: "medium",
    atsRisk: "low",
    fitNote: "单栏、层级朴素，利于 ATS 解析与文本提取顺序。",
  },
  {
    id: "template-engineering",
    version: "2.0.0",
    name: "研发双栏",
    supportedLanguages: ["zh-CN", "en-US"],
    scenarios: ["engineering"],
    supportedPaper: ["A4"],
    rendererVersion: "2.0.0",
    designRationale: "Technical projects and skills receive priority.",
    columns: 2,
    density: "high",
    atsRisk: "low",
    fitNote: "双栏高密度，技能与项目前置，适合技术研发岗位。",
  },
  {
    id: "template-consulting",
    version: "2.0.0",
    name: "Synthetic consulting template",
    supportedLanguages: ["zh-CN", "en-US"],
    scenarios: ["consulting"],
    supportedPaper: ["A4"],
    rendererVersion: "2.0.0",
    designRationale: "Structured impact statements and concise density.",
    columns: 2,
    density: "medium",
    atsRisk: "low",
    fitNote: "居中题头加双栏正文，突出结构化成果陈述，适合商务咨询岗位。",
  },
  {
    id: "template-campus-academic",
    version: "2.0.0",
    name: "Synthetic campus-academic template",
    supportedLanguages: ["zh-CN"],
    scenarios: ["campus-academic"],
    supportedPaper: ["A4"],
    rendererVersion: "2.0.0",
    designRationale: "Education and campus experience are prominent.",
    columns: 2,
    density: "medium",
    atsRisk: "low",
    fitNote: "教育经历前置强化，技能证书紧凑排列，适合校招与学术申请。",
  },
  {
    id: "template-creative-product",
    version: "2.0.0",
    name: "Synthetic creative-product template",
    supportedLanguages: ["zh-CN", "en-US"],
    scenarios: ["creative-product"],
    supportedPaper: ["A4", "Letter"],
    rendererVersion: "2.0.0",
    designRationale: "Portfolio narrative balances readability and expression.",
    columns: 2,
    density: "medium",
    atsRisk: "medium",
    fitNote: "深色题头加作品叙事栏，项目先于工作呈现；ATS 风险中等。",
  },
  {
    id: "template-international-bilingual",
    version: "2.0.0",
    name: "Synthetic international-bilingual template",
    supportedLanguages: ["zh-CN", "en-US"],
    scenarios: ["international-bilingual"],
    supportedPaper: ["Letter"],
    rendererVersion: "2.0.0",
    designRationale: "Bilingual content keeps international conventions.",
    columns: 2,
    density: "medium",
    atsRisk: "low",
    fitNote: "日期栏与内容栏分列，遵循国际简历惯例；仅支持 Letter 纸张。",
  },
] as const;

export const DEFAULT_TEMPLATE_ID = "template-ats";

export function getTemplate(id: string): ResumeTemplate | undefined {
  return TEMPLATES.find((template) => template.id === id);
}

/** Scenario labels for pickers (all six scenarios are available in M2). */
export const SCENARIO_LABELS: Record<string, string> = {
  ats: "ATS 极简",
  engineering: "技术研发",
  consulting: "商务咨询",
  "campus-academic": "校招/学术",
  "creative-product": "产品创意",
  "international-bilingual": "国际双语",
};

const LANGUAGE_LABELS: Record<string, string> = {
  "zh-CN": "中文",
  "en-US": "English",
  mixed: "中英混合",
  unknown: "未知",
};

const DENSITY_LABELS: Record<string, string> = {
  low: "低密度",
  medium: "中密度",
  high: "高密度",
  unknown: "未知密度",
};

const ATS_RISK_LABELS: Record<string, string> = {
  low: "ATS 低风险",
  medium: "ATS 风险中等",
  high: "ATS 风险高",
  unknown: "ATS 风险未知",
};

/**
 * One-line factual meta for template pickers (F06-AC03): scenario, languages,
 * density, paper support and ATS risk. No marketing claims.
 */
export function templateMetaLine(template: ResumeTemplate): string {
  const scenarios = template.scenarios.map((s) => SCENARIO_LABELS[s] ?? s).join("/");
  const languages = template.supportedLanguages.map((l) => LANGUAGE_LABELS[l] ?? l).join("/");
  const density = DENSITY_LABELS[template.density] ?? template.density;
  const atsRisk = ATS_RISK_LABELS[template.atsRisk] ?? template.atsRisk;
  return `${scenarios} · ${languages} · ${density} · ${template.supportedPaper.join("/")} · ${atsRisk}`;
}

/** Honest ATS-risk caution for non-low-risk templates, shown in pickers. */
export function atsRiskNotice(template: ResumeTemplate): string | null {
  if (template.atsRisk === "medium") {
    return "该模板版式较自由，文本提取顺序可能与视觉顺序不同；投递走 ATS 系统的岗位前建议人工检查。";
  }
  if (template.atsRisk === "high") {
    return "该模板不利于 ATS 解析；投递走 ATS 系统的岗位请改用低风险模板。";
  }
  return null;
}
