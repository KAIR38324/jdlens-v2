/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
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

export interface API02SuccessResponse {
  requestId: string;
  data: ResumeFieldAssistResult;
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
export interface ResumeFieldAssistResult {
  /**
   * @minItems 0
   * @maxItems 10
   */
  candidates:
    | []
    | [
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        }
      ]
    | [
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        }
      ]
    | [
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        }
      ]
    | [
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        }
      ]
    | [
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        }
      ]
    | [
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        }
      ]
    | [
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        }
      ]
    | [
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        }
      ]
    | [
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        }
      ]
    | [
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        },
        {
          candidateId: string;
          text: string;
          /**
           * @minItems 0
           * @maxItems 50
           */
          evidenceRefs: EvidenceRef[];
          evidenceLevel: "E1" | "E2" | "E3" | "unknown";
          rationale: string;
          /**
           * @minItems 0
           * @maxItems 20
           */
          warnings:
            | []
            | [Warning]
            | [Warning, Warning]
            | [Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ]
            | [
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning,
                Warning
              ];
        }
      ];
  /**
   * @minItems 0
   * @maxItems 20
   */
  missingQuestions:
    | []
    | [string]
    | [string, string]
    | [string, string, string]
    | [string, string, string, string]
    | [string, string, string, string, string]
    | [string, string, string, string, string, string]
    | [string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string, string, string]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ];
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
