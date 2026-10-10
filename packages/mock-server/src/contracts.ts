import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020Import, { type ErrorObject, type ValidateFunction } from "ajv/dist/2020.js";
import addFormatsImport from "ajv-formats";

// ajv and ajv-formats ship CJS with ESM-style .d.ts files. Under plain Node ESM
// the default import is the module.exports namespace (class on `.default`);
// under vitest/esbuild interop it is the class itself. Unwrap both shapes.
type Ajv2020Class = typeof import("ajv/dist/2020.js").Ajv2020;
type AddFormatsFn = typeof import("ajv-formats").default;
const Ajv2020 = ((Ajv2020Import as unknown as { default?: Ajv2020Class }).default ??
  Ajv2020Import) as unknown as Ajv2020Class;
const addFormats = ((addFormatsImport as unknown as { default?: AddFormatsFn }).default ??
  addFormatsImport) as unknown as AddFormatsFn;
export type AjvInstance = InstanceType<Ajv2020Class>;

export const CONTRACT_VERSION = "2.0.0";
export const SCHEMA_BASE_URL = "https://schemas.jdlens.local/v2/";
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export interface ManifestFixture {
  id: string;
  capability: string;
  scenario: string;
  requestFile?: string;
  responseFile?: string;
  streamFile?: string;
  expectedStatus: number;
  terminalState?: string;
  schemaIds: string[];
  tags: string[];
  expectValidationFailure?: boolean;
  validationContext?: unknown;
}

export interface Manifest {
  contractVersion: string;
  status: string;
  fixtures: ManifestFixture[];
}

export interface ErrorCodeDef {
  code: string;
  httpStatus: number;
  retryable: boolean;
  defaultMessage: string;
  warningOnly: boolean;
}

export interface ApiRoute {
  capability: string;
  method: "POST";
  path: string;
  requestSchema: string;
  streaming: boolean;
  multipart: boolean;
}

/**
 * HTTP surface of the frozen V2 contract. Capability ids match
 * `fixtures/v2/manifest.json`; request schemas live under schemas/v2/.
 */
export const API_ROUTES: readonly ApiRoute[] = [
  { capability: "API-01", method: "POST", path: "/api/v2/ai/connections:test", requestSchema: "ConnectionTestRequest", streaming: false, multipart: false },
  { capability: "API-02", method: "POST", path: "/api/v2/ai/resume-fields:assist", requestSchema: "ResumeFieldAssistRequest", streaming: true, multipart: false },
  { capability: "API-03", method: "POST", path: "/api/v2/files/resumes:parse", requestSchema: "FileParseRequest", streaming: false, multipart: true },
  { capability: "API-04", method: "POST", path: "/api/v2/ai/resumes:structure", requestSchema: "ResumeStructureRequest", streaming: true, multipart: false },
  { capability: "API-05", method: "POST", path: "/api/v2/web/jds:fetch", requestSchema: "JdFetchRequest", streaming: false, multipart: false },
  { capability: "API-06", method: "POST", path: "/api/v2/ai/jds:analyze", requestSchema: "JdAnalyzeRequest", streaming: true, multipart: false },
  { capability: "API-07", method: "POST", path: "/api/v2/ai/matches:report", requestSchema: "MatchReportRequest", streaming: true, multipart: false },
  { capability: "API-08", method: "POST", path: "/api/v2/ai/resumes:rewrite", requestSchema: "ResumeRewriteRequest", streaming: true, multipart: false },
  { capability: "API-09", method: "POST", path: "/api/v2/ai/interview/questions:generate", requestSchema: "QuestionGenerateRequest", streaming: true, multipart: false },
  { capability: "API-10", method: "POST", path: "/api/v2/ai/interview/self-intros:generate", requestSchema: "SelfIntroGenerateRequest", streaming: true, multipart: false },
  { capability: "API-11", method: "POST", path: "/api/v2/ai/interview/turns:next", requestSchema: "InterviewNextTurnRequest", streaming: true, multipart: false },
  { capability: "API-12", method: "POST", path: "/api/v2/ai/interview/reports:generate", requestSchema: "InterviewReportRequest", streaming: true, multipart: false },
];

export const HEALTH_ROUTES = ["/health/live", "/health/ready"] as const;

