# JDLens V2 Repository Guidelines

## Authority and scope

Read `docs/prd-v2/PRD-V2.0-P00.md`, the relevant frontend/backend TRD, and `docs/prd-v2/M0-Contract-Freeze-Report.md` before implementation. Authority is PRD > approved decision log > frozen shared contract > TRD > implementation.

For integration, review, milestone handoff, or session recovery, also read `docs/prd-v2/AI-PROJECT-HOST-HANDBOOK.md` and `docs/prd-v2/INTEGRATION-STATE.md`. The handbook defines the integration-owner operating model; `INTEGRATION-STATE.md` is the canonical operational snapshot after context compression. Neither overrides the authority order above. Feature agents treat both as read-only; only the integration owner updates them on `main` after verifying repository state, tests, reviews, merges, or blockers.

JDLens V2 is greenfield. Do not read, copy, wrap, migrate, or use the legacy JDLens repository as an implementation reference. If a requirement cannot be implemented from V2 documents and frozen contracts, submit a Decision Request instead of consulting legacy code.

## Primary integration owner and context recovery

When the current agent has been assigned as the project host or integration owner, that role persists across context compression, task continuation, model replacement, and long pauses until the user explicitly changes it. The integration owner coordinates milestones, protects responsibility boundaries, independently reviews delivery candidates, decides whether a candidate is mergeable, and maintains the operational record on `main`. A frontend or backend delivery model is a feature owner, not the integration authority.

After any context compression, summary replacement, uncertain recall, or resumed session, the integration owner must recover before taking project action:

1. Enter `C:\Users\KAIR\Desktop\JDLENS-V2`; never infer V2 state from the legacy `JDLENS` checkout or from the current shell directory alone.
2. Read this file and `docs/prd-v2/INTEGRATION-STATE.md` completely.
3. Verify `main` HEAD/status plus every registered worktree with `git worktree list`, `git branch -vv`, and per-worktree `git status --short`/`git rev-parse HEAD`.
4. Reconcile any stale recorded HEAD or task status before planning. Uncommitted work means “in progress”, not delivered; a delivery summary means “candidate”, not PASS.
5. Resume from the last verified checkpoint. Do not repeat completed reviews, silently restart a milestone, merge a candidate, or launch the next milestone based only on a chat summary.
6. After a review, blocker, merge, new worktree, or material progress discovery, update `INTEGRATION-STATE.md` and commit the integration record to `main` without touching active feature worktrees.

Delivery claims, test counts, screenshots, and reports are evidence inputs, not integration conclusions. High-risk behavior requires independent negative or mutation testing. Only the integration owner may record `PASS / REVIEWED` or merge a feature branch, and only after the required gates and responsibility-boundary checks pass.

## Structure

- `apps/web`: Next.js 16 App Router frontend.
- `apps/api`: stateless Fastify backend.
- `packages/contracts`: frozen OpenAPI 3.1, JSON Schema 2020-12, catalogs, fixtures, and baselines.
- `packages/contract-client`: generated types, validators, HTTP client, and SSE adapter.
- `packages/domain`: pure domain rules without React, HTTP, or IndexedDB dependencies.
- `packages/local-data`: Dexie persistence, migrations, backup, and local search.
- `packages/mock-server`: fixture-driven HTTP/SSE mock server.
- `packages/ui`: design tokens and shared presentation primitives.

## Contract boundary

Contract version `2.0.0` is frozen. Do not modify `packages/contracts` unless an approved CCR explicitly authorizes it. Shared DTOs must be generated from the frozen contract; do not handwrite semantic duplicates. Backend services remain stateless and never persist user business data or API keys.

## Commands

Use pnpm from the repository root. The primary gate is `pnpm run check`. During incomplete milestones, also run the package-level lint, typecheck, test, contract test, and build commands for every changed workspace and report any unrelated repository blocker explicitly.

Before modifying Next.js routing, handlers, configuration, or build behavior, read the matching Next.js 16 guide from the installed `node_modules/next/dist/docs/` tree.

## Git and parallel agents

One agent or model must own one branch and one worktree. Frontend and backend agents must never write concurrently in the same worktree. Do not change branches, reset, clean, stash, stage, commit, merge, or push unless the user or integration owner explicitly assigns that operation.

Use Conventional Commit messages. Keep frozen-contract changes, frontend work, backend work, and integration fixes in separate commits. Never commit `.env*`, keys, caches, local review directories, or build output.
