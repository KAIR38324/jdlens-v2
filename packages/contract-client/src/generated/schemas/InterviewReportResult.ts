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

export interface InterviewReportResult {
  partial: boolean;
  insufficientInformation: boolean;
  /**
   * @minItems 6
   * @maxItems 6
   */
  overallScores: [
    {
      dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
      score: number | null;
      insufficientInformation: boolean;
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
      action: string;
    },
    {
      dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
      score: number | null;
      insufficientInformation: boolean;
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
      action: string;
    },
    {
      dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
      score: number | null;
      insufficientInformation: boolean;
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
      action: string;
    },
    {
      dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
      score: number | null;
      insufficientInformation: boolean;
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
      action: string;
    },
    {
      dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
      score: number | null;
      insufficientInformation: boolean;
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
      action: string;
    },
    {
      dimension: "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
      score: number | null;
      insufficientInformation: boolean;
      /**
       * @minItems 0
       * @maxItems 50
       */
      evidenceRefs: EvidenceRef[];
      action: string;
    }
  ];
  /**
   * @minItems 1
   * @maxItems 100
   */
  perTurn: [
    {
      turnId: string;
      /**
       * @minItems 1
       * @maxItems 6
       */
      scores:
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ];
      quotedAnswerExcerpt: string | null;
      /**
       * @minItems 0
       * @maxItems 20
       */
      actions:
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
    },
    ...{
      turnId: string;
      /**
       * @minItems 1
       * @maxItems 6
       */
      scores:
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ]
        | [
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            },
            {
              dimension:
                "relevance" | "structure" | "factualCredibility" | "evidenceSufficiency" | "jobFit" | "clarity";
              score: number | null;
              insufficientInformation: boolean;
              /**
               * @minItems 0
               * @maxItems 50
               */
              evidenceRefs: EvidenceRef[];
              action: string;
            }
          ];
      quotedAnswerExcerpt: string | null;
      /**
       * @minItems 0
       * @maxItems 20
       */
      actions:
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
    }[]
  ];
  /**
   * @minItems 0
   * @maxItems 50
   */
  strengths: string[];
  /**
   * @minItems 0
   * @maxItems 50
   */
  risks: string[];
  /**
   * @minItems 1
   * @maxItems 100
   */
  actions: [string, ...string[]];
  /**
   * @minItems 0
   * @maxItems 50
   */
  recommendedQuestions: string[];
  hiringProbabilityIncluded: false;
}
