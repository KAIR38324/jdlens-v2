import type { ErrorObject, ValidateFunction } from "ajv/dist/2020.js";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const schemaDirectory = resolve(import.meta.dirname, "../../../packages/contracts/schemas/v2");
const nodeRequire = createRequire(import.meta.url);
const Ajv2020 = nodeRequire("ajv/dist/2020").default as new (options: object) => {
  addSchema(schema: object): void;
  addKeyword(definition: object): void;
  getSchema(id: string): ValidateFunction | undefined;
};
const addFormats = nodeRequire("ajv-formats").default as (ajv: object) => void;

export const CONTRACT_VERSION = "2.0.0" as const;

export type ContractName =
  | "ConnectionTestRequest"
  | "API01SuccessResponse"
  | "ResumeFieldAssistRequest"
  | "API02SuccessResponse"
  | "API02StreamEvent"
  | "FileParseOptions"
  | "API03SuccessResponse"
  | "ResumeStructureRequest"
  | "ResumeStructureResult"
  | "API04SuccessResponse"
  | "API04StreamEvent"
  | "JdFetchRequest"
  | "API05SuccessResponse"
  | "JdAnalyzeRequest"
  | "JdAnalysisResult"
  | "API06SuccessResponse"
  | "API06StreamEvent"
  | "MatchReportRequest"
  | "MatchReport"
  | "API07SuccessResponse"
  | "API07StreamEvent"
  | "ResumeRewriteRequest"
  | "ResumeRewriteResult"
  | "API08SuccessResponse"
  | "API08StreamEvent"
  | "QuestionGenerateRequest"
  | "QuestionGenerateResult"
  | "API09SuccessResponse"
  | "API09StreamEvent"
  | "SelfIntroGenerateRequest"
  | "SelfIntroGenerateResult"
  | "API10SuccessResponse"
  | "API10StreamEvent"
  | "InterviewNextTurnRequest"
  | "InterviewNextTurnResult"
  | "API11SuccessResponse"
  | "API11StreamEvent"
  | "InterviewReportRequest"
  | "InterviewReportResult"
  | "API12SuccessResponse"
  | "API12StreamEvent"
  | "ErrorEnvelope"
  | "HealthStatus";

export class ContractValidationError extends Error {
  constructor(
    public readonly schemaName: ContractName,
    public readonly errors: ErrorObject[] | null | undefined,
  ) {
    super(`Contract validation failed for ${schemaName}`);
  }
}

export class ContractValidator {
  private readonly validators: Map<ContractName, ValidateFunction>;

  constructor() {
    const ajv = new Ajv2020({ allErrors: true, strict: true, validateFormats: true });
    addFormats(ajv);
    ajv.addKeyword({ keyword: "x-jdlens-contract-version", schemaType: "string", valid: true });
    ajv.addKeyword({ keyword: "x-jdlens-source-hashes", schemaType: "object", valid: true });
    ajv.addKeyword({ keyword: "x-jdlens-map", schemaType: "boolean", valid: true });

    for (const fileName of readdirSync(schemaDirectory).filter((name) => name.endsWith(".json"))) {
      const schema = JSON.parse(readFileSync(resolve(schemaDirectory, fileName), "utf8")) as object;
      ajv.addSchema(schema);
    }

    this.validators = new Map(
      ([
        "ConnectionTestRequest", "API01SuccessResponse",
        "ResumeFieldAssistRequest", "API02SuccessResponse", "API02StreamEvent",
        "FileParseOptions", "API03SuccessResponse",
        "ResumeStructureRequest", "ResumeStructureResult", "API04SuccessResponse", "API04StreamEvent",
        "JdFetchRequest", "API05SuccessResponse",
        "JdAnalyzeRequest", "JdAnalysisResult", "API06SuccessResponse", "API06StreamEvent",
        "MatchReportRequest", "MatchReport", "API07SuccessResponse", "API07StreamEvent",
        "ResumeRewriteRequest", "ResumeRewriteResult", "API08SuccessResponse", "API08StreamEvent",
        "QuestionGenerateRequest", "QuestionGenerateResult", "API09SuccessResponse", "API09StreamEvent",
        "SelfIntroGenerateRequest", "SelfIntroGenerateResult", "API10SuccessResponse", "API10StreamEvent",
        "InterviewNextTurnRequest", "InterviewNextTurnResult", "API11SuccessResponse", "API11StreamEvent",
        "InterviewReportRequest", "InterviewReportResult", "API12SuccessResponse", "API12StreamEvent",
        "ErrorEnvelope", "HealthStatus",
      ] as const).map(
        (name) => {
          const validator = ajv.getSchema(`https://schemas.jdlens.local/v2/${name}.schema.json`);
          if (!validator) throw new Error(`Frozen contract schema is unavailable: ${name}`);
          return [name, validator];
        },
      ),
    );
  }

  assert(name: ContractName, value: unknown): void {
    const validator = this.validators.get(name);
    if (!validator) throw new Error(`No validator registered for ${name}`);
    if (!validator(value)) throw new ContractValidationError(name, validator.errors);
  }
}
