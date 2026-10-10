/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export type StreamEvent = {
  [k: string]: unknown;
} & {
  eventId: string;
  requestId: string;
  sequence: number;
  type: "started" | "progress" | "partial" | "warning" | "completed" | "failed";
  capability:
    | "API-01"
    | "API-02"
    | "API-03"
    | "API-04"
    | "API-05"
    | "API-06"
    | "API-07"
    | "API-08"
    | "API-09"
    | "API-10"
    | "API-11"
    | "API-12";
  timestamp: string;
  progress?: StreamProgress;
  data?: unknown;
  warning?: Warning;
  error?: ErrorObject;
  provider?: string;
  model?: string;
  promptVersion?: string;
  usage?: Usage;
};

export interface StreamProgress {
  stage: string;
  completed: number;
  total?: number | null;
}
export interface Warning {
  code:
    | "PARSE_FILE_ORDER_UNCERTAIN"
    | "CONTEXT_TRUNCATED"
    | "CAPABILITY_DEGRADED"
    | "FETCH_CONTENT_LOW_CONFIDENCE"
    | "STRUCTURE_PARTIAL"
    | "FACT_ITEM_DROPPED"
    | "PROVIDER_CAPABILITY_LIMITED"
    | "USAGE_UNAVAILABLE"
    | "PARTIAL_RESULT"
    | "NORMALIZATION_APPLIED";
  message: string;
  severity: "info" | "warning" | "review_required";
  path?: string | null;
  action?: string | null;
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
export interface Usage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}
