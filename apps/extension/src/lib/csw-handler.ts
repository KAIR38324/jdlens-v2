/**
 * CSW（web-handoff content script）的纯逻辑（ADR §4），与 window/chrome API
 * 解耦：entrypoint 注入真实的 postMessage 与 runtime.sendMessage，测试注入替身。
 *
 * 职责：
 * 1. 只接受 origin/来源窗口均等于本页的消息；
 * 2. handoff-ready → 严格信封校验 + handoffId 与 URL 一致 → 代 PAGE 向 BG
 *    请求记录（携带 challenge，BG 据此原子预留 owner）→ 回 deliver
 *    （challenge 原样回显）或 unavailable（不含 payload）；
 * 3. handoff-accept / handoff-cancel → 严格信封校验 → 转发 BG 终局 →
 *    把 BG 的确定性结果以 handoff-final-ack 回传给 PAGE（M5-FE-A01：
 *    页面必须等到终局 ack 才能宣称扩展侧已清除）；
 * 4. 其它消息一律静默忽略；畸形协议信封 fail closed（不回任何内容）。
 */
import type { CapturePayload } from "@jdlens/contract-client/generated";
import {
  validateHandoffReady,
  validateHandoffAccept,
  validateHandoffCancel,
} from "../generated/validators";
import type { UnavailableReason } from "./handoff-service";

export const CSW_SOURCE = "jdlens-extension";
export const CSW_VERSION = 1;

export type HandoffRequestResult =
  | { status: "deliver"; nonce: string; expiresAt: string; payload: CapturePayload }
  | { status: "unavailable"; reason: UnavailableReason };

/** BG handoff-final 的应答形状（扩展内部消息，不是页面信封）。 */
export type FinalForwardResult = { ok: true } | { ok: false; error?: string };

export interface CswDeps {
  locationOrigin: string;
  /** 当前页面完整 URL（用于 handoffId 与 query 一致性校验）。 */
  pageUrl: string;
  postToPage: (envelope: Record<string, unknown>) => void;
  requestHandoff: (
    handoffId: string,
    pageOrigin: string,
    challenge: string,
  ) => Promise<HandoffRequestResult>;
  forwardFinal: (msg: {
    handoffId: string;
    nonce: string;
    outcome: "accept" | "cancel";
    challenge: string | null;
  }) => Promise<unknown>;
}

export interface CswIncomingEvent {
  origin: string;
  /** entrypoint 已核对 event.source === window 的结果。 */
  isOwnWindow: boolean;
  data: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function createCswMessageHandler(deps: CswDeps) {
  /** 每个 handoffId 最近一次应答过的 challenge，用于 accept/cancel 转发。 */
  const answeredChallenges = new Map<string, string>();

  const postUnavailable = (handoffId: string, challenge: string, reason: UnavailableReason) => {
    deps.postToPage({
      kind: "handoff-unavailable",
      source: CSW_SOURCE,
      version: CSW_VERSION,
      handoffId,
      challenge,
      reason,
    });
  };

  return async function handleCswMessage(event: CswIncomingEvent): Promise<void> {
    if (!event.isOwnWindow) return;
    if (event.origin !== deps.locationOrigin) return;
    if (!isRecord(event.data)) return;
    if (event.data["source"] !== CSW_SOURCE || event.data["version"] !== CSW_VERSION) return;

    const kind = event.data["kind"];

    if (kind === "handoff-ready") {
      if (!validateHandoffReady(event.data)) return;
      const ready = event.data as unknown as { handoffId: string; challenge: string };
      let urlHandoffId: string | null = null;
      try {
        urlHandoffId = new URL(deps.pageUrl).searchParams.get("handoffId");
      } catch {
        urlHandoffId = null;
      }
      if (urlHandoffId !== ready.handoffId) return;

      const result = await deps.requestHandoff(
        ready.handoffId,
        deps.locationOrigin,
        ready.challenge,
      );
      if (result.status === "unavailable") {
        postUnavailable(ready.handoffId, ready.challenge, result.reason);
        return;
      }
      answeredChallenges.set(ready.handoffId, ready.challenge);
      deps.postToPage({
        kind: "handoff-deliver",
        source: CSW_SOURCE,
        version: CSW_VERSION,
        handoffId: ready.handoffId,
        challenge: ready.challenge,
        nonce: result.nonce,
        expiresAt: result.expiresAt,
        payload: result.payload,
      });
      return;
    }

    if (kind === "handoff-accept" || kind === "handoff-cancel") {
      const valid =
        kind === "handoff-accept"
          ? validateHandoffAccept(event.data)
          : validateHandoffCancel(event.data);
      if (!valid) return;
      const final = event.data as unknown as { handoffId: string; nonce: string };
      const outcome = kind === "handoff-accept" ? ("accept" as const) : ("cancel" as const);
      const result = (await deps.forwardFinal({
        handoffId: final.handoffId,
        nonce: final.nonce,
        outcome,
        challenge: answeredChallenges.get(final.handoffId) ?? null,
      })) as FinalForwardResult | undefined;
      // M5-FE-A01：把 BG 的确定性终局结果回传页面；ack 在 postMessage 层
      // 丢失时由页面侧重试（BG 终局幂等）。
      const ack: Record<string, unknown> = {
        kind: "handoff-final-ack",
        source: CSW_SOURCE,
        version: CSW_VERSION,
        handoffId: final.handoffId,
        nonce: final.nonce,
        outcome,
        ok: result?.ok === true,
      };
      if (result && result.ok !== true && typeof result.error === "string") {
        ack["error"] = result.error;
      }
      deps.postToPage(ack);
      return;
    }
  };
}
