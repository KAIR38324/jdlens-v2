/**
 * JD domain rules (F07) — pure, IO-free.
 *
 * Covers:
 * - URL normalization + a synchronous, NON-security dedup hash (FNV-1a) that
 *   backs the frozen `jds.sourceUrlHash` IndexedDB index (TRD §5.2);
 * -正文相似度（token Dice 系数）用于重复内容提示（F07-AC03）；
 * - JD entity builders for the three creation paths (paste / URL fetch /
 *   manual) that keep parseStatus honest (no AI => "raw");
 * - API-06 analysis projection: flattening, evidence conversion
 *   (JdAnalysisFieldEvidence -> JdFieldEvidence), the per-field diff that
 *   protects source=user edits (F07-AC05), and the adoption apply step.
 *
 * Wire types come from the generated contract client (frozen v2); nothing
 * here re-declares contract semantics.
 */

import { canonicalStringify } from "./backup.js";
import { tokenize } from "./search.js";
import type { JD } from "@jdlens/contract-client/generated";
import type {
  ExperienceYearsRange,
  JdAnalysisFieldEvidence,
  JdAnalysisResult,
  JdFetchResult,
  JdFieldEvidence,
  SalaryRange,
  Warning,
} from "@jdlens/contract-client/generated";

// ---------------------------------------------------------------------------
// URL normalization + dedup hash (F07-AC03)
// ---------------------------------------------------------------------------

/**
 * Tracking parameters stripped during normalization. Only well-known
 * analytics params are removed; job-relevant params (id, positionId, ...)
 * are kept so distinct postings never collapse into one hash.
 */
const TRACKING_PARAM_EXACT = new Set([
  "fbclid",
  "gclid",
  "gclsrc",
  "dclid",
  "msclkid",
  "wbraid",
  "gbraid",
  "spm",
  "ref",
  "from",
  "source",
]);

function isTrackingParam(name: string): boolean {
  const lower = name.toLowerCase();
  return lower.startsWith("utm_") || TRACKING_PARAM_EXACT.has(lower);
}

/**
 * Normalizes a job-posting URL for duplicate detection:
 * lowercase scheme/host, default ports dropped, fragment dropped, trailing
 * path slashes collapsed, tracking params removed, remaining params sorted
 * for a stable serialization. Returns null for non-HTTP(S) or unparseable
 * input — callers must treat null as "not fetchable / not comparable".
 */
export function normalizeJdUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  const scheme = url.protocol.toLowerCase();
  if (scheme !== "http:" && scheme !== "https:") return null;
  url.protocol = scheme;
  url.hostname = url.hostname.toLowerCase();
  if ((scheme === "http:" && url.port === "80") || (scheme === "https:" && url.port === "443")) {
    url.port = "";
  }
  const kept = [...url.searchParams.entries()]
    .filter(([name]) => !isTrackingParam(name))
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  url.search = "";
  for (const [name, value] of kept) url.searchParams.append(name, value);
  url.hash = "";
  const path = url.pathname.replace(/\/+$/, "");
  url.pathname = path === "" ? "/" : path;
  return url.toString();
}

/**
 * FNV-1a 32-bit over the UTF-8 bytes of a NORMALIZED url, hex-encoded.
 * Deliberately synchronous and non-cryptographic: it is only a dedup index
 * key for the frozen `sourceUrlHash` Dexie index, never a security control.
 * Returns "" for null/empty input (unindexed-but-stored sentinel).
 */
