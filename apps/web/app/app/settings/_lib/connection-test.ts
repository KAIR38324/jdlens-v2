/**
 * API-01 connection-test glue for the settings page (F12).
 *
 * The frozen contract guarantees the test request is a minimal synthetic
 * probe — it never carries user resume/JD/interview content (F12-AC02). The
 * key reaches the wire ONLY through the request-time channel: the config id
 * is activated via `setActiveAiConfigId`, and `getAuthToken` resolves the raw
 * key from the secrets vault at request time. This module never sees the key.
 *
 * On success the detected capabilities and timestamp are written back to the
 * secrets record (key-preserving update); failures are mapped to a static
 * per-code diagnosis that cannot leak the key (see connection-diagnostics).
 */
import type { ProviderInvocation } from "@jdlens/contract-client/generated";
import type { TestConnectionResponse } from "@jdlens/contract-client";
import type { ProviderCapability } from "@jdlens/local-data";
import {
  getContractClient,
  getSecretsGateway,
  setActiveAiConfigId,
} from "../../_lib/runtime";
import {
  diagnoseConnectionError,
  type ConnectionDiagnosis,
} from "./connection-diagnostics";

/** Stable promptVersion marker for the settings probe (max 80 chars). */
export const CONNECTION_TEST_PROMPT_VERSION = "settings-connection-test-v1";

/** Wire-faithful result type: the exact shape the generated client returns. */
export type ConnectionTestResultData = TestConnectionResponse["data"];

export type ConnectionTestOutcome =
  | {
      status: "ok";
      result: ConnectionTestResultData;
      warnings: { code: string; message: string }[];
    }
  | { status: "failed"; diagnosis: ConnectionDiagnosis };

/** Projects a stored/masked config onto the frozen ProviderInvocation wire shape. */
export function buildProviderInvocation(config: {
  providerId: string;
  baseUrl: string | null;
  model: string;
}): ProviderInvocation {
  return {
    providerId: config.providerId as ProviderInvocation["providerId"],
    model: config.model,
    ...(config.baseUrl ? { baseUrl: config.baseUrl } : {}),
  };
}

/**
 * Runs one API-01 connection test for an already-persisted config. Activates
 * the config so the request carries its key, asks the probe to check JSON and
 * streaming support, and writes capabilities/lastTestedAt back on success.
 * Errors are reported, never thrown past this boundary.
 */
export async function runConnectionTest(
  configId: string,
  invocation: ProviderInvocation,
  signal?: AbortSignal,
): Promise<ConnectionTestOutcome> {
  // Request-time key channel: the outgoing Authorization header is resolved
  // from the secrets vault for THIS config id (F12; runtime.getAuthToken).
  setActiveAiConfigId(configId);
  try {
    const response = await getContractClient().testConnection(
      {
        provider: invocation,
        outputLanguage: "zh-CN",
        promptVersion: CONNECTION_TEST_PROMPT_VERSION,
        probe: { requireJson: true, requireStreaming: true },
      },
      signal ? { signal } : undefined,
    );
    const capabilities = [...response.data.capabilities] as ProviderCapability[];
    await getSecretsGateway().updateProviderConfig(configId, {
      capabilities,
      lastTestedAt: new Date().toISOString(),
    });
    return {
      status: "ok",
      result: response.data,
      // 契约在两个位置都可能携带告警：信封级 warnings 与结果内
      // diagnosticWarnings，两者都如实展示（F12 结果诊断）。
      warnings: [...(response.warnings ?? []), ...(response.data.diagnosticWarnings ?? [])].map(
        (w) => ({ code: w.code, message: w.message }),
      ),
    };
  } catch (error) {
    return { status: "failed", diagnosis: diagnoseConnectionError(error) };
  }
}
