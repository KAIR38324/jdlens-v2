/**
 * Secrets gateway: write, key-preserving update, masked read (full key never
 * exposed), delete, global default uniqueness, capabilities write-back (F12).
 */
import { afterEach, describe, expect, it } from "vitest";
import { SecretsGateway, maskApiKey } from "../gateways/secrets.js";
import { uniqueDbName } from "./helpers.js";

const gateways: SecretsGateway[] = [];

function makeGateway(): SecretsGateway {
  const gateway = new SecretsGateway({ name: uniqueDbName("secrets") });
  gateways.push(gateway);
  return gateway;
}

afterEach(() => {
  while (gateways.length > 0) gateways.pop()?.close();
});

const FULL_KEY = "sk-test-1234567890abcdef";

function config(overrides: Partial<Parameters<SecretsGateway["putProviderConfig"]>[0]> = {}) {
  return {
    id: crypto.randomUUID(),
    providerId: "openai",
    displayName: "OpenAI",
    baseUrl: null,
    model: "gpt-4o-mini",
    apiKey: FULL_KEY,
    isDefault: false,
    ...overrides,
  };
}

describe("secretsGateway", () => {
  it("writes a config and reads it back masked, never exposing the full key", async () => {
    const gateway = makeGateway();
    const saved = await gateway.putProviderConfig(config());
    expect(saved.hasApiKey).toBe(true);
    expect(saved.apiKeyPreview).toBe(maskApiKey(FULL_KEY));
    expect(saved.apiKeyPreview).not.toBe(FULL_KEY);
    // No property on the masked view carries the full key.
    expect(JSON.stringify(saved)).not.toContain(FULL_KEY);
    expect(saved).not.toHaveProperty("apiKey");

    const fetched = await gateway.getMasked(saved.id);
    expect(fetched).toEqual(saved);
    expect(JSON.stringify(fetched)).not.toContain(FULL_KEY);

    const listed = await gateway.listMasked();
    expect(listed).toHaveLength(1);
    expect(JSON.stringify(listed)).not.toContain(FULL_KEY);
  });

  it("masks to at most the last 4 characters", () => {
    expect(maskApiKey("sk-test-1234567890abcdef")).toBe("••••cdef");
    expect(maskApiKey("abcd")).toBe("••••abcd");
    expect(maskApiKey("")).toBe("");
  });

  it("deletes configs effectively", async () => {
    const gateway = makeGateway();
    const saved = await gateway.putProviderConfig(config());
    expect(await gateway.deleteProviderConfig(saved.id)).toBe(true);
    expect(await gateway.getMasked(saved.id)).toBeUndefined();
    expect(await gateway.deleteProviderConfig(saved.id)).toBe(false);
  });

  it("exposes the raw key only through the explicit request-time channel", async () => {
    const gateway = makeGateway();
    const saved = await gateway.putProviderConfig(config());
    expect(await gateway.getApiKey(saved.id)).toBe(FULL_KEY);
    expect(await gateway.getApiKey(crypto.randomUUID())).toBeNull();
  });

  it("request-time channel returns null for configs without a key", async () => {
    const gateway = makeGateway();
    const saved = await gateway.putProviderConfig(config({ apiKey: "" }));
    expect(await gateway.getApiKey(saved.id)).toBeNull();
  });

  it("keeps only one default config GLOBALLY, across providers (PRD F12)", async () => {
    const gateway = makeGateway();
    const first = await gateway.putProviderConfig(
      config({ providerId: "kimi", isDefault: true }),
    );
    const second = await gateway.putProviderConfig(
      config({ providerId: "deepseek", isDefault: true }),
    );
    const all = await gateway.listMasked();
    expect(all).toHaveLength(2);
    expect(all.filter((c) => c.isDefault)).toHaveLength(1);
    expect(all.find((c) => c.id === first.id)?.isDefault).toBe(false);
    expect(all.find((c) => c.id === second.id)?.isDefault).toBe(true);
  });

  it("exposes capabilities/lastTestedAt on the masked view ([] / null before any test)", async () => {
    const gateway = makeGateway();
    const saved = await gateway.putProviderConfig(config());
    expect(saved.capabilities).toEqual([]);
    expect(saved.lastTestedAt).toBeNull();
  });

  it("putProviderConfig preserves capabilities/lastTestedAt when the input omits them", async () => {
    const gateway = makeGateway();
    const saved = await gateway.putProviderConfig(config());
    await gateway.updateProviderConfig(saved.id, {
      capabilities: ["json", "streaming"],
      lastTestedAt: "2026-08-01T00:00:00.000Z",
    });
    const replaced = await gateway.putProviderConfig(
      config({ id: saved.id, displayName: "Renamed" }),
    );
    expect(replaced.capabilities).toEqual(["json", "streaming"]);
    expect(replaced.lastTestedAt).toBe("2026-08-01T00:00:00.000Z");
  });

  it("updateProviderConfig keeps the stored key when apiKey is omitted", async () => {
    const gateway = makeGateway();
    const saved = await gateway.putProviderConfig(config());
    const updated = await gateway.updateProviderConfig(saved.id, {
      displayName: "新名称",
      model: "gpt-4o",
    });
    expect(updated?.displayName).toBe("新名称");
    expect(updated?.model).toBe("gpt-4o");
    // Key untouched: still retrievable through the request-time channel,
    // still never present on the masked view.
    expect(await gateway.getApiKey(saved.id)).toBe(FULL_KEY);
    expect(JSON.stringify(updated)).not.toContain(FULL_KEY);
  });

  it("updateProviderConfig replaces the key only when apiKey is explicitly provided", async () => {
    const gateway = makeGateway();
    const saved = await gateway.putProviderConfig(config());
    const NEW_KEY = "sk-new-key-9999";
    await gateway.updateProviderConfig(saved.id, { apiKey: NEW_KEY });
    expect(await gateway.getApiKey(saved.id)).toBe(NEW_KEY);
    const masked = await gateway.getMasked(saved.id);
    expect(masked?.apiKeyPreview).toBe(maskApiKey(NEW_KEY));
    expect(JSON.stringify(masked)).not.toContain(NEW_KEY);
  });

  it("updateProviderConfig writes back capabilities/lastTestedAt after a connection test", async () => {
    const gateway = makeGateway();
    const saved = await gateway.putProviderConfig(config());
    const testedAt = "2026-08-01T01:02:03.000Z";
    const updated = await gateway.updateProviderConfig(saved.id, {
      capabilities: ["json", "streaming", "long-context"],
      lastTestedAt: testedAt,
    });
    expect(updated?.capabilities).toEqual(["json", "streaming", "long-context"]);
    expect(updated?.lastTestedAt).toBe(testedAt);
    // ...and the write-back survives masked re-reads.
    const fetched = await gateway.getMasked(saved.id);
    expect(fetched?.capabilities).toEqual(["json", "streaming", "long-context"]);
    expect(fetched?.lastTestedAt).toBe(testedAt);
  });

  it("updateProviderConfig with isDefault demotes every other config globally", async () => {
    const gateway = makeGateway();
    const first = await gateway.putProviderConfig(
      config({ providerId: "kimi", isDefault: true }),
    );
    const second = await gateway.putProviderConfig(config({ providerId: "glm" }));
    await gateway.updateProviderConfig(second.id, { isDefault: true });
    const all = await gateway.listMasked();
    expect(all.filter((c) => c.isDefault).map((c) => c.id)).toEqual([second.id]);
    expect(all.find((c) => c.id === first.id)?.isDefault).toBe(false);
  });

  it("updateProviderConfig returns undefined for unknown ids", async () => {
    const gateway = makeGateway();
    expect(
      await gateway.updateProviderConfig(crypto.randomUUID(), { model: "x" }),
    ).toBeUndefined();
  });
});
