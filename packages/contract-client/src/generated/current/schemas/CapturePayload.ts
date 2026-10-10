/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface CapturePayload {
  captureId: string;
  capturedAt: string;
  sourceUrl: string;
  sourceType: "site-adapter" | "reader-mode" | "selected-text" | "manual" | "unknown";
  adapterId: string | null;
  title: string;
  company: string;
  location: string | null;
  rawText: string;
  userConfirmed: true;
}