export const COMPOSE_ROUTE: ApiRoute = { capability: "API-13", method: "POST", path: "/api/v2/ai/resumes:compose", requestSchema: "ResumeComposeRequest", streaming: false, multipart: false };
export interface CurrentFixture {
  id: string;
  file: string;
  schemaId: string;
  sha256: string;
}
export interface CurrentContracts {
  manifest: { contractVersion: string; fixtures: CurrentFixture[] };
  fixturePath(rel: string): string;
  validator(title: string): ValidateFunction;
}
interface VersionRegistry {
  current: string;
  legacy: string[];
  versions: Record<string, { schemaDirectory: string; fixtureManifest: string; baseline: string; status: string }>;
  operationVersions: Record<string, { responseVersion: string; supportedResponseVersions: string[] }>;
}

export interface Contracts {
  contractsDir: string;
  manifest: Manifest;
  fixturesById: Map<string, ManifestFixture>;
  defaultFixtureByCapability: Map<string, ManifestFixture>;
  errorCodes: Map<string, ErrorCodeDef>;
  ajv: AjvInstance;
  /** Resolve a fixtures/v2-relative file path to an absolute path. */
  fixturePath(rel: string): string;
  /** Compile-and-cache an Ajv validator for a schema title (e.g. "ErrorEnvelope"). */
  validator(schemaTitle: string): ValidateFunction;
  current: CurrentContracts;
  responseVersion(operation: string): string;
}

export function resolveContractsDir(explicit?: string): string {
  if (explicit && explicit.trim().length > 0) return path.resolve(explicit);
  const fromEnv = process.env.JDLENS_CONTRACTS_DIR;
  if (fromEnv && fromEnv.trim().length > 0) return path.resolve(fromEnv);
  // src/ and dist/ both sit directly under the package root, so ../../contracts
  // resolves to packages/contracts in both dev (tsx/vitest) and built layouts.
  const here = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(here, "../../contracts");
}

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

export function loadContracts(contractsDir: string): Contracts {
  const registry = readJson<VersionRegistry>(path.join(contractsDir, "manifest.json"));
  if (registry.current !== "2.1.0" || JSON.stringify(registry.legacy) !== '["2.0.0"]' || JSON.stringify(Object.keys(registry.versions).sort()) !== '["2.0.0","2.1.0"]') throw new Error("unsupported contract versions");
  const reviewed = readJson<{ candidateRegistry: VersionRegistry }>(path.join(contractsDir, registry.versions[registry.current]!.baseline));
  if (JSON.stringify(registry.operationVersions) !== JSON.stringify(reviewed.candidateRegistry.operationVersions)) throw new Error("operation registry differs from reviewed release");
  for (const entry of Object.values(registry.versions)) if (entry.status !== "frozen") throw new Error("contract release is not frozen");
  const legacy = registry.versions[CONTRACT_VERSION]!;
  const fixturesDir = path.dirname(path.join(contractsDir, legacy.fixtureManifest));
  const schemasDir = path.join(contractsDir, legacy.schemaDirectory);
  const manifest = readJson<Manifest>(path.join(fixturesDir, "manifest.json"));
  const errorCodesFile = readJson<{ errors: ErrorCodeDef[] }>(
    path.join(contractsDir, "errors", "error-codes.v2.json"),
  );

  const ajv = new Ajv2020({ strict: true, allErrors: true });
  addFormats(ajv);
  // Contract annotation keywords (ignored for validation, required so that
  // Ajv strict mode accepts the frozen schemas).
  ajv.addKeyword("x-jdlens-contract-version");
  ajv.addKeyword("x-jdlens-source-hashes");
  ajv.addKeyword("x-jdlens-map");

  // Preload every schema so that absolute fictional $ref URLs
  // (https://schemas.jdlens.local/v2/*.schema.json) resolve by $id.
  for (const file of readdirSync(schemasDir)) {
    if (!file.endsWith(".schema.json")) continue;
    ajv.addSchema(readJson<Record<string, unknown>>(path.join(schemasDir, file)));
  }

  const validators = new Map<string, ValidateFunction>();
  const fixturesById = new Map<string, ManifestFixture>();
  const defaultFixtureByCapability = new Map<string, ManifestFixture>();
  for (const fixture of manifest.fixtures) {
    fixturesById.set(fixture.id, fixture);
    if (fixture.scenario === "success" && !defaultFixtureByCapability.has(fixture.capability)) {
      defaultFixtureByCapability.set(fixture.capability, fixture);
    }
  }

  const currentEntry = registry.versions[registry.current]!;
  const currentFixtureDir = path.dirname(path.join(contractsDir, currentEntry.fixtureManifest));
  const currentManifest = readJson<CurrentContracts["manifest"]>(path.join(contractsDir, currentEntry.fixtureManifest));
  const currentAjv = new Ajv2020({ strict: true, allErrors: true });
  addFormats(currentAjv);
  for (const keyword of ["x-jdlens-contract-version", "x-jdlens-source-hashes", "x-jdlens-map"]) currentAjv.addKeyword(keyword);
  for (const file of readdirSync(path.join(contractsDir, currentEntry.schemaDirectory)).sort()) {
    if (!file.endsWith(".schema.json")) throw new Error(`unexpected current schema file: ${file}`);
    currentAjv.addSchema(readJson<Record<string, unknown>>(path.join(contractsDir, currentEntry.schemaDirectory, file)));
  }
  const current: CurrentContracts = {
    manifest: currentManifest,
    fixturePath: (rel) => path.join(currentFixtureDir, rel),
    validator: (title) => {
      const validate = currentAjv.getSchema(`${SCHEMA_BASE_URL}${title}.schema.json`);
      if (!validate) throw new Error(`current schema not found: ${title}`);
      return validate;
    },
  };

  return {
    contractsDir,
    manifest,
    fixturesById,
    defaultFixtureByCapability,
    errorCodes: new Map(errorCodesFile.errors.map((e) => [e.code, e])),
    ajv,
    current,
    responseVersion: (operation) => {
      const entry = registry.operationVersions[operation];
      if (!entry || entry.supportedResponseVersions.length !== 1 || entry.supportedResponseVersions[0] !== entry.responseVersion) throw new Error(`unsupported operation: ${operation}`);
      return entry.responseVersion;
    },
    fixturePath: (rel) => path.join(fixturesDir, rel),
    validator: (schemaTitle) => {
      const cached = validators.get(schemaTitle);
      if (cached) return cached;
      const compiled = ajv.getSchema(`${SCHEMA_BASE_URL}${schemaTitle}.schema.json`);
      if (!compiled) throw new Error(`schema not found: ${schemaTitle}`);
      validators.set(schemaTitle, compiled);
      return compiled;
    },
  };
}

