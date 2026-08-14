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
export type ChangeProposal = {
  [k: string]: unknown;
} & {
  proposalId: string;
  targetField: string;
  originalText: string;
  suggestedText?: string | null;
  question?: string | null;
  reason: string;
  jdRequirement: string;
  /**
   * @minItems 0
   * @maxItems 50
   */
  evidenceRefs: EvidenceRef[];
  evidenceLevel: "E1" | "E2" | "E3";
  /**
   * @minItems 0
   * @maxItems 20
   */
  riskFlags:
    | []
    | [
        | "number-change"
        | "date-change"
        | "company-change"
        | "school-change"
        | "title-change"
        | "proper-noun-change"
        | "insufficient-evidence"
        | "unknown"
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ]
    | [
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        ),
        (
          | "number-change"
          | "date-change"
          | "company-change"
          | "school-change"
          | "title-change"
          | "proper-noun-change"
          | "insufficient-evidence"
          | "unknown"
        )
      ];
  normalizedOnly: boolean;
};

export interface MatchTask {
  taskId: string;
  resumeId: string;
  jdId: string;
  inputRevisions: {
    resumeRevision: number;
    jdRevision: number;
  };
  stage: "report" | "rewrite" | "review" | "completed" | "failed" | "cancelled" | "unknown";
  report: MatchReport | null;
  reportPartial: API07PartialData | null;
  /**
   * @minItems 0
   * @maxItems 200
   */
  proposals: ChangeProposal[];
  rewritePartial: API08PartialData | null;
  /**
   * @minItems 0
   * @maxItems 200
   */
  decisions: {
    proposalId: string;
    decision: "pending" | "accepted" | "accepted-edited" | "rejected" | "restored";
    editedText: string | null;
    decidedAt: string | null;
  }[];
  /**
   * @minItems 0
   * @maxItems 1000
   */
  reviewedChangeIds: string[];
  expiresAt: string;
  updatedAt: string;
}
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
/**
 * Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
 */
export interface API07PartialData {
  /**
   * @minItems 1
   * @maxItems 200
   */
  capabilities: [
    {
      capability: string;
      status: "demonstrated" | "partial" | "missing" | "unknown";
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
    },
    ...{
      capability: string;
      status: "demonstrated" | "partial" | "missing" | "unknown";
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
    }[]
  ];
}
/**
 * Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
 */
export interface API08PartialData {
  /**
   * @minItems 1
   * @maxItems 200
   */
  proposals: [ChangeProposal, ...ChangeProposal[]];
}
