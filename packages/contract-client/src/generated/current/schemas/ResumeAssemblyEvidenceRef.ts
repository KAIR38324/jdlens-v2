/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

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
};
