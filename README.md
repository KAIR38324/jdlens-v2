# JDLens V2

JDLens V2 is a greenfield, local-first AI job-hunting workbench. This repository is intentionally independent from the legacy JDLens codebase: V2 implementation must not read, copy, wrap, or migrate legacy application code, routes, schemas, prompts, or configuration.

## Current status

- Product release: `2.0.0-alpha.0` (development)
- Frozen shared contract: `2.0.0`
- Frontend: M0 partially implemented; not accepted
- Backend: M1 implementation delivered as `PARTIAL`; awaiting integration re-verification and repository-wide gates

The authoritative product and technical documents live in `docs/prd-v2/`. Machine-readable contracts live in `packages/contracts/`.

## Workspace

```text
apps/web/                 Next.js frontend
apps/api/                 Stateless Fastify API
packages/contracts/       Frozen OpenAPI, JSON Schema, catalogs and fixtures
packages/contract-client/ Generated client, validators and SSE adapter
packages/domain/          Pure domain rules
packages/local-data/      IndexedDB/Dexie boundary
packages/mock-server/     Fixture-driven local mock server
packages/ui/              Design tokens and shared UI foundation
```

## Commands

```bash
pnpm install
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm run test:contract
pnpm run build
pnpm run check
```

Known incomplete packages may prevent the repository-wide gate from passing until frontend M0 is completed. Package-level checks must still be run for every changed workspace.

## Versioning

- App releases use `app-v2.0.0-alpha.N` during development and `app-v2.0.0` only after release acceptance.
- The frozen machine contract uses the independent tag `contract-v2.0.0`.
- Private internal packages use `0.0.0`; the contract package alone tracks the contract version.

See `docs/VERSIONING.md` for branch, worktree, tagging, and integration rules.
