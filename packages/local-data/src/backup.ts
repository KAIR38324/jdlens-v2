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

import { strFromU8, strToU8, zipSync } from "fflate";
import {
  buildBackupPackage,
  backupCollectionKeys,
  canonicalStringify,
  emptyEntityCollection,
  verifyBackupPackage,
} from "@jdlens/domain";
import type { BackupPackage, EntityCollection, EntityCollectionKey } from "@jdlens/domain";
import { ENTITY_COLLECTION_KEYS } from "@jdlens/domain";
import { validateSchema, validateCurrentSchema } from "@jdlens/contract-client";
import { isResumeHistoryBackupPackage, RESUME_HISTORY_FORMAT, type ResumeHistoryBackupPackage, type ResumeVersion } from "@jdlens/contract-client/resume-history";
import {
  BackupArchiveError,
  BackupBudgetError,
  readBackupArchive,
  type BackupBudgets,
} from "./backup-archive.js";
import { RestorePlanExpiredError, type BusinessGateway } from "./gateways/business.js";
import { sha256Hex } from "./sha256.js";
import { applicationSnapshotIdentityValid } from "./validation.js";
import { historyOwnerKey, verifyHistoryOwners } from "./resume-versions.js";
import type { ApprovedConflict, RestoreWriteReport } from "./types.js";

export { sha256Hex } from "./sha256.js";

export const BACKUP_MANIFEST_PATH = "manifest.json";

const HISTORY_COLLECTION = "resumeVersions";
type ArchiveKey = EntityCollectionKey | typeof HISTORY_COLLECTION;
const HISTORY_KEYS = [...ENTITY_COLLECTION_KEYS, HISTORY_COLLECTION] as const;

export function backupEntityPath(collection: ArchiveKey): string {
  return `entities/${collection}.json`;
}

/**
 * counts key for a per-file digest. The frozen BackupPackage counts map only
 * allows /^[A-Za-z][A-Za-z0-9_.-]{0,63}$/ keys, so the collection name is
 * embedded directly (the ZIP path is derivable via backupEntityPath).
 */
