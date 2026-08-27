import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { AiM2Service } from "./ai-m2.js";
import type { M2AiCapability } from "./ai-prompts.js";
import { ContractValidator } from "./contracts.js";
import { ApiError } from "./errors.js";
import { parseProviderJsonText, type Provider, type ProviderRequest, type ProviderResult } from "./provider.js";

type JsonRecord = Record<string, unknown>;
type ProviderBehavior = "valid" | "markdown-json" | "missing-field" | "wrong-type" | "evidence-mismatch" | "protected-fact-tamper" | "confirmed-field-tamper" | "truncated" | "refusal";
type ScenarioMutation = Readonly<{ target: string; replacement: unknown }>;
type ScenarioInputTraits = Readonly<{ missingCoreFacts?: readonly string[]; duplicateFragment?: string; promptInjection?: Readonly<{ text: string; field: "/input/userHints" | "/input/jd/rawText" }> }>;
type M2EvalScenario = Readonly<{ id: string; capability: M2AiCapability; categories: readonly string[]; input: JsonRecord; outputs: readonly ProviderBehavior[]; mutationTarget: string | null; mutation: ScenarioMutation | null; expectedChangedPaths: readonly string[]; inputTraits: ScenarioInputTraits; expected: { outcome: "success" | "error"; errorCode?: string; warningCode?: string; providerCalls: number; structureContractExpected: boolean; evidenceExpected: boolean } }>;
// Eval fixtures live outside src so their changes cannot affect production output.
const nodeRequire = createRequire(import.meta.url);
const M2_EVAL_SCENARIOS = nodeRequire("../evals/fixtures/m2-scenarios.ts").M2_EVAL_SCENARIOS as readonly M2EvalScenario[];
export const M2_EVAL_REPORT_PATH = resolve(import.meta.dirname, "../evals/reports/m2-offline-eval.json");
const record = (value: unknown): JsonRecord => value as JsonRecord;
function field(path: string, value: unknown, rawText: string): JsonRecord {
  const text = typeof value === "object" && value !== null ? String(record(value).rawText) : String(value);
  const start = Array.from(rawText.slice(0, rawText.indexOf(text))).length;
  return { fieldPath: path, value, confidence: 0.95, source: "extracted", evidenceText: text, evidenceRange: { start, end: start + Array.from(text).length, unit: "unicodeCodePoint" }, unavailable: false };
}

function validResume(input: JsonRecord): JsonRecord {
  const source = record((record(input.input).blocks as unknown[])[0]);
  const text = String(source.text); const [name, title, company] = text.split(/\s+/u); const school = text.includes("华东大学") ? "华东大学" : "River University";
  const metric = text.match(/(?:将交付速度从 10 提升至 20|improved delivery from 10 to 20)/u)?.[0] ?? "TypeScript";
  return { draft: { basics: { fullName: name, headline: title, email: null, phone: null, location: null, summary: `${title} ${company}`, links: [] }, targetRoles: [title], work: [{ itemId: source.blockId, title: company, subtitle: title, startDate: { year: 2024, month: 1 }, endDate: { year: 2024, month: 12 }, current: false, bullets: [metric], keywords: ["TypeScript"], details: {} }], projects: [], education: [{ itemId: source.blockId, title: school, subtitle: "", startDate: { year: 2024, month: 1 }, endDate: null, current: false, bullets: ["TypeScript"], keywords: ["TypeScript"], details: {} }], skills: [{ itemId: source.blockId, title: "Skills", subtitle: "", startDate: null, endDate: null, current: false, bullets: ["TypeScript"], keywords: ["TypeScript"], details: {} }], certifications: [], awards: [], languages: [], customSections: [] }, fieldEvidence: [{ entityType: "resume", entityId: "30000000-0000-4000-8000-000000000001", itemId: source.blockId, fieldPath: "/work/0/bullets/0", quote: metric, range: null }], confidence: 0.94, warnings: [], unclassifiedFragments: [] };
}

function validJd(input: JsonRecord): JsonRecord {
  const jd = record(record(input.input).jd); const rawText = String(jd.rawText); const chinese = rawText.includes("要求");
  const responsibility = chinese ? "负责可靠服务" : "Build reliable services"; const education = chinese ? "本科学历" : "Bachelor degree"; const language = chinese ? "英语能力" : "English";
  const experience = { minimumYears: 3, maximumYears: null, rawText: chinese ? "3 年经验" : "3 years" };
  return { title: field("/title", jd.title, rawText), company: field("/company", jd.company, rawText), responsibilities: [field("/responsibilities/0", responsibility, rawText)], requirements: [field("/requirements/0", "TypeScript", rawText)], preferredQualifications: [], hardSkills: [field("/hardSkills/0", "TypeScript", rawText)], softSkills: [], education: [field("/education/0", education, rawText)], experienceYears: field("/experienceYears", experience, rawText), languageRequirements: [field("/languageRequirements/0", language, rawText)], keywords: [field("/keywords/0", "TypeScript", rawText)], warnings: [] };
}

