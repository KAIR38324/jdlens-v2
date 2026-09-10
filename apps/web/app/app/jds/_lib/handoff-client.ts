/**
 * F08 PAGE 侧握手会话（ADR §4）：与框架无关，React 组件只是它的订阅者。
 *
 * 生命周期：
 * 1. start 时生成一次性 challenge（32 位小写 hex），向自身 origin 广播
 *   `handoff-ready`，启动 20s deliver 超时；
 * 2. 收到 deliver：origin/来源窗口/信封结构/challenge/handoffId/nonce 格式/
 *   CapturePayload 冻结校验/expiresAt 全部通过才回调 onDelivered（fail closed，
 *   任一不符即拒绝，绝不把内容交给 UI）；
 * 3. 收到 unavailable → onUnavailable(reason)；超时 → onTimeout（可 retry
 *   重新生成 challenge 并再次广播 ready）；
 * 4. 用户决策后 sendAccept / sendCancel（携带 deliver 的 nonce）。
 *
 * challenge / handoffId 不匹配的合法信封一律静默忽略（可能是上一轮广播的迟到
 * 应答），不破坏进行中的重试。
 */
import { validateSchema } from "@jdlens/contract-client";
import type { CapturePayload } from "@jdlens/contract-client/generated";
import {
  HEX_32_RE,
  buildAcceptEnvelope,
  buildCancelEnvelope,
  buildReadyEnvelope,
  isHandoffMessage,
  parseIncomingEnvelope,
  type HandoffUnavailableReason,
} from "./handoff-envelope";

export const HANDOFF_DELIVER_TIMEOUT_MS = 20_000;

export interface HandoffDelivery {
  handoffId: string;
  nonce: string;
  expiresAt: string;
  payload: CapturePayload;
}

export interface HandoffSessionHandlers {
  onDelivered: (delivery: HandoffDelivery) => void;
  onUnavailable: (reason: HandoffUnavailableReason) => void;
  onTimeout: () => void;
  /** 收到带协议标记但校验失败的应答（信封畸形 / nonce 非法 / payload 不过 / 已过期）。 */
  onViolation: (reason: string) => void;
}

export interface HandoffSession {
  readonly handoffId: string;
  /** 当前未决 challenge（每次 ready 广播都会轮换）。 */
  readonly challenge: string;
  /** 重新生成 challenge 并再次广播 ready、重启超时（超时后的「重试」按钮）。 */
  retry: () => void;
  /** 用户确认保存成功之后调用；无 deliver 时是 no-op。 */
  sendAccept: () => void;
  /** 用户取消交接时调用；无 deliver 时是 no-op。 */
  sendCancel: () => void;
  dispose: () => void;
}

export interface HandoffSessionOptions {
  handoffId: string;
  handlers: HandoffSessionHandlers;
  timeoutMs?: number;
  now?: () => number;
  randomHex?: (byteLength: number) => string;
}

function defaultRandomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function startHandoffSession(options: HandoffSessionOptions): HandoffSession {
  const { handoffId, handlers } = options;
  const timeoutMs = options.timeoutMs ?? HANDOFF_DELIVER_TIMEOUT_MS;
  const now = options.now ?? (() => Date.now());
  const randomHex = options.randomHex ?? defaultRandomHex;

  let challenge = "";
  let timer: ReturnType<typeof setTimeout> | null = null;
  let delivered: HandoffDelivery | null = null;
  let settled = false;
  let disposed = false;

  const clearTimer = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const broadcastReady = () => {
    challenge = randomHex(16);
    window.postMessage(buildReadyEnvelope(handoffId, challenge), window.location.origin);
    clearTimer();
    timer = setTimeout(() => {
      timer = null;
      if (!settled && !disposed) handlers.onTimeout();
    }, timeoutMs);
  };

  const settle = () => {
    settled = true;
    clearTimer();
  };

  const onMessage = (event: MessageEvent) => {
    if (disposed || settled) return;
    // ADR §4.4：origin 与来源窗口必须匹配本页自身。
    if (event.origin !== window.location.origin) return;
    if (event.source !== window) return;
    if (!isHandoffMessage(event.data)) return;

    const parsed = parseIncomingEnvelope(event.data);
    if (parsed.type === "outgoing") return;
    if (parsed.type === "invalid") {
      settle();
      handlers.onViolation(parsed.reason);
      return;
    }

    // challenge 绑定本次未决广播；handoffId 绑定本页请求。不匹配的合法信封
    // 静默忽略（迟到应答或无关交接），不得据此失败。
    if (parsed.envelope.handoffId !== handoffId) return;
    if (parsed.envelope.challenge !== challenge) return;

    if (parsed.type === "unavailable") {
      settle();
      handlers.onUnavailable(parsed.envelope.reason);
      return;
    }

    // deliver：nonce 格式 → expiresAt 未过期 → payload 冻结 Schema 严格校验。
    const envelope = parsed.envelope;
    if (!HEX_32_RE.test(envelope.nonce)) {
      settle();
      handlers.onViolation("交接 nonce 格式不合法");
      return;
    }
    const expiresAtMs = Date.parse(envelope.expiresAt);
    if (!Number.isFinite(expiresAtMs) || expiresAtMs <= now()) {
      settle();
      handlers.onViolation("交接已过期");
      return;
    }
    const payloadCheck = validateSchema("CapturePayload", envelope.payload);
    if (!payloadCheck.valid) {
      settle();
      handlers.onViolation("交接内容未通过冻结 CapturePayload 校验");
      return;
    }

    settle();
    delivered = {
      handoffId: envelope.handoffId,
      nonce: envelope.nonce,
      expiresAt: envelope.expiresAt,
      payload: envelope.payload,
    };
    handlers.onDelivered(delivered);
  };

  window.addEventListener("message", onMessage);
  broadcastReady();

  return {
    handoffId,
    get challenge() {
      return challenge;
    },
    retry() {
      if (disposed || settled) return;
      broadcastReady();
    },
    sendAccept() {
      if (disposed || !delivered) return;
      window.postMessage(
        buildAcceptEnvelope(delivered.handoffId, delivered.nonce),
        window.location.origin,
      );
    },
    sendCancel() {
      if (disposed || !delivered) return;
      window.postMessage(
        buildCancelEnvelope(delivered.handoffId, delivered.nonce),
        window.location.origin,
      );
    },
    dispose() {
      disposed = true;
      clearTimer();
      window.removeEventListener("message", onMessage);
    },
  };
}
