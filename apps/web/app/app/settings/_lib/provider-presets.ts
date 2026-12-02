/**
 * AI provider presets (F12). Presets are UPDATABLE METADATA only — a default
 * Base URL, the official entry for obtaining a key, and an optional suggested
 * model default. Model IDs are always free-text (PRD F12: 模型清单可能变化，前端允许
 * 手输模型 ID); nothing here is a hard business rule.
 */

export type PresetProviderId = "kimi" | "deepseek" | "qwen" | "glm" | "custom";

export interface ProviderPreset {
  providerId: PresetProviderId;
  label: string;
  /** Default Base URL; editable in the form. Null for custom (user must fill). */
  defaultBaseUrl: string | null;
  /** Suggested model ID, prefilled when adding a config and editable. */
  defaultModel?: string;
  /** Official console page where the user obtains an API key. */
  keyHelpUrl: string;
  /** Suggested model hint shown as placeholder/help text; never enforced. */
  modelHint: string;
}

export const PROVIDER_PRESETS: readonly ProviderPreset[] = [
  {
    providerId: "kimi",
    label: "Kimi（月之暗面）",
    defaultBaseUrl: "https://api.moonshot.cn/v1",
    keyHelpUrl: "https://platform.moonshot.cn/console/api-keys",
    modelHint: "如 kimi-k2-0711-preview / moonshot-v1-8k（以官方文档为准）",
  },
  {
    providerId: "deepseek",
    label: "DeepSeek",
    defaultBaseUrl: "https://api.deepseek.com",
    defaultModel: "deepseek-flash",
    keyHelpUrl: "https://platform.deepseek.com/api_keys",
    modelHint: "默认使用 DeepSeek V4.1 Flash。",
  },
  {
    providerId: "qwen",
    label: "通义千问（Qwen）",
    defaultBaseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    keyHelpUrl: "https://bailian.console.aliyun.com/",
    modelHint: "如 qwen-plus / qwen-max（以官方文档为准）",
  },
  {
    providerId: "glm",
    label: "智谱 GLM",
    defaultBaseUrl: "https://open.bigmodel.cn/api/paas/v4",
    keyHelpUrl: "https://bigmodel.cn/usercenter/proj-mgmt/apikeys",
    modelHint: "如 glm-4-flash / glm-4.5（以官方文档为准）",
  },
  {
    providerId: "custom",
    label: "自定义（OpenAI 兼容端点）",
    defaultBaseUrl: null,
    keyHelpUrl: "",
    modelHint: "你的端点所支持的模型 ID",
  },
] as const;

export function getPreset(providerId: string): ProviderPreset | undefined {
  return PROVIDER_PRESETS.find((preset) => preset.providerId === providerId);
}

/** Frozen error code whose semantics the client-side URL check mirrors. */
export const ENDPOINT_BLOCKED_CODE = "SECURITY_ENDPOINT_BLOCKED";

/**
 * Client-side Base URL validation (PRD F12 安全规则 / TRD §2.6
 * SECURITY_ENDPOINT_BLOCKED): only HTTPS endpoints are allowed; plain HTTP is
 * accepted solely for local development loopbacks (127.0.0.1 / localhost /
 * ::1). Everything else is blocked before any request is sent.
 */
export function validateProviderBaseUrl(
  raw: string,
): { ok: true } | { ok: false; message: string } {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, message: "Base URL 不是合法的 URL" };
  }
  if (url.protocol === "https:") return { ok: true };
  const isLoopback =
    url.hostname === "127.0.0.1" || url.hostname === "localhost" || url.hostname === "[::1]";
  if (url.protocol === "http:" && isLoopback) return { ok: true };
  return {
    ok: false,
    message:
      "自定义端点必须使用 HTTPS；仅本地开发允许 http://127.0.0.1 或 http://localhost（SECURITY_ENDPOINT_BLOCKED）",
  };
}
