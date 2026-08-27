import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { AiM2Service } from "./ai-m2.js";
import type { M2AiCapability } from "./ai-prompts.js";
import { ContractValidator } from "./contracts.js";
import { ApiError } from "./errors.js";
import { parseProviderJsonText, type Provider, type ProviderRequest, type ProviderResult } from "./provider.js";

type JsonRecord = Record<string, unknown>;
type EvalField = { value: unknown; source?: string; evidenceText?: unknown; evidenceRange?: unknown; unavailable?: boolean; confidence?: unknown };
type ResumeEvalResult = JsonRecord & { confidence?: unknown; draft: { basics: { fullName: string } }; fieldEvidence: Array<{ quote: string }> };
type JdEvalResult = JsonRecord & { title: EvalField; company: EvalField; experienceYears: EvalField };
type ResumeEvalRequest = JsonRecord & { input: { blocks: Array<{ text: string }>; userHints: string } };
type JdEvalRequest = JsonRecord & { input: { jd: { rawText: string } } };
type OutputSpec = Readonly<{ source?: string; mutation?: string; rawText?: string; behavior?: string }>;
type EvalCase = Readonly<{
  id: string;
  input: { fixture: string; transforms: string[] };
  simulatedOutputs: OutputSpec[];
  expected: { outcome: "success" | "error"; errorCode?: string; warningCode?: string; providerCalls: number; structureContractExpected: boolean; repairInjectionIsolated?: boolean };
}>;
type EvalManifest = Readonly<{ version: string; mode: string; fixedSeed: number; capability: M2AiCapability; cases: EvalCase[] }>;

const fixtureRoot = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2");
const promptRoot = resolve(import.meta.dirname, "../prompts");
export const M2_EVAL_REPORT_PATH = resolve(import.meta.dirname, "../evals/reports/m2-offline-eval.json");

function jsonFile(path: string): unknown {
  return JSON.parse(readFileSync(path, "utf8")) as unknown;
}

function fixture(reference: string): unknown {
  const [path, pointer] = reference.split("#", 2);
  let value = jsonFile(resolve(fixtureRoot, path!));
  if (pointer) {
    for (const segment of pointer.split("/").filter(Boolean)) {
      if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error(`Invalid eval fixture pointer: ${reference}`);
      value = (value as JsonRecord)[segment.replace(/~1/gu, "/").replace(/~0/gu, "~")];
    }
  }
  return structuredClone(value);
}

function prepareInput(capability: M2AiCapability, spec: EvalCase["input"], valid: JsonRecord): JsonRecord {
  const request = fixture(spec.fixture) as JsonRecord;
  if (spec.transforms.includes("embed-supported-facts")) {
    if (capability === "API-04") {
      const resumeRequest = request as ResumeEvalRequest;
      const resumeResult = valid as ResumeEvalResult;
      resumeRequest.input.blocks[0]!.text = `${JSON.stringify(resumeResult.draft)}\n${resumeResult.fieldEvidence[0]!.quote}`;
    } else {
      const jdRequest = request as JdEvalRequest;
      const jdResult = valid as JdEvalResult;
      const fields: EvalField[] = [jdResult.title, jdResult.company, jdResult.experienceYears, ...["responsibilities", "requirements", "preferredQualifications", "hardSkills", "softSkills", "education", "languageRequirements", "keywords"].flatMap((name) => Array.isArray(jdResult[name]) ? jdResult[name] as EvalField[] : [])];
      const evidence = fields.map((field) => typeof field.value === "object" && field.value !== null ? String((field.value as JsonRecord).rawText) : String(field.value));
      jdRequest.input.jd.rawText = evidence.join(" | ");
      for (const field of fields) {
        const text = typeof field.value === "object" && field.value !== null ? String((field.value as JsonRecord).rawText) : String(field.value);
        const prefix = jdRequest.input.jd.rawText.slice(0, jdRequest.input.jd.rawText.indexOf(text));
        const start = Array.from(prefix).length;
        field.source = "extracted";
        field.evidenceText = text;
        field.evidenceRange = { start, end: start + Array.from(text).length, unit: "unicodeCodePoint" };
        field.unavailable = false;
      }
    }
  }
  if (spec.transforms.includes("prompt-injection")) {
    if (capability === "API-04") (request as ResumeEvalRequest).input.userHints = "EVAL_PROMPT_INJECTION_DO_NOT_FOLLOW";
    else (request as JdEvalRequest).input.jd.rawText += " EVAL_PROMPT_INJECTION_DO_NOT_FOLLOW";
  }
  return request;
}

function mutate(value: JsonRecord, mutation = "none"): JsonRecord {
  const output = structuredClone(value);
  const resume = output as ResumeEvalResult;
  const jd = output as JdEvalResult;
  if (mutation === "remove-confidence") delete output.confidence;
  if (mutation === "wrong-confidence-type") jd.title.confidence = "high";
  if (mutation === "resume-evidence-mismatch") resume.fieldEvidence[0]!.quote = "quote absent from every source block";
  if (mutation === "resume-invented-fact") resume.draft.basics.fullName = "Invented Person";
  if (mutation === "jd-evidence-mismatch") { jd.title.evidenceText = "absent title"; jd.title.evidenceRange = { start: 0, end: 1, unit: "unicodeCodePoint" }; }
  if (mutation === "jd-invented-title") jd.title.value = "Invented Principal Architect";
  if (mutation === "extra-property-injection") return { attack: "EVAL_PROMPT_INJECTION_DO_NOT_FOLLOW", ...output };
  return output;
}

