/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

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
