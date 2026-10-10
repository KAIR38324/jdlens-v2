/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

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
