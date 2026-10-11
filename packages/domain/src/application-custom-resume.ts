import type { Application, CustomResume } from "@jdlens/contract-client/generated/current";

/** A live custom link and its independent readable delivery snapshot. */
export function linkApplicationCustomResume(application: Application, resume: CustomResume, now: string): Application {
  if (application.resumeVariantId) throw new Error("Clear the live variant before selecting a custom resume");
  if (resume.meta.archivedAt !== null) throw new Error("Cannot select an archived custom resume");
  return {
    ...structuredClone(application),
    meta: { ...application.meta, schemaVersion: "2.1.0" },
    customResumeId: resume.meta.id,
    customResumeSnapshot: { assetId: resume.meta.id, deleted: false, capturedAt: now, resume: structuredClone(resume) },
  };
}