export interface ErrorDetail {
  path?: string | null;
  reason: string;
  limit?: number | string | null;
  stage?: string | null;
  upstreamCategory?: string | null;
  upstreamStatusClass?: string | null;
  retryAfterSeconds?: number | null;
}

export interface ContractError {
  httpStatus: number;
  envelope: {
    requestId: string;
    error: {
      code: string;
      message: string;
      retryable: boolean;
      details: ErrorDetail[];
    };
  };
}

export function makeError(
  contracts: Contracts,
  requestId: string,
  code: string,
  message?: string,
  details: ErrorDetail[] = [],
): ContractError {
  const def = contracts.errorCodes.get(code);
  return {
    httpStatus: def?.httpStatus ?? 500,
    envelope: {
      requestId,
      error: {
        code,
        message: (message ?? def?.defaultMessage ?? code).slice(0, 1000),
        retryable: def?.retryable ?? false,
        details: details.slice(0, 50).map((d) => ({
          path: d.path ?? null,
          reason: d.reason.slice(0, 200) || "invalid",
          limit: d.limit ?? null,
          stage: d.stage ?? null,
          upstreamCategory: d.upstreamCategory ?? null,
          upstreamStatusClass: d.upstreamStatusClass ?? null,
          retryAfterSeconds: d.retryAfterSeconds ?? null,
        })),
      },
    },
  };
}

/** Map Ajv errors to contract ErrorDetail entries (RFC 6901 instancePath). */
export function ajvDetails(errors: ErrorObject[] | null | undefined): ErrorDetail[] {
  return (errors ?? []).map((e) => {
    const params = (e.params ?? {}) as Record<string, unknown>;
    const limit =
      typeof params.limit === "number" || typeof params.limit === "string"
        ? params.limit
        : null;
    return {
      path: e.instancePath,
      reason: e.message ?? e.keyword,
      limit,
      stage: "ingress",
    };
  });
}
