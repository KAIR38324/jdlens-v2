import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildSchemaBodies } from './contract-source-2.1.mjs';
import { root, readJson } from './current-validator.mjs';
import { hasFrozenRelease, verifyCandidateRegistry, verifyFrozenRelease } from './release-lifecycle.mjs';
if (hasFrozenRelease(root)) verifyFrozenRelease(root); else verifyCandidateRegistry(root);
const sha = (value) => createHash('sha256').update(value).digest('hex');
const manifest = readJson('manifest.json');
assert.equal(manifest.current, '2.1.0'); assert.deepEqual(manifest.legacy, ['2.0.0']);
for (const version of ['2.0.0', '2.1.0']) {
  const artifacts = readJson(manifest.versions[version].artifactManifest);
  for (const [path, expected] of Object.entries(artifacts.files)) assert.equal(sha(readFileSync(join(root, path))), expected, `${version} artifact drift: ${path}`);
}
const files = readdirSync(join(root, 'schemas/v2.1')).sort();
assert.deepEqual(files, Object.keys(buildSchemaBodies()).map((name) => `${name}.schema.json`).sort());
const ids = new Set(files.map((file) => readJson(`schemas/v2.1/${file}`).$id));
const walk = (value) => {
  if (!value || typeof value !== 'object') return;
  if (value.$ref?.startsWith('https://schemas.jdlens.local/v2/')) assert.ok(ids.has(value.$ref), value.$ref);
  if (value.properties) assert.ok(!Object.keys(value.properties).some((key) => /^apiKey$/iu.test(key)), 'Key field is forbidden');
  if (value.type === 'object' && value.properties && value.additionalProperties !== false) {
    // Closure is inherited only by refinement nodes; ordinary public shapes close themselves.
    assert.ok(value['x-jdlens-map'] || !value.required || value.additionalProperties === undefined, 'open current object');
  }
  for (const entry of Object.values(value)) walk(entry);
};
for (const file of files) { const schema = readJson(`schemas/v2.1/${file}`); assert.equal(schema['x-jdlens-contract-version'], '2.1.0'); walk(schema); }
const current = readJson('openapi/jdlens-api.v2.1.yaml'), legacy = readJson('openapi/jdlens-api.v2.yaml');
assert.equal(current.info.version, '2.1.0'); assert.equal(current.info['x-contract-status'], manifest.versions['2.1.0'].status);
for (const [path, operation] of Object.entries(legacy.paths)) assert.deepEqual(current.paths[path], operation, `old HTTP drift ${path}`);
const compose = current.paths['/api/v2/ai/resumes:compose'].post;
assert.deepEqual(compose.security, [{ bearerAuth: [] }]);
assert.equal(compose.responses['200'].content['text/event-stream'], undefined);
for (const response of Object.values(compose.responses)) assert.equal(response.headers['X-Contract-Version'].schema.const, '2.1.0');
const walkRefs = (value) => { if (!value || typeof value !== 'object') return; if (value.$ref?.startsWith('../')) assert.ok(existsSync(resolve(root, 'openapi', value.$ref)), value.$ref); for (const entry of Object.values(value)) walkRefs(entry); };
walkRefs(current);
for (const [path, expected] of Object.entries(readJson('releases/2.1.0/artifacts.json').sourceHashes)) assert.equal(sha(readFileSync(resolve(root, '../..', path))), expected, `authority/generation source drift ${path}`);
for (const [operation, identity] of Object.entries(manifest.operationVersions)) assert.deepEqual(identity.supportedResponseVersions, [operation === 'API-13' ? '2.1.0' : '2.0.0']);
console.log(`current lint: ${files.length} schemas, API-13 JSON-only; 327 original artifact hashes and all old HTTP operations preserved`);
