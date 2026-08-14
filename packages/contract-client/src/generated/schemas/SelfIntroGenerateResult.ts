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
} & (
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

export interface SelfIntroGenerateResult {
  draft: string;
  estimatedDurationSec: number;
  /**
   * @minItems 1
   * @maxItems 100
   */
  evidenceRefs: [EvidenceRef, ...EvidenceRef[]];
  /**
   * @minItems 0
   * @maxItems 50
   */
  pendingConfirmations: string[];
}
