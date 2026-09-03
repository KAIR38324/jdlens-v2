# Backend M5 Delivery Report

## Candidate identity and boundaries

- Branch: `codex/backend-m5`
- Start: `df59ac200a065b6fb540a535baa7d52f222dfeca`
- Delivery status: **CANDIDATE / NOT YET INTEGRATION-REVIEWED**
- Scope: `apps/api/**`, root/API Docker deployment material, and these two M5 reports only.

The report is intentionally not a release-ready, frontend, browser, UAT, or production-provider claim. Frozen contracts, `apps/web`, contract client, domain, local-data, mock server, and UI have not been changed.

## Configuration and behavior matrix

| Concern | Default | Validation / behavior |
|---|---:|---|
| JSON ingress | 2 MiB | Fastify body limit; oversized input maps to frozen 413. |
| File / web resources | 10 MiB / 2 MiB | Existing parser/fetcher bounds retained; no disk persistence. |
| Deadlines | AI 120 s; non-AI 30 s | bounded environment values cannot exceed these ceilings. |
| Rate admission | 60 per salted client / 60 s | 429 with `Retry-After`; memory-only fixed window. |
| AI capacity | 4 per process | hard rejection at capacity; no queue or cross-request content state. |
| CORS | disabled/same-origin | exact `API_CORS_ORIGINS` allowlist when needed; no credentials/reflection. |
| Proxy | disabled | optional `loopback` trusted-proxy mode only. |
| Shutdown | 15 s | stop new requests, drain, then abort request-scoped work. |

Deployment variables are limited to `HOST`, `PORT`, `API_CORS_ORIGINS`, `API_TRUST_PROXY`, `API_RATE_LIMIT_WINDOW_MS`, `API_RATE_LIMIT_MAX`, `API_AI_CONCURRENCY`, `API_AI_TIMEOUT_MS`, `API_NON_AI_TIMEOUT_MS`, and `API_SHUTDOWN_GRACE_MS`. There is no server AI Key, database URL, business-data path, session secret, queue, or telemetry endpoint.

## Verification evidence

- Targeted M5 real-route tests cover configuration fail-fast, exact CORS, health, deterministic 429/concurrency release, audit/metric trap values, and shutdown abort behavior.
- Existing full API suite validates M1--M4 JSON/SSE, provider, parser, fetcher, cancellation, repair, fact-safety, and evaluation regressions. Contract tests continue to consume frozen schemas/fixtures.
- The controlled local benchmark (`pnpm --filter @jdlens/api run bench:m5`) uses the frozen synthetic API-02 fixture, one warmup, 32 requests each at concurrency 1/4/16, and a local deterministic provider. Results are recorded in `apps/api/evals/reports/m5-capacity.json`; all three levels had zero errors, p95 below 6 ms, and peak RSS below 200 MiB on this Windows/Node v25.6.1 host. This measures API overhead only, not provider SLA.
- `pnpm audit --prod --json --registry=https://registry.npmjs.org` completed without vulnerability findings. The workspace's configured mirror endpoint does not expose the pnpm audit API, so the first mirror attempt returned `ERR_PNPM_AUDIT_ENDPOINT_NOT_EXISTS`; the public npm registry run is the recorded production-tree scan.
- Docker is unavailable on this host, so container verification is explicitly unexecuted rather than claimed as passing.

## Deployment materials

- `apps/api/Dockerfile`: frozen-lockfile, multi-stage, non-root production API image.
- `.dockerignore` and `apps/api/.dockerignore`: remove VCS, environments, caches, reports, and build artefacts from build context.
- `docker-compose.yml` and `deploy/nginx/jdlens.conf`: API/Web/proxy topology with SSE-safe proxying, no backend persistence, read-only containers, tmpfs, health checks, resource constraints, and stop policies. `web` deliberately refers to an integration-supplied image (`JDLENS_WEB_IMAGE`) because this backend delivery must not modify `apps/web`.

## Pending independent gates

Before merge, the integration owner must independently run the frozen-contract check, all API/eval gates, force-uncached root check, responsibility-boundary diff, and Docker smoke in an environment with Docker. The M3/M4 B-class backlog conclusions are recorded in `M5-Backend-Hardening-Report.md` as `ACCEPTED_RISK`; no CCR or Decision Request is created.
