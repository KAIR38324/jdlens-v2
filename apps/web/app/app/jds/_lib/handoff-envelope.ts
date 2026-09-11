/**
 * F08 交接信封（扩展本地协议 v1，非冻结 HTTP 契约）。
 *
 * 信封规则来自 `docs/prd-v2/M5-F08-Handoff-Protocol-ADR.md` §4：
 * 所有信封携带 `source: "jdlens-extension"` 与 `version: 1`，按键集合严格校验
 * （等价 additionalProperties: false）。PAGE 侧入站只有 deliver / unavailable
 * 两种；ready / accept / cancel 是 PAGE 出站信封（页面会收到自己的回显，须静默忽略）。
 *
 * ADR 补充说明：§4.4 要求 PAGE 校验 `expiresAt` 未过期，因此 deliver 信封
 * 必须携带 `expiresAt`（§4.3 的字段枚举未列出，属 ADR 行文遗漏，此处按 §4.4 实现）。
 */
import type { CapturePayload } from "@jdlens/contract-client/generated";

export const HANDOFF_SOURCE = "jdlens-extension";
export const HANDOFF_VERSION = 1;

/** ADR §3.4：nonce 为 crypto.getRandomValues 16 字节 → 32 位小写 hex；challenge 同格式。 */
export const HEX_32_RE = /^[0-9a-f]{32}$/;

/** 冻结 ExtensionHandoff Schema 的 handoffId 形状（UUID v4）。 */
export const HANDOFF_ID_RE =
  /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;

export const HANDOFF_UNAVAILABLE_REASONS = [
  "not-found",
  "consumed",
  "cancelled",
  "expired",
  "origin-mismatch",
  /** M5-FE-A01：交接已被另一页面/tab 原子预留（单次消费边界）。 */
  "reserved",
] as const;

export type HandoffUnavailableReason = (typeof HANDOFF_UNAVAILABLE_REASONS)[number];

// ---------------------------------------------------------------------------
// 出站信封（PAGE → CSW）
// ---------------------------------------------------------------------------

export interface HandoffReadyEnvelope {
  source: typeof HANDOFF_SOURCE;
  version: typeof HANDOFF_VERSION;
  kind: "handoff-ready";
  handoffId: string;
  challenge: string;
}

export interface HandoffAcceptEnvelope {
  source: typeof HANDOFF_SOURCE;
  version: typeof HANDOFF_VERSION;
  kind: "handoff-accept";
  handoffId: string;
  nonce: string;
}

export interface HandoffCancelEnvelope {
  source: typeof HANDOFF_SOURCE;
  version: typeof HANDOFF_VERSION;
  kind: "handoff-cancel";
  handoffId: string;
  nonce: string;
}

export function buildReadyEnvelope(handoffId: string, challenge: string): HandoffReadyEnvelope {
  return { source: HANDOFF_SOURCE, version: HANDOFF_VERSION, kind: "handoff-ready", handoffId, challenge };
}

export function buildAcceptEnvelope(handoffId: string, nonce: string): HandoffAcceptEnvelope {
  return { source: HANDOFF_SOURCE, version: HANDOFF_VERSION, kind: "handoff-accept", handoffId, nonce };
}

export function buildCancelEnvelope(handoffId: string, nonce: string): HandoffCancelEnvelope {
  return { source: HANDOFF_SOURCE, version: HANDOFF_VERSION, kind: "handoff-cancel", handoffId, nonce };
}

// ---------------------------------------------------------------------------
// 入站信封（CSW → PAGE）
// ---------------------------------------------------------------------------

export interface HandoffDeliverEnvelope {
  source: typeof HANDOFF_SOURCE;
  version: typeof HANDOFF_VERSION;
  kind: "handoff-deliver";
  handoffId: string;
  challenge: string;
  nonce: string;
  expiresAt: string;
  payload: CapturePayload;
}

export interface HandoffUnavailableEnvelope {
  source: typeof HANDOFF_SOURCE;
  version: typeof HANDOFF_VERSION;
  kind: "handoff-unavailable";
  handoffId: string;
  challenge: string;
  reason: HandoffUnavailableReason;
}

/**
 * M5-FE-A01 终局确认（CSW → PAGE）：BG 对 accept/cancel 的确定性结果。
 * ok=false 时携带 error（expired / consumed / cancelled / nonce-mismatch /
 * not-found 等）。ack 在 postMessage 层丢失时页面侧重试同一终局（BG 幂等）。
 */
