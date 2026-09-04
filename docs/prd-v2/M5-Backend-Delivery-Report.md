# Backend M5 Delivery Report

## Candidate identity and boundaries

- Branch: `codex/backend-m5`
- Start: `df59ac200a065b6fb540a535baa7d52f222dfeca`
- R1 repair base: `361a5dfd40817d70836009577e3d321b8d47b7a0`
- R1 implementation commit: `c781660 fix(api): close M5 hardening review findings`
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
| Proxy | disabled | closed-set `compose` mode trusts only Nginx at `172.30.0.10`; Nginx replaces caller forwarding headers. |
| Shutdown | 15 s | stop new requests, drain, then abort request-scoped work. |

Deployment variables are limited to `HOST`, `PORT`, `API_CORS_ORIGINS`, `API_TRUST_PROXY`, `API_RATE_LIMIT_WINDOW_MS`, `API_RATE_LIMIT_MAX`, `API_AI_CONCURRENCY`, `API_AI_TIMEOUT_MS`, `API_NON_AI_TIMEOUT_MS`, and `API_SHUTDOWN_GRACE_MS`. There is no server AI Key, database URL, business-data path, session secret, queue, or telemetry endpoint.

## Verification evidence

- Targeted M5 real-route tests cover configuration fail-fast, exact CORS, health, deterministic 429/concurrency release, audit/metric trap values, and shutdown abort behavior.
- R1 expands the targeted M5 suite to 9 tests. It covers the real `JsonAuditSink`, production-entry observability wiring, success/provider-failure/cancellation permit release, exact Compose proxy identity, forged forwarding chains, default direct-client behavior, a small deterministic bucket cap/overflow/expiry model, and static Nginx size-policy assertions.
- Existing full API suite validates M1--M4 JSON/SSE, provider, parser, fetcher, cancellation, repair, fact-safety, and evaluation regressions. Contract tests continue to consume frozen schemas/fixtures.
- The controlled local benchmark (`pnpm --filter @jdlens/api run bench:m5`) uses the frozen synthetic API-02 fixture, one warmup, 32 requests each at concurrency 1/4/16, and a local deterministic provider. Results are recorded in `apps/api/evals/reports/m5-capacity.json`; all three levels had zero errors, p95 below 6 ms, and peak RSS below 200 MiB on this Windows/Node v25.6.1 host. This measures API overhead only, not provider SLA.
- `pnpm audit --prod --json --registry=https://registry.npmjs.org` completed without vulnerability findings. The workspace's configured mirror endpoint does not expose the pnpm audit API, so the first mirror attempt returned `ERR_PNPM_AUDIT_ENDPOINT_NOT_EXISTS`; the public npm registry run is the recorded production-tree scan.
- Docker is unavailable on this host, so container verification is explicitly unexecuted rather than claimed as passing.

## R1 integration-review closures

| Finding | Closure | Deterministic evidence |
|---|---|---|
| M5-A01 | `CLOSED IN CANDIDATE` | Request success/provider failure/recovery returned `[200,500,200]`; three actual `JsonAuditSink` lines were captured; the shared Authorization/model/English-body trap, tested derivatives, and the `model` field were absent; anonymous metrics were populated. `server.ts` now constructs and passes both `JsonAuditSink` and `InMemoryMetrics`. |
| M5-A02 | `CLOSED IN CANDIDATE` | Behind the fixed Compose proxy, two clients returned `[200,200]`; the first client then returned frozen `RATE_LIMITED`/429 with `Retry-After: 60`. A prepended forged chain remained in the same bucket. Default direct mode ignored changing forwarding headers. Nginx uses `$remote_addr`, never `$proxy_add_x_forwarded_for`. |
| M5-A03 | `CLOSED IN CANDIDATE` | With a test cap of 2, `cap+1` returned `RATE_LIMITED`, tracked state stayed at 2, existing-client counts were retained, and advancing beyond the window reclaimed state to 1. Completion, provider failure, and real SSE client cancellation each released the AI permit; post-cancellation recovery returned 200. Production cap remains 20,000. |
| M5-A04 | `CLOSED IN CANDIDATE` | Static deployment assertions prove the general JSON proxy limit remains `2m`, the exact API-03 route uses `11m` for a full 10 MiB file plus multipart framing, and the Fastify file limit remains 10 MiB. Docker boundary smoke is not executed because Docker is unavailable. |

## Deployment materials

- `apps/api/Dockerfile`: frozen-lockfile, multi-stage, non-root production API image.
- `.dockerignore` and `apps/api/.dockerignore`: remove VCS, environments, caches, reports, and build artefacts from build context.
- `docker-compose.yml` and `deploy/nginx/jdlens.conf`: API/Web/proxy topology with a fixed internal proxy identity, overwritten forwarding headers, separate 2 MiB JSON and 11 MiB multipart-envelope proxy limits, SSE-safe proxying, no backend persistence, read-only containers, tmpfs, health checks, resource constraints, and stop policies. `web` deliberately refers to an integration-supplied image (`JDLENS_WEB_IMAGE`) because this backend delivery must not modify `apps/web`.

## R1 completion gates (2026-09-04 Asia/Shanghai)

- Frozen contracts: PASS — 12 APIs, 107 schemas, 118 fixtures, and the `2.0.0` breaking baseline.
- API lint / typecheck / build: PASS.
- API tests: PASS — 91/91.
- API contract tests: PASS — 49/49.
- `eval:m2`: PASS — 33/33, `severeFactErrors=0`.
- `eval:m3`: PASS — 56/56, SHA-256 `252cd30763732bcc4f49668998a4273e2bfa759202effb231806cd696218054f`.
- `eval:m4`: PASS — 21/21, SHA-256 `9c6cd99c7f1ff16b283a349b855b9b7a08750c4d947f2930628572c8d9deb514`.
- Forced uncached root `pnpm run check`: PASS — lint 8/8, typecheck 14/14, test 14/14, contract 8/8, build 7/7; every task reported `0 cached`.
- `git diff --check`: PASS.
- Docker/Compose runtime smoke: **NOT EXECUTED** — the `docker` command is unavailable on this host. Static Nginx/Compose assertions passed.
- R1 responsibility boundary: only `apps/api/**`, backend deployment material, and the two M5 reports changed relative to `361a5df`; all prohibited directories and `pnpm-lock.yaml` remain unchanged.

## Pending independent gates

Before merge, the integration owner must independently run the frozen-contract check, all API/eval gates, force-uncached root check, responsibility-boundary diff, and Docker smoke in an environment with Docker. The M3/M4 B-class backlog conclusions are recorded in `M5-Backend-Hardening-Report.md` as `ACCEPTED_RISK`; no CCR or Decision Request is created.
