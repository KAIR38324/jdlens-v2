/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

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
  };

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
