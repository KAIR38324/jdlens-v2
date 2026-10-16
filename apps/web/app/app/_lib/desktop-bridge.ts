import {
  SecretProtectionError,
  type SecretProtector,
  type SecretProtectionErrorCode,
} from "@jdlens/local-data";

export type DesktopSecretResult =
  | { ok: true; value: string }
  | { ok: false; code: SecretProtectionErrorCode };

export interface DesktopBridge {
  version: 1;
  protect(value: string): Promise<DesktopSecretResult>;
  unprotect(ciphertext: string): Promise<DesktopSecretResult>;
}

declare global {
  interface Window {
    /** Untrusted until the complete versioned shape has been checked. */
    jdlensDesktop?: unknown;
  }
}

const KEY_BYTES = 4096;
const CIPHERTEXT_BYTES = 64 * 1024;
const CODES = new Set<SecretProtectionErrorCode>([
  "SECRET_PROTECTION_UNAVAILABLE", "SECRET_ENCRYPT_FAILED", "SECRET_DECRYPT_FAILED", "SECRET_INPUT_INVALID",
]);

/** Presence is enough to forbid falling back to Web plaintext/API overrides. */
export function isDesktopMode(): boolean {
  return typeof window !== "undefined" && "jdlensDesktop" in window;
}

function readBridge(): DesktopBridge {
  try {
    const value = window.jdlensDesktop;
    if (value && typeof value === "object" && "version" in value && value.version === 1 &&
        "protect" in value && typeof value.protect === "function" &&
        "unprotect" in value && typeof value.unprotect === "function" &&
        Object.keys(value).sort().join(",") === "protect,unprotect,version") {
      return value as DesktopBridge;
    }
  } catch { /* Native/shape errors never cross this boundary. */ }
  throw new SecretProtectionError("SECRET_PROTECTION_UNAVAILABLE");
}

export function desktopBridgeIsReady(): boolean {
  if (!isDesktopMode()) return false;
  try { readBridge(); return true; } catch { return false; }
}

function boundedString(value: unknown, limit: number): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= limit &&
    new TextEncoder().encode(value).byteLength <= limit;
}

async function invoke(operation: "protect" | "unprotect", value: string): Promise<string> {
  if (!boundedString(value, operation === "protect" ? KEY_BYTES : CIPHERTEXT_BYTES)) {
    throw new SecretProtectionError("SECRET_INPUT_INVALID");
  }
  const bridge = readBridge();
  const fallback = operation === "protect" ? "SECRET_ENCRYPT_FAILED" : "SECRET_DECRYPT_FAILED";
  let result: unknown;
  try { result = await bridge[operation](value); } catch { throw new SecretProtectionError(fallback); }
  try {
    if (result && typeof result === "object") {
      if ("ok" in result && result.ok === true && "value" in result &&
          Object.keys(result).length === 2 &&
          boundedString(result.value, operation === "protect" ? CIPHERTEXT_BYTES : KEY_BYTES)) {
        if (result.value === value) throw new SecretProtectionError(fallback);
        return result.value;
      }
      if ("ok" in result && result.ok === false && "code" in result &&
          Object.keys(result).length === 2 && CODES.has(result.code as SecretProtectionErrorCode)) {
        throw new SecretProtectionError(result.code as SecretProtectionErrorCode);
      }
    }
  } catch (error) {
    if (error instanceof SecretProtectionError) throw error;
    throw new SecretProtectionError(fallback);
  }
  throw new SecretProtectionError(fallback);
}

/** An invalid present bridge returns a rejecting protector, never Web mode. */
export function createDesktopSecretProtector(): SecretProtector | undefined {
  if (!isDesktopMode()) return undefined;
  return {
    protect: (value) => invoke("protect", value),
    unprotect: (value) => invoke("unprotect", value),
  };
}
