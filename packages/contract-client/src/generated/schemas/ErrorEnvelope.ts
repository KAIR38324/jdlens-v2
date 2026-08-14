/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface ErrorEnvelope {
  requestId: string;
  error: ErrorObject;
}
export interface ErrorObject {
  code: string;
  message: string;
  retryable: boolean;
  /**
   * @minItems 0
   * @maxItems 50
   */
  details: ErrorDetail[];
}
export interface ErrorDetail {
  path?: string | null;
  reason: string;
  limit?: number | string | null;
  stage?: string | null;
  upstreamCategory?: string | null;
  upstreamStatusClass?:
    ("4xx" | "5xx" | "timeout" | "tls" | "dns" | "connection" | "content-type" | "too-large" | "unknown") | null;
  retryAfterSeconds?: number | null;
}
