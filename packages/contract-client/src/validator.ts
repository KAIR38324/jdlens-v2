/**
 * Runtime Ajv (JSON Schema 2020-12) validation against the frozen contract.
 *
 * All 107 schemas are loaded from the generated bundle
 * (src/generated/schemas-bundle.json, produced by scripts/generate.mjs from
 * packages/contracts/schemas/v2). Ajv resolves the internal $refs through
 * each schema's absolute $id, so the fictional base URL never hits the
 * network. This runtime layer is mandatory because the generated TypeScript
 * types drop the conditional if/then constraints of the stream events.
 */
import Ajv2020, { type ErrorObject, type ValidateFunction } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import schemasBundle from "./generated/schemas-bundle.json" with { type: "json" };
import { ContractValidationError, type SchemaValidationIssue } from "./errors.js";

const SCHEMAS = schemasBundle as unknown as Record<string, Record<string, unknown>>;

/** Annotation keywords used by the frozen contract; registered so Ajv strict mode accepts them. */
const ANNOTATION_KEYWORDS = [
  "x-jdlens-contract-version",
  "x-jdlens-source-hashes",
  "x-jdlens-map",
] as const;

let ajvInstance: Ajv2020 | undefined;

function getAjv(): Ajv2020 {
  if (ajvInstance) return ajvInstance;
  const ajv = new Ajv2020({ strict: true, allErrors: true });
  addFormats(ajv);
  for (const keyword of ANNOTATION_KEYWORDS) {
    ajv.addKeyword({ keyword, schemaType: ["boolean", "object", "string", "number", "array", "null"] });
  }
  for (const schema of Object.values(SCHEMAS)) {
    ajv.addSchema(schema);
  }
  ajvInstance = ajv;
  return ajv;
}

/** Titles of all 107 loaded schemas (bundle keys). */
export const SCHEMA_TITLES: readonly string[] = Object.keys(SCHEMAS);

function toIssues(errors: ErrorObject[] | null | undefined): SchemaValidationIssue[] {
  return (errors ?? []).map((e) => ({
    path: e.instancePath,
    keyword: e.keyword,
    message: e.message ?? "validation failed",
    params: (e.params ?? {}) as Record<string, unknown>,
  }));
}

/** Returns the compiled Ajv validator for a schema title, or undefined when unknown. */
export function getValidator(title: string): ValidateFunction | undefined {
  const schema = SCHEMAS[title];
  if (!schema) return undefined;
  const id = schema["$id"];
  if (typeof id !== "string") return undefined;
  return getAjv().getSchema(id);
}

/**
 * Returns a DEEP COPY of the raw frozen schema object for a schema title, or
 * undefined when unknown. Callers may mutate the result freely (the wizard's
 * relaxed local-validation copy does exactly that); the shared frozen
 * registry entry can never be altered through this accessor.
 */
export function getFrozenSchema(title: string): Record<string, unknown> | undefined {
  const schema = SCHEMAS[title];
  return schema ? structuredClone(schema) : undefined;
}

export interface SchemaValidationResult {
  valid: boolean;
  errors: SchemaValidationIssue[];
}

/** Validates data against a contract schema by title (e.g. "Resume", "API02StreamEvent"). */
export function validateSchema(title: string, data: unknown): SchemaValidationResult {
  const validate = getValidator(title);
  if (!validate) {
    throw new ContractValidationError(title, [
      { path: "", keyword: "schema", message: `unknown schema title "${title}"`, params: {} },
    ]);
  }
  const valid = validate(data);
  return { valid: valid === true, errors: valid === true ? [] : toIssues(validate.errors) };
}

/** Like {@link validateSchema} but throws {@link ContractValidationError} when invalid. */
export function assertValid(title: string, data: unknown): asserts data {
  const result = validateSchema(title, data);
  if (!result.valid) {
    throw new ContractValidationError(title, result.errors);
  }
}
