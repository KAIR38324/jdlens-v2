/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

/**
 * Facts creation has no fabricated provider/model. snapshotHash is SHA-256 of canonical UTF-8 sourceContentSnapshot (sorted object keys, preserved arrays, no whitespace). User clicks authorize the exact selection/direction; only validated E1/E2 expression may auto-save. Key is never part of metadata.
 */
export type ResumeAssemblyCreationMeta =
  | {
      method: "facts";
      generatedAt: string;
      authorizedAt: string;
      snapshotHash: string;
    }
  | {
      method: "direction-ai";
      generatedAt: string;
      authorizedAt: string;
      snapshotHash: string;
      requestId: string;
      providerId: string;
      model: string;
      promptVersion: string;
    };
