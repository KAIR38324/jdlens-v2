# JDLens contracts: frozen 2.0 and CCR-13 2.1 candidate

The machine-readable version registry is [manifest.json](manifest.json).
The original M0 `2.0.0` release remains frozen and byte-preserved at its existing
paths. CCR-13's `2.1.0` increment is an approved-scope candidate pending the
integration owner's independent review; its baseline is **not frozen**.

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

`generate` writes only current outputs, its own hashes/fixture manifest and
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

The original `freeze:baseline -- --approve` command refuses to overwrite the
existing official 2.0 baseline. The candidate 2.1 baseline is supplied for review
and must not be presented as an independently approved release. This package
contains no backend business implementation or local persistence implementation.
