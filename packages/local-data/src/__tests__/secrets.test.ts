/**
 * Secrets gateway: write, masked read (full key never exposed), delete.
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

  it("keeps only one default config per provider", async () => {
    const gateway = makeGateway();
    const first = await gateway.putProviderConfig(config({ isDefault: true }));
    const second = await gateway.putProviderConfig(config({ isDefault: true }));
    const all = await gateway.listMasked("openai");
    expect(all).toHaveLength(2);
    expect(all.find((c) => c.id === first.id)?.isDefault).toBe(false);
    expect(all.find((c) => c.id === second.id)?.isDefault).toBe(true);
  });
});
