import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildApp } from "./app.js";
import type { Provider, ProviderResult } from "./provider.js";
import { defaultRuntimeConfig } from "./runtime.js";

const root = resolve(import.meta.dirname, "../../../packages/contracts/fixtures/v2/api-02");
const request = JSON.parse(readFileSync(resolve(root, "success.request.json"), "utf8"));
const response = JSON.parse(readFileSync(resolve(root, "success.response.json"), "utf8")).data;
const concurrencyLevels = [1, 4, 16] as const;
const requestsPerLevel = 32;

function percentile(values: readonly number[], ratio: number): number {
  const ordered = [...values].sort((left, right) => left - right);
  return ordered[Math.min(ordered.length - 1, Math.max(0, Math.ceil(ordered.length * ratio) - 1))]!;
}

async function main(): Promise<void> {
  const provider: Provider = { generateJson: async (): Promise<ProviderResult> => ({ value: structuredClone(response) }) };
  const app = buildApp({ provider, runtime: { ...defaultRuntimeConfig, aiConcurrency: 32, rateLimitMax: 1_000 } });
  const measurements: Array<Record<string, number>> = [];
  try {
    // One warmup prevents module/schema initialization from contaminating data.
    await app.inject({ method: "POST", url: "/api/v2/ai/resume-fields:assist", headers: { "content-type": "application/json", authorization: "Bearer benchmark-key" }, payload: request });
    for (const concurrency of concurrencyLevels) {
      const durations: number[] = [];
      let errors = 0;
      let peakRss = process.memoryUsage().rss;
      const startedAt = performance.now();
      for (let offset = 0; offset < requestsPerLevel; offset += concurrency) {
        const batch = await Promise.all(Array.from({ length: Math.min(concurrency, requestsPerLevel - offset) }, async (_value, index) => {
          const before = performance.now();
          const result = await app.inject({ method: "POST", url: "/api/v2/ai/resume-fields:assist", headers: { "content-type": "application/json", authorization: "Bearer benchmark-key", "x-request-id": `10000000-0000-4000-8000-${String(offset + index).padStart(12, "0")}` }, payload: request });
          if (result.statusCode !== 200) errors += 1;
          return performance.now() - before;
        }));
        durations.push(...batch);
        peakRss = Math.max(peakRss, process.memoryUsage().rss);
      }
      const elapsedMs = performance.now() - startedAt;
      measurements.push({ concurrency, requests: requestsPerLevel, errors, elapsedMs: Math.round(elapsedMs), throughputPerSecond: Number((requestsPerLevel / (elapsedMs / 1_000)).toFixed(2)), p50Ms: Number(percentile(durations, 0.5).toFixed(2)), p95Ms: Number(percentile(durations, 0.95).toFixed(2)), peakRssBytes: peakRss });
    }
  } finally { await app.close(); }
  const output = { runner: "m5-local-controlled-provider", node: process.version, platform: process.platform, requestsPerLevel, concurrencyLevels, warmupRequests: 1, provider: "in-process synthetic (not an external-provider SLA)", thresholds: { errors: 0, p95Ms: 1_000, peakRssBytes: 512 * 1024 * 1024 }, measurements };
  if (measurements.some((measurement) => measurement.errors !== 0 || (measurement.p95Ms ?? Number.POSITIVE_INFINITY) > 1_000 || (measurement.peakRssBytes ?? Number.POSITIVE_INFINITY) > 512 * 1024 * 1024)) throw new Error("M5 capacity threshold failed");
  const destination = resolve(import.meta.dirname, "../evals/reports/m5-capacity.json");
  if (process.argv.includes("--write")) { mkdirSync(resolve(destination, ".."), { recursive: true }); writeFileSync(destination, `${JSON.stringify(output, null, 2)}\n`); }
  process.stdout.write(`${JSON.stringify(output)}\n`);
}

void main();
