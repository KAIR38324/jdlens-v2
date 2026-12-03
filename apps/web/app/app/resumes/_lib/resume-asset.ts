import { validateVersionedSchema } from "@jdlens/contract-client";
import type { CustomResume, Resume, ResumeVariant } from "@jdlens/contract-client/generated/current";
import { computeCompleteness } from "@jdlens/domain";
import type { BusinessGateway, CreateResult, UpdateResult } from "@jdlens/local-data";

/** Asset identity comes from the collection read, never from a shared parent FK. */
export type ResumeAsset =
  | { kind: "master"; collection: "resumes"; entity: Resume }
  | { kind: "variant"; collection: "resumeVariants"; entity: ResumeVariant }
  | { kind: "custom"; collection: "customResumes"; entity: CustomResume };
export type ResumeAssetData = ResumeAsset["entity"];
export type ResumeEditableContent = Pick<Resume, "content" | "presentation">;
type AssetGateway = Pick<BusinessGateway, "get" | "update" | "create">;
type AssetSaveResult = Exclude<UpdateResult<ResumeAssetData>, { status: "ok" }>
  | (Extract<UpdateResult<ResumeAssetData>, { status: "ok" }> & { asset: ResumeAsset });

function checked<T extends ResumeAssetData>(title: string, value: unknown): T {
  const meta = (value as { meta?: { schemaVersion?: string } } | null)?.meta;
  if (!meta?.schemaVersion || (title === "CustomResume" && meta.schemaVersion !== "2.1.0") ||
      !validateVersionedSchema(meta.schemaVersion, title, value).valid) {
    throw new Error("简历资产未通过对应版本校验");
  }
  // Gateway legacy collection types are structural. Narrow only after checking
  // the exact generated schema; derived assets are never asserted as Resume.
  return structuredClone(value) as T;
}

export async function loadResumeAsset(gateway: Pick<AssetGateway, "get">, id: string): Promise<ResumeAsset | null> {
  const master = await gateway.get("resumes", id);
  if (master) return { kind: "master", collection: "resumes", entity: checked<Resume>("Resume", master) };
  const variant = await gateway.get("resumeVariants", id);
  if (variant) return { kind: "variant", collection: "resumeVariants", entity: checked<ResumeVariant>("ResumeVariant", variant) };
  const custom = await gateway.get("customResumes", id);
  return custom ? { kind: "custom", collection: "customResumes", entity: checked<CustomResume>("CustomResume", custom) } : null;
}

/** Bind the draft to the exact saved asset that it was edited from. */
export async function saveResumeAsset(gateway: Pick<AssetGateway, "update">, asset: ResumeAsset, draft: ResumeAssetData): Promise<AssetSaveResult> {
  if (draft.meta.id !== asset.entity.meta.id || draft.meta.revision !== asset.entity.meta.revision) {
    throw new Error("简历的编辑起点已改变，请重新载入");
  }
  if (asset.kind === "master") {
    const input = checked<Resume>("Resume", { ...draft, completeness: computeCompleteness(draft.content) });
    const result = await gateway.update("resumes", input, asset.entity);
    if (result.status !== "ok") return result;
    const entity = checked<Resume>("Resume", result.entity);
    return { ...result, entity, asset: { ...asset, entity } };
  }
  if (asset.kind === "variant") {
    const result = await gateway.update("resumeVariants", checked<ResumeVariant>("ResumeVariant", draft), asset.entity);
    if (result.status !== "ok") return result;
    const entity = checked<ResumeVariant>("ResumeVariant", result.entity);
    return { ...result, entity, asset: { ...asset, entity } };
  }
  const result = await gateway.update("customResumes", checked<CustomResume>("CustomResume", draft), asset.entity);
  if (result.status !== "ok") return result;
  const entity = checked<CustomResume>("CustomResume", result.entity);
  return { ...result, entity, asset: { ...asset, entity } };
}

/** Explicit conflict copy keeps the real collection and all creation provenance. */
export async function createResumeAssetCopy(gateway: Pick<AssetGateway, "create">, asset: ResumeAsset, draft: ResumeAssetData, id: string): Promise<CreateResult<ResumeAssetData>> {
  const input = structuredClone(draft);
  input.meta.id = id;
  input.name = `${draft.name.slice(0, 193)}（冲突副本）`;
  if (asset.kind === "master") {
    const result = await gateway.create("resumes", checked<Resume>("Resume", { ...input, completeness: computeCompleteness(input.content) }));
    return result.status === "created" ? { ...result, entity: checked<Resume>("Resume", result.entity) } : result;
  }
  if (asset.kind === "variant") {
    const result = await gateway.create("resumeVariants", checked<ResumeVariant>("ResumeVariant", input));
    return result.status === "created" ? { ...result, entity: checked<ResumeVariant>("ResumeVariant", result.entity) } : result;
  }
  const result = await gateway.create("customResumes", checked<CustomResume>("CustomResume", { ...input, resultId: id }));
  return result.status === "created" ? { ...result, entity: checked<CustomResume>("CustomResume", result.entity) } : result;
}

export function appendResumeExportRecord<T extends ResumeAssetData>(entity: T, exportedAt: string): T {
  if (!("exportHistory" in entity)) return entity;
  return { ...entity, exportHistory: [...entity.exportHistory, { exportedAt, format: "pdf" as const }].slice(-100) };
}

/** Read fresh before appending history; CAS still detects a write during this operation. */
export async function recordResumeAssetExport(gateway: Pick<AssetGateway, "get" | "update">, asset: ResumeAsset, exportedAt: string): Promise<UpdateResult<ResumeAssetData> | null> {
  if (asset.kind === "master") return null; // The master schema has no exportHistory.
  const id = asset.entity.meta.id;
  if (asset.kind === "custom") {
    const current = await gateway.get("customResumes", id);
    if (!current) return { status: "not-found", entityId: id };
    const entity = checked<CustomResume>("CustomResume", current);
    return saveResumeAsset(gateway, { ...asset, entity }, appendResumeExportRecord(entity, exportedAt));
  }
  const current = await gateway.get("resumeVariants", id);
  if (!current) return { status: "not-found", entityId: id };
  const entity = checked<ResumeVariant>("ResumeVariant", current);
  return saveResumeAsset(gateway, { ...asset, entity }, appendResumeExportRecord(entity, exportedAt));
}
