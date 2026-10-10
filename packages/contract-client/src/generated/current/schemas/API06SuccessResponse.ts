/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface API06SuccessResponse {
  requestId: string;
  data: JdAnalysisResult;
  /**
   * @minItems 0
   * @maxItems 50
   */
  warnings: Warning[];
  provider: string;
  model: string;
  promptVersion: string;
  usage?: Usage;
}
export interface JdAnalysisResult {
  title: JdAnalysisFieldEvidence;
  company: JdAnalysisFieldEvidence;
  /**
   * @minItems 0
   * @maxItems 100
   */
  responsibilities: JdAnalysisFieldEvidence[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  requirements: JdAnalysisFieldEvidence[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  preferredQualifications: JdAnalysisFieldEvidence[];
  /**
   * @minItems 0
   * @maxItems 200
   */
  hardSkills: JdAnalysisFieldEvidence[];
  /**
   * @minItems 0
   * @maxItems 200
   */
  softSkills: JdAnalysisFieldEvidence[];
  /**
   * @minItems 0
   * @maxItems 50
   */
  education: JdAnalysisFieldEvidence[];
  experienceYears: JdAnalysisFieldEvidence;
  /**
   * @minItems 0
   * @maxItems 50
   */
  languageRequirements: JdAnalysisFieldEvidence[];
  /**
   * @minItems 0
   * @maxItems 200
   */
  keywords: JdAnalysisFieldEvidence[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  warnings: Warning[];
}
export interface JdAnalysisFieldEvidence {
  fieldPath: string;
  value?: unknown;
  confidence: number;
  source: "extracted" | "inferred" | "unavailable" | "unknown";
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
export interface Usage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}
