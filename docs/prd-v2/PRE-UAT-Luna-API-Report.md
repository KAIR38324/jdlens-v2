# Pre-UAT Luna API / Data QA Report

Date: 2026-10-08  
Worktree: `C:\Users\KAIR\.codex\worktrees\pre-uat-luna-api\JDLENS-V2`  
Branch: `codex/pre-uat-luna-api`  
Baseline HEAD: `a81a53a1d5f2e696219a52cd0fa80992d909e1bf`

This is a QA candidate report, not an integration PASS or release approval. Inputs use frozen fixtures, synthetic content, and fake keys only. Browser verification is pending the reserved browser slot.

## Traceability and coverage inventory

| ID | Requirement / actual pass criterion | Existing equivalent coverage and gap | Added coverage | Result |
|---|---|---|---|---|
| T13 | F07: offline paste save; duplicate handling; user edits survive when analysis is skipped | `apps/web/e2e/m2-jd.spec.ts` covers paste save, duplicate URL, and user-field protection. Related JD component tests exist. Browser suite not run in this turn. | None; existing coverage is equivalent. | NOT RUN (browser slot) |
| T14 | F07/NFR-06: public synthetic URL may be confirmed; private targets and redirect-to-private are blocked; paste fallback and linked-delete handling work | `apps/api/src/net-safety.test.ts`, `web-fetcher.test.ts`, `m5-hardening.test.ts`; `apps/api/src/m3.contract.test.ts`; `apps/web/e2e/m2-jd.spec.ts`; real API smoke covers API-05 public synthetic fetch. No single browser scenario joins all branches. | None; existing layered coverage is substantive. | NOT RUN (browser slot for UI; API tests PASS below) |
| T15 | UAT-A01/F07: allowed browser JS reads `X-Contract-Version: 2.0.0`; API-06 SSE ends `failed/PROVIDER_UNAVAILABLE`; JD page presents provider error, not `NETWORK` or `CONTRACT_VERSION_MISMATCH`; denied origin cannot read SSE | `apps/api/src/uat-a01-cors.test.ts` exercises all raw SSE writer families over real HTTP, exact exposed headers and denied-origin headers. It did not previously test browser header visibility or user-facing classification. | `apps/web/e2e/pre-uat-api-cors.spec.ts` adds real browser fetch and JD page assertions against a real Fastify API on port 0. | PASS / 0, after proxy environment correction |
| T16 | F09: unsupported skill remains a question; supported suggestion points to source evidence; master hash/content is unchanged | `apps/api/src/m3.contract.test.ts` and M3 evals exercise fact/evidence safety; `apps/web/e2e/m3-match.spec.ts` covers evidence resolution, review and persistence. Unsupported-skill full UI fixture path is not clearly isolated. | None; existing tests cover the core safety invariant; inspect during host review for unsupported-skill traceability. | NOT RUN (browser slot) |
| T17 | F09: accept/edit/reject/restore persist independently; interrupted partial SSE remains marked; generated variant links one source master and JD without orphans | `apps/api/src/m3.contract.test.ts`, M3 evals; `apps/web/e2e/m3-match.spec.ts` includes partial failure, explicit promotion, review and variant creation. | None; existing coverage is equivalent at the main workflow level. | NOT RUN (browser slot) |
| T24 | F12: distinguish missing/invalid key, model, rate limit, timeout and invalid structure; deleting the default leaves an explicit replacement or unconfigured state; local functions remain available | `apps/web/app/__tests__/settings.test.tsx`, `apps/web/e2e/m2-settings.spec.ts`; API provider error classification in `apps/api/src/provider.test.ts` and `provider.m2.test.ts`. | None; existing unit/E2E coverage is substantive. | NOT RUN (browser slot) |
| T25 | F12/NFR-05: synthetic key and body sentinels absent from DOM, URL, backup, API logs and errors; connection probe sends no user text; API retains no request data | Existing settings unit/E2E checks DOM/localStorage masking and probe body; local-data backup tests reject undeclared `apiKeys.txt`; API M5 audit tests suppress key/content trap fields. There is no single end-to-end sentinel scan across every required surface. | No new test; report the integrated cross-surface scan as a remaining coverage gap for host decision. | NOT RUN / partial existing coverage |
| T26 | F13: backup restores all business entities and relations in a fresh profile; no key, raw upload, cache or transient AI response | `apps/web/app/__tests__/data-backup.test.tsx`, `packages/local-data/src/__tests__/backup.test.ts`, `apps/web/e2e/m1-flow.spec.ts` cover ZIP integrity/restore. Backup schema allows only business collections. Fresh-profile full relation graph is not an explicit existing browser assertion. | None; avoid duplicating existing backup tests. | NOT RUN (browser slot) |
| T27 | F13: inspect is zero-write; malformed/unknown/missing-dependency backup fails before write; failed replace rolls back; merge conflicts require choices | `apps/web/app/__tests__/data-backup.test.tsx` covers malformed/hash failure, zero writes, conflict choices, cancel and rollback; `packages/local-data/src/__tests__/backup.test.ts` covers archive/schema rules. | None; existing test coverage is substantive. | NOT RUN (browser slot) |
| T28 | F13: cancel leaves data intact; explicit confirmation clears business data and refresh does not restore it; key behavior matches disclosure | `apps/web/app/__tests__/data-backup.test.tsx` checks cancel and clearing; `apps/web/e2e/m1-flow.spec.ts` clears, navigates, restores backup. The post-clear refresh/key-disclosure criterion is not isolated. | None; existing suite covers clear confirmation; residual criterion should be checked in host’s integrated run. | NOT RUN (browser slot) |
| T29 | F14/NFR-02: loaded app retains local edits/search/views/PDF offline; AI/URL/file parsing stop with draft retained; reconnect causes no rollback/replay | `apps/web/e2e/m5-offline.spec.ts` verifies production app shell, local data, offline URL gate and reconnect. It does not exercise every listed local workflow or file parse. | None; existing coverage is a meaningful subset. | NOT RUN (browser slot) |
| T32 | NFR-06/07/12: parser/MIME/XSS/SSRF/CORS deny boundaries hold; contracts remain 12 APIs/107 schemas/118 fixtures; API and real API smoke pass | API parser, `net-safety`, `web-fetcher`, `m5-hardening`, CORS tests and contract gate. Browser CORS deny is the T15 addition. | `pre-uat-api-cors.spec.ts` for browser deny/read boundary. | PASS for API/contracts/browser commands |

