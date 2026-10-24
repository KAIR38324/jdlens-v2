/**
 * PDF/DOCX import review domain rules (F03).
 *
 * Pure functions only: the ImportTask stage machine, client-side file
 * preflight, review-model construction (blocks + structure result → draft +
 * fragments), fragment decisions, verifiable sourceText evidence resolution
 * and the commit-time mapping to a single master Resume. No React, HTTP or
 * IndexedDB here; persistence lives in @jdlens/local-data taskStates
 * (kind "importTask").
 */

import type {
  EvidenceRef,
  Resume,
  ResumeContent,
  ResumeStructureResult,
  TextBlock,
} from "@jdlens/contract-client/generated";
import type { ImportSourceResult as FileParseResult, ResumeImportTask as ImportTask } from '@jdlens/contract-client/markdown';
import {
  blockingWizardIssues,
  computeCompleteness,
  defaultSectionOrder,
  emptyResumeContent,
  type WizardIssue,
} from "./wizard.js";

export type ImportStage = ImportTask["stage"];
export type FragmentDecision = ImportTask["unclassifiedFragmentDecisions"][number];

/** One unclassified fragment under review (never silently dropped, F03-AC04). */
export interface ReviewFragment {
  fragmentId: string;
  text: string;
  sourceBlockIds: string[];
}

// ---------------------------------------------------------------------------
// Client-side file preflight (before ANY read of the file, F03 输入限制)
// ---------------------------------------------------------------------------

export const IMPORT_FILE_MAX_BYTES = 10 * 1024 * 1024;

export const IMPORT_ACCEPTED_FILE_EXTENSIONS = [".pdf", ".docx", '.md', '.markdown'] as const;

export const IMPORT_ACCEPTED_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export type ImportPreflightErrorCode =
  | "PARSE_FILE_UNSUPPORTED"
  | "VALIDATION_UNSUPPORTED_MEDIA_TYPE"
  | "VALIDATION_PAYLOAD_TOO_LARGE";

export interface ImportPreflightInput {
  fileName: string;
  /** Browser-reported MIME (File.type); may be "" when the OS provides none. */
  mimeType: string;
  /** File.size — checked before the file content is ever read. */
  sizeBytes: number;
}

export type ImportPreflightResult =
  | { ok: true }
  | { ok: false; code: ImportPreflightErrorCode; message: string };

/**
 * Extension + MIME + size preflight. The server still runs its own
 * magic-number check (PRD F03: 文件名、MIME、魔数三重校验); an empty MIME is
 * tolerated here because some browsers report none — the server remains the
 * authority. Any rejection is a structured error and no request is sent.
 */
export function preflightImportFileMeta(input: ImportPreflightInput): ImportPreflightResult {
  const lower = input.fileName.toLowerCase();
  const extensionOk = IMPORT_ACCEPTED_FILE_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!extensionOk) {
    return {
      ok: false,
      code: "PARSE_FILE_UNSUPPORTED",
      message: "仅支持 PDF、DOCX 或 Markdown 文件（.pdf / .docx / .md / .markdown）。",
    };
  }
  if (
    input.mimeType.length > 0 &&
    !(/\.(md|markdown)$/iu.test(lower)
      ? ['text/markdown', 'text/x-markdown', 'text/plain', 'application/octet-stream'].includes(input.mimeType)
      : (IMPORT_ACCEPTED_MIME_TYPES as readonly string[]).includes(input.mimeType))
  ) {
    return {
      ok: false,
      code: "VALIDATION_UNSUPPORTED_MEDIA_TYPE",
      message: `文件的媒体类型（${input.mimeType}）与所选简历格式不符，请检查文件。`,
    };
  }
  if (input.sizeBytes < 1) {
    return {
      ok: false,
      code: "PARSE_FILE_UNSUPPORTED",
      message: "文件是空的（0 字节），请重新导出后再试。",
    };
  }
  if (input.sizeBytes > IMPORT_FILE_MAX_BYTES) {
    return {
      ok: false,
      code: "VALIDATION_PAYLOAD_TOO_LARGE",
      message: `文件超过 10MB 上限（当前 ${(input.sizeBytes / 1024 / 1024).toFixed(1)}MB）。`,
    };
  }
  return { ok: true };
}

