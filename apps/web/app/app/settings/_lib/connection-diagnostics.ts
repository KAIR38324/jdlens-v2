/**
 * Connection-test diagnostics (F12-AC04). Maps the FROZEN error codes
 * (packages/contracts/errors/error-codes.v2.json) plus the contract client's
 * local codes to distinct Chinese copy and a next step. Presentation layer
 * only: `code` and `retryable` semantics are never altered, and a security
 * block is never disguised as a network error (TRD §2.6).
 *
 * Key safety (PRD F12): the returned copy is STATIC per code — the raw
 * server/client error message is deliberately NOT echoed, so a hostile or
 * buggy upstream can never smuggle the API key into the UI via an error
 * message. Only the opaque requestId (NFR-08) may be surfaced.
 */
import { ContractError } from "@jdlens/contract-client";
import { getSecretProtectionErrorCode } from "@jdlens/local-data";

export interface ConnectionDiagnosis {
  /** Frozen contract code, or a client-local code (NETWORK / HTTP_ERROR / ...). */
  code: string;
  title: string;
  detail: string;
  nextStep: string;
  retryable: boolean;
  /** Opaque server request id when available (safe to display, NFR-08). */
  requestId?: string;
}

interface DiagnosisCopy {
  title: string;
  detail: string;
  nextStep: string;
  /** Frozen retryable semantics for contract codes. */
  retryable: boolean;
}

const COPY: Record<string, DiagnosisCopy> = {
  SECRET_PROTECTION_UNAVAILABLE: {
    title: "本机 Key 保护暂不可用",
    detail: "当前未能使用系统保护存储，未改为明文保存，也未发送 AI 请求。本地简历等手工功能可继续使用。",
    nextStep: "重新启动应用后重试；仍失败时重新输入 Key，或删除该配置后重建。",
    retryable: true,
  },
  SECRET_ENCRYPT_FAILED: {
    title: "Key 保护未完成",
    detail: "本次保存或旧 Key 保护迁移未完成，原配置保持。AI 请求已停止。",
    nextStep: "重新尝试保存，或重新输入 Key；也可删除配置。迁移未完成的旧 Key 仍保留在原秘密库中。",
    retryable: true,
  },
  SECRET_DECRYPT_FAILED: {
    title: "无法读取受保护的 Key",
    detail: "原有密文已保留，未发送 AI 请求。Windows 用户身份变化或存储损坏可能导致此问题。",
    nextStep: "编辑配置并重新输入 Key，或删除该配置后重建。",
    retryable: false,
  },
  SECRET_INPUT_INVALID: {
    title: "Key 保护输入不合法",
    detail: "本机 Key 保护拒绝了无效或超限的输入，未写入新 Key。",
    nextStep: "重新输入有效 Key（最多 4096 UTF-8 字节），或删除损坏的配置后重建。",
    retryable: false,
  },
  AI_KEY_MISSING: {
    title: "未提供 AI Key",
    detail: "该配置没有保存可用的 Key，请求未携带身份凭证。",
    nextStep: "编辑配置并输入 Key，然后重新测试。",
    retryable: false,
  },
  AI_KEY_INVALID: {
    title: "AI Key 无效",
    detail: "厂商拒绝了当前 Key（拼写错误、已吊销或已过期）。",
    nextStep: "到厂商控制台核对后重新输入 Key，再测试一次。",
    retryable: false,
  },
  AI_KEY_PERMISSION_DENIED: {
    title: "AI Key 权限不足",
    detail: "Key 存在，但没有访问该模型或能力的权限。",
    nextStep: "在厂商控制台检查该 Key 的权限范围或开通对应模型。",
    retryable: false,
  },
  PROVIDER_MODEL_NOT_FOUND: {
    title: "模型不存在",
    detail: "厂商不认识当前模型 ID（可能已下线或拼写有误）。",
    nextStep: "修改模型 ID 后重新测试；模型清单以厂商文档为准。",
    retryable: false,
  },
  PROVIDER_BALANCE_INSUFFICIENT: {
    title: "厂商账户余额不足",
    detail: "请求被厂商以余额/额度不足为由拒绝。",
    nextStep: "到厂商控制台充值或调整额度，或改用其它配置。",
    retryable: false,
  },
  PROVIDER_CONTENT_POLICY: {
    title: "内容被厂商策略拦截",
    detail: "请求内容触发了厂商的内容安全策略。",
    nextStep: "连接测试本身不含用户正文；若持续出现，请更换模型或联系厂商。",
    retryable: false,
  },
  PROVIDER_RESPONSE_INVALID: {
    title: "厂商响应结构不兼容",
    detail: "厂商返回的数据不符合约定的响应结构。",
    nextStep: "可重试一次；若反复出现，请更换模型或更新 Base URL。",
    retryable: true,
  },
  PROVIDER_UNAVAILABLE: {
    title: "厂商服务暂不可用",
    detail: "厂商端暂时无法提供服务（故障或维护）。",
    nextStep: "稍后重试，或临时切换其它可用配置。",
    retryable: true,
  },
  RATE_LIMITED: {
    title: "请求被限流",
    detail: "触发了厂商的速率限制。",
    nextStep: "稍等片刻后重试；频繁出现请在厂商控制台调整限流档位。",
    retryable: true,
  },
  TIMEOUT: {
    title: "请求超时",
    detail: "厂商或网络在限定时间内没有响应。",
    nextStep: "检查网络后重试；持续超时请更换配置。",
    retryable: true,
  },
  SECURITY_ENDPOINT_BLOCKED: {
    title: "端点被安全策略阻断",
    detail: "自定义端点未通过协议或地址安全校验。",
    nextStep: "改用 HTTPS 端点；本地开发仅允许 http://127.0.0.1 / localhost。",
    retryable: false,
  },
  // ---- client-local codes (never sent by the server) ----
  NETWORK: {
    title: "网络连接失败",
    detail: "无法连接 JDLens 后端服务（本机 API 未启动或网络中断）。",
    nextStep: "确认本机 API 服务已启动、网络可用后重试。",
    retryable: true,
  },
  HTTP_ERROR: {
    title: "服务返回了无法解析的错误",
    detail: "后端返回了非 JSON 的错误响应，无法按契约解析。",
    nextStep: "稍后重试；持续出现请检查本机 API 服务版本。",
    retryable: true,
  },
  INVALID_ERROR_ENVELOPE: {
    title: "错误响应结构不合法",
    detail: "后端返回的错误响应不符合冻结契约结构。",
    nextStep: "稍后重试；持续出现请检查本机 API 服务版本。",
    retryable: false,
  },
  CONTRACT_VERSION_MISMATCH: {
    title: "契约版本不匹配",
    detail: "后端报告的契约版本不是 2.0.0。",
    nextStep: "升级或重启本机 API 服务到匹配的版本。",
    retryable: false,
  },
  CANCELLED: {
    title: "测试已取消",
    detail: "连接测试被手动取消。",
    nextStep: "可重新发起测试。",
    retryable: true,
  },
  UNKNOWN: {
    title: "连接测试失败",
    detail: "发生了未归类的错误。",
    nextStep: "稍后重试；持续出现请记录错误码并反馈。",
    retryable: true,
  },
};

