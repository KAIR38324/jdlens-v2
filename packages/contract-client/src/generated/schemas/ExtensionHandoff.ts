/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface ExtensionHandoff {
  nonce: string;
  targetOrigin: string;
  handoffId: string;
  createdAt: string;
  expiresAt: string;
  payload: CapturePayload;
  consumedAt: string | null;
}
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
