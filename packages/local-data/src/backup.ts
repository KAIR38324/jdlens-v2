/**
 * Backup ZIP I/O on top of the domain's pure BackupPackage builders
 * (TRD §5.5; F13; M0 deferred item "备份 ZIP").
 *
 * ZIP layout:
 *   manifest.json              the frozen BackupPackage (entities inline)
 *   entities/{collection}.json one canonical-JSON file per collection
 *
 * The manifest carries per-file SHA-256 digests in `counts` under
 * `fileSha256.<collection>` keys (counts is the frozen schema's constrained
 * map whose keys forbid "/" and ":"), so every file is individually
 * tamper-evident and the package-level `checksum` covers the manifest
 * including those digests.
 *
 * Inspect mode is strictly zero-write: read, hash, schema-validate, build
 * the dependency graph and compute the merge conflict plan.
 */

import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import {
  buildBackupPackage,
  canonicalStringify,
  findDanglingReferences,
  verifyBackupPackage,
} from "@jdlens/domain";
import type { BackupPackage, EntityCollectionKey } from "@jdlens/domain";
import { ENTITY_COLLECTION_KEYS } from "@jdlens/domain";
import { validateSchema } from "@jdlens/contract-client";
import { RestoreNeedsDecisionError, type BusinessGateway } from "./gateways/business.js";
import type { MergeResolution, RestoreWriteReport } from "./types.js";

export const BACKUP_MANIFEST_PATH = "manifest.json";

export function backupEntityPath(collection: EntityCollectionKey): string {
  return `entities/${collection}.json`;
}

/**
 * counts key for a per-file digest. The frozen BackupPackage counts map only
 * allows /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/ keys, so the collection name is
 * embedded directly (the ZIP path is derivable via backupEntityPath).
 */
export function backupFileHashKey(collection: EntityCollectionKey): string {
  return `fileSha256.${collection}`;
}

