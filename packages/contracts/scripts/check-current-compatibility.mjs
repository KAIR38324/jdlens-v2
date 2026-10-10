import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { root, readJson } from './current-validator.mjs';
import { structuralDiff, isApprovedIncrement } from './compare-compatibility.mjs';
const baselinePath = 'baselines/jdlens-api.2.0.0.json';
assert.ok(existsSync(join(root, baselinePath)), 'Official 2.0 baseline is mandatory; missing never skips');
const base = readJson(baselinePath), current = readJson('openapi/jdlens-api.v2.1.yaml');
assert.equal(base.format, 'jdlens-contract-baseline/v1'); assert.equal(base.contractVersion, '2.0.0');
const changes = [];
for (const [file, original] of Object.entries(base.schemas)) {
  const next = readJson(`schemas/v2.1/${file}`);
  for (const diff of structuralDiff(original, next)) { assert.ok(isApprovedIncrement(file, diff), `Unapproved structural change ${file}${diff.path}`); changes.push({ schema: file, path: diff.path }); }
}
assert.equal(changes.length, 4, 'exact approved optional fields/constraint only');
for (const [path, operation] of Object.entries(base.openapi.paths)) assert.deepEqual(current.paths[path], operation, `Original HTTP schema/header changed ${path}`);
assert.deepEqual(Object.keys(current.paths).filter((path) => !(path in base.openapi.paths)), ['/api/v2/ai/resumes:compose']);
assert.deepEqual(readJson('errors/error-codes.v2.json'), base.errors);
assert.deepEqual(readJson('warnings/warning-codes.v2.json'), base.warnings);
assert.deepEqual(readJson('fixtures/v2/manifest.json'), base.fixtureManifest);
const added = readdirSync(join(root, 'schemas/v2.1')).filter((file) => !(file in base.schemas));
assert.equal(added.length, 20);
console.log(`current compatibility compared official ${baselinePath}: ${Object.keys(base.schemas).length} original schemas; ${changes.length} CCR-13 changes; ${added.length} added definitions; required removal/addition, enum addition/removal, const and old header differences all 0`);
for (const change of changes) console.log(`approved increment ${change.schema}${change.path}`);
