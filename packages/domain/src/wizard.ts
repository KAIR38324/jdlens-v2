/**
 * Master-resume wizard domain rules (F02).
 *
 * Pure functions only: draft factory, field-level validation, completeness
 * scoring and the draft -> Resume completion mapping. No React, HTTP or
 * IndexedDB here; persistence lives in @jdlens/local-data taskStates.
 */

import type {
  PartialDate,
  Resume,
  ResumeContent,
  WizardDraft,
} from "@jdlens/contract-client/generated";

/** The seven wizard steps (F02). `index` doubles as WizardDraft.currentStep. */
export const WIZARD_STEPS = [
  { id: "basics", index: 0, labelKey: "wizard.steps.basics" },
  { id: "work", index: 1, labelKey: "wizard.steps.work" },
  { id: "projects", index: 2, labelKey: "wizard.steps.projects" },
  { id: "education", index: 3, labelKey: "wizard.steps.education" },
  { id: "skills", index: 4, labelKey: "wizard.steps.skills" },
  { id: "extra", index: 5, labelKey: "wizard.steps.extra" },
  { id: "finish", index: 6, labelKey: "wizard.steps.finish" },
] as const;

export type WizardStepId = (typeof WIZARD_STEPS)[number]["id"];

export const WIZARD_STEP_COUNT = WIZARD_STEPS.length;

export type WizardIssueCode = "required" | "date-conflict" | "duplicate" | "empty-entry";

export interface WizardIssue {
  /** RFC-6901-style pointer into ResumeContent, e.g. "/work/0/endDate". */
  fieldPath: string;
  code: WizardIssueCode;
  message: string;
  /** Step the issue belongs to, so the finish page can deep-link back. */
  step: WizardStepId;
}

export function emptyResumeContent(): ResumeContent {
  return {
    basics: { fullName: "", summary: "" },
    work: [],
    projects: [],
    education: [],
    skills: [],
  };
}

export interface CreateWizardDraftOptions {
  taskId?: string;
  masterResumeName?: string;
  language?: WizardDraft["language"];
  templateId?: string;
  paper?: WizardDraft["paper"];
  /** TTL for the persisted taskStates row; default 30 days from `now`. */
  expiresAt?: string;
}