## Commands and evidence

| Command | Result / exit code | Evidence |
|---|---:|---|
| `pnpm contracts:check` | PASS / 0 | Contract lint 12 APIs/107 schemas; schema validation 107 schemas/118 fixtures; breaking-change check passed. |
| `pnpm --filter @jdlens/api test` (parallel with contract generation, first attempt) | FAIL / 1 | Temporary ENOENT for generated frozen contract files while `contracts:check` was regenerating them concurrently. Not a product defect. |
| `pnpm --filter @jdlens/api test` (serial rerun) | PASS / 0 | 93 passed, 0 failed, including CORS, net safety, parser, and hardening tests. |
| `pnpm --filter @jdlens/api test:contract` (parallel with contract generation, first attempt) | FAIL / 1 | Same transient generated-file ENOENT race. Not a product defect. |
| `pnpm --filter @jdlens/api test:contract` (serial rerun) | PASS / 0 | 49 passed, 0 failed. |
| `pnpm --filter @jdlens/web smoke:real-api` (first attempt during contract generation) | FAIL / 1 | Same transient missing generated `error-codes.v2.json`; also invocation overlapped API dependency resolution. Not a product defect. |
| `pnpm --filter @jdlens/web smoke:real-api` (serial rerun) | PASS / 0 | Real Fastify API + local deterministic fake OpenAI upstream; 10 checks, including API-06 SSE, CORS 403/204, no `X-Mock-Scenario`; no external provider. |
| `pnpm run check` (first attempt) | FAIL / 1 | Lint flagged an unused test constant in the new spec; corrected by using the denied-origin constant. |
| `pnpm run check` (after correction) | INTERRUPTED | Host requested stopping the root gate while QA-A ran 130 Chromium tests. Lint completed successfully (9/9 workspaces); process was stopped during typecheck before test/build phases. Host owns post-integration root gate. |
| `pnpm --filter @jdlens/web lint` | PASS / 0 | ESLint clean after correction. |
| `pnpm --filter @jdlens/web typecheck` | PASS / 0 | `tsc -p tsconfig.json --noEmit`. |
| `pnpm --filter @jdlens/web test` (parallel initial run) | FAIL / 1 | 484 tests passed; Vitest reported one unhandled `window is not defined` from a Toast dismissal timer firing after jsdom teardown in `data-backup.test.tsx`. Run overlapped API/contract CPU load. No existing test was edited. |
| `pnpm --filter @jdlens/web build:e2e` / `test:e2e` | NOT RUN | Reserved browser slot belonged to QA-A; host confirms QA-A is currently running Chromium. |
| `pnpm --filter @jdlens/web build:e2e` (after slot release) | PASS / 0 | Next.js 16.3.1 production build completed with the E2E runtime config; `.next/BUILD_ID` created. |
| `pnpm --filter @jdlens/web test:e2e -- e2e/pre-uat-api-cors.spec.ts` (without `NO_PROXY`) | FAIL / 1 | Browser could not connect to 127.0.0.1:3100. `DEBUG=pw:webserver` showed readiness GETs to 3100/4010 returning HTTP 400 through shell `HTTP_PROXY`; Playwright misidentified proxy responses as already-running servers. No API request occurred. Reproduced on a second run. This was a test environment issue, not a product failure. Error context and trace are under `apps/web/test-results/pre-uat-api-cors-T15-real--cada5-nied-origin-cannot-read-SSE-chromium/`. |
| `$env:NO_PROXY='127.0.0.1,localhost'; $env:no_proxy='127.0.0.1,localhost'; pnpm --filter @jdlens/web test:e2e -- e2e/pre-uat-api-cors.spec.ts` | PASS / 0 | Chromium passed allowlisted Web-origin header/SSE checks, `localhost` denied-origin fetch rejection, and JD-page `PROVIDER_UNAVAILABLE` rendering against the random-port Fastify instance. Playwright started the production Web server and fixture mock harness; the mock did not serve the API request. |

