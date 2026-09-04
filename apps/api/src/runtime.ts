/** Runtime-only configuration. No user data, credentials, or provider endpoint is
 * accepted here: those values are request scoped by design. */
export type RuntimeConfig = Readonly<{
  host: string;
  port: number;
  corsOrigins: readonly string[];
  trustProxy: false | "172.30.0.10";
  rateLimitWindowMs: number;
  rateLimitMax: number;
  aiConcurrency: number;
  aiTimeoutMs: number;
  nonAiTimeoutMs: number;
  shutdownGraceMs: number;
}>;

const defaults: RuntimeConfig = Object.freeze({
  host: "127.0.0.1", port: 3001, corsOrigins: Object.freeze([]), trustProxy: false,
  rateLimitWindowMs: 60_000, rateLimitMax: 60, aiConcurrency: 4,
  aiTimeoutMs: 120_000, nonAiTimeoutMs: 30_000, shutdownGraceMs: 15_000,
});

function integer(value: string | undefined, name: string, fallback: number, min: number, max: number): number {
  if (value === undefined || value === "") return fallback;
  if (!/^\d+$/u.test(value)) throw new Error(`${name} must be an integer`);
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < min || number > max) throw new Error(`${name} must be between ${min} and ${max}`);
  return number;
}

function origins(value: string | undefined): readonly string[] {
  if (!value) return Object.freeze([]);
  const output = value.split(",").map((origin) => origin.trim()).filter(Boolean);
  if (output.length === 0 || new Set(output).size !== output.length) throw new Error("API_CORS_ORIGINS must be a unique comma-separated origin allowlist");
  for (const origin of output) {
    let parsed: URL;
    try { parsed = new URL(origin); } catch { throw new Error("API_CORS_ORIGINS contains an invalid origin"); }
    if (parsed.origin !== origin || !["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error("API_CORS_ORIGINS contains an invalid origin");
  }
  return Object.freeze(output);
}

export function runtimeConfig(environment: NodeJS.ProcessEnv = process.env): RuntimeConfig {
  const trust = environment.API_TRUST_PROXY;
  if (trust !== undefined && trust !== "disabled" && trust !== "compose") throw new Error("API_TRUST_PROXY must be disabled or compose");
  const host = environment.HOST ?? defaults.host;
  if (!/^[a-zA-Z0-9.:_-]+$/u.test(host)) throw new Error("HOST contains unsupported characters");
  return Object.freeze({
    host,
    port: integer(environment.PORT, "PORT", defaults.port, 1, 65_535),
    corsOrigins: origins(environment.API_CORS_ORIGINS),
    // The Compose profile assigns this address only to the Nginx service. An
    // exact source match avoids trusting arbitrary forwarding chains or direct
    // clients while still preserving the real client identity behind Nginx.
    trustProxy: trust === "compose" ? "172.30.0.10" : false,
    rateLimitWindowMs: integer(environment.API_RATE_LIMIT_WINDOW_MS, "API_RATE_LIMIT_WINDOW_MS", defaults.rateLimitWindowMs, 1_000, 3_600_000),
    rateLimitMax: integer(environment.API_RATE_LIMIT_MAX, "API_RATE_LIMIT_MAX", defaults.rateLimitMax, 1, 10_000),
    aiConcurrency: integer(environment.API_AI_CONCURRENCY, "API_AI_CONCURRENCY", defaults.aiConcurrency, 1, 128),
    aiTimeoutMs: integer(environment.API_AI_TIMEOUT_MS, "API_AI_TIMEOUT_MS", defaults.aiTimeoutMs, 1_000, 120_000),
    nonAiTimeoutMs: integer(environment.API_NON_AI_TIMEOUT_MS, "API_NON_AI_TIMEOUT_MS", defaults.nonAiTimeoutMs, 1_000, 30_000),
    shutdownGraceMs: integer(environment.API_SHUTDOWN_GRACE_MS, "API_SHUTDOWN_GRACE_MS", defaults.shutdownGraceMs, 1_000, 60_000),
  });
}

export const defaultRuntimeConfig = defaults;
