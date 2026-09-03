/**
 * API-05/06 failure presentation (F07-AC04, TRD §2.6): frozen error codes are
 * classified into an honest category + suggestion + retryable flag. Codes are
 * displayed verbatim; security blocks are never dressed up as network errors,
 * and every failure keeps the "改为粘贴正文" fallback available.
 */
import { ContractError } from "@jdlens/contract-client";

export interface FetchErrorView {
  /** Frozen error code (or the local pre-check code). */
  code: string;
  title: string;
  suggestion: string;
  retryable: boolean;
}

const FALLBACK_HINT = "你也可以随时「改为粘贴正文」——抓取失败不是你的操作错误。";

const KNOWN: Record<string, Omit<FetchErrorView, "code">> = {
  PARSE_URL_FETCH_FAILED: {
    title: "页面抓取失败",
    suggestion: `目标站点拒绝了抓取或返回了非职位页面（如登录墙）。${FALLBACK_HINT}`,
    retryable: true,
  },
  SECURITY_URL_SCHEME_BLOCKED: {
    title: "仅支持 HTTP/HTTPS 链接",
    suggestion: "请输入以 http:// 或 https:// 开头的公开招聘页面地址。",
    retryable: false,
  },
  SECURITY_PRIVATE_ADDRESS_BLOCKED: {
    title: "内网或保留地址被安全策略阻断",
    suggestion: "出于安全考虑，本机、内网与云元数据地址不允许抓取。请改用公网链接或粘贴正文。",
    retryable: false,
  },
  SECURITY_REDIRECT_BLOCKED: {
    title: "重定向目标被安全策略阻断",
    suggestion: "该链接会跳转到受限地址，抓取已被阻断。请核对链接或粘贴正文。",
    retryable: false,
  },
  VALIDATION_PAYLOAD_TOO_LARGE: {
    title: "页面内容超过大小限制",
    suggestion: "页面超出允许抓取的大小上限。请粘贴你需要的正文部分。",
    retryable: false,
  },
  TIMEOUT: {
    title: "抓取超时",
    suggestion: `目标站点响应过慢。可以稍后重试。${FALLBACK_HINT}`,
    retryable: true,
  },
  PARSE_AI_OUTPUT_INVALID: {
    title: "页面内容无法识别为职位描述",
    suggestion: "页面可能不是职位详情页，或结构无法解析。请粘贴正文。",
    retryable: false,
  },
  NETWORK_DNS_FAILED: {
    title: "域名解析失败",
    suggestion: `请检查链接拼写与网络连接。${FALLBACK_HINT}`,
    retryable: true,
  },
  NETWORK_CONNECTION_FAILED: {
    title: "网络连接失败",
    suggestion: `无法连接抓取服务或目标站点。请检查本地服务是否启动后重试。${FALLBACK_HINT}`,
    retryable: true,
  },
  NETWORK_UPSTREAM_RESET: {
    title: "连接被中断",
    suggestion: `目标站点中断了连接。可以重试。${FALLBACK_HINT}`,
    retryable: true,
  },
  RATE_LIMITED: {
    title: "请求过于频繁",
    suggestion: "请稍等片刻再重试。",
    retryable: true,
  },
  INTERNAL_ERROR: {
    title: "服务内部错误",
    suggestion: `请稍后重试；若持续出现请携带 requestId 反馈。${FALLBACK_HINT}`,
    retryable: true,
  },
};

/** Local pre-check failure: non-http(s) input blocked before any request. */
export function localSchemeBlockedView(): FetchErrorView {
  return { code: "SECURITY_URL_SCHEME_BLOCKED", ...KNOWN.SECURITY_URL_SCHEME_BLOCKED! };
}

/** Classifies an API-05 (or transport) failure into a stable view model. */
export function describeFetchError(error: unknown): FetchErrorView {
  if (error instanceof ContractError) {
    const known = KNOWN[error.code];
    if (known) return { code: error.code, ...known };
    return {
      code: error.code,
      title: "抓取失败",
      suggestion: `${error.message}。${FALLBACK_HINT}`,
      retryable: error.retryable,
    };
  }
  return {
    code: "NETWORK",
    title: "网络请求失败",
    suggestion: `${error instanceof Error ? error.message : "无法连接本地服务"}。${FALLBACK_HINT}`,
    retryable: true,
  };
}