// ---------------------------------------------------------------------------
// ImportTask stage machine (TRD §6.3: stages are fixed by the frozen contract)
// ---------------------------------------------------------------------------

/**
 * Legal stage transitions. Terminal stages (completed/cancelled) have no
 * exits; `failed` may retry the parse (uploading, in-session only — the File
 * reference cannot survive a reload) or the AI structuring (structuring,
 * blocks are persisted so no file is needed).
 */
const LEGAL_IMPORT_TRANSITIONS: Readonly<Record<ImportStage, readonly ImportStage[]>> = {
  selected: ["uploading", "failed", "cancelled"],
  uploading: ["extracting", "failed", "cancelled"],
  extracting: ["structuring", "reviewing", "failed", "cancelled"],
  structuring: ["reviewing", "failed", "cancelled"],
  reviewing: ["committing", "structuring", "failed", "cancelled"],
  committing: ["completed", "reviewing", "failed", "cancelled"],
  // failed exits: retry parse (uploading, in-session — the File reference
  // cannot survive a reload), retry AI structuring (blocks are persisted),
  // fall back to manual classification (reviewing) with the parsed text, or
  // cancel the import outright.
  failed: ["uploading", "structuring", "reviewing", "cancelled"],
  completed: [],
  cancelled: [],
  unknown: [],
};

/** Stages shown in the pipeline UI, in order (terminal states excluded). */
export const IMPORT_PIPELINE_STAGES = [
  "selected",
  "uploading",
  "extracting",
  "structuring",
  "reviewing",
  "committing",
  "completed",
] as const;

export class IllegalImportStageTransitionError extends Error {
  constructor(
    readonly from: ImportStage,
    readonly to: ImportStage,
  ) {
    super(`Illegal ImportTask stage transition: ${from} -> ${to}`);
    this.name = "IllegalImportStageTransitionError";
  }
}

export function canTransitionImportStage(from: ImportStage, to: ImportStage): boolean {
  return LEGAL_IMPORT_TRANSITIONS[from].includes(to);
}

export interface ImportTransitionPatch {
  now: string;
  progress?: number;
  error?: ImportTask["error"];
  parseResult?: ImportTask["parseResult"];
  structureResult?: ImportTask["structureResult"];
  reviewDraft?: ImportTask["reviewDraft"];
  unclassifiedFragmentDecisions?: ImportTask["unclassifiedFragmentDecisions"];
}

/** Pure stage transition; throws IllegalImportStageTransitionError on illegal moves. */
export function transitionImportTask(
  task: ImportTask,
  to: ImportStage,
  patch: ImportTransitionPatch,
): ImportTask {
  if (!canTransitionImportStage(task.stage, to)) {
    throw new IllegalImportStageTransitionError(task.stage, to);
  }
  const progress = patch.progress ?? task.progress;
  if (progress < 0 || progress > 1) {
    throw new Error(`ImportTask progress out of range: ${progress}`);
  }
  return {
    ...task,
    stage: to,
    progress,
    updatedAt: patch.now,
    error: patch.error !== undefined ? patch.error : to === "failed" ? task.error : null,
    parseResult: patch.parseResult !== undefined ? patch.parseResult : task.parseResult,
    structureResult:
      patch.structureResult !== undefined ? patch.structureResult : task.structureResult,
    reviewDraft: patch.reviewDraft !== undefined ? patch.reviewDraft : task.reviewDraft,
    unclassifiedFragmentDecisions:
      patch.unclassifiedFragmentDecisions !== undefined
        ? patch.unclassifiedFragmentDecisions
        : task.unclassifiedFragmentDecisions,
  };
}

export interface CreateImportTaskOptions {
  taskId?: string;
  /** TTL for the persisted taskStates row; default 7 days from `now`. */
  expiresAt?: string;
}

/** A fresh, schema-valid ImportTask in stage `selected`. */
export function createImportTask(now: string, options: CreateImportTaskOptions = {}): ImportTask {
  const expires =
    options.expiresAt ?? new Date(Date.parse(now) + 7 * 24 * 60 * 60 * 1000).toISOString();
  return {
    taskId: options.taskId ?? crypto.randomUUID(),
    stage: "selected",
    progress: 0,
    parseResult: null,
    structureResult: null,
    reviewDraft: null,
    unclassifiedFragmentDecisions: [],
    error: null,
    expiresAt: expires,
    updatedAt: now,
  };
}