/**
 * Maps any thrown value from the connection-test path to a diagnosis. Never
 * throws, never echoes the raw error message (Key safety), and distinguishes
 * user cancellation from failures.
 */
export function diagnoseConnectionError(error: unknown): ConnectionDiagnosis {
  const protectionCode = getSecretProtectionErrorCode(error);
  if (protectionCode) return { code: protectionCode, ...COPY[protectionCode]! };
  if (error instanceof DOMException && error.name === "AbortError") {
    return { code: "CANCELLED", ...COPY.CANCELLED! };
  }
  if (error instanceof ContractError) {
    const copy = COPY[error.code] ?? COPY.UNKNOWN!;
    const diagnosis: ConnectionDiagnosis = {
      code: error.code,
      title: copy.title,
      detail: copy.detail,
      nextStep: copy.nextStep,
      // Frozen semantics win for known codes; unknown codes fall back to the
      // envelope's own retryable flag.
      retryable: COPY[error.code] ? copy.retryable : error.retryable,
    };
    if (error.requestId !== undefined) diagnosis.requestId = error.requestId;
    return diagnosis;
  }
  // fetch() rejections (DNS, refused connection, TLS, ...) arrive as TypeError.
  return { code: "NETWORK", ...COPY.NETWORK! };
}

/**
 * Diagnosis for a condition detected client-side, BEFORE any request is sent
 * (e.g. endpoint blocked by URL validation, or a config without a key).
 */
export function localDiagnosis(code: string): ConnectionDiagnosis {
  const copy = COPY[code] ?? COPY.UNKNOWN!;
  return { code, ...copy };
}

/** Human labels for the frozen capability enum (F12 结果展示). */
export const CAPABILITY_LABELS: Record<string, string> = {
  json: "JSON 模式",
  streaming: "流式输出",
  "long-context": "长上下文",
  unknown: "未知能力",
};
