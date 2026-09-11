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
 * 4. 用户决策后 sendAccept / sendCancel（携带 deliver 的 nonce）并等待
 *   BG 经 CSW 回传的终局 ack（M5-FE-A01）：
 *   - accept 发送前重新检查 TTL：过期则不发送、按 expired 返回（fail closed，
 *     过期不得产生 JD）；
 *   - cancel 不做本地 TTL 拦截（M5-FE-A02-E1）：deliver 后过期仍发送
 *     handoff-cancel，由 BG 物理删除 payload/reservation、写 expired 墓碑
 *     后回终局 ack；只有该可信 ack 能证明扩展侧已清除；
 *   - ack 携带 handoffId+nonce+outcome 匹配才采信；
 *   - ack 丢失/超时自动重发同一终局（BG 幂等，重复 accept/cancel 安全）；
 *   - 重试耗尽返回 ack-timeout —— 调用方不得据此宣称「扩展已清除」。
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
/** 终局 ack 单次等待窗口与最大尝试次数（M5-FE-A01）。 */
export const HANDOFF_ACK_TIMEOUT_MS = 3_000;
export const HANDOFF_ACK_MAX_ATTEMPTS = 3;

export interface HandoffDelivery {
  handoffId: string;
  nonce: string;
  expiresAt: string;
  payload: CapturePayload;
}

/** 终局结果：ok 来自 BG 确定性 ack；error 为 BG 拒绝原因或本地 ack-timeout。 */
export type HandoffFinalResult = { ok: true } | { ok: false; error: string };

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
  /**
   * 用户确认保存成功之后调用；发送前重查 TTL（过期 accept fail closed，
   * 不发送、不产生 JD），等待终局 ack（自动重发）。
   * 无 deliver 时返回 no-delivery。
   */
  sendAccept: () => Promise<HandoffFinalResult>;
  /**
   * 用户取消交接时调用；语义同 sendAccept，但不做本地 TTL 拦截
   * （M5-FE-A02-E1）：过期仍发送 cancel，由 BG 清除后回终局 ack。
   */
  sendCancel: () => Promise<HandoffFinalResult>;
  dispose: () => void;
}

export interface HandoffSessionOptions {
  handoffId: string;
  handlers: HandoffSessionHandlers;
  timeoutMs?: number;
  ackTimeoutMs?: number;
  ackMaxAttempts?: number;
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
  const ackTimeoutMs = options.ackTimeoutMs ?? HANDOFF_ACK_TIMEOUT_MS;
  const ackMaxAttempts = options.ackMaxAttempts ?? HANDOFF_ACK_MAX_ATTEMPTS;
  const now = options.now ?? (() => Date.now());
  const randomHex = options.randomHex ?? defaultRandomHex;

  let challenge = "";
  let timer: ReturnType<typeof setTimeout> | null = null;
  let delivered: HandoffDelivery | null = null;
  let settled = false;
  let disposed = false;

  interface PendingFinal {
    nonce: string;
    outcome: "accept" | "cancel";
    resolve: (result: HandoffFinalResult) => void;
  }
  let pendingFinal: PendingFinal | null = null;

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
    if (disposed) return;
    // ADR §4.4：origin 与来源窗口必须匹配本页自身。
    if (event.origin !== window.location.origin) return;
    if (event.source !== window) return;
    if (!isHandoffMessage(event.data)) return;

    const parsed = parseIncomingEnvelope(event.data);

    // 终局 ack 在 settle 之后仍会到达：按 handoffId + nonce + outcome 精确
    // 匹配未决终局；不匹配的一律静默忽略（迟到/无关应答）。
    if (parsed.type === "final-ack") {
      const ack = parsed.envelope;
      if (
        pendingFinal &&
        ack.handoffId === handoffId &&
        ack.nonce === pendingFinal.nonce &&
        ack.outcome === pendingFinal.outcome
      ) {
        const pending = pendingFinal;
        pendingFinal = null;
        pending.resolve(ack.ok ? { ok: true } : { ok: false, error: ack.error ?? "rejected" });
      }
      return;
    }

    if (settled) return;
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

  const sendFinal = (outcome: "accept" | "cancel"): Promise<HandoffFinalResult> => {
    if (disposed) return Promise.resolve({ ok: false, error: "disposed" });
    if (!delivered) return Promise.resolve({ ok: false, error: "no-delivery" });
    if (pendingFinal) return Promise.resolve({ ok: false, error: "busy" });

    const current = delivered;
    // M5-FE-A01：accept 发送前重新检查 TTL —— 已过期的交接不再发起 accept
    // 终局，调用方据此拒绝落库（deliver 后过期不得产生 JD，fail closed）。
    // M5-FE-A02-E1：cancel 不做本地 TTL 拦截 —— 过期仍向 BG 发送幂等
    // cancel/cleanup 请求；BG 物理删除 payload/reservation、写 expired 墓碑
    // 后回终局 ack，页面只凭该可信 ack 宣称「扩展侧已清除」。
    if (outcome === "accept" && Date.parse(current.expiresAt) <= now()) {
      return Promise.resolve({ ok: false, error: "expired" });
    }

    const build = outcome === "accept" ? buildAcceptEnvelope : buildCancelEnvelope;

    return new Promise<HandoffFinalResult>((resolve) => {
      let attempts = 0;
      let ackTimer: ReturnType<typeof setTimeout> | null = null;

      const finish = (result: HandoffFinalResult) => {
        if (ackTimer !== null) clearTimeout(ackTimer);
        resolve(result);
      };

      pendingFinal = {
        nonce: current.nonce,
        outcome,
        resolve: finish,
      };

      const attempt = () => {
        attempts += 1;
        window.postMessage(
          build(current.handoffId, current.nonce),
          window.location.origin,
        );
        ackTimer = setTimeout(() => {
          ackTimer = null;
          if (!pendingFinal || disposed) return;
          if (attempts >= ackMaxAttempts) {
            pendingFinal = null;
            // 不确定性出口：ack 丢失 ≠ 失败，调用方必须按未知处理。
            resolve({ ok: false, error: "ack-timeout" });
            return;
          }
          attempt(); // ack 丢失：重发同一终局（BG 幂等）。
        }, ackTimeoutMs);
      };
      attempt();
    });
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
    sendAccept: () => sendFinal("accept"),
    sendCancel: () => sendFinal("cancel"),
    dispose() {
      disposed = true;
      clearTimer();
      if (pendingFinal) {
        const pending = pendingFinal;
        pendingFinal = null;
        pending.resolve({ ok: false, error: "disposed" });
      }
      window.removeEventListener("message", onMessage);
    },
  };
}