// ---------------------------------------------------------------------------
// Review model: parse blocks + optional AI structure result → draft/fragments
// ---------------------------------------------------------------------------

/**
 * Builds the review model shown in the proofreading UI.
 * - With an AI structure result: its draft, its unclassified fragments.
 * - Without AI (not configured / failed / skipped): an empty draft and EVERY
 *   parsed block as a pending fragment, so no extracted text is ever dropped
 *   on the manual path (F03 异常: AI 结构化失败仍展示原文).
 */
export function buildReviewModel(
  parseResult: FileParseResult,
  structureResult: ResumeStructureResult | null,
): { draft: ResumeContent; fragments: ReviewFragment[] } {
  if (structureResult) {
    return {
      draft: structureResult.draft,
      fragments: structureResult.unclassifiedFragments.map((fragment) => ({
        fragmentId: fragment.fragmentId,
        text: fragment.text,
        sourceBlockIds: [...fragment.sourceBlockIds],
      })),
    };
  }
  return {
    draft: emptyResumeContent(),
    fragments: parseResult.blocks.map((block) => ({
      fragmentId: block.blockId,
      text: block.text,
      sourceBlockIds: [block.blockId],
    })),
  };
}

// ---------------------------------------------------------------------------
// Fragment decisions (F03-AC04: visible / movable / removable, never lost)
// ---------------------------------------------------------------------------

export interface FragmentTargetField {
  field: string;
  label: string;
  /** appendText: merge into a string field; entry: append a new section entry. */
  kind: "appendText" | "entry";
}

/** Whitelist of RFC-6901 targets a fragment may be mapped into. */
export const FRAGMENT_TARGET_FIELDS: readonly FragmentTargetField[] = [
  { field: "/basics/summary", label: "个人总结（追加）", kind: "appendText" },
  { field: "/basics/headline", label: "职业头衔（追加）", kind: "appendText" },
  { field: "/work", label: "工作经历（新条目）", kind: "entry" },
  { field: "/projects", label: "项目经历（新条目）", kind: "entry" },
  { field: "/education", label: "教育经历（新条目）", kind: "entry" },
  { field: "/skills", label: "技能（新条目）", kind: "entry" },
  { field: "/certifications", label: "证书（新条目）", kind: "entry" },
  { field: "/awards", label: "奖项（新条目）", kind: "entry" },
  { field: "/languages", label: "语言（新条目）", kind: "entry" },
];

export function isFragmentTargetField(field: string): boolean {
  return FRAGMENT_TARGET_FIELDS.some((target) => target.field === field);
}

/** Section title for fragments the user includes without a specific field. */
export const IMPORT_EXTRA_SECTION_TITLE = "导入附加信息";

function firstLine(text: string): string {
  const line = text.split("\n").find((l) => l.trim().length > 0)?.trim() ?? "";
  return line.length > 80 ? `${line.slice(0, 80)}…` : line;
}

function newEntry(text: string): ResumeContent["work"][number] {
  return {
    itemId: crypto.randomUUID(),
    title: firstLine(text) || "导入内容",
    subtitle: "",
    startDate: null,
    endDate: null,
    current: false,
    bullets: [text],
    keywords: [],
    details: {},
  };
}

function appendToCustomSections(draft: ResumeContent, text: string): ResumeContent {
  const sections = draft.customSections ?? [];
  const existing = sections.find((section) => section.title === IMPORT_EXTRA_SECTION_TITLE);
  const entry = newEntry(text);
  if (existing) {
    return {
      ...draft,
      customSections: sections.map((section) =>
        section.sectionId === existing.sectionId
          ? { ...section, items: [...section.items, entry] }
          : section,
      ),
    };
  }
  return {
    ...draft,
    customSections: [
      ...sections,
      { sectionId: crypto.randomUUID(), title: IMPORT_EXTRA_SECTION_TITLE, items: [entry] },
    ],
  };
}

