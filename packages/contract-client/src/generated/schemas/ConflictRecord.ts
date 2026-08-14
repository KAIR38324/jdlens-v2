/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface ConflictRecord {
  conflictId: string;
  entityType: string;
  entityId: string;
  localUpdatedAt: string;
  incomingUpdatedAt: string;
  /**
   * @minItems 1
   * @maxItems 200
   */
  fields: [string, ...string[]];
  resolution: "pending" | "keep-local" | "use-incoming" | "merge" | "unknown";
}