/** SHA-256 hex digest (Web Crypto; available in browsers and Node >= 20). */
export async function sha256Hex(data: string | Uint8Array): Promise<string> {
  const bytes = typeof data === "string" ? strToU8(data) : data;
  const digest = await crypto.subtle.digest("SHA-256", bytes as Uint8Array<ArrayBuffer>);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

export interface ExportBackupOptions {
  appVersion: string;
  /** Defaults to "local". */
  source?: string;
  /** ISO timestamp override (tests). */
  now?: string;
}

export interface ExportedBackup {
  bytes: Uint8Array;
  manifest: BackupPackage;
}

/**
 * Collects all business entities and packs them into a backup ZIP. Records
 * `lastBackupAt` in meta. Secrets, original uploads, caches, transient AI
 * responses and logs are never read here — the exclusion list is frozen in
 * the manifest (F13-AC02).
 */
export async function exportBackupZip(
  gateway: BusinessGateway,
  options: ExportBackupOptions,
): Promise<ExportedBackup> {
  const entities = await gateway.exportEntities();

  const fileHashes: Record<string, string> = {};
  for (const key of ENTITY_COLLECTION_KEYS) {
    fileHashes[backupFileHashKey(key)] = await sha256Hex(canonicalStringify(entities[key]));
  }

  const manifest = await buildBackupPackage({
    entities,
    appVersion: options.appVersion,
    source: options.source,
    exportedAt: options.now,
    hashFn: sha256Hex,
    extraCounts: fileHashes,
  });

  const files: Record<string, Uint8Array> = {
    [BACKUP_MANIFEST_PATH]: strToU8(canonicalStringify(manifest)),
  };
  for (const key of ENTITY_COLLECTION_KEYS) {
    files[backupEntityPath(key)] = strToU8(canonicalStringify(entities[key]));
  }

  const bytes = zipSync(files);
  await gateway.setMeta("lastBackupAt", manifest.exportedAt);
  return { bytes, manifest };
}

// ---------------------------------------------------------------------------
// Inspect (zero writes)
// ---------------------------------------------------------------------------

export interface BackupConflict {
  collection: EntityCollectionKey;
  entityId: string;
  existingRevision: number;
  incomingRevision: number;
}

export interface BackupInspection {
  valid: boolean;
  issues: string[];
  manifest: BackupPackage | null;
  /** Merge conflicts against the current database (empty in replace mode checks). */
  conflicts: BackupConflict[];
  /** Incoming entities whose id is not present locally. */
  additions: number;
}

/**
 * Reads a backup ZIP and produces a full report WITHOUT writing anything:
 * ZIP structure -> per-file SHA-256 -> BackupPackage schema -> entity schemas
 * -> checksum -> dependency graph -> merge conflict plan (F13-AC03).
 */
export async function inspectBackupZip(
  bytes: Uint8Array,
  options: { gateway?: BusinessGateway } = {},
): Promise<BackupInspection> {
  const issues: string[] = [];
  const conflicts: BackupConflict[] = [];
  let additions = 0;

  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(bytes);
  } catch {
    return { valid: false, issues: ["不是合法的 ZIP 文件"], manifest: null, conflicts, additions };
  }

  const manifestBytes = files[BACKUP_MANIFEST_PATH];
  if (!manifestBytes) {
    return { valid: false, issues: ["缺少 manifest.json"], manifest: null, conflicts, additions };
  }

  let manifest: BackupPackage;
  try {
    manifest = JSON.parse(strFromU8(manifestBytes)) as BackupPackage;
  } catch {
    return { valid: false, issues: ["manifest.json 不是合法 JSON"], manifest: null, conflicts, additions };
  }

  // BackupPackage schema validation (frozen contract).
  const schemaResult = validateSchema("BackupPackage", manifest);
  if (!schemaResult.valid) {
    issues.push(
      ...schemaResult.errors.map((e) => `manifest schema: ${e.path || "/"} ${e.message}`),
    );
  }

  // Per-file SHA-256 + file/manifest consistency.
  for (const key of ENTITY_COLLECTION_KEYS) {
    const path = backupEntityPath(key);
    const file = files[path];
    const declared = manifest.counts?.[backupFileHashKey(key)];
    if (!file) {
      issues.push(`缺少实体文件 ${path}`);
      continue;
    }
    const text = strFromU8(file);
    const digest = await sha256Hex(text);
    if (typeof declared === "string" && declared !== digest) {
      issues.push(`文件哈希不匹配: ${path}`);
    } else if (typeof declared !== "string") {
      issues.push(`manifest 缺少 ${backupFileHashKey(key)} 文件哈希`);
    }
    if (text !== canonicalStringify(manifest.entities?.[key])) {
      issues.push(`实体文件与 manifest 内容不一致: ${path}`);
    }
  }

  // Package-level verification: exclusions, counts, dependency graph,
  // checksum, per-entity schema validation.
  const verify = await verifyBackupPackage(manifest, {
    hashFn: sha256Hex,
    validator: (title, data) => validateSchema(title, data),
  });
  issues.push(...verify.issues);

  // Merge conflict plan against the current database (reads only).
  if (options.gateway) {
    for (const key of ENTITY_COLLECTION_KEYS) {
      for (const incoming of manifest.entities?.[key] ?? []) {
        const existing = await options.gateway.get(key, incoming.meta.id);
        if (!existing) {
          additions += 1;
          continue;
        }
        if (canonicalStringify(existing) !== canonicalStringify(incoming)) {
          conflicts.push({
            collection: key,
            entityId: incoming.meta.id,
            existingRevision: existing.meta.revision,
            incomingRevision: incoming.meta.revision,
          });
        }
      }
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    manifest,
    conflicts,
    additions,
  };
}

// ---------------------------------------------------------------------------
// Restore
// ---------------------------------------------------------------------------

export class BackupInspectionError extends Error {
  constructor(readonly issues: readonly string[]) {
    super(`Backup package failed inspection: ${issues.slice(0, 3).join("; ")}`);
    this.name = "BackupInspectionError";
  }
}

export interface RestoreOptions {
  mode: "merge" | "replace";
  /** Merge mode: one decision per conflicting collection (按实体类别). */
  resolutions?: Partial<Record<EntityCollectionKey, MergeResolution>>;
}

export interface RestoreResult {
  report: RestoreWriteReport;
  inspection: BackupInspection;
  /** Post-restore integrity recheck (dependency graph + counts). */
  integrity: { valid: boolean; issues: string[] };
}

/**
 * Full restore flow: re-inspect (full validation BEFORE any write), enforce
 * merge conflict decisions, write via the gateway's single-transaction
 * restore, rebuild the search index and run an integrity recheck
 * (TRD §5.5 导入顺序). Replace mode keeps old data intact on any failure.
 */
export async function restoreBackupZip(
  gateway: BusinessGateway,
  bytes: Uint8Array,
  options: RestoreOptions,
): Promise<RestoreResult> {
  const inspection = await inspectBackupZip(bytes, { gateway });
  if (!inspection.valid || !inspection.manifest) {
    throw new BackupInspectionError(inspection.issues);
  }
  const manifest = inspection.manifest;

  if (options.mode === "merge") {
    const undecided = new Set(
      inspection.conflicts
        .map((c) => c.collection)
        .filter((collection) => !options.resolutions?.[collection]),
    );
    if (undecided.size > 0) {
      const first = [...undecided][0] as EntityCollectionKey;
      const conflict = inspection.conflicts.find((c) => c.collection === first);
      // Zero writes so far; the caller cancels or supplies decisions.
      throw new RestoreNeedsDecisionError(first, conflict?.entityId ?? "");
    }
  }

  const report = await gateway.restoreEntities(manifest.entities, {
    mode: options.mode,
    resolutions: options.resolutions,
  });

  // Rebuild the search index from restored entities, then recheck integrity.
  await gateway.rebuildSearchIndex();
  const after = await gateway.exportEntities();
  const integrityIssues: string[] = findDanglingReferences(after).map((d) => `dependency: ${d}`);
  if (options.mode === "replace") {
    for (const key of ENTITY_COLLECTION_KEYS) {
      const expected = (manifest.entities[key] ?? []).length;
      if (after[key].length !== expected) {
        integrityIssues.push(`counts: ${key} expected ${expected} after replace, got ${after[key].length}`);
      }
    }
  }

  return {
    report,
    inspection,
    integrity: { valid: integrityIssues.length === 0, issues: integrityIssues },
  };
}

/** Needed because gateways/business.ts throws it; re-exported for callers. */
export { RestoreNeedsDecisionError } from "./gateways/business.js";
