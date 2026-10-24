/** AUTO-GENERATED from approved CCR-14 local Markdown contract. Do not edit. */

export type PartialDate = {
  [k: string]: unknown;
} & {
  year: number;
  month?: number;
  day?: number;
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

export interface ResumeImportTask {
  taskId: string;
  stage:
    | "selected"
    | "uploading"
    | "extracting"
    | "structuring"
    | "reviewing"
    | "committing"
    | "completed"
    | "failed"
    | "cancelled"
    | "unknown";
  progress: number;
  parseResult: FileParseResult | MarkdownParseResult | null;
  structureResult: ResumeStructureResult | null;
  reviewDraft: ResumeContent | null;
  /**
   * @minItems 0
   * @maxItems 1000
   */
  unclassifiedFragmentDecisions: {
    fragmentId: string;
    disposition: "pending" | "included" | "excluded" | "mapped";
    targetField: string | null;
  }[];
  error: ErrorObject | null;
  expiresAt: string;
  updatedAt: string;
}
export interface FileParseResult {
  mediaType: "application/pdf" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  sizeBytes: number;
  pageCount: number | null;
  /**
   * @minItems 1
   * @maxItems 10000
   */
  blocks: [TextBlock, ...TextBlock[]];
  /**
   * @minItems 0
   * @maxItems 100
   */
  warnings: Warning[];
}
export interface TextBlock {
  blockId: string;
  blockIndex: number;
  pageNumber: number | null;
  text: string;
  bbox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null;
  /**
   * @minItems 0
   * @maxItems 20
   */
  styleHints?:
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
  confidence: number;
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
    | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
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
export interface MarkdownParseResult {
  mediaType: "text/markdown";
  sizeBytes: number;
  pageCount: null;
  /**
   * @minItems 1
   * @maxItems 1
   */
  blocks: [
    TextBlock & {
      pageNumber?: null;
      styleHints: unknown[];
      [k: string]: unknown;
    }
  ];
  /**
   * @minItems 0
   * @maxItems 100
   */
  warnings: Warning[];
}
export interface ResumeStructureResult {
  draft: ResumeContent;
  /**
   * @minItems 0
   * @maxItems 1000
   */
  fieldEvidence: EvidenceRef[];
  confidence: number;
  /**
   * @minItems 0
   * @maxItems 100
   */
  warnings: Warning[];
  /**
   * @minItems 0
   * @maxItems 1000
   */
  unclassifiedFragments: {
    fragmentId: string;
    text: string;
    /**
     * @minItems 1
     * @maxItems 100
     */
    sourceBlockIds: [string, ...string[]];
  }[];
}
export interface ResumeContent {
  basics: {
    fullName: string;
    headline?: string;
    email?: string | null;
    phone?: string | null;
    location?: string | null;
    summary: string;
    /**
     * @minItems 0
     * @maxItems 30
     */
    links?: {
      label: string;
      url: string;
    }[];
  };
  /**
   * @minItems 0
   * @maxItems 20
   */
  targetRoles?:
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
  /**
   * @minItems 0
   * @maxItems 100
   */
  work: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  projects: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 50
   */
  education: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 100
   */
  skills: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 50
   */
  certifications?: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 50
   */
  awards?: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 30
   */
  languages?: {
    itemId: string;
    title: string;
    subtitle?: string;
    startDate?: PartialDate | null;
    endDate?: PartialDate | null;
    current?: boolean;
    /**
     * @minItems 0
     * @maxItems 100
     */
    bullets: string[];
    /**
     * @minItems 0
     * @maxItems 100
     */
    keywords?: string[];
    details?: {
      [k: string]: string | number | boolean | null;
    };
  }[];
  /**
   * @minItems 0
   * @maxItems 30
   */
  customSections?: {
    sectionId: string;
    title: string;
    /**
     * @minItems 0
     * @maxItems 100
     */
    items: {
      itemId: string;
      title: string;
      subtitle?: string;
      startDate?: PartialDate | null;
      endDate?: PartialDate | null;
      current?: boolean;
      /**
       * @minItems 0
       * @maxItems 100
       */
      bullets: string[];
      /**
       * @minItems 0
       * @maxItems 100
       */
      keywords?: string[];
      details?: {
        [k: string]: string | number | boolean | null;
      };
    }[];
  }[];
}
export interface ErrorObject {
  code: string;
  message: string;
  retryable: boolean;
  /**
   * @minItems 0
   * @maxItems 50
   */
  details: ErrorDetail[];
}
export interface ErrorDetail {
  path?: string | null;
  reason: string;
  limit?: number | string | null;
  stage?: string | null;
  upstreamCategory?: string | null;
  upstreamStatusClass?:
    ("4xx" | "5xx" | "timeout" | "tls" | "dns" | "connection" | "content-type" | "too-large" | "unknown") | null;
  retryAfterSeconds?: number | null;
}