export interface HandoffFinalAckEnvelope {
  source: typeof HANDOFF_SOURCE;
  version: typeof HANDOFF_VERSION;
  kind: "handoff-final-ack";
  handoffId: string;
  nonce: string;
  outcome: "accept" | "cancel";
  ok: boolean;
  error?: string;
}

const DELIVER_KEYS = ["source", "version", "kind", "handoffId", "challenge", "nonce", "expiresAt", "payload"];
const UNAVAILABLE_KEYS = ["source", "version", "kind", "handoffId", "challenge", "reason"];
const FINAL_ACK_KEYS = ["source", "version", "kind", "handoffId", "nonce", "outcome", "ok"];

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const actual = Object.keys(value);
  return actual.length === keys.length && keys.every((key) => actual.includes(key));
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

/** 是否属于本协议的流量（用于区分「静默忽略的无关消息」与「须拒绝的畸形信封」）。 */
export function isHandoffMessage(data: unknown): boolean {
  if (typeof data !== "object" || data === null) return false;
  const record = data as Record<string, unknown>;
  return record["source"] === HANDOFF_SOURCE || record["version"] === HANDOFF_VERSION;
}

export type IncomingParseResult =
  | { type: "deliver"; envelope: HandoffDeliverEnvelope }
  | { type: "unavailable"; envelope: HandoffUnavailableEnvelope }
  | { type: "final-ack"; envelope: HandoffFinalAckEnvelope }
  /** PAGE 自己的出站信封回显（浏览器会把 window.postMessage 投递回本窗口）。 */
  | { type: "outgoing" }
  /** 带协议标记但未通过严格校验 —— 调用方须按 fail-closed 处理。 */
  | { type: "invalid"; reason: string };

/**
 * 严格解析入站信封：键集合精确匹配（无未知字段）、枚举值合法、字段类型正确。
 * 语义校验（challenge/handoffId 匹配、nonce 格式、payload、expiresAt）由会话层完成。
 */
export function parseIncomingEnvelope(data: unknown): IncomingParseResult {
  if (typeof data !== "object" || data === null) {
    return { type: "invalid", reason: "信封不是对象" };
  }
  const record = data as Record<string, unknown>;
  if (record["source"] !== HANDOFF_SOURCE) {
    return { type: "invalid", reason: "信封 source 不符" };
  }
  if (record["version"] !== HANDOFF_VERSION) {
    return { type: "invalid", reason: "信封 version 不符" };
  }
  const kind = record["kind"];
  if (kind === "handoff-ready" || kind === "handoff-accept" || kind === "handoff-cancel") {
    return { type: "outgoing" };
  }
  if (kind === "handoff-deliver") {
    if (!hasExactKeys(record, DELIVER_KEYS)) {
      return { type: "invalid", reason: "deliver 信封字段集合不合法" };
    }
    if (
      !isString(record["handoffId"]) ||
      !isString(record["challenge"]) ||
      !isString(record["nonce"]) ||
      !isString(record["expiresAt"]) ||
      typeof record["payload"] !== "object" ||
      record["payload"] === null
    ) {
      return { type: "invalid", reason: "deliver 信封字段类型不合法" };
    }
    return { type: "deliver", envelope: record as unknown as HandoffDeliverEnvelope };
  }
  if (kind === "handoff-unavailable") {
    if (!hasExactKeys(record, UNAVAILABLE_KEYS)) {
      return { type: "invalid", reason: "unavailable 信封字段集合不合法" };
    }
    if (
      !isString(record["handoffId"]) ||
      !isString(record["challenge"]) ||
      !HANDOFF_UNAVAILABLE_REASONS.includes(record["reason"] as HandoffUnavailableReason)
    ) {
      return { type: "invalid", reason: "unavailable 信封字段类型不合法" };
    }
    return { type: "unavailable", envelope: record as unknown as HandoffUnavailableEnvelope };
  }
  if (kind === "handoff-final-ack") {
    const keys = [...FINAL_ACK_KEYS, ...(typeof record["error"] === "string" ? ["error"] : [])];
    if (!hasExactKeys(record, keys)) {
      return { type: "invalid", reason: "final-ack 信封字段集合不合法" };
    }
    if (
      !isString(record["handoffId"]) ||
      !isString(record["nonce"]) ||
      (record["outcome"] !== "accept" && record["outcome"] !== "cancel") ||
      typeof record["ok"] !== "boolean"
    ) {
      return { type: "invalid", reason: "final-ack 信封字段类型不合法" };
    }
    return { type: "final-ack", envelope: record as unknown as HandoffFinalAckEnvelope };
  }
  return { type: "invalid", reason: "未知信封类型" };
}
