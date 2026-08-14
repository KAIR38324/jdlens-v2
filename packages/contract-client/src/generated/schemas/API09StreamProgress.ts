/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface API09StreamProgress {
  stage: "plan" | "generate" | "validate";
  completed: number;
  total?: number | null;
}
