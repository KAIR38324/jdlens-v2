/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

/**
 * Identity of the factual mother at capture. sourceResumeVersion is its integer CAS revision, not a contract version.
 */
export interface ResumeAssemblySource {
  resumeId: string;
  sourceResumeVersion: number;
  sourceSchemaVersion: "2.0.0" | "2.1.0";
}