export function backupFileHashKey(collection: ArchiveKey): `fileSha256.${ArchiveKey}` {
  return `fileSha256.${collection}`;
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

export type BackupManifest = BackupPackage | ResumeHistoryBackupPackage;

export function backupVersions(manifest: BackupManifest): ResumeVersion[] {
  return "resumeVersions" in manifest.entities ? manifest.entities.resumeVersions : [];
}

async function businessManifest(entities: EntityCollection, options: ExportBackupOptions): Promise<BackupPackage> {
  const hashes = await Promise.all(ENTITY_COLLECTION_KEYS.map(async (key) => [
    backupFileHashKey(key), await sha256Hex(canonicalStringify(entities[key])),
  ]));
  return buildBackupPackage({
    entities, appVersion: options.appVersion, source: options.source, exportedAt: options.now,
    hashFn: sha256Hex, extraCounts: Object.fromEntries(hashes), schemaVersion: "2.1.0",
  });
}

function archiveFiles(manifest: BackupManifest, keys: readonly ArchiveKey[]): Record<string, Uint8Array> {
  const entities = manifest.entities as Partial<Record<ArchiveKey, readonly unknown[]>>;
  const files: Record<string, Uint8Array> = { [BACKUP_MANIFEST_PATH]: strToU8(canonicalStringify(manifest)) };
  for (const key of keys) files[backupEntityPath(key)] = strToU8(canonicalStringify(entities[key]));
  return files;
}

function packReadableArchive(manifest: BackupManifest, keys: readonly ArchiveKey[]): Uint8Array {
  const files = archiveFiles(manifest, keys);
  const compressedZip = zipSync(files);
  try {
    readBackupArchive(compressedZip);
    return compressedZip;
  } catch (error) {
    if (!(error instanceof BackupBudgetError) || error.budget !== "maxCompressionRatio") throw error;
  }

  // The manifest embeds every collection, so repetitive resume text can
  // exceed the reader's ratio limit even in a legitimately generated ZIP.
  // Store that member without compression, preserving its bytes and hashes.
  const storedManifestZip = zipSync({ ...files, [BACKUP_MANIFEST_PATH]: [files[BACKUP_MANIFEST_PATH]!, { level: 0 }] });
  readBackupArchive(storedManifestZip);
  return storedManifestZip;
}

/**
 * Pure packing stage (Worker-safe, B-04): canonicalizes entities, hashes
 * every file, builds the frozen BackupPackage manifest and zips it. No
 * database access.
 */
export async function packBackupPackage(
  entities: EntityCollection,
  options: ExportBackupOptions,
): Promise<ExportedBackup> {
  const manifest = await businessManifest(entities, options);
  return { bytes: packReadableArchive(manifest, ENTITY_COLLECTION_KEYS), manifest };
}

export async function packHistoryBackupPackage(
  entities: EntityCollection,
  versions: ResumeVersion[],
  options: ExportBackupOptions,
): Promise<{ bytes: Uint8Array; manifest: ResumeHistoryBackupPackage }> {
  const { checksum: _checksum, ...base } = await businessManifest(entities, options);
  const body = {
    ...base,
    schemaVersion: RESUME_HISTORY_FORMAT,
    entities: { ...entities, resumeVersions: versions },
    counts: {
      ...base.counts, resumeVersions: versions.length,
      [backupFileHashKey(HISTORY_COLLECTION)]: await sha256Hex(canonicalStringify(versions)),
    },
  };
  const manifest: unknown = { ...body, checksum: await sha256Hex(canonicalStringify(body)) };
  if (!isResumeHistoryBackupPackage(manifest)) throw new BackupInspectionError(["完整备份包含无效资料或版本"]);
  const issues = verifyHistoryOwners(entities, versions);
  if (issues.length || !base.dependencyCheck.valid) throw new BackupInspectionError([...issues, ...base.dependencyCheck.issues]);
  return { bytes: packReadableArchive(manifest, HISTORY_KEYS), manifest };
}

/**
 * Collects all business entities and packs them into a backup ZIP. Records
 * `lastBackupAt` in meta. Secrets, original uploads, caches, transient AI
 * responses and logs are never read here — the exclusion list is frozen in
 * the manifest (F13-AC02). The CPU-heavy pack stage can run in a Web Worker
 * via packBackupPackage (B-04).
 */
export async function exportBackupZip(
  gateway: BusinessGateway,
  options: ExportBackupOptions,
): Promise<ExportedBackup> {
  const entities = await gateway.exportEntities();
  const packed = await packBackupPackage(entities, options);
  await gateway.setMeta("lastBackupAt", packed.manifest.exportedAt);
  return packed;
}

// ---------------------------------------------------------------------------
// Inspect (zero writes)
// ---------------------------------------------------------------------------

export interface BackupConflict extends Omit<ApprovedConflict, "resolution" | "existingRevision"> {
  existingRevision: number;
}

export interface BackupInspection {
  valid: boolean;
  issues: string[];
  manifest: BackupManifest | null;
  /** Merge conflicts against the current database (empty in replace mode checks). */
  conflicts: BackupConflict[];
  /** Incoming entities whose id is not present locally. */
  additions: number;
  /** History counts are shown before restore or choosing each conflicting owner. */
  history?: BackupHistoryPlan;
  /** Benign OS archive members ignored by the closed-set check (never imported). */
  ignoredEntries: string[];
}

/** Pure package inspection result (no database access — Worker-safe). */
export interface BackupPackageInspection {
  valid: boolean;
  issues: string[];
  manifest: BackupManifest | null;
  /**
   * Benign OS-created archive members (see isBenignExtraEntry) that the
   * closed-set check ignored — disclosed, never imported (F-R3 quality item).
   */
  ignoredEntries: string[];
}

/**
 * Benign archive members that desktop operating systems / archive tools add
 * without user intent: macOS `__MACOSX/` resource forks and `.DS_Store`,
 * Windows `Thumbs.db`. These are IGNORED (never imported) instead of failing
 * the closed-set check; every other undeclared entry still makes the package
 * invalid (fail closed).
 */
function isBenignExtraEntry(path: string): boolean {
  if (path === "__MACOSX" || path.startsWith("__MACOSX/")) return true;
  const base = path.slice(path.lastIndexOf("/") + 1);
  return base === ".DS_Store" || base === "Thumbs.db";
}

/**
 * Zero-database inspection of a backup ZIP: budgeted archive read ->
 * manifest parse -> BackupPackage schema -> per-file SHA-256 ->
 * file/manifest consistency -> package-level verification (exclusions,
 * counts, dependency graph, checksum, per-entity schemas). Runs entirely on
 * the bytes; safe to execute in a Web Worker (B-04).
 */
export async function inspectBackupPackage(
  bytes: Uint8Array,
  options: { budgets?: BackupBudgets } = {},
): Promise<BackupPackageInspection> {
  const issues: string[] = [];

  let files: Record<string, Uint8Array>;
  try {
    // Budgets are enforced from the EOCD/ZIP64 central directory BEFORE any
    // inflation, and actual output is counted during inflation (F-R2-B01).
    files = readBackupArchive(bytes, options.budgets);
  } catch (error) {
    if (error instanceof BackupBudgetError) {
      return { valid: false, issues: [`超出备份资源预算：${error.message}`], manifest: null, ignoredEntries: [] };
    }
    if (error instanceof BackupArchiveError) {
      return { valid: false, issues: [`备份归档不完整或被篡改：${error.message}`], manifest: null, ignoredEntries: [] };
    }
    return { valid: false, issues: ["不是合法的 ZIP 文件"], manifest: null, ignoredEntries: [] };
  }

  // Closed-set file validation (F-R3 quality item): the package may contain
  // EXACTLY manifest.json plus one entities/{collection}.json per declared
  // collection, plus benign OS-created extras (see isBenignExtraEntry) which
  // are ignored and disclosed via ignoredEntries. Anything else — smuggled
  // files like apiKeys.txt, directory entries, extras — makes the package
  // invalid.
  let ignoredEntries: string[] = [];

  const manifestBytes = files[BACKUP_MANIFEST_PATH];
  if (!manifestBytes) {
    return { valid: false, issues: ["缺少 manifest.json"], manifest: null, ignoredEntries };
  }


  let parsed: unknown;
  try {
    parsed = JSON.parse(strFromU8(manifestBytes));
  } catch {
    return { valid: false, issues: ["manifest.json 不是合法 JSON"], manifest: null, ignoredEntries };
  }

  // BackupPackage schema validation (frozen contract). Keep the parsed value
  // as unknown: if validation fails we return bounded issues immediately and
  // NEVER dereference the untrusted shape (WR-02).
  const version = (parsed as { schemaVersion?: unknown } | null)?.schemaVersion;
  let manifest: BackupManifest;
  let keys: readonly ArchiveKey[];
  if (version === RESUME_HISTORY_FORMAT) {
    if (!isResumeHistoryBackupPackage(parsed)) return { valid: false, issues: ["manifest schema: 2.2 完整备份结构无效"], manifest: null, ignoredEntries };
    manifest = parsed;
    keys = HISTORY_KEYS;
  } else {
    if (version !== "2.0.0" && version !== "2.1.0") return { valid: false, issues: ["manifest schema: 不支持的备份版本"], manifest: null, ignoredEntries };
    const result = version === "2.0.0" ? validateSchema("BackupPackage", parsed) : validateCurrentSchema("BackupPackage", parsed);
    if (!result.valid) return { valid: false, issues: result.errors.map((e) => `manifest schema: ${e.path || "/"} ${e.message}`), manifest: null, ignoredEntries };
    manifest = parsed as BackupPackage;
    keys = backupCollectionKeys(version, manifest.entities);
  }
  const manifestEntities = manifest.entities as Partial<Record<ArchiveKey, readonly unknown[]>>;
  const allowedPaths = new Set([BACKUP_MANIFEST_PATH, ...keys.map(backupEntityPath)]);
  const extras = Object.keys(files).filter(path => !allowedPaths.has(path));
  ignoredEntries = extras.filter(isBenignExtraEntry);
  const undeclared = extras.filter(path => !isBenignExtraEntry(path));
  if (undeclared.length) return { valid: false, issues: [`备份包含未声明的文件：${undeclared.join(", ")}`], manifest: null, ignoredEntries };
  const allowedCounts = new Set<string>(keys.flatMap(key => [key, backupFileHashKey(key)]));
  for (const key of Object.keys(manifest.counts)) if (!allowedCounts.has(key)) issues.push(`备份包含未声明的计数或哈希：${key}`);

  // Per-file SHA-256 + file/manifest consistency.
  for (const key of keys) {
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
    if (text !== canonicalStringify(manifestEntities[key])) {
      issues.push(`实体文件与 manifest 内容不一致: ${path}`);
    }
  }

  // Package-level verification: exclusions, counts, dependency graph,
  // checksum, per-entity schema validation.
  let business: BackupPackage;
  if (isResumeHistoryBackupPackage(manifest)) {
    const { checksum, ...body } = manifest;
    if (await sha256Hex(canonicalStringify(body)) !== checksum) issues.push("checksum mismatch: package content was modified after export");
    const { resumeVersions, ...entities } = manifest.entities;
    if (manifest.counts.resumeVersions !== resumeVersions.length) issues.push("counts.resumeVersions 与历史版本数量不一致");
    issues.push(...verifyHistoryOwners(entities, resumeVersions));
    // Signature above covers the entire original 2.2 archive. Reuse the
    // established old-entity and dependency checks on its business rows.
    const projection = { ...body, entities, schemaVersion: "2.1.0" };
    business = { ...projection, checksum: await sha256Hex(canonicalStringify(projection)) };
  } else {
    business = manifest as BackupPackage;
  }
  const verify = await verifyBackupPackage(business, {
    hashFn: sha256Hex,
    validator: (title, data, entityVersion) => entityVersion === "2.0.0" ? validateSchema(title, data) : validateCurrentSchema(title, data),
  });
  issues.push(...verify.issues);
  // Only dereference after the frozen schemas have accepted every entity.
  // This is the same identity check used by the gateway before writing.
  if (verify.valid) {
    for (const app of business.entities.applications ?? []) {
      if (!applicationSnapshotIdentityValid(app)) issues.push(`投递快照身份不一致：applications/${app.meta.id}/customResumeSnapshot`);
    }
  }

  // Only now, AFTER original checksum, hashes, closed sets, schemas and graph
  // pass, normalize the restore view. Never recompute a damaged old signature.
  const restoreView = issues.length === 0 && version !== RESUME_HISTORY_FORMAT
    ? { ...business, entities: { ...emptyEntityCollection(), ...business.entities } }
    : manifest;
  return { valid: issues.length === 0, issues, manifest: restoreView, ignoredEntries };
}

/**
 * Merge conflict plan against the current database (reads only, async and
 * non-blocking). Split from inspectBackupZip so the UI can run the pure
 * byte-level inspection in a Web Worker and only do database reads on the
 * main thread (B-04).
 */
export async function planBackupConflicts(
  gateway: BusinessGateway,
  manifest: BackupManifest,
): Promise<{ conflicts: BackupConflict[]; additions: number }> {
  const conflicts: BackupConflict[] = [];
  let additions = 0;
  for (const key of ENTITY_COLLECTION_KEYS) {
    for (const incoming of manifest.entities?.[key] ?? []) {
      const existing = await gateway.get(key, incoming.meta.id);
      if (!existing) {
        additions += 1;
        continue;
      }
      const existingBody = canonicalStringify(existing);
      const incomingBody = canonicalStringify(incoming);
      if (existingBody !== incomingBody) {
        const [existingFingerprint, incomingFingerprint] = await Promise.all([sha256Hex(existingBody), sha256Hex(incomingBody)]);
        conflicts.push({
          collection: key,
          entityId: incoming.meta.id,
          existingRevision: existing.meta.revision,
          incomingRevision: incoming.meta.revision,
          existingFingerprint,
          incomingFingerprint,
        });
      }
    }
  }
  return { conflicts, additions };
}

export interface BackupHistoryPlan {
  incoming: number;
  existing: number;
  unchanged: number;
  additions: number;
  byConflict: Record<string, number>;
  collisions: number;
  fingerprint: string;
}

export async function planBackupHistory(gateway: BusinessGateway, manifest: BackupManifest, conflicts: BackupConflict[]): Promise<BackupHistoryPlan> {
  const incoming = backupVersions(manifest);
  const existing = await gateway.listAllResumeVersions();
  const current = new Map(existing.map(version => [version.meta.id, version]));
  const result: BackupHistoryPlan = {
    incoming: incoming.length, existing: existing.length, unchanged: 0, additions: 0, byConflict: {}, collisions: 0,
    fingerprint: await sha256Hex(canonicalStringify(existing)),
  };
  const owners = new Set(conflicts.map(conflict => historyOwnerKey({ collection: conflict.collection, id: conflict.entityId })));
  for (const version of incoming) {
    const existingVersion = current.get(version.meta.id);
    const key = historyOwnerKey(version.owner);
    if (existingVersion) {
      if (canonicalStringify(existingVersion) === canonicalStringify(version)) result.unchanged += 1;
      else result.collisions += 1;
    } else if (owners.has(key)) {
      result.byConflict[key] = (result.byConflict[key] ?? 0) + 1;
    } else result.additions += 1;
  }
  return result;
}

/**
 * Reads a backup ZIP and produces a full report WITHOUT writing anything:
 * budgeted archive read -> per-file SHA-256 -> BackupPackage schema ->
 * entity schemas -> checksum -> dependency graph -> merge conflict plan
 * (F13-AC03). The byte-level stage (unzip/hash/validate) is pure and runs
 * in a Web Worker at the UI layer; only the conflict plan touches the
 * (async, non-blocking) gateway.
 */
export async function inspectBackupZip(
  bytes: Uint8Array,
  options: { gateway?: BusinessGateway; budgets?: BackupBudgets } = {},
): Promise<BackupInspection> {
  const base = await inspectBackupPackage(bytes, { budgets: options.budgets });
  // Never run conflict planning for an invalid package (WR-02).
  const plan = options.gateway && base.valid && base.manifest
    ? await planBackupConflicts(options.gateway, base.manifest)
    : { conflicts: [], additions: 0 };

  return {
    valid: base.valid,
    issues: base.issues,
    manifest: base.manifest,
    conflicts: plan.conflicts,
    additions: plan.additions,
    history: options.gateway && base.valid && base.manifest ? await planBackupHistory(options.gateway, base.manifest, plan.conflicts) : undefined,
    ignoredEntries: base.ignoredEntries,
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
  expectedHistoryFingerprint?: string;
  /**
   * Merge mode: the exact conflict decisions the user confirmed from the
   * inspection report (F-R3-B01). The recheck below binds the current and
   * incoming entity contents as well as their revision numbers;
   * any drift throws RestorePlanExpiredError before any write.
   */
  approvedConflicts?: ApprovedConflict[];
  /**
   * Inspection delegate. Defaults to in-process inspectBackupZip; the UI
   * passes a Worker-backed inspector so unzip/hash/validate stay off the
   * main thread during the mandatory pre-write re-inspection (B-04).
   */
  inspector?: (bytes: Uint8Array, options: { gateway?: BusinessGateway }) => Promise<BackupInspection>;
}

export interface RestoreResult {
  report: RestoreWriteReport;
  inspection: BackupInspection;
  /** Post-restore integrity recheck (dependency graph + counts). */
  integrity: { valid: boolean; issues: string[] };
}

/**
 * Full restore flow: re-inspect (full validation BEFORE any write), enforce
 * merge conflict decisions, then write via the gateway's single-transaction
 * restore — which also rebuilds the search index and runs the integrity
 * verification (dependency graph + replace-mode counts) INSIDE the same
 * rollback boundary. Any failure — writes, index sync, verification, quota —
 * aborts the transaction: old entities, index, taskStates and meta stay
 * intact and no success broadcast is emitted (B-05; TRD §5.5; F13-AC05).
 */
export async function restoreBackupZip(
  gateway: BusinessGateway,
  bytes: Uint8Array,
  options: RestoreOptions,
): Promise<RestoreResult> {
  const inspection = await (options.inspector ?? inspectBackupZip)(bytes, { gateway });
  if (!inspection.valid || !inspection.manifest) {
    throw new BackupInspectionError(inspection.issues);
  }
  const manifest = inspection.manifest;
  if (options.expectedHistoryFingerprint !== undefined && inspection.history?.fingerprint !== options.expectedHistoryFingerprint) {
    throw new RestorePlanExpiredError(["本机版本历史已变化，请重新检查备份"]);
  }

  if (options.mode === "merge") {
    // Recheck before opening a write transaction. A replacement restore can
    // change the row while preserving both its revision and timestamp.
    const approved = options.approvedConflicts ?? [];
    const differences: string[] = [];
    const conflictKey = (conflict: Omit<ApprovedConflict, "resolution">) => [
      conflict.collection, conflict.entityId, conflict.existingRevision, conflict.incomingRevision,
      conflict.existingFingerprint, conflict.incomingFingerprint,
    ].join("/");
    const approvedKeys = new Set(approved.map(conflictKey));
    if (approvedKeys.size !== approved.length) throw new RestorePlanExpiredError(["备份包含重复恢复决议"]);
    const currentKeys = new Set<string>();
    for (const conflict of inspection.conflicts) {
      const key = conflictKey(conflict);
      currentKeys.add(key);
      if (!approvedKeys.has(key)) {
        differences.push(
          `${conflict.collection}/${conflict.entityId}：当前内容与已确认的冲突不一致，请重新检查`,
        );
      }
    }
    for (const a of approved) {
      if (!currentKeys.has(conflictKey(a))) {
        differences.push(`${a.collection}/${a.entityId}：恢复决议对应的冲突已不存在或已变化`);
      }
    }
    if (differences.length > 0) {
      throw new RestorePlanExpiredError(differences);
    }
  }

  const report = await gateway.restoreEntities({ ...emptyEntityCollection(), ...manifest.entities }, {
    mode: options.mode,
    approvedConflicts: options.approvedConflicts,
    versions: backupVersions(manifest),
    expectedHistoryFingerprint: inspection.history?.fingerprint,
  });

  // Reaching this line means the transaction committed WITH a passing
  // verification; failures above throw RestoreIntegrityError instead.
  return {
    report,
    inspection,
    integrity: { valid: true, issues: [] },
  };
}
