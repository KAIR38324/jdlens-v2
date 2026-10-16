/** Independent Task5 review: synthetic secrets and real Dexie transactions. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { SecretsDatabase } from "../db/secrets.js";
import { SecretsGateway, type SecretProtector } from "../gateways/secrets.js";
import type { ProviderConfigRecord } from "../types.js";

const KEY = "independent-review-synthetic-key-MARKER-9341";
const opened: Array<{ close(): void }> = [];

function input(id: string, key = KEY) {
  return { id, providerId: "custom", displayName: id, baseUrl: "https://synthetic.example/v1", model: "synthetic", apiKey: key, isDefault: false };
}

function fixture(protector?: SecretProtector) {
  const name = `independent-key-review-${crypto.randomUUID()}`;
  const db = new SecretsDatabase({ name });
  const gateway = new SecretsGateway({ name, protector });
  opened.push(db, gateway);
  return { name, db, gateway };
}

function protector() {
  const vault = new Map<string, string>();
  return {
    protect: vi.fn(async (key: string) => { const token = `cipher-${crypto.randomUUID()}`; vault.set(token, key); return token; }),
    unprotect: vi.fn(async (token: string) => { const value = vault.get(token); if (!value) throw new Error(`untrusted ${KEY}`); return value; }),
  };
}

async function seed(db: SecretsDatabase, id: string, key = KEY) {
  await db.providerConfigs.put({ ...input(id, key), createdAt: "2026-01-01", updatedAt: "2026-01-02" });
}

function pause() {
  let release!: () => void;
  let notify!: () => void;
  const started = new Promise<void>((resolve) => { notify = resolve; });
  const gate = new Promise<void>((resolve) => { release = resolve; });
  return { started, release, wait: async () => { notify(); await gate; } };
}

afterEach(() => {
  vi.restoreAllMocks();
  opened.splice(0).forEach((entry) => entry.close());
});

describe("independent desktop Key persistence and migration", () => {
  it("only opaque ciphertext is persisted, metadata does not decrypt, and reopen uses the same vault", async () => {
    const port = protector();
    const { name, db, gateway } = fixture(port);
    await gateway.putProviderConfig(input("a"));
    const before = await db.providerConfigs.get("a");
    expect(before).toMatchObject({ keyProtection: 1, apiKeyPreview: "••••9341" });
    expect(JSON.stringify(before)).not.toContain(KEY);
    port.protect.mockClear();
    port.unprotect.mockClear();
    await gateway.updateProviderConfig("a", { displayName: "Renamed", isDefault: true, capabilities: ["json"] });
    expect(port.protect).not.toHaveBeenCalled();
    expect(port.unprotect).not.toHaveBeenCalled();
    expect((await db.providerConfigs.get("a"))?.apiKey).toBe(before?.apiKey);
    gateway.close();
    const reopened = new SecretsGateway({ name, protector: port });
    opened.push(reopened);
    expect(await reopened.getApiKey("a")).toBe(KEY);
  });

  it("full-snapshot CAS detects a newly inserted row and leaves every snapshot byte unchanged", async () => {
    const stopped = pause();
    const port = protector();
    port.protect.mockImplementation(async () => { await stopped.wait(); return "cipher-held"; });
    const { db, gateway } = fixture(port);
    await seed(db, "a");
    const before = await db.providerConfigs.toArray();
    const reading = gateway.listMasked();
    await stopped.started;
    await seed(db, "new-concurrent-row", "new-concurrent-key");
    stopped.release();
    const view = await reading;
    expect(view.every((row) => row.keyProtectionError === "SECRET_ENCRYPT_FAILED")).toBe(true);
    expect(await db.providerConfigs.get("a")).toEqual(before[0]);
    expect((await db.providerConfigs.get("new-concurrent-row"))?.apiKey).toBe("new-concurrent-key");
    expect(port.unprotect).not.toHaveBeenCalled();
  });

  it("full-snapshot CAS detects deletion and never resurrects the removed legacy row", async () => {
    const stopped = pause();
    const port = protector();
    port.protect.mockImplementation(async () => { await stopped.wait(); return "cipher-held"; });
    const { db, gateway } = fixture(port);
    await seed(db, "a");
    await seed(db, "b", "second-synthetic-key");
    const reading = gateway.listMasked();
    await stopped.started;
    await db.providerConfigs.delete("b");
    stopped.release();
    expect((await reading)[0]?.keyProtectionError).toBe("SECRET_ENCRYPT_FAILED");
    expect(await db.providerConfigs.get("b")).toBeUndefined();
    expect((await db.providerConfigs.get("a"))?.apiKey).toBe(KEY);
    expect((await db.providerConfigs.get("a"))?.keyProtection).toBeUndefined();
  });

  it("a storage failure on the second migration write rolls back the first write", async () => {
    const { db, gateway } = fixture(protector());
    await seed(db, "a");
    await seed(db, "b", "second-synthetic-key");
    const before = await db.providerConfigs.toArray();
    const original = IDBObjectStore.prototype.put;
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      const row = value as Partial<ProviderConfigRecord>;
      if (row.id === "b" && row.keyProtection === 1) throw new DOMException("Synthetic quota", "QuotaExceededError");
      return original.call(this, value, key);
    });
    const view = await gateway.listMasked();
    expect(view.every((row) => row.keyProtectionError === "SECRET_ENCRYPT_FAILED")).toBe(true);
    expect(await db.providerConfigs.toArray()).toEqual(before);
  });

  it("one shared migration completes outside a transaction for concurrent masked and request reads", async () => {
    const port = protector();
    const { db, gateway } = fixture(port);
    await seed(db, "a");
    await seed(db, "b", "second-synthetic-key");
    const originalProtect = port.protect.getMockImplementation()!;
    port.protect.mockImplementation(async (value) => {
      expect(await db.providerConfigs.count()).toBe(2);
      return originalProtect(value);
    });
    const [one, two, key] = await Promise.all([gateway.listMasked(), gateway.getMasked("a"), gateway.getApiKey("b")]);
    expect(one).toHaveLength(2);
    expect(two?.apiKeyPreview).toBe("••••9341");
    expect(key).toBe("second-synthetic-key");
    expect(port.protect).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(await db.providerConfigs.toArray())).not.toContain(KEY);
  });

  it.each([undefined, "", KEY])("invalid encryption response %j cannot persist or demote a default", async (ciphertext) => {
    const port = protector();
    const { db, gateway } = fixture(port);
    await gateway.putProviderConfig({ ...input("old"), isDefault: true });
    const before = await db.providerConfigs.toArray();
    port.protect.mockResolvedValue(ciphertext as string);
    await expect(gateway.putProviderConfig({ ...input("new"), isDefault: true })).rejects.toMatchObject({ message: "SECRET_ENCRYPT_FAILED" });
    expect(await db.providerConfigs.toArray()).toEqual(before);
  });

  it("unknown version and bad ciphertext block raw reads yet remain replaceable and deletable", async () => {
    const port = protector();
    const { db, gateway } = fixture(port);
    await gateway.putProviderConfig(input("a"));
    await db.providerConfigs.update("a", { keyProtection: 39, apiKeyPreview: KEY });
    const before = await db.providerConfigs.get("a");
    expect((await gateway.getMasked("a"))?.apiKeyPreview).toBe("••••");
    await expect(gateway.getApiKey("a")).rejects.toMatchObject({ code: "SECRET_DECRYPT_FAILED", message: "SECRET_DECRYPT_FAILED" });
    expect(port.unprotect).not.toHaveBeenCalled();
    expect(await db.providerConfigs.get("a")).toEqual(before);
    await gateway.updateProviderConfig("a", { apiKey: "replacement-synthetic-key" });
    expect(await gateway.getApiKey("a")).toBe("replacement-synthetic-key");
    await db.providerConfigs.update("a", { apiKey: "unknown-ciphertext" });
    await expect(gateway.getApiKey("a")).rejects.toMatchObject({ message: "SECRET_DECRYPT_FAILED" });
    expect((await db.providerConfigs.get("a"))?.apiKey).toBe("unknown-ciphertext");
    expect(await gateway.deleteProviderConfig("a")).toBe(true);
  });

  it("without a bridge Web retains plaintext compatibility but cannot send desktop ciphertext", async () => {
    const { name, db, gateway } = fixture();
    await gateway.putProviderConfig(input("web"));
    expect((await db.providerConfigs.get("web"))?.apiKey).toBe(KEY);
    expect(await gateway.getApiKey("web")).toBe(KEY);
    const desktop = new SecretsGateway({ name, protector: protector() });
    opened.push(desktop);
    await desktop.listMasked();
    expect(JSON.stringify(await db.providerConfigs.toArray())).not.toContain(KEY);
    await expect(gateway.getApiKey("web")).rejects.toMatchObject({ code: "SECRET_PROTECTION_UNAVAILABLE" });
  });
});
