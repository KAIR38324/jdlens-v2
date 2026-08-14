# JDLens V2 Git Recovery Report

Date: 2026-08-15

## Outcome

JDLens V2 now lives in an independent greenfield repository at
`C:\Users\KAIR\Desktop\JDLENS-V2`. The legacy repository was not rewritten or
deleted. Its mixed worktree was preserved on a rescue branch before migration.

## Recovery points

- Cold backup: `C:\Users\KAIR\Desktop\JDLENS-rescue-20260815-003145`
- Complete Git history bundle:
  `C:\Users\KAIR\Desktop\JDLENS-rescue-20260815-003145\repository-history.bundle`
- Post-rescue legacy bundle:
  `C:\Users\KAIR\Desktop\JDLENS-rescue-20260815-003145\repository-history-after-rescue.bundle`
  (SHA-256 `2FB93D87FFBB51A9B8A9A9D0C6F13B139070DD1AF64809F8B8BE0455079DA5A1`)
- V2 baseline bundle:
  `C:\Users\KAIR\Desktop\JDLENS-rescue-20260815-003145\jdlens-v2-baseline.bundle`
  (SHA-256 `FADE1C18417C45310B3AE5AB6C9E3FD2F9A795DD78130189D1F58BBBE91B87FA`)
- Legacy rescue branch: `codex/rescue-mixed-20260815`
- Legacy rescue commit: `2726463`
- Frozen contract tag in the V2 repository: `contract-v2.0.0`

## V2 baseline commits

1. `5fcc4f9` — product and technical baselines
2. `5a30a94` — frozen shared contract 2.0.0
3. `74abd80` — greenfield monorepo configuration
4. `67cbf54` — partial frontend M0 checkpoint
5. `fe84b7d` — backend M1 checkpoint
6. `9ebe1aa` — cross-platform line-ending policy

## Version policy

- Product/application version: `2.0.0-alpha.0`
- Frozen integration contract: `2.0.0`
- Internal unpublished libraries: `0.0.0`
- Product tags use `app-v...`; contract tags use `contract-v...`.

See `docs/VERSIONING.md` for the complete policy.

## Verification status

- Frozen contracts: PASS — 12 APIs, 107 schemas, 118 fixtures; breaking check
  passes against the approved 2.0.0 baseline.
- Backend M1 package: PASS for lint, typecheck, 13 tests, 10 contract tests, and
  build.
- Frontend web package: typecheck PASS; 19 tests PASS.
- UI package: typecheck PASS; 41 tests PASS.
- Repository-wide `pnpm run check`: NOT YET PASS. The remaining failures belong
  to the partial frontend M0 checkpoint: empty `local-data`, missing
  `contract-client/tsconfig.json`, a domain type error, contract-client lint
  errors, and three mock-server test failures.

The partial frontend status is preserved intentionally. Git recovery does not
claim that M0 has been completed.

## Agent isolation rule

Kimi and Terra must not write to the integration worktree or to each other's
worktree. Each agent commits only on its assigned branch. Integration happens
by reviewed cherry-pick or merge after the frozen-contract checks pass.

- Integration: `C:\Users\KAIR\Desktop\JDLENS-V2` (`main`)
- Kimi frontend: `C:\Users\KAIR\Desktop\JDLENS-V2-frontend`
  (`codex/frontend-m0`)
- Terra backend: `C:\Users\KAIR\Desktop\JDLENS-V2-backend`
  (`codex/backend-m1`)

No remote was configured and nothing was pushed during recovery.
