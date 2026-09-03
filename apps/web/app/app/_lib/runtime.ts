/**
 * Browser-side runtime singletons for the workbench (M1).
 *
 * Only client components under /app may import this module: it holds the
 * BusinessGateway / SecretsGateway / ContractClient instances for the current
 * tab. UI code must go through the gateways — never import Dexie or the raw
 * database classes (TRD §5.4).
 */
import {
  createBusinessGateway,
  createSecretsGateway,
  type BusinessGateway,
  type SecretsGateway,
} from "@jdlens/local-data";
import { createContractClient, type ContractClient } from "@jdlens/contract-client";

/** localStorage key holding the mock scenario id (development/mock only). */
export const MOCK_SCENARIO_STORAGE_KEY = "jdlens.mockScenario";

const DEFAULT_API_BASE = "http://127.0.0.1:4010";

let businessGateway: BusinessGateway | null = null;
let secretsGateway: SecretsGateway | null = null;
let contractClient: ContractClient | null = null;

export function getBusinessGateway(): BusinessGateway {
  businessGateway ??= createBusinessGateway();
  return businessGateway;
}

export function getSecretsGateway(): SecretsGateway {
  secretsGateway ??= createSecretsGateway();
  return secretsGateway;
}

export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_JDLENS_API_BASE ?? DEFAULT_API_BASE;
}

export function getContractClient(): ContractClient {
  contractClient ??= createContractClient({
    baseUrl: getApiBaseUrl(),
    // The raw AI key never leaves the secrets vault unmasked (M0 复审 §5.1);
    // until the key-injection channel ships (F12/M2), requests against the
    // real backend authenticate as anonymous and may be rejected — the UI
    // surfaces that as a normal AI error state. The mock server ignores auth.
    getAuthToken: () => undefined,
    extraHeaders: (): Record<string, string> => {
      // Mock-server scenario selection for development and E2E runs only.
      try {
        const scenario = globalThis.localStorage?.getItem(MOCK_SCENARIO_STORAGE_KEY);
        return scenario ? { "X-Mock-Scenario": scenario } : {};
      } catch {
        return {};
      }
    },
  });
  return contractClient;
}
