/**
 * 扩展内部消息协议（popup/options/extractor/CSW ↔ BG，chrome.runtime.sendMessage）。
 * 这是扩展内部通道，不是 ADR §4 的页面信封，也不是冻结契约。
 */
import type { CapturePayload } from "@jdlens/contract-client/generated";
import type { CaptureDraft } from "../lib/capture";

export const EXT_MESSAGE_PREFIX = "jdlens-ext/";

export type ExtMessage =
  | { type: "jdlens-ext/extract-result"; tabUrl: string; result: ExtractBroadcast }
  | { type: "jdlens-ext/get-config" }
  | { type: 'jdlens-ext/pair-desktop'; code: string }
  | { type: 'jdlens-ext/select-desktop'; enabled: boolean }
  | { type: 'jdlens-ext/forget-desktop' }
  | { type: "jdlens-ext/save-config"; webOrigin: string; devLoopbackAcknowledged: boolean }
  | { type: "jdlens-ext/list-handoffs" }
  | { type: "jdlens-ext/create-handoff"; payload: CapturePayload }
  | { type: "jdlens-ext/discard-handoff"; handoffId: string }
  | { type: "jdlens-ext/reopen-handoff"; handoffId: string }
  | { type: "jdlens-ext/handoff-request"; handoffId: string; pageOrigin: string; challenge: string }
  | {
      type: "jdlens-ext/handoff-final";
      handoffId: string;
      nonce: string;
      outcome: "accept" | "cancel";
    };

export interface ExtractBroadcast {
  ok: boolean;
  draft: CaptureDraft | null;
  via: string | null;
  error: string | null;
}

export interface ExtConfig {
  webOrigin: string;
  devLoopbackAcknowledged: boolean;
}

export interface PendingHandoffView {
  handoffId: string;
  title: string;
  company: string;
  createdAt: string;
  expiresAt: string;
}

export type ExtResponse =
  | { ok: true; config: ExtConfig; desktop?: { enabled: boolean; paired: boolean } }
  | { ok: true; handoffs: PendingHandoffView[] }
  | { ok: true; handoffId: string }
  | { ok: true }
  | {
      ok: true;
      deliver: { nonce: string; expiresAt: string; payload: CapturePayload };
    }
  | { ok: false; error: string; reason?: string };

export function isExtMessage(value: unknown): value is ExtMessage {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { type?: unknown }).type === "string" &&
    (value as { type: string }).type.startsWith(EXT_MESSAGE_PREFIX)
  );
}