export function hashJdUrl(normalizedUrl: string | null | undefined): string {
  if (!normalizedUrl) return "";
  const bytes = new TextEncoder().encode(normalizedUrl);
  let hash = 0x811c9dc5;
  for (const byte of bytes) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

/** Dedup index value for a JD row: hash of the normalized sourceUrl ("" when absent). */
export function jdSourceUrlHash(jd: { sourceUrl?: string | null }): string {
  if (typeof jd.sourceUrl !== "string" || jd.sourceUrl.length === 0) return "";
  return hashJdUrl(normalizeJdUrl(jd.sourceUrl));
}

// ---------------------------------------------------------------------------
//正文相似度（F07-AC03）
// ---------------------------------------------------------------------------

/**
 * Duplicate-prompt threshold: Dice coefficient over tokenizer tokens
 * (CJK bigrams + latin/digit words from search.ts) of the whitespace-
 * normalized raw texts. 0.85 is deliberately conservative — it fires on
 * near-verbatim reposts (same body, edited punctuation/spacing) while
 * different roles at the same company stay well below it. Tune only with
 * fixture-backed evidence.
 */
export const JD_TEXT_SIMILARITY_THRESHOLD = 0.85;

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * Dice similarity of two JD bodies: 2·|A∩B| / (|A|+|B|) over token sets.
 * Both-empty texts are identical (1); one empty side scores 0.
 */
export function jdTextSimilarity(a: string, b: string): number {
  const tokensA = new Set(tokenize(normalizeText(a)));
  const tokensB = new Set(tokenize(normalizeText(b)));
  if (tokensA.size === 0 && tokensB.size === 0) return 1;
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let overlap = 0;
  for (const token of tokensA) {
    if (tokensB.has(token)) overlap += 1;
  }
  return (2 * overlap) / (tokensA.size + tokensB.size);
}

// ---------------------------------------------------------------------------
// Entity builders (three creation paths)
// ---------------------------------------------------------------------------

export interface JdBuilderMeta {
  id: string;
  now: string;
  schemaVersion?: string;
}

function baseMeta({ id, now, schemaVersion = "2.0.0" }: JdBuilderMeta): JD["meta"] {
  return {
    id,
    schemaVersion,
    revision: 0,
    createdAt: now,
    updatedAt: now,
    archivedAt: null,
  };
}

function emptyJd(meta: JdBuilderMeta, sourceType: JD["sourceType"], rawText: string): JD {
  return {
    meta: baseMeta(meta),
    title: "未命名岗位",
    company: "未填写公司",
    location: null,
    sourceUrl: null,
    sourceType,
    employmentType: null,
    seniority: null,
    department: null,
    salaryRange: null,
    rawText,
    responsibilities: [],
    requirements: [],
    preferredQualifications: [],
    hardSkills: [],
    softSkills: [],
    education: [],
    experienceYears: null,
    languageRequirements: [],
    keywords: [],
    evidence: [],
    parseStatus: "raw",
    confidence: 0,
    warnings: [],
  };
}

/** One user-authored evidence entry (F07-AC05: user fields are never auto-overwritten). */
export function userEvidence(fieldPath: string, value: unknown): JdFieldEvidence {
  return {
    fieldPath,
    value,
    confidence: 1,
    source: "user",
    evidenceText: null,
    evidenceRange: null,
    unavailable: false,
  };
}

export interface BuildJdFromPasteInput extends JdBuilderMeta {
  rawText: string;
  title?: string;
  company?: string;
}

/**
 * Paste path (F07-AC01): saves WITHOUT any AI. parseStatus stays "raw" so
 * the detail page can offer analysis later; user-supplied title/company are
 * recorded as source=user evidence.
 */
export function buildJdFromPaste(input: BuildJdFromPasteInput): JD {
  const jd = emptyJd(input, "paste", input.rawText.trim());
  const evidence: JdFieldEvidence[] = [];
  if (input.title && input.title.trim()) {
    jd.title = input.title.trim();
    evidence.push(userEvidence("/title", jd.title));
  }
  if (input.company && input.company.trim()) {
    jd.company = input.company.trim();
    evidence.push(userEvidence("/company", jd.company));
  }
  jd.evidence = evidence;
  return jd;
}

export interface BuildJdFromFetchInput extends JdBuilderMeta {
  result: JdFetchResult;
  /** Title the user confirmed on the review screen (from titleCandidates or typed). */
  title: string;
  company?: string;
}

/**
 * URL path (API-05): the entity is created only AFTER the user confirms the
 * fetch review. sourceUrl prefers canonicalUrl, falls back to finalUrl;
 * parseStatus stays "raw" (fetching is not analyzing).
 */
export function buildJdFromFetch(input: BuildJdFromFetchInput): JD {
  const { result } = input;
  const jd = emptyJd(input, "url", result.text);
  const evidence: JdFieldEvidence[] = [];
  if (input.title.trim()) {
    jd.title = input.title.trim();
    evidence.push(userEvidence("/title", jd.title));
  }
  if (input.company && input.company.trim()) {
    jd.company = input.company.trim();
    evidence.push(userEvidence("/company", jd.company));
  }
  jd.sourceUrl = result.canonicalUrl ?? result.finalUrl;
  jd.warnings = [...result.warnings];
  jd.evidence = evidence;
  return jd;
}

export interface BuildJdFromManualInput extends JdBuilderMeta {
  title: string;
  company: string;
  rawText: string;
  location?: string;
  employmentType?: string;
  seniority?: string;
  department?: string;
  salaryRange?: SalaryRange | null;
  responsibilities?: string[];
  requirements?: string[];
  preferredQualifications?: string[];
  hardSkills?: string[];
  softSkills?: string[];
  education?: string[];
  experienceYears?: ExperienceYearsRange | null;
  languageRequirements?: string[];
  keywords?: string[];
}

function cleanList(values: readonly string[] | undefined): string[] {
  return (values ?? []).map((value) => value.trim()).filter((value) => value.length > 0);
}

/**
 * Manual path: every populated field is user-authored, so each one gets a
 * source=user evidence entry and parseStatus stays "raw" (no AI involved).
 */
export function buildJdFromManual(input: BuildJdFromManualInput): JD {
  const jd = emptyJd(input, "manual", input.rawText.trim());
  const evidence: JdFieldEvidence[] = [];
  const setScalar = (
    field: "title" | "company" | "location" | "employmentType" | "seniority" | "department",
    value: string | undefined,
  ) => {
    const trimmed = value?.trim() ?? "";
    if (trimmed.length === 0) return;
    jd[field] = trimmed;
    evidence.push(userEvidence(`/${field}`, trimmed));
  };
  setScalar("title", input.title);
  setScalar("company", input.company);
  setScalar("location", input.location);
  setScalar("employmentType", input.employmentType);
  setScalar("seniority", input.seniority);
  setScalar("department", input.department);

  if (input.salaryRange) {
    jd.salaryRange = input.salaryRange;
    evidence.push(userEvidence("/salaryRange", input.salaryRange));
  }
  if (input.experienceYears) {
    jd.experienceYears = input.experienceYears;
    evidence.push(userEvidence("/experienceYears", input.experienceYears));
  }

  const listFields = [
    "responsibilities",
    "requirements",
    "preferredQualifications",
    "hardSkills",
    "softSkills",
    "education",
    "languageRequirements",
    "keywords",
  ] as const;
  for (const field of listFields) {
    const values = cleanList(input[field]);
    if (values.length === 0) continue;
    jd[field] = values;
    values.forEach((value, index) => evidence.push(userEvidence(`/${field}/${index}`, value)));
  }
  jd.evidence = evidence;
  return jd;
}

// ---------------------------------------------------------------------------
// API-06 analysis projection
// ---------------------------------------------------------------------------

/** Fields covered by JdAnalysisResult (location/salaryRange/... are manual-only). */
export const JD_ANALYSIS_FIELDS = [
  "title",
  "company",
  "responsibilities",
  "requirements",
  "preferredQualifications",
  "hardSkills",
  "softSkills",
  "education",
  "experienceYears",
  "languageRequirements",
  "keywords",
] as const;

export type JdAnalysisField = (typeof JD_ANALYSIS_FIELDS)[number];

/** Flattens a JdAnalysisResult into its per-field entries (order-stable). */
export function flattenAnalysisFields(result: JdAnalysisResult): JdAnalysisFieldEvidence[] {
  const entries: JdAnalysisFieldEvidence[] = [];
  for (const field of JD_ANALYSIS_FIELDS) {
    const value = result[field];
    if (Array.isArray(value)) {
      entries.push(...value);
    } else if (value) {
      entries.push(value);
    }
  }
  return entries;
}

/**
 * Converts wire analysis evidence into stored JD evidence. The ONLY schema
 * difference is the `source` union (JdFieldEvidence adds "user"); analysis
 * sources pass through verbatim.
 */
export function analysisToFieldEvidence(
  entries: readonly JdAnalysisFieldEvidence[],
): JdFieldEvidence[] {
  return entries.map((entry) => ({
    fieldPath: entry.fieldPath,
    ...(entry.value !== undefined ? { value: entry.value } : {}),
    confidence: entry.confidence,
    source: entry.source,
    evidenceText: entry.evidenceText ?? null,
    evidenceRange: entry.evidenceRange ?? null,
    unavailable: entry.unavailable,
  }));
}

/** True when the stored evidence marks this top-level field as user-edited. */
export function isUserEditedField(evidence: readonly JdFieldEvidence[], field: string): boolean {
  const prefix = `/${field}`;
  return evidence.some(
    (entry) =>
      entry.source === "user" &&
      (entry.fieldPath === prefix || entry.fieldPath.startsWith(`${prefix}/`)),
  );
}

/** Latest source label for a field ("none" when no evidence exists). */
export function fieldSource(
  evidence: readonly JdFieldEvidence[],
  field: string,
): JdFieldEvidence["source"] | "none" {
  const prefix = `/${field}`;
  const entries = evidence.filter(
    (entry) => entry.fieldPath === prefix || entry.fieldPath.startsWith(`${prefix}/`),
  );
  if (entries.length === 0) return "none";
  if (entries.some((entry) => entry.source === "user")) return "user";
  return entries[0]!.source;
}

export interface JdFieldDiff {
  field: JdAnalysisField;
  /** Top-level JSON pointer of the field, e.g. "/hardSkills". */
  fieldPath: string;
  currentValue: unknown;
  candidateValue: unknown;
  /** Source of the CURRENT value per stored evidence ("none" = no evidence). */
  currentSource: JdFieldEvidence["source"] | "none";
  /** F07-AC05 guard: source=user fields are never overwritten by analysis. */
  protectedUserEdit: boolean;
  changed: boolean;
  /** Candidate explicitly marked unavailable/unknown — nothing to adopt. */
  candidateUnavailable: boolean;
  /** Mean confidence of the candidate entries (0 when unavailable). */
  confidence: number;
}

/**
 * Per-field diff between the current JD and a completed API-06 analysis
 * (F07-AC05): the review UI renders this BEFORE anything is written, and
 * protected (source=user) fields default to "keep mine".
 */
export function diffJdAnalysis(current: JD, result: JdAnalysisResult): JdFieldDiff[] {
  const diffs: JdFieldDiff[] = [];
  for (const field of JD_ANALYSIS_FIELDS) {
    const raw = result[field];
    const entries: JdAnalysisFieldEvidence[] = Array.isArray(raw)
      ? raw
      : raw
        ? [raw]
        : [];
    const candidateValue = Array.isArray(raw)
      ? entries.filter((entry) => !entry.unavailable).map((entry) => entry.value)
      : (entries[0]?.value ?? null);
    const currentValue = (current as unknown as Record<string, unknown>)[field] ?? null;
    const unavailable =
      entries.length === 0 ||
      entries.every((entry) => entry.unavailable || entry.source === "unavailable");
    const confidence =
      entries.length === 0
        ? 0
        : Math.round((entries.reduce((sum, entry) => sum + entry.confidence, 0) / entries.length) * 1000) / 1000;
    const userEdited = isUserEditedField(current.evidence, field);
    diffs.push({
      field,
      fieldPath: `/${field}`,
      currentValue,
      candidateValue,
      currentSource: fieldSource(current.evidence, field),
      protectedUserEdit: userEdited,
      changed: canonicalStringify(currentValue) !== canonicalStringify(candidateValue),
      candidateUnavailable: unavailable,
      confidence,
    });
  }
  return diffs;
}

/**
 * Applies the user-adopted subset of an analysis onto a JD (CAS happens at
 * the gateway). Rules:
 * - protected source=user fields are skipped even when explicitly adopted;
 * - unavailable candidates are skipped (they carry no value to write);
 * - adopted fields replace BOTH the value and that field's evidence entries
 *   with the analysis evidence;
 * - parseStatus becomes "analyzed", or "partial" when any analysis field
 *   was unavailable; confidence is the mean over all analysis entries;
 * - warnings are replaced by the analysis run's warnings (they describe the
 *   latest parse, not historical ones).
 */
export function applyJdAnalysis(
  current: JD,
  result: JdAnalysisResult,
  adoptedFieldPaths: readonly string[],
): JD {
  const diffs = diffJdAnalysis(current, result);
  const adopted = new Set(adoptedFieldPaths);
  const next: JD = { ...current, evidence: [...current.evidence] };
  let appliedAny = false;

  for (const diff of diffs) {
    if (diff.protectedUserEdit || diff.candidateUnavailable) continue;
    if (!adopted.has(diff.fieldPath)) continue;

    const raw = result[diff.field];
    const entries: JdAnalysisFieldEvidence[] = Array.isArray(raw) ? raw : raw ? [raw] : [];
    (next as unknown as Record<string, unknown>)[diff.field] = Array.isArray(raw)
      ? entries.filter((entry) => !entry.unavailable).map((entry) => entry.value as string)
      : (entries[0]?.value ?? null);
    appliedAny = true;

    const prefix = diff.fieldPath;
    const kept = next.evidence.filter(
      (entry) => entry.fieldPath !== prefix && !entry.fieldPath.startsWith(`${prefix}/`),
    );
    next.evidence = [...kept, ...analysisToFieldEvidence(entries)];
  }

  if (!appliedAny) return next;

  const allEntries = flattenAnalysisFields(result);
  const anyUnavailable =
    allEntries.length === 0 ||
    allEntries.some((entry) => entry.unavailable || entry.source === "unavailable");
  next.parseStatus = anyUnavailable ? "partial" : "analyzed";
  next.confidence =
    allEntries.length === 0
      ? 0
      : Math.round(
          (allEntries.reduce((sum, entry) => sum + entry.confidence, 0) / allEntries.length) * 1000,
        ) / 1000;
  next.warnings = [...result.warnings] as Warning[];
  return next;
}

// ---------------------------------------------------------------------------
// User edits + confirmedFields (request side of F07-AC05)
// ---------------------------------------------------------------------------

/**
 * Evidence entries recording a user edit of one field. Array fields get one
 * entry per item so re-analysis can still pinpoint items; scalars get a
 * single top-level entry.
 */
export function userEditedEvidence(field: string, value: unknown): JdFieldEvidence[] {
  if (Array.isArray(value)) {
    return value.map((item, index) => userEvidence(`/${field}/${index}`, item));
  }
  return [userEvidence(`/${field}`, value)];
}

/**
 * Replaces all evidence entries of one top-level field with the given ones
 * (used when the user edits a field in the detail page).
 */
export function replaceFieldEvidence(
  evidence: readonly JdFieldEvidence[],
  field: string,
  entries: readonly JdFieldEvidence[],
): JdFieldEvidence[] {
  const prefix = `/${field}`;
  const kept = evidence.filter(
    (entry) => entry.fieldPath !== prefix && !entry.fieldPath.startsWith(`${prefix}/`),
  );
  return [...kept, ...entries];
}

/**
 * Builds the frozen `confirmedFields` map for JdAnalyzeRequest from the
 * JD's source=user evidence. The frozen map only expresses primitives
 * (string|number|boolean|null), so ONLY scalar-valued fields are sent
 * (M2-FE-A03): array/object fields (hardSkills, responsibilities,
 * experienceYears, …) are NEVER JSON-stringified into fake primitives —
 * the backend fact guard compares them against the real array/object
 * result and would reject the run with PARSE_AI_OUTPUT_INVALID. Those
 * fields stay protected on the frontend instead: source=user evidence
 * marks them, diffJdAnalysis flags them as protectedUserEdit, and the
 * user explicitly reviews candidate diffs before any adoption.
 * Keys are top-level field names (matching the propertyNames pattern).
 */
export function buildConfirmedFields(
  jd: JD,
): Record<string, string | number | boolean | null> {
  const confirmed: Record<string, string | number | boolean | null> = {};
  const prefixRe = /^\/([A-Za-z][A-Za-z0-9_.-]{0,63})(?:\/|$)/;
  for (const entry of jd.evidence) {
    if (entry.source !== "user") continue;
    const match = prefixRe.exec(entry.fieldPath);
    if (!match) continue;
    const field = match[1]!;
    if (confirmed[field] !== undefined) continue;
    const value = (jd as unknown as Record<string, unknown>)[field];
    if (value === null || ["string", "number", "boolean"].includes(typeof value)) {
      confirmed[field] = value as string | number | boolean | null;
    }
    // Arrays/objects are intentionally omitted (see docstring).
  }
  return confirmed;
}

/** True when the string is a fetchable http/https URL (client-side pre-check, API-05). */
export function isFetchableUrl(raw: string): boolean {
  return normalizeJdUrl(raw) !== null;
}

/**
 * Builds a contract-valid ExperienceYearsRange from optional bounds
 * (anyOf: at least one of minimumYears/maximumYears/non-empty rawText).
 * Returns null when nothing was provided.
 */
export function buildExperienceYearsRange(
  minimumYears: number | null,
  maximumYears: number | null,
  rawText: string | null = null,
): ExperienceYearsRange | null {
  const trimmed = rawText?.trim() ?? "";
  if (minimumYears !== null) {
    return { minimumYears, maximumYears, rawText: trimmed || null };
  }
  if (maximumYears !== null) {
    return { minimumYears: null, maximumYears, rawText: trimmed || null };
  }
  if (trimmed.length > 0) {
    return { minimumYears: null, maximumYears: null, rawText: trimmed };
  }
  return null;
}
