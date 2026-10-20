/** Settings wire regression against the actual API, without an external provider. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createContractClient, type ContractClient } from "@jdlens/contract-client";
import { buildApp, type JdlensApp } from "../../../api/src/app";
import type { Provider } from "../../../api/src/provider";

const ports = vi.hoisted(() => ({
  client: null as ContractClient | null,
  activeId: null as string | null,
  saves: [] as Array<{ id: string; patch: unknown }>,
}));

// Replace only the settings runtime's browser/persistence ports. The settings
// function, generated client, request/response schemas and API stay real.
vi.mock("../app/_lib/runtime", () => ({
  getContractClient: () => {
    if (!ports.client) throw new Error("Real API client not configured");
    return ports.client;
  },
  getSecretsGateway: () => ({
    updateProviderConfig: async (id: string, patch: unknown) => {
      ports.saves.push({ id, patch });
    },
  }),
  setActiveAiConfigId: (id: string) => { ports.activeId = id; },
}));

import { buildProviderInvocation, runConnectionTest } from "../app/settings/_lib/connection-test";

const TEST_KEY = "ONLY-SYNTHETIC-settings-api-key";
const invocation = buildProviderInvocation({
  providerId: "custom", model: "synthetic-model", baseUrl: "https://example.com/v1",
});
let app: JdlensApp | undefined;

async function realClient(provider: Provider): Promise<ContractClient> {
  const server = buildApp({ provider });
  app = server;
  await server.ready();
  return createContractClient({
    baseUrl: "http://127.0.0.1",
    getAuthToken: () => TEST_KEY,
    fetchImpl: async (input, init) => {
      expect(init?.method).toBe("POST");
      if (typeof init?.body !== "string") throw new Error("Expected JSON request body");
      const target = new URL(input);
      const response = await server.inject({
        method: "POST", url: target.pathname,
        headers: Object.fromEntries(new Headers(init.headers).entries()),
        payload: init.body,
      });
      const headers = new Headers();
      for (const [name, value] of Object.entries(response.headers)) {
        if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(",") : String(value));
      }
      return new Response(response.body, { status: response.statusCode, headers });
    },
  });
}

beforeEach(() => { ports.client = null; ports.activeId = null; ports.saves = []; });
afterEach(async () => { await app?.close(); app = undefined; });

describe("settings connection test with the actual API", () => {
  it("reaches the provider and saves capabilities through the real request path", async () => {
    let providerCalls = 0;
    ports.client = await realClient({
      generateJson: async () => { throw new Error("Unexpected fallback probe"); },
      testConnection: async (request, probe) => {
        providerCalls += 1;
        expect(request.apiKey).toBe(TEST_KEY);
        expect(request.provider).toEqual(invocation);
        expect(request.messages).toEqual([]);
        expect(probe).toEqual({ requireJson: true, requireStreaming: true });
        return { latencyMs: 1, capabilities: ["json", "streaming"], diagnosticWarnings: [] };
      },
    });

    const outcome = await runConnectionTest("saved-settings-config", invocation);

    expect({ status: outcome.status, code: outcome.status === "failed" ? outcome.diagnosis.code : null })
      .toEqual({ status: "ok", code: null });
    expect(providerCalls).toBe(1);
    expect(ports.activeId).toBe("saved-settings-config");
    expect(ports.saves).toEqual([{ id: "saved-settings-config", patch: {
      capabilities: ["json", "streaming"], lastTestedAt: expect.any(String),
    } }]);
  });

  it("keeps the actual API rejection of the unsupported settings marker", async () => {
    let providerCalls = 0;
    const client = await realClient({
      generateJson: async () => { throw new Error("Unexpected fallback probe"); },
      testConnection: async () => {
        providerCalls += 1;
        return { latencyMs: 1, capabilities: ["json"], diagnosticWarnings: [] };
      },
    });

    await expect(client.testConnection({
      provider: invocation, outputLanguage: "zh-CN", promptVersion: "settings-connection-test-v1",
      probe: { requireJson: true, requireStreaming: true },
    })).rejects.toMatchObject({ code: "VALIDATION_SCHEMA", details: [{
      path: "/promptVersion", reason: "unsupported", stage: "ingress",
    }] });
    expect(providerCalls).toBe(0);
    expect(ports.saves).toEqual([]);
  });
});
