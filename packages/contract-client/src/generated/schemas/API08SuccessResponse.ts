/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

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

export interface API08SuccessResponse {
  requestId: string;
  data: ResumeRewriteResult;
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
export interface ResumeRewriteResult {
  /**
   * @minItems 0
   * @maxItems 200
   */
  proposals: ChangeProposal[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  missingScopes: string[];
  rejectedE4Count: number;
  /**
   * @minItems 0
   * @maxItems 100
   */
  warnings: Warning[];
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
