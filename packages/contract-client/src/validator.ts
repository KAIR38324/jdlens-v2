/**
 * Runtime JSON Schema 2020-12 validation compiled from the frozen contract.
 *
 * Both frozen releases have independent generated functions and raw-schema
 * bundles. Build-time Ajv resolves internal $refs through the absolute $ids;
 * no schema URL is fetched. Strict CSP needs no dynamic string compilation.
 * Runtime checks remain mandatory because TypeScript types drop conditional
 * if/then constraints of the stream events.
 */
import type { ErrorObject, ValidateFunction } from "ajv";
import * as legacyValidators from "./generated/validators.js";
import * as currentValidators from "./generated/current/validators.js";
import { WizardDraft as relaxedWizardDraft } from "./generated/relaxed-WizardDraft.js";
import { ImportTask as relaxedImportTask } from "./generated/relaxed-ImportTask.js";
import schemasBundle from "./generated/schemas-bundle.json" with { type: "json" };
import currentSchemasBundle from "./generated/current/schemas-bundle.json" with { type: "json" };
import { ContractValidationError, type SchemaValidationIssue } from "./errors.js";

const SCHEMAS = schemasBundle as unknown as Record<string, Record<string, unknown>>;

const LEGACY_VALIDATORS: Readonly<Record<string, ValidateFunction>> = legacyValidators;
const CURRENT_VALIDATORS: Readonly<Record<string, ValidateFunction>> = currentValidators;

function compiledValidator(registry: Readonly<Record<string, ValidateFunction>>, schemas: Record<string, Record<string, unknown>>, title: string): ValidateFunction | undefined {
  if (!Object.hasOwn(schemas, title) || !Object.hasOwn(registry, title)) return undefined;
  const validate = registry[title];
  if (validate && validate.schema === undefined) {
    // Preserve the public ValidateFunction metadata without constructing Ajv.
    validate.schema = schemas[title]!;
    validate.errors ??= null;
  }
  return validate;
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
  return compiledValidator(LEGACY_VALIDATORS, SCHEMAS, title);
}

/**
 * Returns a DEEP COPY of the raw frozen schema object for a schema title, or
 * undefined when unknown. Callers may mutate the result freely; the shared
 * frozen registry entry can never be altered through this accessor.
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

// Same $id in another release is compiled in an independent build-time registry.
const CURRENT_SCHEMAS = currentSchemasBundle as unknown as Record<string, Record<string, unknown>>;
export const CURRENT_CONTRACT_VERSION = "2.1.0" as const;
export const CURRENT_SCHEMA_TITLES: readonly string[] = Object.keys(CURRENT_SCHEMAS);

export function getCurrentValidator(title: string): ValidateFunction | undefined {
  return compiledValidator(CURRENT_VALIDATORS, CURRENT_SCHEMAS, title);
}

/** Existing half-filled local draft rules, compiled separately from the strict completion gates. */
export function validateRelaxedWizardDraft(data: unknown): boolean { return relaxedWizardDraft(data) === true; }
export function validateRelaxedImportTask(data: unknown): boolean { return relaxedImportTask(data) === true; }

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
