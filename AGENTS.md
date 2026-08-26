# JDLens V2 Repository Guidelines

## Authority and scope

Read `docs/prd-v2/PRD-V2.0-P00.md`, the relevant frontend/backend TRD, and `docs/prd-v2/M0-Contract-Freeze-Report.md` before implementation. Authority is PRD > approved decision log > frozen shared contract > TRD > implementation.

For integration, review, milestone handoff, or session recovery, also read `docs/prd-v2/INTEGRATION-STATE.md`. It is the canonical operational snapshot after context compression, but it does not override the authority order above. Feature agents treat it as read-only; only the integration owner updates it on `main` after verifying repository state, tests, reviews, merges, or blockers.

JDLens V2 is greenfield. Do not read, copy, wrap, migrate, or use the legacy JDLens repository as an implementation reference. If a requirement cannot be implemented from V2 documents and frozen contracts, submit a Decision Request instead of consulting legacy code.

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
