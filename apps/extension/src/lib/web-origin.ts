/**
 * webOrigin 可信性校验（ADR §3.1）：
 * 仅接受 `https://host[:port]`（无路径/查询/片段），或用户显式确认过开发模式的
 * `http://localhost|127.0.0.1[:port]`。返回值规范化（去尾斜杠）；不合法返回 null。
 */
const HTTPS_ORIGIN_RE = /^https:\/\/[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*(?::[1-9][0-9]{0,4})?$/;
const DEV_LOOPBACK_RE = /^http:\/\/(?:localhost|127\.0\.0\.1)(?::[1-9][0-9]{0,4})?$/;

export interface WebOriginCheck {
  ok: boolean;
  /** 规范化后的 origin（无尾斜杠）；不合法时为 null。 */
  origin: string | null;
  /** true 表示这是开发模式 loopback，需要 devLoopbackAcknowledged 才可信。 */
  isDevLoopback: boolean;
  reason: string | null;
}

export function checkWebOrigin(raw: string): WebOriginCheck {
  const input = raw.trim().replace(/\/+$/, "");
  if (HTTPS_ORIGIN_RE.test(input)) {
    return { ok: true, origin: input, isDevLoopback: false, reason: null };
  }
  if (DEV_LOOPBACK_RE.test(input)) {
    return { ok: true, origin: input, isDevLoopback: true, reason: null };
  }
  return {
    ok: false,
    origin: null,
    isDevLoopback: false,
    reason: "仅支持 https://主机[:端口]；http 仅限开发模式的 localhost/127.0.0.1，且不允许路径、查询或片段。",
  };
}

/** ADR §3.1 的可信判定：https 直接可信；dev loopback 需用户显式确认。 */
export function isTrustedWebOrigin(
  raw: string,
  devLoopbackAcknowledged: boolean,
): { trusted: boolean; origin: string | null; reason: string | null } {
  const check = checkWebOrigin(raw);
  if (!check.ok || check.origin === null) {
    return { trusted: false, origin: null, reason: check.reason };
  }
  if (check.isDevLoopback && !devLoopbackAcknowledged) {
    return {
      trusted: false,
      origin: check.origin,
      reason: "http 开发模式 origin 需要在设置页显式勾选确认后才可使用。",
    };
  }
  return { trusted: true, origin: check.origin, reason: null };
}