/** A fresh, schema-valid WizardDraft (ids are UUID v4 by default). */
export function createWizardDraft(now: string, options: CreateWizardDraftOptions = {}): WizardDraft {
  const expires =
    options.expiresAt ?? new Date(Date.parse(now) + 30 * 24 * 60 * 60 * 1000).toISOString();
  return {
    taskId: options.taskId ?? crypto.randomUUID(),
    masterResumeName: options.masterResumeName ?? "",
    language: options.language ?? "zh-CN",
    templateId: options.templateId ?? "",
    paper: options.paper ?? "A4",
    currentStep: 0,
    content: emptyResumeContent(),
    expiresAt: expires,
    updatedAt: now,
  };
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

type Entry = ResumeContent["work"][number];

/** Comparable tuple for PartialDate; missing month/day compare as earliest. */
function partialDateKey(date: PartialDate): number {
  return date.year * 10000 + (date.month ?? 1) * 100 + (date.day ?? 1);
}

function isBlank(value: string | null | undefined): boolean {
  return !value || value.trim().length === 0;
}

function entryIssues(
  entries: readonly Entry[],
  section: "work" | "projects" | "education",
  step: WizardStepId,
  issues: WizardIssue[],
): void {
  entries.forEach((entry, index) => {
    const bulletsBlank = entry.bullets.every((b) => isBlank(b));
    if (isBlank(entry.title) && isBlank(entry.subtitle) && bulletsBlank) {
      issues.push({
        fieldPath: `/${section}/${index}/title`,
        code: "empty-entry",
        message: "这条经历没有任何内容，请填写或删除",
        step,
      });
    }
    if (entry.startDate && entry.endDate && !entry.current) {
      if (partialDateKey(entry.startDate) > partialDateKey(entry.endDate)) {
        issues.push({
          fieldPath: `/${section}/${index}/endDate`,
          code: "date-conflict",
          message: "结束时间早于开始时间",
          step,
        });
      }
    }
  });
}

/**
 * Field-level wizard validation (F02: 日期冲突、重复技能、空经历和必填缺失).
 * An empty work section is NOT an error — the user may declare 暂无工作经历
 * (F02-AC04), which the UI confirms explicitly.
 */
export function validateWizardContent(content: ResumeContent): WizardIssue[] {
  const issues: WizardIssue[] = [];

  if (isBlank(content.basics.fullName)) {
    issues.push({
      fieldPath: "/basics/fullName",
      code: "required",
      message: "姓名为必填项",
      step: "basics",
    });
  }

  entryIssues(content.work, "work", "work", issues);
  entryIssues(content.projects, "projects", "projects", issues);
  entryIssues(content.education, "education", "education", issues);

  if (content.education.length === 0) {
    issues.push({
      fieldPath: "/education",
      code: "required",
      message: "至少需要一条教育经历",
      step: "education",
    });
  }

  if (content.skills.length === 0) {
    issues.push({
      fieldPath: "/skills",
      code: "required",
      message: "至少需要一个技能或技能组",
      step: "skills",
    });
  }
  const seenSkills = new Map<string, number>();
  content.skills.forEach((skill, index) => {
    const key = skill.title.trim().toLowerCase();
    if (key.length === 0) {
      if (skill.bullets.every((b) => isBlank(b)) && isBlank(skill.subtitle)) {
        issues.push({
          fieldPath: `/skills/${index}/title`,
          code: "empty-entry",
          message: "这个技能条目没有任何内容，请填写或删除",
          step: "skills",
        });
      }
      return;
    }
    const first = seenSkills.get(key);
    if (first !== undefined) {
      issues.push({
        fieldPath: `/skills/${index}/title`,
        code: "duplicate",
        message: `与第 ${first + 1} 个技能重复`,
        step: "skills",
      });
    } else {
      seenSkills.set(key, index);
    }
  });

  return issues;
}

/** Issues that block creating the master resume on the finish step. */
export function blockingWizardIssues(content: ResumeContent): WizardIssue[] {
  return validateWizardContent(content).filter(
    (issue) => issue.code === "required" || issue.code === "date-conflict",
  );
}

/** True when the user declared 暂无工作经历 (F02-AC04 campus-first structure). */
export function isCampusFirstStructure(content: ResumeContent): boolean {
  return content.work.length === 0;
}

// ---------------------------------------------------------------------------
// Completeness (documented heuristic; 2-decimal clamp)
// ---------------------------------------------------------------------------

/**
 * Completeness weights (sum = 1.0):
 *   fullName 0.15, contact (email or phone) 0.10, summary 0.10,
 *   work (or campus-first projects) 0.20, projects 0.10,
 *   education 0.15, skills 0.15, extras 0.05.
 */
export function computeCompleteness(content: ResumeContent): number {
  let score = 0;
  if (!isBlank(content.basics.fullName)) score += 0.15;
  if (!isBlank(content.basics.email) || !isBlank(content.basics.phone)) score += 0.1;
  if (!isBlank(content.basics.summary)) score += 0.1;
  if (content.work.length > 0) score += 0.2;
  else if (content.projects.length > 0) score += 0.2; // campus-first structure
  if (content.projects.length > 0) score += 0.1;
  if (content.education.length > 0) score += 0.15;
  if (content.skills.length > 0) score += 0.15;
  const extras =
    (content.certifications?.length ?? 0) +
    (content.awards?.length ?? 0) +
    (content.languages?.length ?? 0) +
    (content.customSections?.length ?? 0);
  if (extras > 0) score += 0.05;
  return Math.min(1, Math.round(score * 100) / 100);
}

// ---------------------------------------------------------------------------
// Completion: WizardDraft -> Resume (single master, created by the gateway)
// ---------------------------------------------------------------------------

/** Default section order; custom sections keep their own sectionId. */
export function defaultSectionOrder(content: ResumeContent): string[] {
  const base = ["work", "projects", "education", "skills", "certifications", "awards", "languages"];
  const custom = (content.customSections ?? []).map((section) => section.sectionId);
  return [...base, ...custom];
}

export interface WizardCompletionInput {
  draft: WizardDraft;
  /** ISO timestamp stamped onto meta.createdAt/updatedAt candidates. */
  now: string;
  /** New resume id; defaults to crypto.randomUUID(). */
  id?: string;
  schemaVersion?: string;
}

/**
 * Maps a confirmed wizard draft to a complete, schema-shaped Resume. The
 * gateway still stamps revision/timestamps and validates against the frozen
 * schema before persisting; the completion transaction must create exactly
 * one Resume (F02-AC06).
 */
export function wizardDraftToResume(input: WizardCompletionInput): Resume {
  const { draft } = input;
  const content: ResumeContent = {
    ...draft.content,
    basics: { ...draft.content.basics },
  };
  return {
    meta: {
      id: input.id ?? crypto.randomUUID(),
      schemaVersion: input.schemaVersion ?? "2.0.0",
      revision: 0, // gateway stamps revision=1 on create
      createdAt: input.now,
      updatedAt: input.now,
      archivedAt: null,
    },
    name: draft.masterResumeName,
    language: draft.language,
    targetRoles: (content.targetRoles ?? []) as Resume["targetRoles"],
    content,
    presentation: {
      templateId: draft.templateId,
      paper: draft.paper,
      appearance: {},
      sectionOrder: defaultSectionOrder(content),
      hiddenSections: [],
    },
    completeness: computeCompleteness(content),
    warnings: [],
    lastCheckedAt: null,
    status: "active",
  };
}
