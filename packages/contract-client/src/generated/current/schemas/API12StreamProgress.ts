/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface API12StreamProgress {
  stage: "aggregate" | "score" | "evidence" | "validate";
  completed: number;
  total?: number | null;
}