/**
 * Applies one fragment decision to the draft, returning a NEW draft.
 * - mapped: merge the fragment text into the whitelisted target field
 *   (appendText targets append with a newline; entry targets append a new
 *   entry whose title is the fragment's first line);
 * - included: append to the 导入附加信息 custom section;
 * - pending/excluded: draft unchanged (the decision itself is still recorded
 *   on the ImportTask, so the fragment is accounted for either way).
 * An unmapped targetField is rejected with a typed error — a fragment is
 * never silently dropped by an unknown pointer.
 *
 * SINGLE AUTHORITY (M2-FE-A01): this merge runs ONLY inside
 * {@link finalizeImportReview} at commit time. Recording/changing a decision
 * never mutates the draft, so re-decisions (include→exclude, remap A→B) can
 * never leave residue and the final merge can never double-apply.
 */
export function applyFragmentDecision(
  draft: ResumeContent,
  fragment: ReviewFragment,
  decision: FragmentDecision,
): ResumeContent {
  if (decision.disposition === "included") {
    return appendToCustomSections(draft, fragment.text);
  }
  if (decision.disposition !== "mapped") {
    return draft;
  }
  const target = FRAGMENT_TARGET_FIELDS.find((t) => t.field === decision.targetField);
  if (!target) {
    throw new Error(`Unknown fragment targetField: ${decision.targetField ?? "(null)"}`);
  }
  if (target.kind === "appendText") {
    const key = target.field === "/basics/summary" ? "summary" : "headline";
    const current = draft.basics[key] ?? "";
    const merged = current.trim().length > 0 ? `${current}\n${fragment.text}` : fragment.text;
    return { ...draft, basics: { ...draft.basics, [key]: merged } };
  }
  const section = target.field.slice(1) as
    | "work"
    | "projects"
    | "education"
    | "skills"
    | "certifications"
    | "awards"
    | "languages";
  const entries = draft[section] ?? [];
  return { ...draft, [section]: [...entries, newEntry(fragment.text)] };
}

export function decisionForFragment(
  decisions: readonly FragmentDecision[],
  fragmentId: string,
): FragmentDecision | undefined {
  return decisions.find((decision) => decision.fragmentId === fragmentId);
}

/**
 * Records (or replaces) the decision for one fragment — the ONLY state change
 * a decide/re-decide action performs (M2-FE-A01). Decisions are pure INTENT:
 * the draft is untouched here; the content merge happens exactly once, at
 * commit, inside {@link finalizeImportReview}. Returns a NEW list with the
 * fragment's previous decision (if any) replaced in place, so the order of
 * first decision is preserved.
 */
export function recordFragmentDecision(
  decisions: readonly FragmentDecision[],
  next: FragmentDecision,
): FragmentDecision[] {
  const existing = decisionForFragment(decisions, next.fragmentId);
  if (!existing) return [...decisions, next];
  return decisions.map((d) => (d.fragmentId === next.fragmentId ? next : d));
}

export interface FinalizedImportReview {
  draft: ResumeContent;
  /** One FINAL decision per fragment — pending becomes included (visible in
   *  the 导入附加信息 section), so nothing is silently lost at commit. */
  decisions: FragmentDecision[];
}

/**
 * Commit-time materialization — the SINGLE authoritative merge point for
 * fragment decisions (M2-FE-A01): applies every fragment's FINAL decision to
 * the review draft exactly once and returns the final decisions list covering
 * ALL fragments. A fragment with no recorded decision (still pending) is
 * included into 导入附加信息 (never dropped silently, F03-AC04); an excluded
 * fragment contributes nothing. Because decide-time only records intent via
 * {@link recordFragmentDecision}, re-decisions and refresh/restore cannot
 * produce duplicates or ghost content here.
 */
export function finalizeImportReview(
  reviewDraft: ResumeContent,
  fragments: readonly ReviewFragment[],
  decisions: readonly FragmentDecision[],
): FinalizedImportReview {
  let draft = reviewDraft;
  const finalDecisions: FragmentDecision[] = [];
  for (const fragment of fragments) {
    const recorded = decisionForFragment(decisions, fragment.fragmentId);
    const final: FragmentDecision =
      recorded && recorded.disposition !== "pending"
        ? recorded
        : { fragmentId: fragment.fragmentId, disposition: "included", targetField: null };
    draft = applyFragmentDecision(draft, fragment, final);
    finalDecisions.push(final);
  }
  return { draft, decisions: finalDecisions };
}

