# M0 Backend Contract Revision — CCR-11

- contractVersion: `2.0.0`
- status: **accepted into frozen contract 2.0.0**
- business API implementation: **not started**

## Scope

This contract-only batch accepted CCR-11a through CCR-11h before freeze. It does not change PRD P0 or Chapter 15 boundaries, import V1 code, or start API-01..API-12 business implementation.

## Delivered changes

| CCR | Contract correction |
|---|---|
| 11a | JD/API-06 alignment: education, ExperienceYearsRange, language requirements, and explicit hard/soft skills. |
| 11b | TRD §7.2 AiTaskState lifecycle with request/retry/expiry/sequence state and distinct reviewable/committed states. |
| 11c | Resumable MatchTask, ImportTask, and WizardDraft state including partials, review decisions, input revisions, and expiry. |
| 11d | ExtensionHandoff nonce/origin constraints plus HTTPS, localhost, invalid nonce/origin, expired, and replay fixtures. |
| 11e | ViewConfig column objects, density, board-card fields, calendar range, and bounded shared filters/grouping/sort. |
| 11f | Template supportedPaper, rendererVersion, designRationale, and all six representative scenario fixtures. |
| 11g | API-08 normalization-only positive fixture and an actual-number-change negative control. |
| 11h | Ajv 2020-12 strict validation, standard oneOf discrimination, SSE invariants, and approval-gated baseline tooling. |

## Clarifications

- PartialDate requires month whenever day is present.
- ChangeProposal.targetField uses the RFC 6901 JSON Pointer pattern.
- Resume top-level targetRoles is authoritative; ResumeContent.targetRoles is the synchronized editing/snapshot mirror.
- sourceText EvidenceRef entityId is a request-scoped UUID and does not imply persisted source text.
- All resumable local flows use expiresAt; expiry never auto-commits factual entities.
- The OpenAPI server entry is a fixture mock origin. Production clients apply the declared /api/v2 base path from each operation key.

## Integration pre-delta corrections

- API-08 normalization-only evidence now quotes text that actually occurs in its proposal originalText. Fixture validation rejects a resume EvidenceRef quote that cannot be found in the proposal source text.
- Extension handoff fixtures now carry validationContext (receivingOrigin, presentedNonce, now). Validation checks origin and nonce equality, createdAt < expiresAt, runtime TTL, and one-time consumption separately from Schema format checks.
- The handoff set retains nonce-format and non-origin targetOrigin Schema negatives while adding distinct presented-nonce mismatch, receiving-origin mismatch, runtime-expired, and replay cases.

## Final disposition

Kimi K3's delta review passed all CCR-11 items and both pre-delta corrections. The integration owner promoted the result to the frozen `2.0.0` contract. `npm run check` validates 107 generated schemas and 118 fixture entries; the approved release baseline must pass the breaking check without a legacy-baseline skip.
