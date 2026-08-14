/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface API01SuccessResponse {
  requestId: string;
  data: ConnectionTestResult;
  /**
   * @minItems 0
   * @maxItems 50
   */
  warnings: Warning[];
  provider: string;
  model: string;
  promptVersion: string;
  usage?: Usage;
}
export interface ConnectionTestResult {
  providerId: string;
  model: string;
  latencyMs: number;
  /**
   * @minItems 0
   * @maxItems 20
   */
  capabilities:
    | []
    | ["json" | "streaming" | "long-context" | "unknown"]
    | ["json" | "streaming" | "long-context" | "unknown", "json" | "streaming" | "long-context" | "unknown"]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ]
    | [
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown",
        "json" | "streaming" | "long-context" | "unknown"
      ];
  /**
   * @minItems 0
   * @maxItems 20
   */
  diagnosticWarnings:
    | []
    | [Warning]
    | [Warning, Warning]
    | [Warning, Warning, Warning]
    | [Warning, Warning, Warning, Warning]
    | [Warning, Warning, Warning, Warning, Warning]
    | [Warning, Warning, Warning, Warning, Warning, Warning]
    | [Warning, Warning, Warning, Warning, Warning, Warning, Warning]
    | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
    | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
    | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
    | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
    | [Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning, Warning]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ]
    | [
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning,
        Warning
      ];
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
export interface Usage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}
