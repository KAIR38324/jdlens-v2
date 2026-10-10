/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

/**
 * Complete validated JSON only. No partial success. E3 stays in questions and E4 only in rejected count. Omitted optional rewrites retain original text with explicit warnings; an incomplete core result fails.
 */
export type ResumeComposeResult =
  | {
      mode: "selection-suggestions";
      assemblyTaskId: string;
      resultId: string;
      inputRevision: number;
      snapshotId: string;
      /**
       * @minItems 0
       * @maxItems 630
       */
      suggestions: ResumeAssemblySuggestion[];
      /**
       * @minItems 0
       * @maxItems 50
       */
      warnings: Warning[];
    }
  | {
      mode: "rewrite";
      assemblyTaskId: string;
      resultId: string;
      inputRevision: number;
      snapshotId: string;
      /**
       * @minItems 0
       * @maxItems 1000
       */
      proposals: ResumeAssemblyProposal[];
      /**
       * @minItems 0
       * @maxItems 100
       */
      missingQuestions: ResumeAssemblyQuestion[];
      rejectedE4Count: number;
      /**
       * @minItems 0
       * @maxItems 50
       */
      warnings: Warning[];
    };
/**
 * Identity is scoped by category and custom sectionId plus itemId. Duplicate IDs in unrelated legacy scopes remain legal; ambiguous selected scopes fail domain validation.
 */
export type ResumeAssemblyItemLocator =
  | {
      kind: "item";
      category: "work";
      itemId: string;
    }
  | {
      kind: "item";
      category: "projects";
      itemId: string;
    }
  | {
      kind: "item";
      category: "education";
      itemId: string;
    }
  | {
      kind: "item";
      category: "skills";
      itemId: string;
    }
  | {
      kind: "item";
      category: "certifications";
      itemId: string;
    }
  | {
      kind: "item";
      category: "awards";
      itemId: string;
    }
  | {
      kind: "item";
      category: "languages";
      itemId: string;
    }
  | {
      kind: "item";
      category: "customSections";
      sectionId: string;
      itemId: string;
    };
/**
 * API-13 only: entityId is the creation mother ID; fieldPath resolves against input.snapshot, never the live mother. itemId binds the containing scoped item; summary has null/no itemId. Quote/range must resolve and mapping traces to the captured mother.
 */
export type ResumeAssemblyEvidenceRef = (
  | {
      quote: unknown;
      [k: string]: unknown;
    }
  | {
      range: unknown;
      [k: string]: unknown;
    }
) & {
  entityType: "resume";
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
    entityType: "resume";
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
    entityType: "resume";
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
    entityType: "resume";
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
 * Only summary and existing bullet string leaves may be rewritten. Names, roles/titles, institutions, dates, details, keywords and numeric relationships are protected facts, never targets.
 */
export type ResumeAssemblyFieldMapping =
  | {
      locator: {
        kind: "summary";
      };
      sourceFieldPath: "/basics/summary";
      snapshotFieldPath: "/basics/summary";
      targetFieldPath: "/basics/summary";
    }
  | {
      locator: {
        kind: "item";
        category: "work";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "projects";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "education";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "skills";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "certifications";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "awards";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "languages";
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    }
  | {
      locator: {
        kind: "item";
        category: "customSections";
        sectionId: string;
        itemId: string;
      };
      sourceFieldPath: string;
      snapshotFieldPath: string;
      targetFieldPath: string;
    };
export type ResumeAssemblyLocator =
  | {
      kind: "summary";
    }
  | {
      kind: "item";
      category: "work";
      itemId: string;
    }
  | {
      kind: "item";
      category: "projects";
      itemId: string;
    }
  | {
      kind: "item";
      category: "education";
      itemId: string;
    }
  | {
      kind: "item";
      category: "skills";
      itemId: string;
    }
  | {
      kind: "item";
      category: "certifications";
      itemId: string;
    }
  | {
      kind: "item";
      category: "awards";
      itemId: string;
    }
  | {
      kind: "item";
      category: "languages";
      itemId: string;
    }
  | {
      kind: "item";
      category: "customSections";
      sectionId: string;
      itemId: string;
    };

export interface API13SuccessResponse {
  requestId: string;
  data: ResumeComposeResult;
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
/**
 * Optional recommendation for an available scoped card, never an automatic checkbox mutation.
 */
export interface ResumeAssemblySuggestion {
  suggestionId: string;
  locator: ResumeAssemblyItemLocator;
  reason: string;
  /**
   * @minItems 1
   * @maxItems 50
   */
  evidenceRefs: [ResumeAssemblyEvidenceRef, ...ResumeAssemblyEvidenceRef[]];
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
export interface ResumeAssemblyProposal {
  proposalId: string;
  targetId: string;
  mapping: ResumeAssemblyFieldMapping;
  originalText: string;
  suggestedText: string;
  reason: string;
  /**
   * @minItems 1
   * @maxItems 50
   */
  evidenceRefs: [ResumeAssemblyEvidenceRef, ...ResumeAssemblyEvidenceRef[]];
  evidenceLevel: "E1" | "E2";
}
/**
 * Missing fact question only; never a text proposal or saved resume statement.
 */
export interface ResumeAssemblyQuestion {
  questionId: string;
  evidenceLevel: "E3";
  question: string;
  locator?: ResumeAssemblyLocator;
}
export interface Usage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}
