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

/**
 * Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
 */
export interface API09PartialData {
  /**
   * @minItems 1
   * @maxItems 30
   */
  candidates: [
    {
      candidateId: string;
      question: string;
      rationale: string;
      category: "behavioral" | "technical" | "project" | "business" | "company-role" | "hr" | "other" | "unknown";
      difficulty: "easy" | "medium" | "hard" | "unknown";
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
    },
    ...{
      candidateId: string;
      question: string;
      rationale: string;
      category: "behavioral" | "technical" | "project" | "business" | "company-role" | "hr" | "other" | "unknown";
      difficulty: "easy" | "medium" | "hard" | "unknown";
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
    }[]
  ];
}