// ---------------------------------------------------------------------------
// Verifiable source-text evidence (quote/range checked against parsed blocks)
// ---------------------------------------------------------------------------

export type ImportEvidenceResolution =
  | { resolved: true; blockId: string; pageNumber: number | null; excerpt: string }
  | { resolved: false; reason: string };

/**
 * Resolves a fieldEvidence ref against the parsed text blocks. A reference is
 * RESOLVED only when it is verifiable against the extracted source text:
 *
 * 1. entityType "unknown" never resolves;
 * 2. when itemId is set it must name an existing block (the source block of
 *    the quote/range); a dangling itemId never resolves;
 * 3. a non-empty quote must hit the scoped block text verbatim; a unicode
 *    code-point range must have end > start, stay in bounds of the scoped
 *    block and slice a non-empty excerpt;
 * 4. refs without a usable quote or range never resolve.
 *
 * Unresolvable refs are reported with an honest reason — the UI marks them
 * instead of pretending evidence exists (F03-AC03).
 */
export function resolveImportEvidence(
  ref: EvidenceRef,
  blocks: readonly TextBlock[],
): ImportEvidenceResolution {
  if (ref.entityType === "unknown") {
    return { resolved: false, reason: "证据类型未知，无法解析" };
  }

  const scoped =
    ref.itemId != null ? blocks.filter((block) => block.blockId === ref.itemId) : [...blocks];
  if (ref.itemId != null && scoped.length === 0) {
    return { resolved: false, reason: "证据指向的原文块不存在" };
  }

  const quote = typeof ref.quote === "string" && ref.quote.length > 0 ? ref.quote : null;
  if (quote !== null) {
    const hit = scoped.find((block) => block.text.includes(quote));
    if (hit) {
      return { resolved: true, blockId: hit.blockId, pageNumber: hit.pageNumber, excerpt: quote };
    }
    return { resolved: false, reason: "引文在原文中未找到（逐字匹配失败）" };
  }

  const range = ref.range;
  if (
    range &&
    range.unit === "unicodeCodePoint" &&
    Number.isInteger(range.start) &&
    Number.isInteger(range.end) &&
    range.end > range.start
  ) {
    if (ref.itemId == null || scoped.length !== 1) {
      return { resolved: false, reason: "范围证据未指明唯一的原文块" };
    }
    const block = scoped[0]!;
    const points = [...block.text]; // iterate by unicode code point
    if (range.end > points.length) {
      return { resolved: false, reason: "范围越界（超出原文块长度）" };
    }
    const excerpt = points.slice(range.start, range.end).join("");
    if (excerpt.length === 0) {
      return { resolved: false, reason: "范围切片为空" };
    }
    return { resolved: true, blockId: block.blockId, pageNumber: block.pageNumber, excerpt };
  }

  return { resolved: false, reason: "证据缺少可用的引文或范围" };
}

// ---------------------------------------------------------------------------
// Commit: wizard-level validation + single master Resume mapping (F03-AC01)
// ---------------------------------------------------------------------------

/**
 * Pre-commit validation at the same bar as the wizard finish gate:
 * missing required fields and date conflicts block the commit.
 */
export function validateImportCommit(draft: ResumeContent): WizardIssue[] {
  return blockingWizardIssues(draft);
}

export interface ImportResumeInput {
  draft: ResumeContent;
  /** Master resume name (defaults applied by the caller from the file name). */
  name: string;
  now: string;
  /** Pre-generated id persisted in the task envelope BEFORE the commit
   *  transaction, so a refresh mid-commit can detect an already-created
   *  entity instead of double-creating (重复提交防护). */
  id?: string;
  language?: Resume["language"];
  templateId?: string;
  schemaVersion?: string;
}

/** Maps a confirmed import review draft to a complete, schema-shaped Resume. */
export function importReviewToResume(input: ImportResumeInput): Resume {
  const content: ResumeContent = {
    ...input.draft,
    basics: { ...input.draft.basics },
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
    name: input.name,
    language: input.language ?? "zh-CN",
    targetRoles: (content.targetRoles ?? []) as Resume["targetRoles"],
    content,
    presentation: {
      templateId: input.templateId ?? "",
      paper: "A4",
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
