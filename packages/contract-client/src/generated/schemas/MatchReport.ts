/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export type EvidenceRef = (
  | {
      quote: unknown;
      [k: string]: unknown;
    }
  | {
      range: unknown;
      [k: string]: unknown;
    }
) & {
  entityType:
    | "resume"
    | "resumeVariant"
    | "jd"
    | "application"
    | "question"
    | "selfIntro"
    | "interviewTurn"
    | "sourceText"
    | "unknown";
  entityId: string;
  itemId?: string | null;
  fieldPath: string;
  quote?: string | null;
  range?: {
    start: number;
    end: number;
    unit: "unicodeCodePoint";
  } | null;
};

export interface MatchReport {
  reportVersion: string;
  score: number;
  scoring: {
    weights: {
      [k: string]: string | number | boolean | null;
    };
    explanation: string;
    noHiringProbability: true;
  };
  /**
   * @minItems 0
   * @maxItems 100
   */
  basicFit: {
    criterion: string;
    status: "met" | "partial" | "not-met" | "unknown";
    /**
     * @minItems 0
     * @maxItems 50
     */
    evidenceRefs: EvidenceRef[];
  }[];
  keywordCoverage: {
    /**
     * @minItems 0
     * @maxItems 200
     */
    covered: string[];
    /**
     * @minItems 0
     * @maxItems 200
     */
    weak: string[];
    /**
     * @minItems 0
     * @maxItems 200
     */
    missing: string[];
  };
  /**
   * @minItems 0
   * @maxItems 200
   */
  capabilities: {
    capability: string;
    status: "demonstrated" | "partial" | "missing" | "unknown";
    /**
     * @minItems 0
     * @maxItems 50
     */
    evidenceRefs: EvidenceRef[];
  }[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  risks: string[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  strategies: string[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  questions: string[];
}
