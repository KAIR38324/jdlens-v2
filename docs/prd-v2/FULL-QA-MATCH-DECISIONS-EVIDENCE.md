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
| `full-qa-match-decisions.spec.ts`: T16 | Real UI mixed report, proven evidence versus missing skill/questions, full source Resume/JD rows unchanged, no proposals/variant/decisions, reload same task and zero API replay | NOT RUN — awaiting exclusive browser slot |
| same file: T17 | Partial persisted without entity creation; truthful incomplete UI; refresh same failed task and zero replay; explicit draft-to-review; edit/reject/accept-then-restore, refresh saved decisions; two rapid DOM commit activations yield one complete variant with exact IDs/FKs/content/decision provenance; source deep equality throughout | NOT RUN — awaiting exclusive browser slot |

## Commands and result boundaries

Preparation ran on baseline `4e9bb995` plus the three new test files:

- `pnpm --filter @jdlens/api exec tsx --test ../../apps/web/e2e/full-qa-match-decisions.node.test.ts`: final 2/2, exit0. First harness runs were red because API's validator does not expose entity schemas and JSON success uses `data`; corrected only own helper/test to use generated client entity validation and frozen success envelopes. These were harness errors, not product defects.
- `pnpm --filter @jdlens/web run lint`, `run typecheck`: exit0.
- `pnpm --filter @jdlens/web run test`: 517/517 in 43 files, exit0; existing jsdom navigation/localstorage warnings do not fail assertions.
- `pnpm --filter @jdlens/web run build:e2e`: exit0. No ordinary build substituted for E2E.
- `pnpm --filter @jdlens/web run test:e2e -- full-qa-match-decisions.spec.ts --list`: exactly two cases, exit0, no web server launch.

Browser execution, exact candidate HEAD, attachments and port release will be appended after the authorized run. No product PASS/CLOSED, full-repository gate, cross-browser, screen-reader, or real paid Provider claim is made.
