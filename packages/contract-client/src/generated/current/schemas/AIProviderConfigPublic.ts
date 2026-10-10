/**
 * AUTO-GENERATED from @jdlens/contracts v2.1.0 (frozen).
 * Do not edit by hand; run `pnpm --filter @jdlens/contract-client run generate`.
 */

export interface AIProviderConfigPublic {
  id: string;
  providerId: "kimi" | "deepseek" | "qwen" | "glm" | "custom" | "unknown";
  displayName: string;
  baseUrl?: string;
  model: string;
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
  isDefault: boolean;
  lastTestedAt?: string | null;
}
