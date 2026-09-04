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

// ---------------------------------------------------------------------------
// Active AI provider selection + request-time key channel (F12)
//
// AI features activate the provider config they are about to use (default or
// a per-task override) via setActiveAiConfigId. The contract client resolves
// the raw key from the secrets vault at request time through getAuthToken —
// and only for routes that require provider authentication (API-01 and the
// streaming AI operations); API-03/API-05/health never touch the key channel
// (minimal disclosure, M2-FE-A02). The key exists only inside that resolution
// and the outgoing Authorization header — never in UI state, logs, backups,
// or error details.
// ---------------------------------------------------------------------------

let activeAiConfigId: string | null = null;

/** Selects the provider config whose key authenticates subsequent AI requests. */
export function setActiveAiConfigId(configId: string | null): void {
  activeAiConfigId = configId;
}

export function getActiveAiConfigId(): string | null {
  return activeAiConfigId;
}

/**
 * Cross-component invalidation for AI provider configs (F12): the settings
 * page mutates the secrets vault while the sidebar AiStatusBadge lives in the
 * persistent workbench layout, so mutations broadcast this event and
 * subscribers re-read the masked list. Client-only; no payload.
 */
export const AI_CONFIG_CHANGED_EVENT = "jdlens:ai-config-changed";

export function emitAiConfigChanged(): void {
  window.dispatchEvent(new Event(AI_CONFIG_CHANGED_EVENT));
}

async function resolveRequestApiKey(): Promise<string | undefined> {
  const secrets = getSecretsGateway();
  if (activeAiConfigId) {
    const key = await secrets.getApiKey(activeAiConfigId);
    if (key) return key;
  }
  // No explicit activation (or its config lost its key): fall back to the
  // default config with a key, then any config with a key.
  const configs = await secrets.listMasked();
  const fallback = configs.find((c) => c.isDefault && c.hasApiKey) ?? configs.find((c) => c.hasApiKey);
  if (!fallback) return undefined;
  return (await secrets.getApiKey(fallback.id)) ?? undefined;
}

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
    // Request-time key channel (F12): the raw AI key is read from the secrets
    // vault for the activated/default provider config at request time only.
    getAuthToken: resolveRequestApiKey,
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
