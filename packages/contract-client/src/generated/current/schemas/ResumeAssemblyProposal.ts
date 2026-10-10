/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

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
  };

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
