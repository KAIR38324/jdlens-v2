import type { Application as CurrentApplication, CustomResume as GeneratedCustomResume } from "@jdlens/contract-client/generated/current";

export type CustomResume = GeneratedCustomResume;

/**
 * Minimal structural entity types for @jdlens/domain.
 *
 * These mirror only the fields the domain logic actually reads from the
 * frozen v2 JSON Schemas (packages/contracts/schemas/v2). They are NOT a
 * replacement for the generated contract types; once
 * `@jdlens/contract-client` ships its generated typings, callers may pass
 * those objects directly — they are structurally assignable to these types.
 */

export interface EntityMeta {
  id: string;
  schemaVersion: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface BaseEntity {
  meta: EntityMeta;
}

export interface Resume extends BaseEntity {
  name: string;
  language?: string;
  targetRoles?: string[];
}

export interface ResumeVariant extends BaseEntity {
  parentResumeId: string;
  targetJdId: string;
  name?: string;
}

export interface JD extends BaseEntity {
  title: string;
  company: string;
}

export interface LinkedAssetSnapshot {
  assetType: "jd" | "resumeVariant" | "unknown";
  assetId: string;
  deleted: boolean;
  title: string;
  company: string | null;
  capturedAt: string;
}

export interface Application extends BaseEntity, Pick<CurrentApplication, "customResumeId" | "customResumeSnapshot"> {
  company: string;
  position: string;
  status?: string;
  jdId: string | null;
  resumeVariantId: string | null;
  linkedAssetSnapshots?: LinkedAssetSnapshot[];
}

export interface ApplicationEvent extends BaseEntity {
  applicationId: string;
  type?: string;
  occurredAt?: string;
  fromStatus?: string | null;
  toStatus?: string | null;
}

export interface Question extends BaseEntity {
  jdId: string | null;
  mockInterviewSessionId: string | null;
}

export interface SelfIntroDraft extends BaseEntity {
  resumeId: string;
  jdId: string | null;
}

export interface MockInterviewSession extends BaseEntity {
  jdId: string;
  resumeId: string;
  applicationId: string | null;
}

export interface Activity extends BaseEntity {
  type?: string;
  entityId?: string | null;
}

export interface ViewConfig extends BaseEntity {
  scope?: string;
}

/** Current business collections; legacy packages carry the original ten. */
export interface EntityCollection {
  customResumes: CustomResume[];
  resumes: Resume[];
  resumeVariants: ResumeVariant[];
  jds: JD[];
  applications: Application[];
  applicationEvents: ApplicationEvent[];
  questions: Question[];
  selfIntroDrafts: SelfIntroDraft[];
  mockInterviewSessions: MockInterviewSession[];
  activities: Activity[];
  viewConfigs: ViewConfig[];
}

export type EntityCollectionKey = keyof EntityCollection;

export const ENTITY_COLLECTION_KEYS: readonly EntityCollectionKey[] = [
  "resumes",
  "resumeVariants",
  "jds",
  "applications",
  "applicationEvents",
  "questions",
  "selfIntroDrafts",
  "mockInterviewSessions",
  "activities",
  "viewConfigs",
  "customResumes",
];

/** Original collection/file closed set, preserved for 2.0 packages. */
export const LEGACY_ENTITY_COLLECTION_KEYS = ENTITY_COLLECTION_KEYS.filter(key => key !== "customResumes");

/** Collection key -> frozen JSON Schema title. */
export const COLLECTION_SCHEMA_TITLES: Readonly<Record<EntityCollectionKey, string>> = {
  customResumes: "CustomResume",
  resumes: "Resume",
  resumeVariants: "ResumeVariant",
  jds: "JD",
  applications: "Application",
  applicationEvents: "ApplicationEvent",
  questions: "Question",
  selfIntroDrafts: "SelfIntroDraft",
  mockInterviewSessions: "MockInterviewSession",
  activities: "Activity",
  viewConfigs: "ViewConfig",
};

export function emptyEntityCollection(): EntityCollection {
  return {
    customResumes: [],
    resumes: [],
    resumeVariants: [],
    jds: [],
    applications: [],
    applicationEvents: [],
    questions: [],
    selfIntroDrafts: [],
    mockInterviewSessions: [],
    activities: [],
    viewConfigs: [],
  };
}
