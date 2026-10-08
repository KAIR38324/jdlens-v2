# Full QA T16/T17 real API match decisions — candidate evidence

Owner: test author `/root/architecture_audit`; independent integration verdict belongs to `/root`. Dedicated tree `C:/Users/KAIR/Desktop/JDLENS-V2-qa-match-decisions`, branch `codex/full-qa-match-decisions`, production baseline `4e9bb995f68843d47d68864a0a74435f1e7f097c`. No production, old tests/helpers, frozen contracts, configuration, lock, integration state, or matrix edits. No push/deploy/paid Provider.

## Inputs and transport boundaries

- Frozen API08/JD fixtures supply **synthetic seed entity shapes only**, not AI output. Random Resume/JD/item/proposal IDs; three work bullets with distinct real target paths and quantities; confirmed JD requires performance experience plus Rust; source Resume contains no Rust. All entities validate against frozen schemas before seeding real IndexedDB.
- Provider receives actual production prompt/input snapshots and constructs evidence using the incoming Resume ID, item ID, field path and exact original quote. API07 combines demonstrated performance evidence with Rust `missing`, empty evidence, a source gap and a clarification question. This finite legal mixed result verifies rendering/zero writes; it does not claim malicious-Provider rejection coverage.
- API08 generates three E1 punctuation-only proposals for `/work/0/bullets/0..2`, each with actual original/evidence and a real JD requirement. Actual Fastify runs ingress, prompt, domain/fact validation and SSE serialization. All source events/results validate, contract header is `2.0.0`, sequence/identity/one completed terminal are checked. No `X-Mock-Scenario`, Provider delay, fabricated response, or external request.
- A test-only port-0 proxy forwards the genuine API08 byte prefix through the first complete partial frame, then EOF. The upstream stream independently reaches a valid completed result; the client receives no terminal and must report `STREAM_INCOMPLETE`. This is a **network interruption**, not a Provider failed event. Source/delivered event ledgers are separately preserved; no unknown missing scope is claimed complete.

## Executable assertions

| Case | Assertions | Current status |
|---|---|---|
| `full-qa-match-decisions.node.test.ts`: real Fastify API07/08 JSON and SSE | Four real HTTP calls, request/result schema and version; exact dynamic evidence; unsupported gap/questions; three distinct validated targets | 1/1 exit0 |
| same file: network EOF | Fifth real HTTP call; exact legal partial prefix, three proposals, unique upstream completed, no delivered terminal | 1/1 exit0 |
| `full-qa-match-decisions.spec.ts`: T16 | Real UI mixed report, proven evidence versus missing skill/questions, full source Resume/JD rows unchanged, no proposals/variant/decisions, reload same task and zero API replay | Author run green; independent review pending |
| same file: T17 | Partial persisted without entity creation; truthful incomplete UI; refresh same failed task and zero replay; explicit draft-to-review; edit/reject/accept-then-restore, refresh saved decisions; two rapid DOM commit activations yield one complete variant with exact IDs/FKs/content/decision provenance; source deep equality throughout | Author run green; independent review pending |

## Commands and result boundaries

Preparation ran on baseline `4e9bb995` plus the three new test files:

- `pnpm --filter @jdlens/api exec tsx --test ../../apps/web/e2e/full-qa-match-decisions.node.test.ts`: final 2/2, exit0. First harness runs were red because API's validator does not expose entity schemas and JSON success uses `data`; corrected only own helper/test to use generated client entity validation and frozen success envelopes. These were harness errors, not product defects.
- `pnpm --filter @jdlens/web run lint`, `run typecheck`: exit0.
- `pnpm --filter @jdlens/web run test`: 517/517 in 43 files, exit0; existing jsdom navigation/localstorage warnings do not fail assertions.
- `pnpm --filter @jdlens/web run build:e2e`: exit0. No ordinary build substituted for E2E.
- `pnpm --filter @jdlens/web run test:e2e -- full-qa-match-decisions.spec.ts --list`: exactly two cases, exit0, no web server launch.

## Actual browser evidence (2026-10-09 Asia/Shanghai)

- Testing commit `be5cb78`, draft report `1828b55`; only own tests/report added. First browser command on `1828b555d7ec6d4d3093a20800fa60a9139b2630` returned exit1, 0 green/2 red at initial `page.goto(/app/resumes)`: `ERR_CONNECTION_REFUSED`, before seed/API. Runner inherited `HTTP_PROXY` and lacked loopback bypass, so readiness did not start the actual web server. This is an environment/harness failure, not a product failure.
- Command-level `NO_PROXY=127.0.0.1,localhost; CI=1` then ran both cases green/exit0 (23.5s). Full parent-required proxy clearing ran both green/exit0 (19.5s), then JSON evidence replay green/exit0 (20.6s). A PowerShell unquoted comma once converted `--reporter=list,json` into `--reporter=list json`, module-resolution exit1 before server/tests; quoted argument fixed it without file/config changes.
- Parent review requested removing the unnecessary own T17 90s override; commit `329e8c4a5be5e163787adaf059d21d509d9dfb49` deletes only that line. **Final execution on this exact clean test HEAD:** default 60s per case, 1 worker, retry0, no skip/xfail or softened assertion; 2/2 green, exit0, 20.8s total (T16 2.2s, T17 3.4s). Source API07/08 completed remain valid/unique; only the injected API08 delivery lacks terminal. DB stores failed stage with 3 partial proposals and no variant, survives refresh without request replay, and only explicit review/decisions/commit creates one variant. Complete original Resume/JD rows remain byte-for-structure equal through every asserted step.

Final reproducible PowerShell command from this dedicated tree:

```powershell
$env:CI='true'
$env:NO_PROXY='127.0.0.1,localhost'
$env:no_proxy=$env:NO_PROXY
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
$env:PLAYWRIGHT_JSON_OUTPUT_FILE='test-results/full-qa-match-decisions-result.json'
pnpm --filter @jdlens/web run test:e2e -- full-qa-match-decisions.spec.ts '--reporter=list,json' --trace=on
```

Ignored runtime evidence is retained locally, never committed: `apps/web/test-results/full-qa-match-decisions-result.json` SHA256 `3417825a802aa072ac76e5528a02dca3c7fc3731a7fc34b86ada656dba2a065b`; final result stats `expected=2, unexpected=0, flaky=0, skipped=0`. Both test timeouts in JSON are 60000. JSON embeds T16 wire/DB/UI and T17 interrupted+final wire/DB/UI; source/delivered ledgers preserve the distinct event boundaries and actual IDs/quotes. The two passed-case traces are retained under `full-qa-match-decisions-T1-ddfb6-ource-entities-never-change-chromium/trace.zip` and `full-qa-match-decisions-T1-84be5-estore-→-one-atomic-variant-chromium/trace.zip`.

After final process exit, `Get-NetTCPConnection -State Listen -LocalPort 3100,4010` had zero rows; `Get-CimInstance Win32_Process` filtered for own helper, own Next, fixed-port Next/mock had zero node processes. Both port-0 Fastify/proxy children exit via own `afterAll` and closure. Fixed browser slot explicitly released to parent; no further server launch. Source code and frozen contracts remain unchanged. Final documentation-only commit follows the tested `329e8c4` point. No product PASS/CLOSED, full-repository gate, cross-browser, screen-reader, or real paid Provider claim is made.
