import { afterEach, describe, expect, it, vi } from "vitest";
import { SecretsDatabase } from "../db/secrets.js";
import { SecretsGateway } from "../gateways/secrets.js";
import { uniqueDbName } from "./helpers.js";

const KEY = "sk-desktop-synthetic-marker-1234";
const gateways: SecretsGateway[] = [];
const databases: SecretsDatabase[] = [];

function fixture(protector = {
  protect: vi.fn(async (_value: string) => "opaque-ciphertext"),
  unprotect: vi.fn(async (_value: string) => KEY),
}) {
  const name = uniqueDbName("protected-secrets");
  const gateway = new SecretsGateway({ name, protector });
  const db = new SecretsDatabase({ name });
  gateways.push(gateway);
  databases.push(db);
  return { name, gateway, db, protector };
}

function config(id = "provider-1", apiKey = KEY) {
  return {
    id, providerId: "custom", displayName: "Synthetic", baseUrl: null,
    model: "synthetic", apiKey, isDefault: true,
  };
}

async function seedLegacy(db: SecretsDatabase, id = "provider-1", apiKey = KEY) {
  await db.providerConfigs.put({ ...config(id, apiKey), createdAt: "2026-01-01", updatedAt: "2026-01-02" });
}

afterEach(() => {
  gateways.splice(0).forEach((gateway) => gateway.close());
  databases.splice(0).forEach((db) => db.close());
});

