import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { API_DEFINITIONS } from './contract-source.mjs';
import { API13, CONTRACT_VERSION, buildSchemaBodies, makeSchemaDocument } from './contract-source-2.1.mjs';
import { buildAssemblyFixtures } from './assembly-fixtures.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(root, '../..');
const sha = (value) => createHash('sha256').update(value).digest('hex');
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8').replace(/^\uFEFF/u, ''));
const write = (path, value) => { const absolute = join(root, path); mkdirSync(dirname(absolute), { recursive: true }); writeFileSync(absolute, json(value), 'utf8'); };
const sourcePaths = [
  'docs/prd-v2/PRD-V2.0-P00.md', 'docs/prd-v2/TRD-Frontend-V2.0.md', 'docs/prd-v2/TRD-Backend-V2.0.md',
  'docs/prd-v2/M0-Contract-Decision-Log.md', 'docs/prd-v2/RESUME-ASSEMBLY-PRD.md', 'docs/prd-v2/RESUME-ASSEMBLY-CCR13.md',
  'packages/contracts/scripts/contract-source.mjs', 'packages/contracts/scripts/contract-source-2.1.mjs',
  'packages/contracts/scripts/assembly-fixtures.mjs', 'packages/contracts/scripts/generate-current.mjs',
];
const sourceHashes = Object.fromEntries(sourcePaths.map((path) => [path, sha(readFileSync(join(repo, path)))]));
const schemas = buildSchemaBodies();
const expected = new Set(Object.keys(schemas).map((name) => `${name}.schema.json`));
try { for (const file of readdirSync(join(root, 'schemas/v2.1'))) if (!expected.has(file)) throw new Error(`Unexpected current schema file: ${file}`); } catch (error) { if (error.code !== 'ENOENT') throw error; }
for (const [name, body] of Object.entries(schemas)) write(`schemas/v2.1/${name}.schema.json`, makeSchemaDocument(name, body, sourceHashes));
const legacyResume = read('fixtures/v2/common/zh-tech-resume.json');
const legacyApplication = {
  meta: { ...legacyResume.meta, id: '13000000-0000-4000-8000-000000000020' }, company: '合成招聘公司', position: '软件工程师',
  location: null, salary: null, source: null, url: null, jdId: null, resumeVariantId: null,
  status: 'saved', appliedAt: null, nextStepAt: null, nextStepType: null, priority: 'medium',
  contactName: null, contactRole: null, contactInfo: null, notes: '', tags: [], customFields: {}, events: [], linkedAssetSnapshots: [],
};
const fixtures = buildAssemblyFixtures(legacyResume, legacyApplication);
for (const [name, [, value]] of Object.entries(fixtures)) write(`fixtures/v2.1/${name}.json`, value);
const entries = Object.entries(fixtures).map(([id, [schemaId]]) => ({ id, file: `${id}.json`, schemaId, source: 'synthetic', sha256: sha(readFileSync(join(root, `fixtures/v2.1/${id}.json`))) }));
write('fixtures/v2.1/manifest.json', { contractVersion: CONTRACT_VERSION, status: 'approved-scope-candidate', generatedAt: '2026-10-10T00:00:00Z', sourceHashes, fixtures: entries, legacyFixtureManifest: '../v2/manifest.json' });
const oas = structuredClone(read('openapi/jdlens-api.v2.yaml'));
oas.info = { title: 'JDLens V2.1 compatible API bundle', version: CONTRACT_VERSION, description: 'CCR-13 candidate. Original API-01..12 and health remain 2.0.0; only API-13 is 2.1.0. No server business persistence.', 'x-contract-status': 'approved-scope-candidate', 'x-source-hashes': sourceHashes };
const oasRef = (name) => `../schemas/v2.1/${name}.schema.json`;
const headers = { 'X-Contract-Version': { required: true, schema: { type: 'string', const: CONTRACT_VERSION } }, 'X-Request-Id': { required: true, schema: { type: 'string', format: 'uuid' } } };
const error = { description: 'Existing shared ErrorEnvelope and error catalog semantics', headers, content: { 'application/json': { schema: { $ref: oasRef('ErrorEnvelope') } } } };
oas.paths['/api/v2' + API13.path] = { post: {
  operationId: 'api13', summary: 'API-13 optional direction suggestions or selected-facts rewrite', tags: ['API-13'],
  'x-contract-version': CONTRACT_VERSION, security: [{ bearerAuth: [] }],
  parameters: [{ name: 'X-Request-Id', in: 'header', required: false, schema: { type: 'string', format: 'uuid' } }, { name: 'Accept', in: 'header', required: false, schema: { const: 'application/json' } }],
  requestBody: { required: true, content: { 'application/json': { schema: { $ref: oasRef(API13.request) }, examples: { rewrite: { value: fixtures['rewrite.request'][1] }, suggestions: { value: fixtures['suggestions.request'][1] } } } } },
  responses: { '200': { description: 'Complete schema and fact-validated result only', headers, content: { 'application/json': { schema: { $ref: oasRef('API13SuccessResponse') }, examples: { rewrite: { value: fixtures['rewrite.response'][1] }, suggestions: { value: fixtures['suggestions.response'][1] } } } } }, ...Object.fromEntries(['400', '401', '402', '403', '413', '422', '429', '500', '502', '503', '504'].map((code) => [code, error])) },
} };
oas.components.schemas ??= {};
for (const name of Object.keys(schemas)) if (!(name in oas.components.schemas)) oas.components.schemas[name] = { $ref: oasRef(name) };
write('openapi/jdlens-api.v2.1.yaml', oas);
const legacyCollections = ['resumes', 'resumeVariants', 'jds', 'applications', 'applicationEvents', 'questions', 'selfIntroDrafts', 'mockInterviewSessions', 'activities', 'viewConfigs'];
const manifest = {
  format: 'jdlens-contract-versions/v1', current: CONTRACT_VERSION, legacy: ['2.0.0'],
  versions: {
    '2.0.0': { status: 'frozen', schemaDirectory: 'schemas/v2', openapi: 'openapi/jdlens-api.v2.yaml', fixtureManifest: 'fixtures/v2/manifest.json', artifactManifest: 'releases/2.0.0/artifacts.json', baseline: 'baselines/jdlens-api.2.0.0.json', collectionKeys: legacyCollections },
    '2.1.0': { status: 'approved-scope-candidate', schemaDirectory: 'schemas/v2.1', openapi: 'openapi/jdlens-api.v2.1.yaml', fixtureManifest: 'fixtures/v2.1/manifest.json', artifactManifest: 'releases/2.1.0/artifacts.json', candidateBaseline: 'baselines/jdlens-api.2.1.0-candidate.json', source: 'scripts/contract-source-2.1.mjs', collectionKeys: [...legacyCollections, 'customResumes'] },
  },
  operationVersions: Object.fromEntries([...API_DEFINITIONS.map((api) => [api.id, { responseVersion: '2.0.0', supportedResponseVersions: ['2.0.0'], request: api.request, result: api.result }]), ['API-13', { responseVersion: CONTRACT_VERSION, supportedResponseVersions: [CONTRACT_VERSION], request: API13.request, result: API13.result }], ['healthLive', { responseVersion: '2.0.0', supportedResponseVersions: ['2.0.0'] }], ['healthReady', { responseVersion: '2.0.0', supportedResponseVersions: ['2.0.0'] }]]),
  catalogs: { errors: 'errors/error-codes.v2.json', warnings: 'warnings/warning-codes.v2.json' },
  schemaIdentityPolicy: 'Same $id across versions uses separate Ajv instances. Entity meta.schemaVersion and archive package schemaVersion are independent. Explicit supported version dispatch; never any 2.x.',
};
write('manifest.json', manifest);
const files = ['openapi/jdlens-api.v2.1.yaml', 'fixtures/v2.1/manifest.json', ...Object.keys(schemas).map((name) => `schemas/v2.1/${name}.schema.json`), ...entries.map((entry) => `fixtures/v2.1/${entry.file}`)];
write('releases/2.1.0/artifacts.json', { contractVersion: CONTRACT_VERSION, status: 'approved-scope-candidate', sourceHashes, files: Object.fromEntries(files.sort().map((path) => [path, sha(readFileSync(join(root, path)))])) });
write('baselines/jdlens-api.2.1.0-candidate.json', { format: 'jdlens-contract-baseline/v1', contractVersion: CONTRACT_VERSION, status: 'candidate-not-frozen', comparisonBase: 'baselines/jdlens-api.2.0.0.json', openapi: oas, schemas: Object.fromEntries(Object.keys(schemas).sort().map((name) => [`${name}.schema.json`, read(`schemas/v2.1/${name}.schema.json`)])), errors: read('errors/error-codes.v2.json'), warnings: read('warnings/warning-codes.v2.json'), fixtureManifest: read('fixtures/v2.1/manifest.json') });
console.log(`generated CCR-13 candidate: ${Object.keys(schemas).length} current schemas, ${entries.length} new fixtures; original 2.0 artifacts untouched`);
