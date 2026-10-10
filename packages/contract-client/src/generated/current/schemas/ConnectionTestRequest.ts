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

export interface ConnectionTestRequest {
  provider: ProviderInvocation;
  outputLanguage: "zh-CN" | "en-US";
  promptVersion?: string;
  probe?: {
    requireJson: boolean;
    requireStreaming: boolean;
  };
}
