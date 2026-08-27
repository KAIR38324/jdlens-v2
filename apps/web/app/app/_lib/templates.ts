/**
 * M1 template registry (F06 M1 子集).
 *
 * ids/scenarios must match the frozen TemplateDescriptor fixtures in
 * packages/contracts (template-ats, template-engineering); the type comes
 * from the generated contract types. Only these two renderers ship in M1 —
 * the remaining four scenarios are M2 scope and are listed as unavailable.
 */
import type { TemplateDescriptor } from "@jdlens/contract-client/generated";

export interface M1Template extends TemplateDescriptor {
  /** Short, factual fit note shown in pickers (no marketing claims). */
  fitNote: string;
}

export const M1_TEMPLATES: readonly M1Template[] = [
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
] as const;

export const DEFAULT_TEMPLATE_ID = "template-ats";

/** M2 scenarios, shown as not-yet-available so scope is honest. */
export const M2_TEMPLATE_SCENARIOS = [
  { scenario: "consulting", label: "咨询" },
  { scenario: "campus-academic", label: "校招/学术" },
  { scenario: "creative-product", label: "创意/产品" },
  { scenario: "international-bilingual", label: "国际双语" },
] as const;

export function getM1Template(id: string): M1Template | undefined {
  return M1_TEMPLATES.find((template) => template.id === id);
}
