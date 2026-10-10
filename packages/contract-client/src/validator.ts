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
import currentSchemasBundle from "./generated/current/schemas-bundle.json" with { type: "json" };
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
  if (!Object.hasOwn(SCHEMAS, title)) return undefined;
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
  if (!Object.hasOwn(SCHEMAS, title)) return undefined;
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

// Same $id in another release must never enter the legacy Ajv instance.
const CURRENT_SCHEMAS = currentSchemasBundle as unknown as Record<string, Record<string, unknown>>;
export const CURRENT_CONTRACT_VERSION = "2.1.0" as const;
export const CURRENT_SCHEMA_TITLES: readonly string[] = Object.keys(CURRENT_SCHEMAS);
let currentAjvInstance: Ajv2020 | undefined;

export function getCurrentValidator(title: string): ValidateFunction | undefined {
  if (!Object.hasOwn(CURRENT_SCHEMAS, title)) return undefined;
  if (!currentAjvInstance) {
    const ajv = new Ajv2020({ strict: true, allErrors: true });
    addFormats(ajv);
    for (const keyword of ANNOTATION_KEYWORDS) ajv.addKeyword({ keyword, schemaType: ["boolean", "object", "string", "number", "array", "null"] });
    for (const schema of Object.values(CURRENT_SCHEMAS)) ajv.addSchema(schema);
    currentAjvInstance = ajv;
  }
  const id = CURRENT_SCHEMAS[title]?.["$id"];
  return typeof id === "string" ? currentAjvInstance.getSchema(id) : undefined;
}

export function getCurrentFrozenSchema(title: string): Record<string, unknown> | undefined {
  return Object.hasOwn(CURRENT_SCHEMAS, title) ? structuredClone(CURRENT_SCHEMAS[title]) : undefined;
}

export function validateCurrentSchema(title: string, data: unknown): SchemaValidationResult {
  const validate = getCurrentValidator(title);
  if (!validate) throw new ContractValidationError(title, [{ path: "", keyword: "schema", message: `unknown current schema title "${title}"`, params: {} }]);
  const valid = validate(data);
  return { valid: valid === true, errors: valid === true ? [] : toIssues(validate.errors) };
}

export function assertCurrentValid(title: string, data: unknown): asserts data {
  const result = validateCurrentSchema(title, data);
  if (!result.valid) throw new ContractValidationError(title, result.errors);
}

/** Exact package-version dispatch for backup/local consumers; entity metadata is independent. */
export function validateVersionedSchema(version: string, title: string, data: unknown): SchemaValidationResult {
  if (version === "2.0.0") return validateSchema(title, data);
  if (version === CURRENT_CONTRACT_VERSION) return validateCurrentSchema(title, data);
  throw new ContractValidationError(title, [{ path: "", keyword: "version", message: `unsupported contract version "${version}"`, params: {} }]);
}
