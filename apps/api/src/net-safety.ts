import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";
import ipaddr from "ipaddr.js";
import { ApiError } from "./errors.js";

export type ResolvedAddress = Readonly<{ address: string; family: 4 | 6 }>;
export type LookupAll = (hostname: string, signal?: AbortSignal) => Promise<readonly ResolvedAddress[]>;

export const systemLookupAll: LookupAll = async (hostname, signal) => {
  if (signal?.aborted) throw new ApiError("TIMEOUT");
  const records = await dnsLookup(hostname, { all: true, verbatim: true });
  return records.map((record) => ({ address: record.address, family: record.family as 4 | 6 }));
};

export function blockedAddressReason(address: string): string | undefined {
  let parsed: ipaddr.IPv4 | ipaddr.IPv6;
  try {
    parsed = ipaddr.parse(address);
  } catch {
    return "invalid";
  }
  if (parsed.kind() === "ipv6" && (parsed as ipaddr.IPv6).isIPv4MappedAddress()) {
    parsed = (parsed as ipaddr.IPv6).toIPv4Address();
  }
  const range = parsed.range();
  return range === "unicast" ? undefined : range;
}

export type UrlPolicy = Readonly<{
  purpose: "fetch" | "provider";
  allowDevelopmentLoopbackHttp?: boolean;
  allowIpLiteral?: boolean;
  requireHttps?: boolean;
  dnsTimeoutMs?: number;
}>;

async function resolveWithinDeadline(hostname: string, lookupAll: LookupAll, signal: AbortSignal | undefined, timeoutMs: number): Promise<readonly ResolvedAddress[]> {
  if (signal?.aborted) throw new ApiError("TIMEOUT");
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let onAbort: (() => void) | undefined;
  const stopped = new Promise<never>((_resolve, reject) => {
    timeout = setTimeout(() => reject(new ApiError("NETWORK_DNS_FAILED")), timeoutMs);
    if (signal) {
      onAbort = () => reject(new ApiError("TIMEOUT"));
      signal.addEventListener("abort", onAbort, { once: true });
    }
  });
  try {
    return await Promise.race([lookupAll(hostname, signal), stopped]);
  } finally {
    if (timeout) clearTimeout(timeout);
    if (signal && onAbort) signal.removeEventListener("abort", onAbort);
  }
}

function rawAuthority(raw: string): string {
  const scheme = raw.indexOf("://");
  return scheme < 0 ? "" : raw.slice(scheme + 3).split(/[/?#]/u, 1)[0] ?? "";
}

export function normalizeUrl(raw: string, policy: UrlPolicy): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new ApiError(policy.purpose === "provider" ? "SECURITY_ENDPOINT_BLOCKED" : "SECURITY_URL_SCHEME_BLOCKED");
  }
  const developmentLoopback = policy.allowDevelopmentLoopbackHttp === true && url.protocol === "http:";
  const allowedProtocol = policy.requireHttps ? url.protocol === "https:" : url.protocol === "http:" || url.protocol === "https:";
  if ((!allowedProtocol && !developmentLoopback) || url.username || url.password || url.hash) {
    throw new ApiError(policy.purpose === "provider" ? "SECURITY_ENDPOINT_BLOCKED" : "SECURITY_URL_SCHEME_BLOCKED");
  }
  const authority = rawAuthority(raw);
  if (!authority || [...authority].some((character) => (character.codePointAt(0) ?? 0) > 127) || authority.includes("%") || /\\/u.test(authority)) {
    throw new ApiError(policy.purpose === "provider" ? "SECURITY_ENDPOINT_BLOCKED" : "SECURITY_PRIVATE_ADDRESS_BLOCKED");
  }
  if (url.port && !developmentLoopback) {
    throw new ApiError(policy.purpose === "provider" ? "SECURITY_ENDPOINT_BLOCKED" : "SECURITY_PRIVATE_ADDRESS_BLOCKED");
  }
  const hostname = url.hostname.replace(/^\[|\]$/gu, "").toLowerCase();
  if (!hostname || hostname.endsWith(".") || (hostname === "localhost" && !developmentLoopback)) {
    throw new ApiError(policy.purpose === "provider" ? "SECURITY_ENDPOINT_BLOCKED" : "SECURITY_PRIVATE_ADDRESS_BLOCKED");
  }
  if (isIP(hostname) !== 0 && !policy.allowIpLiteral && !developmentLoopback) {
    throw new ApiError(policy.purpose === "provider" ? "SECURITY_ENDPOINT_BLOCKED" : "SECURITY_PRIVATE_ADDRESS_BLOCKED");
  }
  if (developmentLoopback && isIP(hostname) !== 0 && blockedAddressReason(hostname) !== "loopback") {
    throw new ApiError(policy.purpose === "provider" ? "SECURITY_ENDPOINT_BLOCKED" : "SECURITY_PRIVATE_ADDRESS_BLOCKED");
  }
  return url;
}

export async function resolveUrlTarget(
  raw: string,
  policy: UrlPolicy,
  lookupAll: LookupAll = systemLookupAll,
  signal?: AbortSignal,
): Promise<{ url: URL; addresses: readonly ResolvedAddress[]; selected: ResolvedAddress }> {
  const url = normalizeUrl(raw, policy);
  const hostname = url.hostname.replace(/^\[|\]$/gu, "");
  const developmentLoopback = policy.allowDevelopmentLoopbackHttp === true && url.protocol === "http:";
  try {
    const addresses = isIP(hostname)
      ? [{ address: hostname, family: isIP(hostname) as 4 | 6 }]
      : await resolveWithinDeadline(hostname, lookupAll, signal, policy.dnsTimeoutMs ?? 3_000);
    if (addresses.length === 0) throw new ApiError("NETWORK_DNS_FAILED");
    const blocked = developmentLoopback
      ? addresses.some((entry) => blockedAddressReason(entry.address) !== "loopback")
      : addresses.some((entry) => blockedAddressReason(entry.address) !== undefined);
    if (blocked) {
      throw new ApiError(policy.purpose === "provider" ? "SECURITY_ENDPOINT_BLOCKED" : "SECURITY_PRIVATE_ADDRESS_BLOCKED");
    }
    return { url, addresses, selected: addresses[0]! };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (signal?.aborted) throw new ApiError("TIMEOUT");
    throw new ApiError("NETWORK_DNS_FAILED");
  }
}
