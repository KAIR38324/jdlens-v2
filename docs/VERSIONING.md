# Version control and release policy

## Version streams

JDLens V2 separates product, contract, and private package versions:

| Stream | Development value | Release/tag rule |
|---|---|---|
| Product | `2.0.0-alpha.N` | `app-v2.0.0-alpha.N`; final acceptance creates `app-v2.0.0` |
| Shared contract | `2.0.0` | Frozen independently as `contract-v2.0.0` |
| Private workspace packages | `0.0.0` | No public package tags; changes travel with the app |

The app must not claim stable `2.0.0` before M5 and release acceptance. Contract stability does not imply product completion.

## Branches and worktrees

- `main`: integration branch; only reviewed, verified milestone changes land here.
- `codex/frontend-m0` (or current frontend milestone): Kimi/frontend ownership.
- `codex/backend-m1-fixes` (or current backend milestone): Terra/backend ownership.
- Short-lived `codex/integration-*` branches: repository-wide fixes owned by the integration lead.

Each concurrent model uses a separate Git worktree. A worktree has one owner; models must not share a writable directory.

## Integration gates

1. The owner commits a bounded change on its branch.
2. The owner records exact package-level commands and results.
3. The integration owner reviews the diff and runs frozen-contract checks.
4. Repository-wide `pnpm run check` must pass before a milestone becomes `PASS`.
5. Merge to `main` only after approval. No direct pushes from model worktrees.

## Tags

- `contract-v2.0.0`: frozen contract baseline; later contract tags follow SemVer and the CCR process.
- `app-v2.0.0-alpha.N`: integration preview accepted for testing.
- `app-v2.0.0`: final product release only.

Tags are annotated and created from verified `main` commits. Never reuse or move a published tag.

## Recovery

Do not use `git reset --hard`, `git clean`, or cross-worktree stashes as routine coordination tools. Before repository surgery, create a verified filesystem backup and a rescue commit. Recovery branches are never merged into `main`; they exist only to retrieve lost files.