## T15 reproduction and browser evidence

The new browser test uses `buildApp()` with a synthetic `Provider` that throws `PROVIDER_UNAVAILABLE`; the API listens on an OS-assigned port (`port: 0`). The allowed origin is exactly `http://127.0.0.1:3100`; the denied origin is `http://localhost:3100`. The E2E production Web build used a localStorage API-base override pointing to this real Fastify instance. It checked the exact contract header, terminal SSE event, denied-origin fetch rejection, and JD detail UI classification. The synthetic provider did not call an external service.

The first two browser attempts failed before test actions because the runner's HTTP readiness probes followed `HTTP_PROXY` and treated its HTTP 400 responses as live servers. With runner-level `NO_PROXY` for loopback, Playwright observed connection refused, started its own servers, and the test passed. After the passing run, a port inspection found no listeners on 3100 or 4010; the slot is released to the host/C line.

## Remaining steps

1. Host independently reviews the test and decides on the documented T25 cross-surface sentinel gap and incomplete full-root gate.
2. If no edits are needed, run final `git diff --check` and verify only this report and `pre-uat-api-*` files changed, then commit the candidate with a Conventional Commit message as assigned.

Current disposition: **READY FOR HOST REVIEW**. This is a candidate handoff only, not user-trial PASS. The full root gate was intentionally stopped at the host's instruction; the host owns the integrated root gate.