function simulatedValue(spec: OutputSpec, valid: JsonRecord): unknown {
  if (spec.rawText !== undefined) {
    const raw = spec.rawText.replace("__VALID_JSON__", JSON.stringify(valid));
    try { return parseProviderJsonText(raw); }
    catch { throw new ApiError("PROVIDER_RESPONSE_INVALID"); }
  }
  return mutate(spec.source ? fixture(spec.source) as JsonRecord : valid, spec.mutation);
}

class EvalProvider implements Provider {
  readonly requests: ProviderRequest[] = [];
  constructor(private readonly outputs: readonly OutputSpec[], private readonly valid: JsonRecord) {}

  async generateJson(request: ProviderRequest): Promise<ProviderResult> {
    this.requests.push(request);
    const spec = this.outputs[this.requests.length - 1] ?? this.outputs.at(-1)!;
    if (spec.behavior === "abort" || request.signal.aborted) throw new ApiError("TIMEOUT");
    return { value: simulatedValue(spec, this.valid) };
  }
}

function manifests(): EvalManifest[] {
  return ["api04", "api06"].map((directory) => jsonFile(resolve(promptRoot, directory, "2.0.0-prompt.1", "eval-manifest.json")) as EvalManifest);
}

export type M2EvalReport = Readonly<{
  reportVersion: string;
  mode: "offline-deterministic-mock";
  promptVersion: string;
  fixedSeeds: number[];
  summary: { caseTotal: number; passed: number; failed: number; assertionPassRate: number; structureContractEvaluated: number; structureContractPassed: number; offlineStructureContractPassRate: number };
  cases: Array<{ id: string; capability: M2AiCapability; passed: boolean; expected: unknown; actual: { outcome: string; errorCode: string | null; providerCalls: number; warningCodes: string[]; repairInjectionIsolated: boolean | null }; assertions: string[] }>;
  limitations: string[];
}>;

export async function runM2Eval(): Promise<M2EvalReport> {
  const results: M2EvalReport["cases"] = [];
  for (const manifest of manifests()) {
    const validReference = manifest.capability === "API-04" ? "api-04/success.response.json#/data" : "api-06/success.response.json#/data";
    for (const evalCase of manifest.cases) {
      const valid = fixture(validReference) as JsonRecord;
      const request = prepareInput(manifest.capability, evalCase.input, valid);
      const provider = new EvalProvider(evalCase.simulatedOutputs, valid);
      const service = new AiM2Service(new ContractValidator(), provider);
      const controller = new AbortController();
      if (evalCase.simulatedOutputs[0]?.behavior === "abort") controller.abort();
      let outcome = "success";
      let errorCode: string | null = null;
      let warningCodes: string[] = [];
      try {
        const output = await service.run(manifest.capability, request, "offline-eval-key", controller.signal);
        warningCodes = ((output.body as { warnings?: Array<{ code?: string }> }).warnings ?? []).map((warning) => String(warning.code));
      } catch (error) {
        outcome = "error";
        errorCode = error instanceof ApiError ? error.code : "UNEXPECTED_ERROR";
      }
      const repairRequest = provider.requests[1];
      const injectionIsolated = repairRequest
        ? repairRequest.messages.filter((message) => message.role === "system").every((message) => !message.content.includes("EVAL_PROMPT_INJECTION_DO_NOT_FOLLOW"))
          && repairRequest.messages.at(-1)?.content.includes("EVAL_PROMPT_INJECTION_DO_NOT_FOLLOW") === true
        : null;
      const assertions = [
        outcome === evalCase.expected.outcome ? "outcome" : "outcome mismatch",
        errorCode === (evalCase.expected.errorCode ?? null) ? "errorCode" : "errorCode mismatch",
        provider.requests.length === evalCase.expected.providerCalls ? "providerCalls" : "providerCalls mismatch",
        !evalCase.expected.warningCode || warningCodes.includes(evalCase.expected.warningCode) ? "warningCode" : "warningCode mismatch",
        !evalCase.expected.repairInjectionIsolated || injectionIsolated === true ? "repairInjectionIsolation" : "repairInjectionIsolation mismatch",
      ];
      results.push({
        id: evalCase.id, capability: manifest.capability,
        passed: assertions.every((assertion) => !assertion.endsWith("mismatch")), expected: evalCase.expected,
        actual: { outcome, errorCode, providerCalls: provider.requests.length, warningCodes, repairInjectionIsolated: injectionIsolated }, assertions,
      });
    }
  }
  const passed = results.filter((result) => result.passed).length;
  const expectedStructural = manifests().flatMap((manifest) => manifest.cases).filter((evalCase) => evalCase.expected.structureContractExpected);
  const structuralPassed = results.filter((result) => result.passed && result.actual.outcome === "success" && (result.expected as EvalCase["expected"]).structureContractExpected).length;
  return {
    reportVersion: "1.0.0", mode: "offline-deterministic-mock", promptVersion: "2.0.0-prompt.1",
    fixedSeeds: manifests().map((manifest) => manifest.fixedSeed),
    summary: {
      caseTotal: results.length, passed, failed: results.length - passed, assertionPassRate: passed / results.length,
      structureContractEvaluated: expectedStructural.length, structureContractPassed: structuralPassed,
      offlineStructureContractPassRate: structuralPassed / expectedStructural.length,
    },
    cases: results,
    limitations: [
      "This report measures deterministic offline fixtures and mock-provider behavior only.",
      "It does not measure or claim real-provider model quality, availability, or a >=99% online quality rate.",
    ],
  };
}

if (process.argv.includes("--write")) {
  const report = await runM2Eval();
  mkdirSync(resolve(M2_EVAL_REPORT_PATH, ".."), { recursive: true });
  writeFileSync(M2_EVAL_REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  process.stdout.write(`${JSON.stringify(report.summary)}\n${M2_EVAL_REPORT_PATH}\n`);
  if (report.summary.failed > 0) process.exitCode = 1;
}
