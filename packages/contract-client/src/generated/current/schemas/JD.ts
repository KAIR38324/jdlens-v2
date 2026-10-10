/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export type ExperienceYearsRange = (
  | {
      minimumYears: number;
      [k: string]: unknown;
    }
  | {
      maximumYears: number;
      [k: string]: unknown;
    }
  | {
      rawText: string;
      [k: string]: unknown;
    }
) & {
  minimumYears: number | null;
  maximumYears: number | null;
  rawText: string | null;
};

export interface JD {
  meta: EntityMeta;
  title: string;
  company: string;
  location: string | null;
  sourceUrl: string | null;
  sourceType: "paste" | "url" | "extension" | "manual" | "unknown";
  employmentType: string | null;
  seniority: string | null;
  department: string | null;
  salaryRange: SalaryRange | null;
  rawText: string;
  /**
   * @minItems 0
   * @maxItems 100
   */
  responsibilities: string[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  requirements: string[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  preferredQualifications: string[];
  /**
   * @minItems 0
   * @maxItems 200
   */
  hardSkills: string[];
  /**
   * @minItems 0
   * @maxItems 200
   */
  softSkills: string[];
  /**
   * @minItems 0
   * @maxItems 50
   */
  education: string[];
  experienceYears: ExperienceYearsRange | null;
  /**
   * @minItems 0
   * @maxItems 50
   */
  languageRequirements: string[];
  /**
   * @minItems 0
   * @maxItems 200
   */
  keywords: string[];
  /**
   * @minItems 0
   * @maxItems 500
   */
  evidence: JdFieldEvidence[];
  parseStatus: "raw" | "analyzed" | "partial" | "failed" | "unknown";
  confidence: number;
  /**
   * @minItems 0
   * @maxItems 100
   */
  warnings: Warning[];
}
export interface EntityMeta {
  id: string;
  schemaVersion: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}
export interface SalaryRange {
  minimum?: number | null;
  maximum?: number | null;
  currency: string;
  period: "hour" | "day" | "month" | "year" | "unknown";
}
export interface JdFieldEvidence {
  fieldPath: string;
  value?: unknown;
  confidence: number;
  source: "extracted" | "inferred" | "user" | "unavailable" | "unknown";
  evidenceText?: string | null;
  evidenceRange?: {
    start: number;
    end: number;
    unit: "unicodeCodePoint";
  } | null;
  unavailable: boolean;
}
export interface Warning {
  code:
    | "PARSE_FILE_ORDER_UNCERTAIN"
    | "CONTEXT_TRUNCATED"
    | "CAPABILITY_DEGRADED"
    | "FETCH_CONTENT_LOW_CONFIDENCE"
    | "STRUCTURE_PARTIAL"
    | "FACT_ITEM_DROPPED"
    | "PROVIDER_CAPABILITY_LIMITED"
    | "USAGE_UNAVAILABLE"
    | "PARTIAL_RESULT"
    | "NORMALIZATION_APPLIED";
  message: string;
  severity: "info" | "warning" | "review_required";
  path?: string | null;
  action?: string | null;
}
