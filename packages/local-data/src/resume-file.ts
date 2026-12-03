import { ENTITY_COLLECTION_KEYS, type EntityCollection } from "@jdlens/domain";

export const RESUME_FILE_COLLECTIONS = ["resumes", "resumeVariants", "customResumes"] as const;
export type ResumeFileCollection = (typeof RESUME_FILE_COLLECTIONS)[number];
export type ResumeFileDependencyAction = "add" | "copy" | "reuse";

export interface ResumeFileImportPlan {
  collection: ResumeFileCollection;
  primary: "add" | "copy";
  parent: ResumeFileDependencyAction | null;
  jd: ResumeFileDependencyAction | null;
}

/** A single asset and its exact required dependencies, in an ordinary BackupPackage. */
export function resumeFileCollection(entities: EntityCollection): ResumeFileCollection {
  const { resumes, resumeVariants, customResumes, jds } = entities;
  const parent = resumes[0];
  if (resumes.length === 1 && parent && !ENTITY_COLLECTION_KEYS.some(
    key => key !== "jds" && !RESUME_FILE_COLLECTIONS.some(collection => collection === key) && entities[key].length > 0,
  )) {
    const variant = resumeVariants[0];
    const custom = customResumes[0];
    if (!resumeVariants.length && !customResumes.length && !jds.length) return "resumes";
    if (resumeVariants.length === 1 && !customResumes.length && jds.length === 1 &&
        variant?.parentResumeId === parent.meta.id && variant.targetJdId === jds[0]?.meta.id) return "resumeVariants";
    if (customResumes.length === 1 && !resumeVariants.length && !jds.length &&
        custom?.parentResumeId === parent.meta.id && custom.resultId === custom.meta.id) return "customResumes";
  }
  throw new Error("文件须包含一份简历及其必需来源。整库备份可在「数据中心」恢复。");
}
