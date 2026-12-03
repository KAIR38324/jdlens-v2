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
import {
  createContractClient,
  type ContractClient,
  type FetchLike,
} from "@jdlens/contract-client";
import { reportApiSuccess, reportApiTransportFailure } from "./network-status";
import { createDesktopSecretProtector, isDesktopMode } from "./desktop-bridge";

/** localStorage key holding the mock scenario id (development/mock only). */
export const MOCK_SCENARIO_STORAGE_KEY = "jdlens.mockScenario";

/**
 * localStorage key for the user-configured API base URL override (M5 C 路径：
 * 设置页「API 服务」区写入；优先级高于构建期 NEXT_PUBLIC_JDLENS_API_BASE）。
 */
export const API_BASE_OVERRIDE_STORAGE_KEY = "jdlens.apiBaseOverride";

const LOOPBACK_HOSTNAMES = new Set(["127.0.0.1", "localhost", "::1", "[::1]"]);

export interface ApiBaseValidation {
  ok: boolean;
  /** 归一化后的 origin（无尾斜杠）。 */
  url?: string;
  /** 面向用户的拒绝原因。 */
  error?: string;
}

/**
 * 校验显式 API 地址覆盖（M5-C2）：只允许 https，或 http + 本机回环；
 * HTTPS 页面下拒绝一切 http（浏览器混合内容拦截，绝不静默降级）。
 */
export function validateApiBaseOverride(raw: string, pageProtocol?: string): ApiBaseValidation {
  const input = raw.trim();
  if (!input) return { ok: false, error: "地址不能为空" };
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    return { ok: false, error: "不是合法的 URL" };
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { ok: false, error: "仅支持 http(s) 地址" };
  }
  const effectivePageProtocol =
    pageProtocol ?? (typeof window === "undefined" ? "http:" : window.location.protocol);
  if (parsed.protocol === "http:") {
    if (effectivePageProtocol === "https:") {
      return { ok: false, error: "HTTPS 页面不能降级到 HTTP API（浏览器会拦截混合内容）" };
    }
    if (!LOOPBACK_HOSTNAMES.has(parsed.hostname)) {
      return {
        ok: false,
        error: "HTTP 仅允许本机回环地址（127.0.0.1 / localhost）；跨机部署请使用 HTTPS 或同源反代",
      };
    }
  }
  return { ok: true, url: `${parsed.origin}${parsed.pathname.replace(/\/+$/, "")}` };
}

export type ApiBaseSource = "override" | "env" | "same-origin";

/** 当前生效的 API 地址及其来源（设置页展示用）。 */
export function resolveApiBase(): { baseUrl: string; source: ApiBaseSource } {
  // Even a malformed desktop bridge must never route a decrypted key to a
  // historical Web override or a build-time API address.
  if (isDesktopMode()) return { baseUrl: "", source: "same-origin" };
  try {
    const override = globalThis.localStorage?.getItem(API_BASE_OVERRIDE_STORAGE_KEY);
    if (override) {
      const validated = validateApiBaseOverride(override);
      if (validated.ok && validated.url) return { baseUrl: validated.url, source: "override" };
    }
  } catch {
    // storage 不可用（隐私模式等）：落入 env / 同源。
  }
  const envBase = process.env.NEXT_PUBLIC_JDLENS_API_BASE;
  if (envBase) return { baseUrl: envBase.replace(/\/+$/, ""), source: "env" };
  return { baseUrl: "", source: "same-origin" };
}

/**
 * X-Mock-Scenario 只面向开发/E2E 的 mock-server：生产构建默认不注入，
 * 除非构建期显式打开 NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED=1（E2E 构建）。
 * 真实 API 绝不收到该 header（M5-C1/C6）。
 */
const MOCK_SCENARIO_INJECTION_ENABLED =
  process.env.NODE_ENV !== "production" ||
  process.env.NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED === "1";

export function isMockScenarioInjectionEnabled(): boolean {
  return MOCK_SCENARIO_INJECTION_ENABLED;
}

export function mockScenarioHeaders(): Record<string, string> {
  if (!MOCK_SCENARIO_INJECTION_ENABLED) return {};
  try {
    const scenario = globalThis.localStorage?.getItem(MOCK_SCENARIO_STORAGE_KEY);
    return scenario ? { "X-Mock-Scenario": scenario } : {};
  } catch {
    return {};
  }
}

/**
 * 传输结果上报（F14）：fetch resolve 即传输成功（含 4xx/5xx —— 那是服务
 * 应答，不是断网）；reject 才是网络/ DNS / TLS 级失败。网络状态机据此在
 * online / unreachable 间迁移，绝不凭 navigator.onLine 臆断。
 */
export const reportingFetch: FetchLike = async (input, init) => {
  try {
    const response = await globalThis.fetch(input, init);
    reportApiSuccess();
    return response;
  } catch (error) {
    reportApiTransportFailure();
    throw error;
  }
};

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
  secretsGateway ??= createSecretsGateway({ protector: createDesktopSecretProtector() });
  return secretsGateway;
}

/**
 * 生效顺序（M5-C2）：设置页保存的 localStorage 覆盖（先校验）>
 * 构建期 NEXT_PUBLIC_JDLENS_API_BASE > 同源反代（空串）。
 * 生产默认不再是 4010 mock 端口。
 */
export function getApiBaseUrl(): string {
  return resolveApiBase().baseUrl;
}

/** API 地址变更后调用：下次取 client 时用新 baseUrl 重建。 */
export function resetContractClient(): void {
  contractClient = null;
}

function createRuntimeContractClient(getAuthToken: () => Promise<string | undefined>): ContractClient {
  return createContractClient({
    baseUrl: getApiBaseUrl(),
    getAuthToken,
    fetchImpl: reportingFetch,
    extraHeaders: mockScenarioHeaders,
  });
}

export function getContractClient(): ContractClient {
  contractClient ??= createRuntimeContractClient(resolveRequestApiKey);
  return contractClient;
}

/** Bind one asynchronous run to its chosen config for request-time authorization. */
export function getContractClientForAiConfig(configId: string): ContractClient {
  return createRuntimeContractClient(async () => (await getSecretsGateway().getApiKey(configId)) ?? undefined);
}
