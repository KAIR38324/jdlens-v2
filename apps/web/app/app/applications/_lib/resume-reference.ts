import type { Application } from "@jdlens/contract-client/generated/current";
import { validateVersionedSchema } from "@jdlens/contract-client";
import { linkApplicationCustomResume } from "@jdlens/domain";
import type { BusinessGateway } from "@jdlens/local-data";
import { checkedCustomResume } from "../../resumes/_lib/custom-resume";

/** Read the chosen live asset again; always build the complete formal snapshot. */
export function checkedApplication(value: unknown): Application {
  const version = (value as { meta?: { schemaVersion?: string } } | null)?.meta?.schemaVersion;
  if (!version || !validateVersionedSchema(version, "Application", value).valid) throw new Error("投递记录未通过对应版本校验");
  return structuredClone(value) as Application;
}
export async function selectApplicationResume(gateway: Pick<BusinessGateway, "get">, value: unknown, choice: "custom" | "variant" | "none", id: string, now: string): Promise<Application> {
  const app = checkedApplication(value);
  const base: Application = { ...app, meta: { ...app.meta, schemaVersion: "2.1.0" }, customResumeId: null, resumeVariantId: null, linkedAssetSnapshots: app.linkedAssetSnapshots.filter(snapshot => snapshot.assetType !== "resumeVariant") as Application["linkedAssetSnapshots"] };
  delete base.customResumeSnapshot;
  if (choice === "none") return base;
  if (choice === "custom") {
    const resume = await gateway.get("customResumes", id);
    if (!resume) throw new Error("自定义简历已删除，请重新选择");
    return linkApplicationCustomResume(base, checkedCustomResume(resume), now);
  }
  const variant = await gateway.get("resumeVariants", id);
  if (!variant || variant.meta.archivedAt !== null) throw new Error("定向简历不存在或已归档，请重新选择");
  const title = typeof variant.name === "string" ? variant.name : "定向简历";
  return { ...base, resumeVariantId: id, linkedAssetSnapshots: [...base.linkedAssetSnapshots, { assetType: "resumeVariant", assetId: id, deleted: false, title, company: null, capturedAt: now }] as Application["linkedAssetSnapshots"] };
}
