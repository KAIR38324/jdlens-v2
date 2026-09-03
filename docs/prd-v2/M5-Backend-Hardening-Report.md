# Backend M5 Hardening Report

## Scope and threat model

This report covers the stateless API hardening candidate on `codex/backend-m5`, based on `df59ac200a065b6fb540a535baa7d52f222dfeca`. It does not claim frontend integration or whole-product release acceptance.

The in-scope threats are ingress overload, AI-provider slot exhaustion, untrusted proxy headers, broad CORS reflection, slow/cancelled SSE clients, deadline/SIGTERM cleanup, accidental Key/content/provider-error logging, unsafe container defaults, and regression of the M1--M4 fact-safety boundary. The service continues to hold business input and BYO keys only for the active request.

## Implemented controls and evidence

- `runtime.ts` parses a bounded closed set of deployment variables and rejects invalid values before the server listens. Fixed product ceilings remain: 2 MiB JSON, 10 MiB files, 2 MiB decompressed fetch text, five redirects, 30 s non-AI and 120 s AI maximum deadlines.
- `admission.ts` provides per-process fixed-window admission and a hard AI concurrency cap. Address keys are process-salted SHA-256 values; plaintext IP is neither logged nor used as a metric label. Rejections use frozen `RATE_LIMITED`/429 plus `Retry-After`.
- The Fastify pre-handler applies the limiter to real routes. Its permit is idempotently released on response/connection close, including provider failure, deadline, client cancellation, and SSE close. `m5-hardening.test.ts` holds a real API-02 call, proves the second call is 429, then proves the completed call frees capacity for a third request.
- Explicit CORS allows only exact configured origins, only `GET, POST, OPTIONS`, and the required request headers. It does not set credentials or reflect arbitrary origins. Proxy trust defaults to disabled; the sole supported opt-in is Fastify's `loopback` trust mode, not arbitrary `X-Forwarded-For`.
- `/health/live` and `/health/ready` validate the local process/contract path only. Neither takes a Key, contacts a provider, nor emits configuration details.
- `JsonAuditSink` accepts typed allowlisted events only; `safeAudit` constrains provider/model/prompt tokens. `InMemoryMetrics` retains only low-cardinality capability/status/error and duration observations. The real-route trap test injects a Key, JD-like text, and a thrown provider string, and proves none reach response, audit events, or metric snapshot.
- Request abort controllers are tracked request-scope. SIGTERM/SIGINT invokes `beginShutdown`, stops new work, waits the bounded grace period, then aborts remaining provider/fetch/parser activity. The shutdown test proves rejection of new work and propagation to an in-flight provider. Existing M1--M4 cancellation tests continue to cover SSE client disconnect and deadline terminal semantics.
- API-03 remains in-memory. No M5 path creates a temporary file; therefore no `/tmp/jdlens` request artefact can remain. The container reserves only that tmpfs location for a future parser implementation and makes it `noexec,nosuid,nodev`.

## Container and deployment posture

`apps/api/Dockerfile` is multi-stage, installs with the frozen lockfile, builds the API, runs as UID/GID 10001, and only copies production deployment material plus frozen contracts. `docker-compose.yml` runs the API read-only with a bounded `/tmp/jdlens` tmpfs, no volumes/database/queue/Key, resource limits, health check, no-new-privileges, and a 20-second stop grace period. The provided Nginx proxy enforces a 2 MiB ingress limit, routes health/API paths, and disables response buffering for SSE.

Docker is not installed on this host (`docker` command unavailable), so image build, non-root/read-only/tmpfs assertions, Compose start, and SIGTERM/SSE container smoke are **not executed**. They remain required integration-environment checks; the intended commands are `docker compose build api` then `docker compose up --wait`, followed by health, API-02 JSON/SSE/429, and `docker compose stop -t 20` probes.

## M5 hardening backlog disposition

| Item | Disposition | Evidence and rationale |
|---|---|---|
| M3 legal-English E2 low-impact false positives / out-of-vocabulary corpus | `ACCEPTED_RISK` | M3's A-class protected-fact, evidence, metric-relation, entity-replacement, and hiring-outcome defenses remain fully fail-closed. Correcting the residual false positives requires an open-ended semantic lexicon or model judge, neither bounded nor appropriate to this stateless safety layer. A representative bilingual corpus and product policy decision are needed before broadening accepted rewrites. |
| M4 API-09 question/rationale finer semantic support from JD citations | `ACCEPTED_RISK` | API-09 already requires each candidate's non-empty EvidenceRef to bind to the request JD `/rawText`, exact entity ID, and quote/range. Proving that an arbitrary generated question/rationale is semantically entailed by a long JD needs a new bounded semantic policy and acceptance criteria; tightening to token matching would reject valid interview questions. Existing source binding remains the enforceable release boundary. |

No frozen-contract change is required by either B-class item. These are not silent deletions and do not weaken M3/M4 A-class protections.

## Residual risks

In-process rate limiting and concurrency are intentionally per instance; deployments needing global abuse control must add a network-layer policy without persisting JDLens business data. External provider latency and Docker runtime behavior are not represented by the local synthetic benchmark. No user text, Key, provider endpoint, URL query, IP, or prompt appears in generated evidence.
