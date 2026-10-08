import { describe, expect, it, vi } from "vitest";

const observed = vi.hoisted(() => ({
  request: null as unknown,
  activeConfigId: null as string | null,
  updates: [] as unknown[],
}));

vi.mock("../app/_lib/runtime", () => ({
  getContractClient: () => ({
    testConnection: async (request: unknown) => {
      observed.request = request;
      return {
        data: {
          providerId: "custom",
          model: "synthetic-model",
          latencyMs: 1,
          capabilities: ["json"],
          diagnosticWarnings: [],
        },
        warnings: [],
      };
    },
  }),
  getSecretsGateway: () => ({
    updateProviderConfig: async (id: string, patch: unknown) => {
      observed.updates.push({ id, patch });
    },
  }),
  setActiveAiConfigId: (id: string) => {
    observed.activeConfigId = id;
  },
}));

import { buildProviderInvocation, runConnectionTest } from "../app/settings/_lib/connection-test";

describe("T25 connection test privacy sentinel", () => {
  it("constructs only the exact minimal synthetic probe request", async () => {
    observed.request = null;
    observed.activeConfigId = null;
    observed.updates = [];

    const outcome = await runConnectionTest(
      "synthetic-config-id",
      buildProviderInvocation({ providerId: "custom", baseUrl: "https://provider.example.test/v1", model: "synthetic-model" }),
    );

    expect(outcome.status).toBe("ok");
    expect(observed.activeConfigId).toBe("synthetic-config-id");
    expect(observed.request).toEqual({
      provider: {
        providerId: "custom",
        model: "synthetic-model",
        baseUrl: "https://provider.example.test/v1",
      },
      outputLanguage: "zh-CN",
      promptVersion: "settings-connection-test-v1",
      probe: { requireJson: true, requireStreaming: true },
    });
    expect(Object.keys(observed.request as object).sort()).toEqual([
      "outputLanguage",
      "probe",
      "promptVersion",
      "provider",
    ]);
    expect(JSON.stringify(observed.request)).not.toMatch(/resume|jd|interview|currentValue|factualContext/iu);
    expect(observed.updates).toHaveLength(1);
  });
});
