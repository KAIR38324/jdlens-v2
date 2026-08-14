# M0 Backend Contract Delivery

- contractVersion: `2.0.0`
- status: **contract frozen / M0 contract complete**
- business API implementation: **not started**
- frontend reviews incorporated: `M0-Frontend-Contract-Review.md`, `M0-Frontend-Contract-Candidate-Review.md`, `M0-Frontend-Contract-Delta-Review.md`

## Delivered artifacts

- OpenAPI 3.1: `packages/contracts/openapi/jdlens-api.v2.yaml`
- JSON Schema 2020-12: 107 standalone schemas under `packages/contracts/schemas/v2/`
- Error catalog and zh-CN actions: `packages/contracts/errors/`
- Warning catalog and zh-CN actions: `packages/contracts/warnings/`
- Synthetic fixtures and SHA-256 manifest: `packages/contracts/fixtures/v2/`
- Approved baseline and breaking checker: `packages/contracts/baselines/`, `scripts/check-breaking.mjs`
- Decision log: `docs/prd-v2/M0-Contract-Decision-Log.md`

## Coverage

- API-01..API-12: request, result, typed success response, error response, mock success/structure-error/retryable-error.
- API-02/04/06..12: typed SSE progress/partial/completed/failed plus complete, partial-failed and cancellation recordings. Cancellation has no terminal event.
- Special fixtures: API-03 file cases, API-05 SSRF/fetch cases, API-08 E1-E4/fact-change cases, API-12 evidence/information/partial-session cases.
- F01-F14 and NFR-01..NFR-12 remain in scope; M0 only defines their shared data and service boundaries.

## Freeze gate

1. Kimi K3 completed consumer delta review with PASS.
2. The integration owner promoted the reviewed candidate to `2.0.0`.
3. `npm run freeze:baseline -- --approve` captures the approved baseline; `npm run check` must then pass against it without a legacy-baseline skip.
4. M0 B-group and M1 implementation may consume this frozen contract. Later breaking changes require explicit product and integration approval.
