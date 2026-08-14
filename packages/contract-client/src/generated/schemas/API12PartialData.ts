/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

/**
 * Prefix snapshot: each event replaces the previous partial snapshot for this capability; array order is stable and only completed items appear.
 */
export interface API12PartialData {
  /**
   * @minItems 1
   * @maxItems 100
   */
  perTurn: [
    {
      turnId: string;
      summary: string;
    },
    ...{
      turnId: string;
      summary: string;
    }[]
  ];
}
