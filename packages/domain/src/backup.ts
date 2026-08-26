/**
 * Pure builders/verifiers for BackupPackage manifests.
 *
 * Produces objects shaped exactly like
 * packages/contracts/schemas/v2/BackupPackage.schema.json:
 *   schemaVersion / appVersion / exportedAt / source / entities / counts /
 *   dependencyCheck / checksum / exclusions
 *
 * The functions are pure: hashing is injected, schema validation is injected,
 * and no I/O happens here. ZIP packing lives in @jdlens/local-data.
 */

import type { EntityCollection, EntityCollectionKey } from "./types.js";
import { COLLECTION_SCHEMA_TITLES, ENTITY_COLLECTION_KEYS, emptyEntityCollection } from "./types.js";
import { findDanglingReferences } from "./dependencies.js";

/** SHA-256 (or compatible) hex digest of a UTF-8 string; sync or async. */
export type HashFn = (data: string) => string | Promise<string>;

/** Injected schema validator, structurally compatible with @jdlens/contract-client. */
export type SchemaValidator = (title: string, data: unknown) => { valid: boolean; errors?: unknown };

/** Exactly the five exclusions mandated by BackupPackage.schema.json. */
export const BACKUP_EXCLUSIONS = [
  "apiKeys",
  "originalFiles",
  "caches",
  "temporaryAiResponses",
  "runtimeLogs",
] as const;

export interface BackupDependencyCheck {
  valid: boolean;
  issues: string[];
}

export interface BackupPackage {
  schemaVersion: string;
  appVersion: string;
  exportedAt: string;
  source: string;
  entities: EntityCollection;
  counts: Record<string, string | number | boolean | null>;
  dependencyCheck: BackupDependencyCheck;
  checksum: string;
  exclusions: string[];
}

export interface BuildBackupPackageInput {
  entities: Partial<EntityCollection>;
  appVersion: string;
  hashFn: HashFn;
  /** Defaults to "local". Max 200 chars per schema. */
  source?: string;
  /** ISO date-time; defaults to the current time. */
  exportedAt?: string;
  /** Defaults to "2.0.0". */
  schemaVersion?: string;
  /** Extra entries merged into counts (e.g. per-file sha256 digests). */
  extraCounts?: Record<string, string | number | boolean | null>;
}

export interface VerifyBackupOptions {
  hashFn: HashFn;
  /** When provided, every entity is schema-validated as well. */
  validator?: SchemaValidator;
}

export interface VerifyBackupResult {
  valid: boolean;
  issues: string[];
}

/** Deterministic JSON: object keys sorted recursively, no whitespace. */
export function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalStringify).join(",")}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).filter((k) => obj[k] !== undefined).sort();
  const body = keys.map((k) => `${JSON.stringify(k)}:${canonicalStringify(obj[k])}`).join(",");
  return `{${body}}`;
}

function normalizeEntities(entities: Partial<EntityCollection>): EntityCollection {
  return { ...emptyEntityCollection(), ...entities };
}

function buildCounts(
  entities: EntityCollection,
  extra: Record<string, string | number | boolean | null> | undefined,
): Record<string, string | number | boolean | null> {
  const counts: Record<string, string | number | boolean | null> = {};
  for (const key of ENTITY_COLLECTION_KEYS) counts[key] = entities[key].length;
  if (extra) Object.assign(counts, extra);
  return counts;
}

/** The canonical payload covered by the package checksum (everything but checksum). */
function checksumPayload(pkg: Omit<BackupPackage, "checksum">): string {
  return canonicalStringify(pkg);
}

export async function buildBackupPackage(input: BuildBackupPackageInput): Promise<BackupPackage> {
  const entities = normalizeEntities(input.entities);
  const dependencyIssues = findDanglingReferences(entities);
  const base: Omit<BackupPackage, "checksum"> = {
    schemaVersion: input.schemaVersion ?? "2.0.0",
    appVersion: input.appVersion,
    exportedAt: input.exportedAt ?? new Date().toISOString(),
    source: input.source ?? "local",
    entities,
    counts: buildCounts(entities, input.extraCounts),
    dependencyCheck: { valid: dependencyIssues.length === 0, issues: dependencyIssues },
    exclusions: [...BACKUP_EXCLUSIONS],
  };
  const checksum = await input.hashFn(checksumPayload(base));
  return { ...base, checksum };
}

export async function verifyBackupPackage(
  pkg: BackupPackage,
  options: VerifyBackupOptions,
): Promise<VerifyBackupResult> {
  const issues: string[] = [];

  // 1. Exclusions must be exactly the mandated five.
  const expected = [...BACKUP_EXCLUSIONS].sort();
  const actual = [...pkg.exclusions].sort();
  if (actual.length !== expected.length || actual.some((v, i) => v !== expected[i])) {
    issues.push(`exclusions mismatch: expected [${expected.join(",")}], got [${actual.join(",")}]`);
  }

  // 2. Counts must match the actual entity arrays.
  for (const key of ENTITY_COLLECTION_KEYS) {
    const declared = pkg.counts[key];
    const list = pkg.entities?.[key];
    const actualCount = Array.isArray(list) ? list.length : 0;
    if (declared !== actualCount) {
      issues.push(`counts.${key} declares ${String(declared)} but entities contain ${actualCount}`);
    }
  }

  // 3. Dependency graph must be internally consistent.
  const dangling = findDanglingReferences(normalizeEntities(pkg.entities ?? {}));
  if (dangling.length > 0) {
    issues.push(...dangling.map((d) => `dependency: ${d}`));
  }
  const storedCheck = pkg.dependencyCheck;
  if (!storedCheck || storedCheck.valid !== (dangling.length === 0)) {
    issues.push("dependencyCheck.valid does not match recomputed dependency graph");
  } else {
    const storedIssues = [...storedCheck.issues].sort();
    const computed = [...dangling].sort();
    if (storedIssues.length !== computed.length || storedIssues.some((v, i) => v !== computed[i])) {
      issues.push("dependencyCheck.issues do not match recomputed dependency graph");
    }
  }

  // 4. Checksum over the package minus the checksum field.
  const { checksum: stored, ...rest } = pkg;
  const recomputed = await options.hashFn(checksumPayload(rest));
  if (stored !== recomputed) {
    issues.push("checksum mismatch: package content was modified after export");
  }

  // 5. Optional per-entity schema validation.
  if (options.validator) {
    for (const key of ENTITY_COLLECTION_KEYS) {
      const list = pkg.entities?.[key];
      if (!Array.isArray(list)) continue;
      const title: string = COLLECTION_SCHEMA_TITLES[key as EntityCollectionKey];
      list.forEach((entity, index) => {
        const result = options.validator!(title, entity);
        if (!result.valid) {
          issues.push(`schema: ${key}[${index}] failed ${title} validation`);
        }
      });
    }
  }

  return { valid: issues.length === 0, issues };
}
