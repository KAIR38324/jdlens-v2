import { validateSchema } from '@jdlens/contract-client';
import type { HandoffDelivery, HandoffFinalResult, HandoffSession, HandoffSessionOptions } from './handoff-client';
import { HEX_32_RE, type HandoffUnavailableReason } from './handoff-envelope';

const reasons = new Set(['not-found', 'consumed', 'cancelled', 'expired', 'reserved']);
const ownerKey = (id: string) => `jdlens.desktop.handoff.owner.${id}`;
export function startDesktopHandoffSession(options: HandoffSessionOptions): HandoffSession {
  let disposed = false, delivery: HandoffDelivery | null = null;
  let owner: string;
  try { owner = sessionStorage.getItem(ownerKey(options.handoffId)) ?? crypto.randomUUID(); sessionStorage.setItem(ownerKey(options.handoffId), owner); }
  catch { owner = crypto.randomUUID(); }
  const controllers = new Set<AbortController>();
  const call = async (path: string, body: unknown) => {
    const controller = new AbortController(); controllers.add(controller);
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 8000);
    try {
      const response = await fetch(`/desktop-extension/${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: controller.signal, cache: 'no-store', credentials: 'omit', redirect: 'error' });
      const value: unknown = await response.json();
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('invalid');
      return { ok: response.ok, value: value as Record<string, unknown> };
    } finally { clearTimeout(timer); controllers.delete(controller); }
  };
  const retry = () => {
    void call('resolve', { handoffId: options.handoffId, owner }).then(({ ok, value }) => {
      if (disposed) return;
      if (!ok) {
        if (typeof value.error === 'string' && reasons.has(value.error)) options.handlers.onUnavailable(value.error as HandoffUnavailableReason);
        else options.handlers.onViolation('桌面接收通道拒绝请求');
        return;
      }
      if (value.handoffId !== options.handoffId || typeof value.nonce !== 'string' || !HEX_32_RE.test(value.nonce) || typeof value.expiresAt !== 'string' || !Number.isFinite(Date.parse(value.expiresAt)) || Date.parse(value.expiresAt) <= (options.now?.() ?? Date.now()) || !validateSchema('CapturePayload', value.payload).valid) {
        options.handlers.onViolation('桌面交接内容或有效期无效'); return;
      }
      delivery = value as unknown as HandoffDelivery;
      options.handlers.onDelivered(delivery);
    }).catch(() => { if (!disposed) options.handlers.onTimeout(); });
  };
  const finalize = async (outcome: 'accept' | 'cancel'): Promise<HandoffFinalResult> => {
    if (disposed) return { ok: false, error: 'disposed' };
    if (!delivery) return { ok: false, error: 'no-delivery' };
    try {
      const result = await call('finalize', { handoffId: options.handoffId, owner, nonce: delivery.nonce, outcome });
      return result.ok && result.value.ok === true ? { ok: true } : { ok: false, error: typeof result.value.error === 'string' ? result.value.error : 'ack-timeout' };
    } catch { return { ok: false, error: disposed ? 'disposed' : 'ack-timeout' }; }
  };
  retry();
  return { handoffId: options.handoffId, challenge: owner, retry, sendAccept: () => finalize('accept'), sendCancel: () => finalize('cancel'), dispose: () => { disposed = true; for (const controller of controllers) controller.abort(); } };
}
