# JDLens contracts: frozen 2.0 and CCR-13 2.1 lifecycle

The machine-readable version registry is [manifest.json](manifest.json).
The original M0 `2.0.0` release remains frozen and byte-preserved at its existing
paths. CCR-13's `2.1.0` increment starts as an approved-scope candidate pending
the integration owner's independent review. The registry records whether its
exact reviewed release is still a candidate or has received explicit approval.

| Bundle | Source / Schema | OpenAPI / fixtures |
| --- | --- | --- |
| Original 2.0 | scripts/contract-source.mjs / schemas/v2 | openapi/jdlens-api.v2.yaml / fixtures/v2 |
| CCR-13 2.1 | scripts/contract-source-2.1.mjs / schemas/v2.1 | openapi/jdlens-api.v2.1.yaml / fixtures/v2.1 |

From the repository root, install with `pnpm install --offline --frozen-lockfile`
and run `pnpm --filter @jdlens/contracts run check`. The package's unchanged
2.0 npm metadata/lock is historical tooling identity; capability/bundle versions
are defined by the registry, never inferred from package.json.

The default check is serial: generate current → lint original/current → validate
original/current → finite CCR-13 tests → official 2.0 baseline comparisons.
It really executes all 107 original schemas and 118 original fixtures, including
the existing domain/SSE negative controls, then compiles the independent current
Ajv instance, validates new fixtures and checks original valid payloads under
current. Missing official baseline or unapproved shape changes fail. Current
candidate comparison against itself is never the compatibility gate.

Before approval, `generate` writes only current outputs, its own hashes/fixture manifest and
`baselines/jdlens-api.2.1.0-candidate.json`. It never rewrites original release
files, old authority sourceHashes, M0 reports or approval history. A finite
output inventory rejects stale schema files rather than deleting directories.
`releases/2.0.0/artifacts.json` captures the 327 original release artifacts from
the assigned CCR-13 starting commit; lint checks every hash. Current hashes live
in `releases/2.1.0/artifacts.json` and record the new authority/generation source.

All old HTTP operations and health remain exactly 2.0.0, including response
header constants and references. Only JSON API-13 compose uses 2.1.0. Consumers
read the registry's explicit supportedResponseVersions per capability; accepting
arbitrary 2.x is forbidden. The OpenAPI server is an origin; operation paths
already include `/api/v2`.

Same schema `$id` in different bundles requires separate Ajv instances.
Application's two optional custom fields and optional backup collection are the
only changes to old shapes. Original required fields, enums and linked snapshot
types remain. Bundle format version is independent of each entity's version;
2.1 packages may contain original 2.0 entities. The frontend TRD §14 describes
archive version dispatch, file closed sets, hash/checksum verification before
normalization, and transaction recovery.

`scripts/assembly-invariants.mjs` is an executable fixture specification for
identity, mapping and evidence binding. It is not a production natural-language
fact-safety engine. API and domain consumers must implement all approved fact
checks, including organizations, roles, dates, numeric relationships and new
claims; schema/number-token validation alone cannot prove truthfulness.

The controlled approval command is
`pnpm --filter @jdlens/contracts run freeze:baseline --approve --version 2.1.0 --expected-candidate-sha256 <reviewed-64-hex-sha>`.
Only the integration owner runs it after independent review and gates. It rejects
missing approval/version/hash, hash mismatch, unknown or duplicate arguments,
source/artifact/closed-set drift, and any existing formal baseline or approval.
It never approves or rewrites 2.0. The author tests this command only in isolated
temporary copies; the real candidate remains unapproved until root instructs it.

Approval preserves the exact candidate as an archive and creates a distinct
`baselines/jdlens-api.2.1.0.json` plus `releases/2.1.0/approval.json`. The registry
then names the formal baseline and frozen status. The receipt binds the reviewed
candidate SHA, final baseline, artifact manifest, every final artifact, registry,
approval time and fixed source fingerprints. Only publication status/approval
metadata changes; Schema/API semantics remain identical to the candidate.
The candidate baseline embeds `candidateRegistry`, a complete snapshot of the
same generated manifest, so its reviewed SHA binds every version path/collection,
operation request/result/response version whitelist, catalog, identity policy and
object closed set. Approval and lint compare this entire snapshot; frozen checks
allow only the explicitly added publication metadata. A rewritten receipt file
hash cannot approve changed registry semantics. New approval files are opened
exclusively and recorded as owned before writing; partial write failure removes
only this invocation's created files and restores all original existing bytes.

After approval, default generate verifies the formal baseline, approval binding,
all original 327 hashes, every approved file, source fingerprints and closed sets
without rewriting anything. Authority/source changes, missing files or extra
files fail explicitly. The package command manifest and all 16 contract scripts,
including the lifecycle, CLI, generator and validation controls, belong to the fixed source set. Default check
still executes legacy/current lint, validation, finite negatives and the official
2.0 compatibility comparison; frozen verification is not a skipped gate.
This package contains no backend or local persistence business implementation.
