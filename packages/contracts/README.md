# JDLens V2.0 Contracts

This package is the frozen machine-readable M0 contract for `2.0.0`. It is
generated from the approved V2.0 PRD and frontend/backend TRDs,
without importing any V1 code, API, prompt, schema, configuration, or error
handling.

## Commands

```bash
npm install
npm run check
```

- `npm run generate` regenerates OpenAPI, JSON Schemas, error catalogs,
  synthetic fixtures, hashes, and the review packet. It never creates or
  refreshes a baseline.
- `npm run lint` enforces the API inventory, security, response headers,
  schema closure, naming, and privacy constraints.
- `npm run validate` validates every schema and fixture with JSON Schema
  2020-12/Ajv.
- `npm run check:breaking -- --base <baseline-file>` compares the current
  contract with an approved v1 baseline. It detects removed paths/operations/
  responses, removed or renamed fields, optional-to-required transitions, type
  narrowing, removed enum values, changed `$ref` targets, and removed or
  changed error/warning codes. A legacy baseline is explicitly reported as
  ineligible for release approval.
- `npm run freeze:baseline -- --approve` writes the complete approved baseline.
  It snapshots OpenAPI, every JSON Schema, error and warning catalogs, and the
  fixture manifest. Re-running it for an existing version is refused.

## OpenAPI server and base path

`servers[0]` is the fixture-driven mock origin (`http://127.0.0.1:4010`).
The `/api/v2` base path is intentionally present in every OpenAPI operation
key, so a production client uses its deployment origin plus the listed path;
it must not infer or append a second base path.

This package contains no API business implementation.
