/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

/**
 * Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
 */
export interface API06PartialData {
  /**
   * @minItems 1
   * @maxItems 500
   */
  fields: [JdAnalysisFieldEvidence, ...JdAnalysisFieldEvidence[]];
}
export interface JdAnalysisFieldEvidence {
  fieldPath: string;
  value?: unknown;
  confidence: number;
  source: "extracted" | "inferred" | "unavailable" | "unknown";
  evidenceText?: string | null;
  evidenceRange?: {
    start: number;
    end: number;
    unit: "unicodeCodePoint";
  } | null;
  unavailable: boolean;
}
