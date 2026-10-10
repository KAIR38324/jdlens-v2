/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface LayoutIssue {
  issueId: string;
  type: "orphan" | "split-item" | "missing-contact" | "long-link" | "low-contrast" | "overflow" | "unknown";
  severity: "warning" | "blocking" | "unknown";
  fieldPath: string | null;
  message: string;
}
