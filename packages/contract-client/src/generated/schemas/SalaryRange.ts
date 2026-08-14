/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface SalaryRange {
  minimum?: number | null;
  maximum?: number | null;
  currency: string;
  period: "hour" | "day" | "month" | "year" | "unknown";
}
