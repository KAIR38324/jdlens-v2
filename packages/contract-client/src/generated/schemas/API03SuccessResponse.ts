/**
 * AUTO-GENERATED from @jdlens/contracts v2.0.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface API03SuccessResponse {
  requestId: string;
  data: FileParseResult;
  /**
   * @minItems 0
   * @maxItems 50
   */
  warnings: Warning[];
  provider?: string;
  model?: string;
  promptVersion?: string;
  usage?: Usage;
}
export interface FileParseResult {
  mediaType: "application/pdf" | "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  sizeBytes: number;
  pageCount: number | null;
  /**
   * @minItems 1
   * @maxItems 10000
   */
  blocks: [TextBlock, ...TextBlock[]];
  /**
   * @minItems 0
   * @maxItems 100
   */
  warnings: Warning[];
}
export interface TextBlock {
  blockId: string;
  blockIndex: number;
  pageNumber: number | null;
  text: string;
  bbox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  } | null;
  /**
   * @minItems 0
   * @maxItems 20
   */
  styleHints?:
    | []
    | [string]
    | [string, string]
    | [string, string, string]
    | [string, string, string, string]
    | [string, string, string, string, string]
    | [string, string, string, string, string, string]
    | [string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string, string, string]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ];
  confidence: number;
  /**
   * @minItems 0
   * @maxItems 20
   */
  warnings:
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