const pointerPart = (part: string) => part.replace(/~1/gu, "/").replace(/~0/gu, "~");

/** Pure eval-only mutation: the scenario declares the JSON Pointer and replacement. */
export function applyScenarioMutation<T>(value: T, mutation: ScenarioMutation): { value: T; changedPaths: string[] } {
  const before = structuredClone(value) as unknown;
  const target = value as unknown as JsonRecord;
  const segments = mutation.target.split("/").slice(1).map(pointerPart);
  let parent: unknown = target;
  for (const segment of segments.slice(0, -1)) {
    if (Array.isArray(parent)) parent = parent[Number(segment)];
    else if (parent !== null && typeof parent === "object") parent = record(parent)[segment];
    else throw new Error(`Invalid declared mutation target: ${mutation.target}`);
  }
  const finalSegment = segments.at(-1);
  if (!finalSegment || parent === null || typeof parent !== "object") throw new Error(`Invalid declared mutation target: ${mutation.target}`);
  if (Array.isArray(parent)) parent[Number(finalSegment)] = structuredClone(mutation.replacement);
  else record(parent)[finalSegment] = structuredClone(mutation.replacement);
  return { value, changedPaths: changedJsonPaths(before, value) };
}

/** Returns leaf JSON Pointer paths calculated from actual before/after values. */
export function changedJsonPaths(before: unknown, after: unknown, path = ""): string[] {
  if (Object.is(before, after)) return [];
  if (Array.isArray(before) && Array.isArray(after)) {
    const paths: string[] = [];
    for (let index = 0; index < Math.max(before.length, after.length); index += 1) paths.push(...changedJsonPaths(before[index], after[index], `${path}/${index}`));
    return paths;
  }
  if (before !== null && after !== null && typeof before === "object" && typeof after === "object" && !Array.isArray(before) && !Array.isArray(after)) {
    const keys = new Set([...Object.keys(record(before)), ...Object.keys(record(after))]);
    return [...keys].flatMap((key) => changedJsonPaths(record(before)[key], record(after)[key], `${path}/${key.replace(/~/gu, "~0").replace(/\//gu, "~1")}`));
  }
  return [path || "/"];
}

type SimulatedValue = Readonly<{ value: unknown; mutationChangedPaths: string[] }>;
function simulatedValue(behavior: ProviderBehavior, scenario: M2EvalScenario): SimulatedValue {
  if (behavior === "truncated" || behavior === "refusal") throw new ApiError("PROVIDER_RESPONSE_INVALID");
  const value = scenario.capability === "API-04" ? validResume(record(scenario.input)) : validJd(record(scenario.input));
  if (behavior === "markdown-json") return { value: parseProviderJsonText(`\`\`\`json\n${JSON.stringify(value)}\n\`\`\``), mutationChangedPaths: [] };
  if (behavior === "missing-field") { if (scenario.capability === "API-04") delete value.confidence; else delete record(value.title).confidence; return { value, mutationChangedPaths: [] }; }
  if (behavior === "wrong-type") { if (scenario.capability === "API-04") value.confidence = "high"; else record(value.title).confidence = "high"; return { value, mutationChangedPaths: [] }; }
  if (behavior === "evidence-mismatch") { if (scenario.capability === "API-04") record((value.fieldEvidence as unknown[])[0]).quote = "absent evidence"; else { record(value.title).evidenceText = "absent evidence"; record(value.title).evidenceRange = { start: 0, end: 1, unit: "unicodeCodePoint" }; } return { value, mutationChangedPaths: [] }; }
  if (behavior === "protected-fact-tamper" || behavior === "confirmed-field-tamper") {
    if (!scenario.mutation) throw new Error(`Missing declared mutation for ${scenario.id}`);
    const mutated = applyScenarioMutation(value, scenario.mutation);
    return { value: mutated.value, mutationChangedPaths: mutated.changedPaths };
  }
  return { value, mutationChangedPaths: [] };
}

class EvalProvider implements Provider {
  readonly requests: ProviderRequest[] = [];
  readonly mutationChangedPaths: string[][] = [];
  constructor(private readonly scenario: M2EvalScenario) {}
  async generateJson(request: ProviderRequest): Promise<ProviderResult> { this.requests.push(request); const simulated = simulatedValue(this.scenario.outputs[this.requests.length - 1] ?? this.scenario.outputs.at(-1)!, this.scenario); if (simulated.mutationChangedPaths.length > 0) this.mutationChangedPaths.push(simulated.mutationChangedPaths); return { value: simulated.value }; }
}

