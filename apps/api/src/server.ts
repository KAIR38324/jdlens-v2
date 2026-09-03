import { buildApp } from "./app.js";
import { InMemoryMetrics, JsonAuditSink } from "./observability.js";
import { runtimeConfig } from "./runtime.js";

const runtime = runtimeConfig();
const auditSink = new JsonAuditSink();
const metricsSink = new InMemoryMetrics();
const app = buildApp({ runtime, auditSink, metricsSink });
let shuttingDown = false;

async function shutdown(): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  app.beginShutdown();
  const force = setTimeout(() => app.abortInFlight(), runtime.shutdownGraceMs);
  try { await app.close(); }
  finally { clearTimeout(force); }
}

process.once("SIGTERM", () => { void shutdown().then(() => { process.exitCode = 0; }); });
process.once("SIGINT", () => { void shutdown().then(() => { process.exitCode = 0; }); });

void app.listen({ port: runtime.port, host: runtime.host }).catch(async () => {
  await shutdown();
  process.exitCode = 1;
});
