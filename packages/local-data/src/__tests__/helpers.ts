/**
 * Test helpers: minimal contract-valid entity builders (required fields
 * verified against packages/contracts/schemas/v2). The fake IndexedDB global
 * is installed by ./setup.ts via vitest setupFiles.
 */
import type { Activity, EntityMeta, Resume } from "@jdlens/domain";

export const FIXED_NOW = "2026-01-01T00:00:00.000Z";

export function uniqueDbName(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function makeMeta(overrides: Partial<EntityMeta> = {}): EntityMeta {
  return {
    id: crypto.randomUUID(),
    schemaVersion: "2.0.0",
    revision: 0,
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    archivedAt: null,
    ...overrides,
  };
}

/**
 * Minimal valid Resume per frozen Resume.schema.json (required: meta, name,
 * language, targetRoles, content, presentation, completeness, warnings,
 * lastCheckedAt, status). The domain Resume type is structural/minimal, so
 * the full contract shape is cast at the boundary.
 */
export function makeResume(overrides: Record<string, unknown> = {}): Resume {
  return {
    meta: makeMeta(),
    name: "母版简历",
    language: "zh-CN",
    targetRoles: ["后端工程师"],
    content: {
      basics: { fullName: "张三", summary: "" },
      work: [],
      projects: [],
      education: [],
      skills: [],
    },
    presentation: {
      templateId: "classic",
      paper: "A4",
      appearance: {},
      sectionOrder: [],
      hiddenSections: [],
    },
    completeness: 0,
    warnings: [],
    lastCheckedAt: null,
    status: "active",
    ...overrides,
  } as Resume;
}

/** Minimal valid Activity per frozen Activity.schema.json. */
export function makeActivity(overrides: Record<string, unknown> = {}): Activity {
  return {
    meta: makeMeta(),
    type: "entity.created",
    message: "created a resume",
    entityType: "resumes",
    entityId: null,
    ...overrides,
  } as Activity;
}
