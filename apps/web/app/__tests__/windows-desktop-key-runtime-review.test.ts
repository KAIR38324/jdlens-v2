// @vitest-environment jsdom
import "../../../../packages/local-data/node_modules/fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SecretsGateway } from "@jdlens/local-data";

const KEY = "independent-runtime-synthetic-MARKER-2468";
const opened: Array<{ close(): void }> = [];
let secrets: SecretsGateway | undefined;
let runtime: typeof import("../app/_lib/runtime");
let db: import("../../../../packages/local-data/src/db/secrets").SecretsDatabase;

beforeEach(async () => {
  vi.resetModules();
  const values = new Map<string, string>();
  // Node 25 exposes an incomplete host localStorage; use a deterministic Web store.
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    clear: () => values.clear(),
  });
  // Module/validator/database initialization is setup, not Key request behavior.
  // Keep it outside the unchanged 5000ms per-case assertion budget.
  runtime = await import("../app/_lib/runtime");
  const client = await import("@jdlens/contract-client");
  client.getValidator("ConnectionTestRequest");
  const { SecretsDatabase } = await import("../../../../packages/local-data/src/db/secrets");
  db = new SecretsDatabase(); opened.push(db); await db.open();
});
afterEach(() => {
  secrets?.close(); secrets = undefined;
  opened.splice(0).forEach((entry) => entry.close());
  delete window.jdlensDesktop;
  localStorage.clear();
  vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks();
});

function config() {
  return { id: "runtime-review", providerId: "custom", displayName: "Synthetic", baseUrl: "https://provider.example/v1", model: "synthetic", apiKey: KEY, isDefault: true };
}

const request = { provider: { providerId: "custom" as const, baseUrl: "https://provider.example/v1", model: "synthetic" }, outputLanguage: "zh-CN" as const, probe: { requireJson: true, requireStreaming: true } };

function staleOverride() {
  localStorage.setItem("jdlens.apiBaseOverride", "https://stale-override.example/v1");
  vi.stubEnv("NEXT_PUBLIC_JDLENS_API_BASE", "https://stale-env.example/v1");
}

describe("independent bridge-to-request integration", () => {
  it("valid desktop protection persists ciphertext and sends the Key only to same-origin API", async () => {
    staleOverride();
    window.jdlensDesktop = { version: 1, protect: async () => ({ ok: true, value: "opaque-runtime-ciphertext" }), unprotect: async () => ({ ok: true, value: KEY }) };
    secrets = runtime.getSecretsGateway();
    await secrets.clearAll();
    await secrets.putProviderConfig(config());
    expect((await db.providerConfigs.get(config().id))?.apiKey).toBe("opaque-runtime-ciphertext");
    expect(JSON.stringify(await db.providerConfigs.toArray())).not.toContain(KEY);
    const fetch = vi.fn(async () => { throw new TypeError("synthetic stop after capture"); });
    vi.stubGlobal("fetch", fetch);
    await expect(runtime.getContractClient().testConnection(request)).rejects.toThrow();
    expect(fetch).toHaveBeenCalledTimes(1);
    const call = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(call[0]).toBe("/api/v2/ai/connections:test");
    expect(new Headers(call[1].headers).get("authorization")).toBe(`Bearer ${KEY}`);
    expect(call[0]).not.toContain(KEY);
    expect(call[1].body).not.toContain(KEY);
  });

  it.each([undefined, null, { version: 999 }, { version: 1, protect: "invalid", unprotect: "invalid" }])(
    "present malformed bridge %j blocks persistence and sends no request", async (bridge) => {
      staleOverride();
      Object.defineProperty(window, "jdlensDesktop", { configurable: true, writable: true, value: bridge });
      secrets = runtime.getSecretsGateway(); await secrets.clearAll();
      await expect(secrets.putProviderConfig(config())).rejects.toMatchObject({ code: "SECRET_PROTECTION_UNAVAILABLE" });
      expect(await secrets.listMasked()).toEqual([]);
      expect(runtime.resolveApiBase()).toEqual({ baseUrl: "", source: "same-origin" });
    },
  );

  it("unknown protection and corrupt ciphertext fail before HTTP and retain recovery state", async () => {
    window.jdlensDesktop = { version: 1, protect: async () => ({ ok: true, value: "opaque-runtime-ciphertext" }), unprotect: async () => ({ ok: false, code: "SECRET_DECRYPT_FAILED" }) };
    secrets = runtime.getSecretsGateway(); await secrets.clearAll(); await secrets.putProviderConfig(config());
    const fetch = vi.fn(); vi.stubGlobal("fetch", fetch);
    await expect(runtime.getContractClient().testConnection(request)).rejects.toMatchObject({ message: "SECRET_DECRYPT_FAILED" });
    await db.providerConfigs.update(config().id, { keyProtection: 927 });
    await expect(runtime.getContractClient().testConnection(request)).rejects.toMatchObject({ message: "SECRET_DECRYPT_FAILED" });
    expect(fetch).not.toHaveBeenCalled();
    expect((await db.providerConfigs.get(config().id))?.apiKey).toBe("opaque-runtime-ciphertext");
    expect((await secrets.listMasked())[0]?.keyProtectionError).toBe("SECRET_DECRYPT_FAILED");
  });

  it("complete bridge absence preserves Web override and plaintext compatibility", async () => {
    staleOverride();
    secrets = runtime.getSecretsGateway(); await secrets.clearAll(); await secrets.putProviderConfig(config());
    expect(await secrets.getApiKey(config().id)).toBe(KEY);
    expect(runtime.resolveApiBase()).toEqual({ baseUrl: "https://stale-override.example/v1", source: "override" });
    // Desktop main must reject a missing preload before reaching this Web path.
  });
});
