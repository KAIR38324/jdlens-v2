/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export type ChangeProposal = {
  [k: string]: unknown;
} & {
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
export interface API08PartialData {
  /**
   * @minItems 1
   * @maxItems 200
   */
  proposals: [ChangeProposal, ...ChangeProposal[]];
}
