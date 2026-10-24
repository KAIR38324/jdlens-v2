/**
 * Import error views (F03-AC06 + TRD §2.6).
 *
 * Every error state explains three things: what happened, whether the user's
 * data is safe, and what to do next. Codes/retryability come from the frozen
 * contract verbatim — security blocks are never disguised as network errors.
 * Client-local codes (CLIENT_CANCELLED / STREAM_INCOMPLETE / LOCAL_PERSIST /
 * NETWORK) get the same structured treatment.
 */
import { ContractError } from "@jdlens/contract-client";

export interface ImportErrorView {
  code: string;
  /** Short headline: what happened. */
  title: string;
  /** The contract/server message, shown verbatim when present. */
  detail: string;
  retryable: boolean;
  /** Whether data already gathered (parsed text, review edits) is safe. */
  dataSafe: boolean;
  /** Concrete next step for the user. */
  nextStep: string;
}

interface Copy {
  title: string;
  dataSafe: boolean;
  nextStep: string;
}

const COPY: Record<string, Copy> = {
  PARSE_FILE_UNSUPPORTED: {
    title: "不支持的文件格式",
    dataSafe: true,
    nextStep: "请选择 PDF、DOCX 或 Markdown 文件，或改用七步向导手工创建。",
  },
  PARSE_FILE_ENCRYPTED: {
    title: "文件已加密，无法读取",
    dataSafe: true,
    nextStep: "请先在原应用中解除密码保护，重新导出后再试。",
  },
  PARSE_FILE_CORRUPT: {
    title: "文件已损坏，无法解析",
    dataSafe: true,
    nextStep: "请重新导出或另存该文件后再试；也可以改用向导手工创建。",
  },
  PARSE_FILE_NO_TEXT: {
    title: "未检测到可提取文本",
    dataSafe: true,
    nextStep: "这可能是纯扫描件——V2.0 暂不支持图片 OCR，建议改用 DOCX 版本或通过向导创建。",
  },
  SECURITY_FILE_SIGNATURE_MISMATCH: {
    title: "文件内容与声明的类型不一致",
    dataSafe: true,
    nextStep: "文件可能被伪装或已损坏，处理已被阻止；请确认来源后重新导出。",
  },
  SECURITY_MALICIOUS_DOCUMENT: {
    title: "文档未通过安全检查",
    dataSafe: true,
    nextStep: "处理已被阻止（不提供绕过）；请确认文件来源安全。",
  },
  VALIDATION_PAYLOAD_TOO_LARGE: {
    title: "文件超过大小上限",
    dataSafe: true,
    nextStep: "单文件上限 10MB；Markdown 整篇最多 20000 字符。请精简或分成多份文件后再试。",
  },
  VALIDATION_UNSUPPORTED_MEDIA_TYPE: {
    title: "文件类型与要求不符",
    dataSafe: true,
    nextStep: "仅支持 PDF/DOCX/Markdown；如果确认文件无误，可能是扩展名与实际内容不一致。",
  },
  TIMEOUT: {
    title: "处理超时",
    dataSafe: true,
    nextStep: "已返回的内容会保留；可以重试，或转入七步向导手工创建。",
  },
  PARSE_AI_OUTPUT_INVALID: {
    title: "AI 结构化结果无效",
    dataSafe: true,
    nextStep: "已提取的原文完整保留；可以重试一次，或直接进入人工归类。",
  },
  PROVIDER_RESPONSE_INVALID: {
    title: "AI 返回了无效结果",
    dataSafe: true,
    nextStep: "原文完整保留；可重试一次或在 AI 设置中更换模型。",
  },
  PROVIDER_UNAVAILABLE: {
    title: "AI 提供方暂时不可用",
    dataSafe: true,
    nextStep: "原文完整保留；稍后重试，或直接进入人工归类。",
  },
  PROVIDER_MODEL_NOT_FOUND: {
    title: "AI 模型不存在",
    dataSafe: true,
    nextStep: "请在 AI 设置中修改模型 ID 后重试，或直接进入人工归类。",
  },
  PROVIDER_BALANCE_INSUFFICIENT: {
    title: "AI 提供方余额不足",
    dataSafe: true,
    nextStep: "原文完整保留；充值后重试，或直接进入人工归类。",
  },
  PROVIDER_CONTENT_POLICY: {
    title: "内容被 AI 提供方策略拦截",
    dataSafe: true,
    nextStep: "原文完整保留；可改用人工归类完成导入。",
  },
  AI_KEY_MISSING: {
    title: "未配置 AI Key",
    dataSafe: true,
    nextStep: "请先在 AI 设置中配置提供方，或直接走人工归类（不依赖 AI）。",
  },
  AI_KEY_INVALID: {
    title: "AI Key 无效",
    dataSafe: true,
    nextStep: "请在 AI 设置中重新输入 Key，或直接走人工归类。",
  },
  AI_KEY_PERMISSION_DENIED: {
    title: "AI Key 权限不足",
    dataSafe: true,
    nextStep: "请检查该 Key 的权限范围，或直接走人工归类。",
  },
  RATE_LIMITED: {
    title: "请求过于频繁",
    dataSafe: true,
    nextStep: "请稍等片刻后重试；已解析的原文不会丢失。",
  },
  CLIENT_CANCELLED: {
    title: "已取消",
    dataSafe: true,
    nextStep: "操作已按你的要求取消。",
  },
  STREAM_INCOMPLETE: {
    title: "AI 响应中断",
    dataSafe: true,
    nextStep: "流在未完成时结束；原文与已收到的部分结果已保留，可重试结构化或人工归类。",
  },
  STREAM_TRANSPORT: {
    title: "网络传输中断",
    dataSafe: true,
    nextStep: "请检查网络后重试；已解析的原文不会丢失。",
  },
  STREAM_PROTOCOL_VIOLATION: {
    title: "服务响应违反协议",
    dataSafe: true,
    nextStep: "这是一个服务侧问题；原文已保留，可重试或改用人工归类。",
  },
  NETWORK: {
    title: "网络请求失败",
    dataSafe: true,
    nextStep: "请检查网络连接后重试；本地数据不受影响。",
  },
  LOCAL_PERSIST: {
    title: "本地状态保存失败",
    dataSafe: false,
    nextStep: "导入进度无法写入本地存储（可能是浏览器存储已满）；建议不要刷新页面，先完成或取消本次导入。",
  },
  CONTRACT_VERSION_MISMATCH: {
    title: "契约版本不匹配",
    dataSafe: true,
    nextStep: "客户端与服务端契约版本不一致；请刷新页面或联系部署方。",
  },
  INTERNAL_ERROR: {
    title: "服务内部错误",
    dataSafe: true,
    nextStep: "请稍后重试；如持续出现请记录 requestId 反馈。",
  },
};

const FALLBACK: Copy = {
  title: "处理失败",
  dataSafe: true,
  nextStep: "可以重试；已解析的内容保留在本地。",
};

/** Maps any thrown value to a structured, honest error view. */
export function toImportErrorView(error: unknown): ImportErrorView {
  if (error instanceof ContractError) {
    return importErrorViewFromCode(error.code, error.message, error.retryable);
  }
  if (error instanceof DOMException && error.name === "AbortError") {
    return importErrorViewFromCode("CLIENT_CANCELLED", "操作已被取消。", false);
  }
  return importErrorViewFromCode(
    "NETWORK",
    error instanceof Error ? error.message : "未知网络错误",
    true,
  );
}

/** Rebuilds the view from a persisted ErrorObject (failed-stage rendering). */
export function importErrorViewFromCode(
  code: string,
  message: string,
  retryable: boolean,
): ImportErrorView {
  const copy = COPY[code] ?? FALLBACK;
  return {
    code,
    title: copy.title,
    detail: message,
    retryable,
    dataSafe: copy.dataSafe,
    nextStep: copy.nextStep,
  };
}