describe("desktop secret protection", () => {
  it("persists ciphertext and a masked preview, with no plaintext anywhere in the row", async () => {
    const { gateway, db, protector } = fixture();
    const saved = await gateway.putProviderConfig(config());
    const row = await db.providerConfigs.get(saved.id);
    expect(JSON.stringify(row)).not.toContain(KEY);
    expect(row).toMatchObject({ apiKey: "opaque-ciphertext", keyProtection: 1, apiKeyPreview: "••••1234" });
    expect(saved.apiKeyPreview).toBe("••••1234");
    expect(await gateway.getApiKey(saved.id)).toBe(KEY);
    expect(protector.unprotect).toHaveBeenCalledWith("opaque-ciphertext");
  });

  it("does not persist or demote the old default when protection fails", async () => {
    const { gateway, db, protector } = fixture();
    await seedLegacy(db, "old");
    protector.protect.mockRejectedValue(new Error(`unsafe ${KEY}`));
    await expect(gateway.putProviderConfig(config("new"))).rejects.toMatchObject({ code: "SECRET_ENCRYPT_FAILED", message: "SECRET_ENCRYPT_FAILED" });
    expect(await db.providerConfigs.count()).toBe(1);
    expect((await db.providerConfigs.get("old"))?.isDefault).toBe(true);
  });

  it("preserves encrypted key bytes during metadata changes without decrypting", async () => {
    const { gateway, db, protector } = fixture();
    await gateway.putProviderConfig(config());
    protector.protect.mockClear();
    protector.unprotect.mockRejectedValue(new Error(KEY));
    await gateway.updateProviderConfig("provider-1", { displayName: "Renamed", capabilities: ["json"] });
    expect((await db.providerConfigs.get("provider-1"))?.apiKey).toBe("opaque-ciphertext");
    expect(protector.protect).not.toHaveBeenCalled();
    expect(protector.unprotect).not.toHaveBeenCalled();
    expect((await gateway.listMasked())[0]?.apiKeyPreview).toBe("••••1234");
  });

  it("a failed key replacement preserves the complete existing config", async () => {
    const { gateway, db, protector } = fixture();
    await gateway.putProviderConfig(config());
    const before = await db.providerConfigs.get("provider-1");
    protector.protect.mockRejectedValue(new Error(KEY));
    await expect(gateway.updateProviderConfig("provider-1", { apiKey: "replacement", displayName: "Not saved" })).rejects.toMatchObject({ code: "SECRET_ENCRYPT_FAILED" });
    expect(await db.providerConfigs.get("provider-1")).toEqual(before);
  });

  it("migrates all legacy rows atomically outside the IPC transaction, preserving timestamps", async () => {
    const { gateway, db, protector } = fixture();
    await seedLegacy(db);
    await seedLegacy(db, "provider-2", "legacy-second-key");
    protector.protect.mockImplementation(async () => {
      // A separate IDB transaction must remain possible while IPC is pending.
      expect(await db.providerConfigs.count()).toBe(2);
      await new Promise((resolve) => setTimeout(resolve, 1));
      return "opaque-ciphertext";
    });
    const masked = await gateway.listMasked();
    expect(masked).toHaveLength(2);
    const rows = await db.providerConfigs.toArray();
    expect(JSON.stringify(rows)).not.toContain(KEY);
    expect(JSON.stringify(rows)).not.toContain("legacy-second-key");
    expect(rows.every((row) => row.keyProtection === 1 && row.updatedAt === "2026-01-02")).toBe(true);
    await gateway.listMasked();
    expect(protector.protect).toHaveBeenCalledTimes(2);
  });

  it("migration failure leaves every old row intact, marks recovery, and blocks the request channel", async () => {
    const { gateway, db, protector } = fixture();
    await seedLegacy(db);
    await seedLegacy(db, "provider-2");
    const before = await db.providerConfigs.toArray();
    protector.protect.mockResolvedValueOnce("first-ciphertext").mockRejectedValue(new Error(KEY));
    const masked = await gateway.listMasked();
    expect(masked.every((row) => row.keyProtectionError === "SECRET_ENCRYPT_FAILED")).toBe(true);
    expect(await db.providerConfigs.toArray()).toEqual(before);
    await expect(gateway.getApiKey("provider-1")).rejects.toMatchObject({ code: "SECRET_ENCRYPT_FAILED" });
    expect(protector.unprotect).not.toHaveBeenCalled();
    expect(await gateway.deleteProviderConfig("provider-1")).toBe(true);
  });

  it("a concurrent metadata write invalidates the whole migration snapshot without overwriting it", async () => {
    const { gateway, db, protector } = fixture();
    await seedLegacy(db);
    await seedLegacy(db, "provider-2");
    let release!: () => void;
    let signalStarted!: (value: boolean) => void;
    const started = new Promise<boolean>((resolve) => { signalStarted = resolve; });
    const gate = new Promise<void>((resolve) => { release = resolve; });
    protector.protect.mockImplementation(async () => { signalStarted(true); await gate; return "opaque-ciphertext"; });
    const inFlight = gateway.listMasked();
    expect(await Promise.race([started, inFlight.then(() => false)])).toBe(true);
    await db.providerConfigs.update("provider-2", { displayName: "Concurrent edit" });
    release();
    const result = await inFlight;
    expect(result[0]?.keyProtectionError).toBe("SECRET_ENCRYPT_FAILED");
    const rows = await db.providerConfigs.toArray();
    expect(rows.every((row) => row.keyProtection === undefined)).toBe(true);
    expect(rows.find((row) => row.id === "provider-2")?.displayName).toBe("Concurrent edit");
  });

  it("a failed decrypt is static, preserves ciphertext, and still allows key replacement and deletion", async () => {
    const { gateway, db, protector } = fixture();
    await gateway.putProviderConfig(config());
    const before = await db.providerConfigs.get("provider-1");
    protector.unprotect.mockRejectedValue(new Error(`DPAPI ${KEY}`));
    await expect(gateway.getApiKey("provider-1")).rejects.toMatchObject({ code: "SECRET_DECRYPT_FAILED", message: "SECRET_DECRYPT_FAILED" });
    expect(await db.providerConfigs.get("provider-1")).toEqual(before);
    expect((await gateway.listMasked())[0]?.hasApiKey).toBe(true);
    await gateway.updateProviderConfig("provider-1", { apiKey: "replacement" });
    expect(await gateway.deleteProviderConfig("provider-1")).toBe(true);
    expect(await db.providerConfigs.count()).toBe(0);
  });

  it("unknown protection versions never reach the decryptor or raw request channel", async () => {
    const { gateway, db, protector } = fixture();
    await seedLegacy(db);
    await db.providerConfigs.update("provider-1", { keyProtection: 999 });
    await expect(gateway.getApiKey("provider-1")).rejects.toMatchObject({ code: "SECRET_DECRYPT_FAILED" });
    expect(protector.unprotect).not.toHaveBeenCalled();
    expect((await gateway.listMasked())[0]?.apiKeyPreview).toBe("••••");
  });

  it("an unavailable protector preserves its static code and never persists a new key", async () => {
    const { gateway, db, protector } = fixture();
    protector.protect.mockRejectedValue(Object.assign(new Error(KEY), { name: "SecretProtectionError", code: "SECRET_PROTECTION_UNAVAILABLE" }));
    await expect(gateway.putProviderConfig(config())).rejects.toMatchObject({ code: "SECRET_PROTECTION_UNAVAILABLE", message: "SECRET_PROTECTION_UNAVAILABLE" });
    expect(await db.providerConfigs.count()).toBe(0);
  });

  it("a broken protector cannot return ciphertext unchanged into the request channel", async () => {
    const { gateway, protector } = fixture();
    await gateway.putProviderConfig(config());
    protector.unprotect.mockImplementation(async (value) => value);
    await expect(gateway.getApiKey("provider-1")).rejects.toMatchObject({ code: "SECRET_DECRYPT_FAILED" });
  });

  it("the Web gateway never sends protected ciphertext if opened without a desktop protector", async () => {
    const { gateway, name } = fixture();
    await gateway.putProviderConfig(config());
    const web = new SecretsGateway({ name });
    gateways.push(web);
    await expect(web.getApiKey("provider-1")).rejects.toMatchObject({ code: "SECRET_PROTECTION_UNAVAILABLE" });
  });

  it("reopening a protected store retains the same request-time key", async () => {
    const { gateway, name, protector } = fixture();
    await gateway.putProviderConfig(config());
    gateway.close();
    const reopened = new SecretsGateway({ name, protector });
    gateways.push(reopened);
    expect(await reopened.getApiKey("provider-1")).toBe(KEY);
    expect((await reopened.listMasked())[0]?.apiKeyPreview).toBe("••••1234");
  });

  it("clearing secrets removes encrypted rows; empty keys do not require protection", async () => {
    const { gateway, db, protector } = fixture();
    await gateway.putProviderConfig(config());
    await gateway.clearAll();
    expect(await db.providerConfigs.count()).toBe(0);
    protector.protect.mockRejectedValue(new Error(KEY));
    await gateway.putProviderConfig(config("empty", ""));
    expect(await gateway.getApiKey("empty")).toBeNull();
  });
});
