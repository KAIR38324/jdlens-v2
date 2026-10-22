# Version control and release policy

## Version streams

JDLens V2 separates product, contract, and private package versions:

| Stream | Development value | Release/tag rule |
|---|---|---|
| Product | Current `2.0.0-alpha.2`; development stream `2.0.0-alpha.N` | `app-v2.0.0-alpha.N`; stable `app-v2.0.0` requires final acceptance and explicit release authorization |
| Shared contract | Frozen `2.0.0`; separately approved `2.1.0` increment | Contract tags and acceptance are independent; retain 2.0 sources, baselines and fixtures |
| Private workspace packages | Internal packages generally `0.0.0`; Web/API/desktop app manifests use the product version | No public package publication or tags; do not rewrite internal versions to match a product tag |

The app must not claim stable `2.0.0` before M5 and release acceptance. Contract stability does not imply product completion.

The current release-preparation scope is an **unsigned Windows 11 x64 preview**, not a stable cross-platform Web release. Root/app manifests, window title, installer filename, page footers and CHANGELOG must agree on `2.0.0-alpha.2`. The desktop bridge protocol's `version: 1` is a separate IPC format, not the product or contract version. A public prerelease name or version increment is a maintainer decision; preparing an installer does not authorize changing tags or publishing it.

The current publicly distributed preview is alpha.2, published with explicit user authorization on 2026-10-22. The exact setup, companion extension/guide ZIP, signed channel and limited acceptance are recorded in [desktop/RELEASE-ALPHA2.md](desktop/RELEASE-ALPHA2.md). This does not mark the remaining stable-release gates passed.

## Branches and worktrees

- `main`: integration branch; only reviewed, verified milestone changes land here.
- `codex/<feature>`: one assigned feature owner and one worktree.
- Short-lived `codex/integration-*` branches: repository-wide fixes owned by the integration lead.

Each concurrent model uses a separate Git worktree. A worktree has one owner; models must not share a writable directory.

## Integration gates

1. The owner commits a bounded change on its branch.
2. The owner records exact package-level commands and results.
3. The integration owner reviews the diff and runs frozen-contract checks.
4. Repository-wide `pnpm run check` must pass before a milestone becomes `PASS`.
5. Only the integration owner accepts and merges reviewed candidates to `main`, within the user's local integration authorization. Feature owners stop at clean candidates. Push/tag/Release/distribution require separate user approval.

Windows acceptance additionally needs the actual packaged and installed binary, stable profile/origin, restart/upgrade, Key protection, offline original assembly/PDF/backup, resource closure, bounded failures and independent security tests. Author tests or a successful CI package build are insufficient by themselves. Existing Web browser, Docker, screen-reader and other stable-release gates remain in [browser-matrix.md](browser-matrix.md) and [deployment.md](deployment.md); narrowing this preview does not mark those gates passed.

See [desktop/RELEASE-CHECKLIST.md](desktop/RELEASE-CHECKLIST.md) for build commands, artifact identities, manual gates and unresolved release decisions. Report exact source SHA, installer SHA256, signature status, native command exit codes and every NOT RUN item. Never reuse a mutable installer from a different source commit as evidence for the final candidate.

## Tags

- `contract-v2.0.0`: frozen contract baseline; later contract tags follow SemVer and the CCR process.
- `app-v2.0.0-alpha.N`: integration preview accepted for testing.
- `app-v2.0.0`: final product release only.

Tags are annotated and created from verified `main` commits. Never reuse or move a published tag.

Local trial acceptance, release-candidate readiness and RELEASED are separate conclusions. A private repository does not provide a public Release download. Confirm the distribution channel, actual support/private-reporting channel and signing plan before external release. CI has no publish/upload job, and a local `--publish never` package command is not release authorization.

## Recovery

Do not use `git reset --hard`, `git clean`, or cross-worktree stashes as routine coordination tools. Before repository surgery, create a verified filesystem backup and a rescue commit. Recovery branches are never merged into `main`; they exist only to retrieve lost files.
