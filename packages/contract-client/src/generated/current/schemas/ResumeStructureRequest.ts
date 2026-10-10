/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export type ProviderInvocation = {
  [k: string]: unknown;
} & {
  providerId: "kimi" | "deepseek" | "qwen" | "glm" | "custom" | "unknown";
  baseUrl?: string;
  model: string;
  parameters?: {
    [k: string]: string | number | boolean | null;
  };
};

export interface ResumeStructureRequest {
  provider: ProviderInvocation;
  outputLanguage: "zh-CN" | "en-US";
  promptVersion?: string;
  input: {
    /**
     * @minItems 1
     * @maxItems 10000
     */
    blocks: [TextBlock, ...TextBlock[]];
    userHints?: string;
  };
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
