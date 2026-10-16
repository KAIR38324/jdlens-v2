// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createDesktopSecretProtector, desktopBridgeIsReady, isDesktopMode } from "../desktop-bridge";

const KEY = "sk-bridge-synthetic-marker-1234";
afterEach(() => { delete window.jdlensDesktop; });

function install(overrides: Record<string, unknown> = {}) {
  const bridge = {
    version: 1,
    protect: vi.fn(async () => ({ ok: true, value: "opaque-ciphertext" })),
    unprotect: vi.fn(async () => ({ ok: true, value: KEY })),
    ...overrides,
  };
  window.jdlensDesktop = bridge;
  return bridge;
}

describe("restricted desktop secret bridge adapter", () => {
  it("only absence selects the compatible Web storage path", () => {
    expect(isDesktopMode()).toBe(false);
    expect(createDesktopSecretProtector()).toBeUndefined();
  });

  it("round-trips through the two named operations with no general IPC interface", async () => {
    install();
    expect(desktopBridgeIsReady()).toBe(true);
    const protector = createDesktopSecretProtector()!;
    expect(Object.keys(protector).sort()).toEqual(["protect", "unprotect"]);
    expect(await protector.protect(KEY)).toBe("opaque-ciphertext");
    expect(await protector.unprotect("opaque-ciphertext")).toBe(KEY);
  });

  it.each([undefined, null, {}, { version: 999 }, { version: 1, protect: () => {} }])(
    "a present invalid bridge never falls back to raw Web storage: %j", async (value) => {
      Object.defineProperty(window, "jdlensDesktop", { value, configurable: true, writable: true });
      expect(isDesktopMode()).toBe(true);
      expect(desktopBridgeIsReady()).toBe(false);
      await expect(createDesktopSecretProtector()!.protect(KEY)).rejects.toMatchObject({ code: "SECRET_PROTECTION_UNAVAILABLE" });
    },
  );

  it.each([undefined, null, "plain", { ok: true, value: KEY }, { ok: true, value: "cipher", leaked: KEY }, { ok: false, code: "unknown" }])(
    "malformed protect results produce only a static error: %j", async (result) => {
      install({ protect: async () => result });
      await expect(createDesktopSecretProtector()!.protect(KEY)).rejects.toMatchObject({ code: "SECRET_ENCRYPT_FAILED", message: "SECRET_ENCRYPT_FAILED" });
    },
  );

  it("strips native error messages and thrown result getters", async () => {
    install({ protect: async () => { throw new Error(KEY); } });
    await expect(createDesktopSecretProtector()!.protect(KEY)).rejects.toMatchObject({ message: "SECRET_ENCRYPT_FAILED" });
    install({ protect: async () => ({ get ok() { throw new Error(KEY); } }) });
    await expect(createDesktopSecretProtector()!.protect(KEY)).rejects.toMatchObject({ message: "SECRET_ENCRYPT_FAILED" });
  });

  it.each(["SECRET_PROTECTION_UNAVAILABLE", "SECRET_ENCRYPT_FAILED", "SECRET_DECRYPT_FAILED", "SECRET_INPUT_INVALID"])(
    "preserves the agreed static error code %s", async (code) => {
      install({ protect: async () => ({ ok: false, code }) });
      await expect(createDesktopSecretProtector()!.protect(KEY)).rejects.toMatchObject({ code, message: code });
    },
  );

  it("enforces UTF-8 key bounds and ciphertext bounds before invoking IPC", async () => {
    const protect = vi.fn(async () => ({ ok: true, value: "ciphertext" }));
    const unprotect = vi.fn(async () => ({ ok: true, value: KEY }));
    install({ protect, unprotect });
    const adapter = createDesktopSecretProtector()!;
    await expect(adapter.protect("中".repeat(1366))).rejects.toMatchObject({ code: "SECRET_INPUT_INVALID" });
    await expect(adapter.unprotect("a".repeat(65537))).rejects.toMatchObject({ code: "SECRET_INPUT_INVALID" });
    expect(protect).not.toHaveBeenCalled();
    expect(unprotect).not.toHaveBeenCalled();
    expect(await adapter.protect("a".repeat(4096))).toBe("ciphertext");
    expect(await adapter.unprotect("a".repeat(65536))).toBe(KEY);
  });

  it("rejects oversized, empty or echoed decrypt responses instead of sending them as a Key", async () => {
    for (const value of ["", "中".repeat(1366), "opaque-ciphertext"]) {
      install({ unprotect: async () => ({ ok: true, value }) });
      await expect(createDesktopSecretProtector()!.unprotect("opaque-ciphertext")).rejects.toMatchObject({ code: "SECRET_DECRYPT_FAILED" });
    }
  });
});