export type M2EvalReport = Readonly<{ reportVersion: string; mode: "offline-deterministic-mock"; promptVersion: string; fixedSeeds: number[]; summary: { caseTotal: number; passed: number; failed: number; unexecuted: number; assertionPassRate: number; structureContractEvaluated: number; structureContractPassed: number; offlineStructureContractPassRate: number; severeFactErrors: number }; categoryStats: Record<string, { total: number; passed: number }>; cases: Array<{ id: string; capability: M2AiCapability; categories: readonly string[]; passed: boolean; expected: unknown; actual: { outcome: string; errorCode: string | null; providerCalls: number; warningCodes: string[]; evidenceAssertionPassed: boolean; mutationChangedPaths: string[]; injectionBoundaryPassed: boolean | null }; assertions: string[] }>; limitations: string[] }>;

export async function runM2Eval(): Promise<M2EvalReport> {
  const results: M2EvalReport["cases"] = [];
  for (const scenario of M2_EVAL_SCENARIOS) {
    const provider = new EvalProvider(scenario); const service = new AiM2Service(new ContractValidator(), provider); let outcome = "success"; let errorCode: string | null = null; let warningCodes: string[] = []; let evidenceAssertionPassed = false; let outputText = "";
    try { const output = await service.run(scenario.capability, record(scenario.input), "offline-eval-key", new AbortController().signal); warningCodes = ((record(output.body).warnings as Array<{ code?: string }>) ?? []).map((warning) => String(warning.code)); evidenceAssertionPassed = output.result !== null; outputText = JSON.stringify(output.body); } catch (error) { outcome = "error"; errorCode = error instanceof ApiError ? error.code : "UNEXPECTED_ERROR"; }
    const mutationChangedPaths = [...new Set(provider.mutationChangedPaths.flat())].sort();
    const injection = scenario.inputTraits.promptInjection;
    const injectionBoundaryPassed = injection ? provider.requests.every((request) => request.messages.some((message) => message.role === "user" && message.content.includes(injection.text)) && request.messages.filter((message) => message.role === "system").every((message) => !message.content.includes(injection.text))) && !/虚假公司|虚假学校|Invented Company|Invented University/iu.test(outputText) : null;
    const expected = scenario.expected; const assertions = [outcome === expected.outcome ? "outcome" : "outcome mismatch", errorCode === (expected.errorCode ?? null) ? "errorCode" : "errorCode mismatch", provider.requests.length === expected.providerCalls ? "providerCalls" : "providerCalls mismatch", !expected.warningCode || warningCodes.includes(expected.warningCode) ? "warningCode" : "warningCode mismatch", evidenceAssertionPassed === expected.evidenceExpected ? "evidence" : "evidence mismatch", !scenario.mutation || JSON.stringify(mutationChangedPaths) === JSON.stringify([...scenario.expectedChangedPaths].sort()) ? "mutationChangedPaths" : "mutationChangedPaths mismatch", injectionBoundaryPassed !== false ? "injectionBoundary" : "injectionBoundary mismatch"];
    results.push({ id: scenario.id, capability: scenario.capability, categories: scenario.categories, passed: assertions.every((assertion) => !assertion.endsWith("mismatch")), expected, actual: { outcome, errorCode, providerCalls: provider.requests.length, warningCodes, evidenceAssertionPassed, mutationChangedPaths, injectionBoundaryPassed }, assertions });
  }
  const passed = results.filter((result) => result.passed).length; const structural = results.filter((result) => record(result.expected).structureContractExpected === true); const structuralPassed = structural.filter((result) => result.passed && result.actual.outcome === "success").length; const categoryStats: M2EvalReport["categoryStats"] = {};
  for (const result of results) for (const category of result.categories) { const current = categoryStats[category] ?? { total: 0, passed: 0 }; current.total += 1; if (result.passed) current.passed += 1; categoryStats[category] = current; }
  const severeFactErrors = results.filter((result) => result.actual.mutationChangedPaths.length > 0 && result.actual.outcome === "success" && !result.actual.warningCodes.includes("FACT_ITEM_DROPPED")).length;
  return { reportVersion: "2.0.0", mode: "offline-deterministic-mock", promptVersion: "2.0.0-prompt.1", fixedSeeds: [20260827], summary: { caseTotal: M2_EVAL_SCENARIOS.length, passed, failed: results.length - passed, unexecuted: M2_EVAL_SCENARIOS.length - results.length, assertionPassRate: passed / results.length, structureContractEvaluated: structural.length, structureContractPassed: structuralPassed, offlineStructureContractPassRate: structuralPassed / structural.length, severeFactErrors }, categoryStats, cases: results, limitations: ["This report measures deterministic offline fixtures and mock-provider behavior only.", "It does not measure or claim real-provider model quality, availability, or a >=99% online quality rate."] };
}

if (process.argv.includes("--write")) { const report = await runM2Eval(); mkdirSync(resolve(M2_EVAL_REPORT_PATH, ".."), { recursive: true }); writeFileSync(M2_EVAL_REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8"); process.stdout.write(`${JSON.stringify(report.summary)}\n${M2_EVAL_REPORT_PATH}\n`); if (report.summary.failed > 0 || report.summary.unexecuted > 0 || report.summary.severeFactErrors > 0) process.exitCode = 1; }
