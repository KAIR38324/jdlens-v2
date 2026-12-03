import { isResumeVersion, RESUME_HISTORY_FORMAT, type ResumeVersion } from "@jdlens/contract-client/resume-history";
import type { CustomResume, Resume, ResumeVariant } from "@jdlens/contract-client/generated/current";
import { canonicalStringify, type EntityCollection } from "@jdlens/domain";
import { DEFAULT_BACKUP_BUDGETS } from "./backup-archive.js";

export type ResumeVersionOwner = ResumeVersion["owner"];
export type VersionedResume = Resume | ResumeVariant | CustomResume;

export class ResumeHistoryError extends Error {
  constructor(readonly code: "disabled" | "changed" | "missing" | "invalid" | "capacity", message: string) {
    super(message);
    this.name = "ResumeHistoryError";
  }
}

export function historyOwnerKey(owner: { collection: string; id: string }): string {
  return `${owner.collection}/${owner.id}`;
}

export function verifyHistoryOwners(entities: Partial<EntityCollection>, versions: ResumeVersion[]): string[] {
  const owners = new Set(["resumes", "resumeVariants", "customResumes"].flatMap(collection =>
    (entities[collection as ResumeVersionOwner["collection"]] ?? []).map(entity => historyOwnerKey({ collection, id: entity.meta.id })),
  ));
  const ids = new Set<string>();
  const issues: string[] = [];
  for (const version of versions) {
    if (!isResumeVersion(version)) { issues.push("无效的简历历史版本"); continue; }
    if (ids.has(version.meta.id)) issues.push(`重复的简历历史版本 ${version.meta.id}`);
    if (!owners.has(historyOwnerKey(version.owner))) issues.push(`简历历史缺少所属简历 ${historyOwnerKey(version.owner)}`);
    ids.add(version.meta.id);
  }
  return issues;
}

export function captureResumeVersion(owner: ResumeVersionOwner, resume: VersionedResume, at: string, label?: string): ResumeVersion {
  const candidate: unknown = {
    meta: { id: crypto.randomUUID(), schemaVersion: RESUME_HISTORY_FORMAT, revision: 1, createdAt: at, updatedAt: at, archivedAt: null },
    owner,
    ...(label === undefined ? { kind: "before-restore" } : { kind: "named", label: label.trim() }),
    capturedRevision: resume.meta.revision,
    snapshotSchemaVersion: resume.meta.schemaVersion,
    snapshot: { content: resume.content, presentation: resume.presentation },
  };
  if (!isResumeVersion(candidate)) throw new ResumeHistoryError("invalid", "请确认版本名称及当前稿件可保存，再保存版本。名称须为 1 至 200 个字符。");
  return candidate;
}

/** The manifest embeds the collection as well as storing one JSON member for it. */
export function checkHistoryCapacity(entities: EntityCollection, versions: ResumeVersion[]): void {
  const encode = new TextEncoder();
  const manifestBodyBytes = encode.encode(canonicalStringify({ ...entities, resumeVersions: versions })).length;
  // Reserve for the manifest fields outside entities (including 12 hashes).
  if (manifestBodyBytes > DEFAULT_BACKUP_BUDGETS.maxEntryBytes - 4 * 1024) {
    throw new ResumeHistoryError("capacity", "完整备份已接近单文件容量上限。请先备份并管理已有版本，再保存或恢复。");
  }
}
