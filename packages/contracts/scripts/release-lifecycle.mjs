import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const SOURCE_PATHS = [
  'docs/prd-v2/PRD-V2.0-P00.md', 'docs/prd-v2/TRD-Frontend-V2.0.md', 'docs/prd-v2/TRD-Backend-V2.0.md',
  'docs/prd-v2/M0-Contract-Decision-Log.md', 'docs/prd-v2/RESUME-ASSEMBLY-PRD.md', 'docs/prd-v2/RESUME-ASSEMBLY-CCR13.md',
  'packages/contracts/package.json',
  'packages/contracts/scripts/contract-source.mjs', 'packages/contracts/scripts/contract-source-2.1.mjs',
  'packages/contracts/scripts/assembly-fixtures.mjs', 'packages/contracts/scripts/assembly-invariants.mjs',
  'packages/contracts/scripts/generate-contracts.mjs', 'packages/contracts/scripts/generate-current.mjs',
  'packages/contracts/scripts/release-lifecycle.mjs', 'packages/contracts/scripts/freeze-baseline.mjs',
  'packages/contracts/scripts/lint-current.mjs', 'packages/contracts/scripts/lint-contracts.mjs',
  'packages/contracts/scripts/current-validator.mjs', 'packages/contracts/scripts/validate-current.mjs',
  'packages/contracts/scripts/validate-contracts.mjs', 'packages/contracts/scripts/compare-compatibility.mjs',
  'packages/contracts/scripts/check-current-compatibility.mjs', 'packages/contracts/scripts/check-breaking.mjs',
];
const VERSION = '2.1.0';
const CANDIDATE = 'baselines/jdlens-api.2.1.0-candidate.json';
const FORMAL = 'baselines/jdlens-api.2.1.0.json';
const APPROVAL = 'releases/2.1.0/approval.json';
const ARTIFACTS = 'releases/2.1.0/artifacts.json';
const OPENAPI = 'openapi/jdlens-api.v2.1.yaml';
const FIXTURES = 'fixtures/v2.1/manifest.json';
const sha = value => createHash('sha256').update(value).digest('hex');
const bytes = value => `${JSON.stringify(value, null, 2)}\n`;
const read = (root, path) => JSON.parse(readFileSync(join(root, path), 'utf8').replace(/^\uFEFF/u, ''));
const sorted = value => [...value].sort();
const publishOpenapi = candidate => {
  const result = structuredClone(candidate);
  result.info['x-contract-status'] = 'frozen';
  result.info.description = result.info.description.replace('CCR-13 candidate.', 'CCR-13 frozen release.');
  return result;
};
const publishFixtures = candidate => ({ ...structuredClone(candidate), status: 'frozen' });
const expectedRegistry = (root, candidate, frozen) => {
  assert.ok(candidate.candidateRegistry && typeof candidate.candidateRegistry === 'object', 'Exact reviewed candidate registry is required');
  const registry = structuredClone(candidate.candidateRegistry);
  if (frozen) Object.assign(registry.versions[VERSION], {
    status: 'frozen', baseline: FORMAL, approval: APPROVAL,
    approvedCandidateSha256: sha(readFileSync(join(root, CANDIDATE))),
    baselineSha256: sha(readFileSync(join(root, FORMAL))),
  });
  return registry;
};
export const verifyCandidateRegistry = root => assert.deepEqual(read(root, 'manifest.json'), expectedRegistry(root, read(root, CANDIDATE), false), 'Registry differs from the exact reviewed candidate');
export const hasFrozenRelease = root => existsSync(join(root, FORMAL)) || existsSync(join(root, APPROVAL))
  || read(root, 'manifest.json').versions[VERSION].status === 'frozen'
  || (existsSync(join(root, ARTIFACTS)) && read(root, ARTIFACTS).status === 'frozen')
  || (existsSync(join(root, OPENAPI)) && read(root, OPENAPI).info['x-contract-status'] === 'frozen')
  || (existsSync(join(root, FIXTURES)) && read(root, FIXTURES).status === 'frozen');

// Verify exact bytes and closed sets before any approval write or frozen generation.
function verifyArtifacts(root, frozen) {
  const candidate = read(root, CANDIDATE), artifacts = read(root, ARTIFACTS);
  assert.equal(candidate.format, 'jdlens-contract-baseline/v1');
  assert.equal(candidate.contractVersion, VERSION); assert.equal(candidate.status, 'candidate-not-frozen');
  assert.equal(candidate.comparisonBase, 'baselines/jdlens-api.2.0.0.json');
  const sourceHashes = candidate.openapi.info['x-source-hashes'];
  assert.deepEqual(sorted(Object.keys(sourceHashes)), sorted(SOURCE_PATHS), 'fixed source fingerprint set drift');
  assert.deepEqual(sorted(readdirSync(join(root, 'scripts'))), sorted(SOURCE_PATHS.filter(path => path.startsWith('packages/contracts/scripts/')).map(path => path.split('/').at(-1))), 'source file closed set drift');
  assert.deepEqual(artifacts.sourceHashes, sourceHashes);
  for (const [path, expected] of Object.entries(sourceHashes)) assert.equal(sha(readFileSync(resolve(root, '../..', path))), expected, `source drift: ${path}`);
  const schemaFiles = sorted(Object.keys(candidate.schemas));
  assert.ok(schemaFiles.every(file => /^[A-Za-z0-9]+\.schema\.json$/u.test(file)));
  const fixtureFiles = sorted(candidate.fixtureManifest.fixtures.map(entry => entry.file));
  assert.ok(fixtureFiles.every(file => /^[A-Za-z0-9.-]+\.json$/u.test(file)));
  assert.equal(new Set(fixtureFiles).size, fixtureFiles.length);
  const expectedFiles = sorted([OPENAPI, FIXTURES, ...schemaFiles.map(file => `schemas/v2.1/${file}`), ...fixtureFiles.map(file => `fixtures/v2.1/${file}`)]);
  assert.equal(artifacts.contractVersion, VERSION);
  assert.equal(artifacts.status, frozen ? 'frozen' : 'approved-scope-candidate');
  assert.deepEqual(sorted(Object.keys(artifacts.files)), expectedFiles, 'artifact file set drift');
  for (const [path, expected] of Object.entries(artifacts.files)) assert.equal(sha(readFileSync(join(root, path))), expected, `artifact drift: ${path}`);
  for (const [directory, expected] of [
    ['schemas/v2.1', schemaFiles], ['fixtures/v2.1', sorted([...fixtureFiles, 'manifest.json'])],
    ['releases/2.1.0', sorted(['artifacts.json', ...(frozen ? ['approval.json'] : [])])],
  ]) assert.deepEqual(sorted(readdirSync(join(root, directory))), expected, `closed directory drift: ${directory}`);
  assert.deepEqual(sorted(readdirSync(join(root, 'baselines')).filter(file => file.includes('2.1.0'))), sorted(['jdlens-api.2.1.0-candidate.json', ...(frozen ? ['jdlens-api.2.1.0.json'] : [])]), 'baseline closed set drift');
  assert.deepEqual(readdirSync(join(root, 'openapi')).filter(file => file.includes('v2.1')), ['jdlens-api.v2.1.yaml'], 'OpenAPI closed set drift');
  for (const file of schemaFiles) assert.deepEqual(read(root, `schemas/v2.1/${file}`), candidate.schemas[file], `approved schema drift: ${file}`);
  assert.deepEqual(read(root, OPENAPI), frozen ? publishOpenapi(candidate.openapi) : candidate.openapi);
  assert.deepEqual(read(root, FIXTURES), frozen ? publishFixtures(candidate.fixtureManifest) : candidate.fixtureManifest);
  const legacy = read(root, 'releases/2.0.0/artifacts.json');
  assert.equal(Object.keys(legacy.files).length, 327);
  for (const [path, expected] of Object.entries(legacy.files)) assert.equal(sha(readFileSync(join(root, path))), expected, `original 2.0 drift: ${path}`);
  const registry = read(root, 'manifest.json');
  assert.deepEqual(registry, expectedRegistry(root, candidate, frozen), 'Registry differs beyond allowed publication metadata from the exact reviewed candidate');
  return { candidate, artifacts, registry, expectedFiles, sourceHashes };
}

export function verifyFrozenRelease(root) {
  const { candidate, artifacts, registry, expectedFiles, sourceHashes } = verifyArtifacts(root, true);
  const approval = read(root, APPROVAL), version = registry.versions[VERSION];
  assert.deepEqual(sorted(Object.keys(approval)), sorted(['format', 'contractVersion', 'status', 'approvalAuthority', 'approvedAt', 'approvedCandidateSha256', 'baselineSha256', 'artifactManifestSha256', 'sourceHashes', 'approvedFiles']));
  assert.equal(approval.format, 'jdlens-contract-approval/v1'); assert.equal(approval.contractVersion, VERSION);
  assert.equal(approval.status, 'frozen'); assert.equal(approval.approvalAuthority, 'integration-owner-explicit-cli');
  assert.ok(Number.isFinite(Date.parse(approval.approvedAt)));
  assert.equal(approval.approvedCandidateSha256, sha(readFileSync(join(root, CANDIDATE))));
  assert.equal(version.candidateBaseline, CANDIDATE); assert.equal(version.baseline, FORMAL); assert.equal(version.approval, APPROVAL);
  assert.equal(version.approvedCandidateSha256, approval.approvedCandidateSha256);
  assert.equal(approval.baselineSha256, sha(readFileSync(join(root, FORMAL)))); assert.equal(version.baselineSha256, approval.baselineSha256);
  assert.equal(approval.artifactManifestSha256, sha(readFileSync(join(root, ARTIFACTS))));
  assert.deepEqual(approval.sourceHashes, sourceHashes); assert.deepEqual(artifacts.sourceHashes, sourceHashes);
  const formal = { ...structuredClone(candidate), status: 'frozen', approval: { approvedCandidateSha256: approval.approvedCandidateSha256, approvedAt: approval.approvedAt }, openapi: publishOpenapi(candidate.openapi), fixtureManifest: publishFixtures(candidate.fixtureManifest) };
  assert.deepEqual(read(root, FORMAL), formal, 'formal baseline differs beyond approved publication metadata');
  assert.deepEqual(sorted(Object.keys(approval.approvedFiles)), sorted([...expectedFiles, CANDIDATE, FORMAL, ARTIFACTS, 'manifest.json']));
  for (const [path, expected] of Object.entries(approval.approvedFiles)) assert.equal(sha(readFileSync(join(root, path))), expected, `frozen approved file drift: ${path}`);
  return approval;
}

export function parseApprovalArgs(args) {
  const options = {};
  if (args[0] === '--') args = args.slice(1);
  for (let index = 0; index < args.length; index++) {
    const flag = args[index];
    assert.ok(['--approve', '--version', '--expected-candidate-sha256'].includes(flag), `Unknown approval argument: ${flag}`);
    assert.ok(!Object.hasOwn(options, flag), `Duplicate approval argument: ${flag}`);
    options[flag] = flag === '--approve' ? true : args[++index];
  }
  assert.equal(options['--approve'], true, 'Refusing approval without --approve and integration owner authorization');
  assert.equal(options['--version'], VERSION, 'Approval must explicitly name --version 2.1.0; original 2.0 is immutable');
  assert.match(options['--expected-candidate-sha256'] ?? '', /^[a-f0-9]{64}$/u, 'Explicit expected candidate SHA-256 required');
  return options;
}

export function approveCurrentRelease(root, args) {
  const options = parseApprovalArgs(args);
  assert.ok(!hasFrozenRelease(root), 'Refusing to overwrite an existing formal baseline or approval');
  const expectedSha = options['--expected-candidate-sha256'];
  assert.equal(sha(readFileSync(join(root, CANDIDATE))), expectedSha, 'Expected candidate SHA-256 mismatch');
  const { candidate, artifacts, registry, expectedFiles, sourceHashes } = verifyArtifacts(root, false);
  const approvedAt = new Date().toISOString();
  const plans = new Map([[OPENAPI, bytes(publishOpenapi(candidate.openapi))], [FIXTURES, bytes(publishFixtures(candidate.fixtureManifest))]]);
  const formal = { ...structuredClone(candidate), status: 'frozen', approval: { approvedCandidateSha256: expectedSha, approvedAt }, openapi: publishOpenapi(candidate.openapi), fixtureManifest: publishFixtures(candidate.fixtureManifest) };
  plans.set(FORMAL, bytes(formal));
  const baselineSha256 = sha(plans.get(FORMAL));
  Object.assign(registry.versions[VERSION], { status: 'frozen', baseline: FORMAL, approval: APPROVAL, approvedCandidateSha256: expectedSha, baselineSha256 });
  plans.set('manifest.json', bytes(registry));
  artifacts.status = 'frozen';
  for (const path of expectedFiles) artifacts.files[path] = sha(plans.get(path) ?? readFileSync(join(root, path)));
  plans.set(ARTIFACTS, bytes(artifacts));
  const approval = { format: 'jdlens-contract-approval/v1', contractVersion: VERSION, status: 'frozen', approvalAuthority: 'integration-owner-explicit-cli', approvedAt, approvedCandidateSha256: expectedSha, baselineSha256, artifactManifestSha256: sha(plans.get(ARTIFACTS)), sourceHashes, approvedFiles: Object.fromEntries(sorted([...expectedFiles, CANDIDATE, FORMAL, ARTIFACTS, 'manifest.json']).map(path => [path, sha(plans.get(path) ?? readFileSync(join(root, path)))])) };
  plans.set(APPROVAL, bytes(approval));
  // Validate everything before writes. Exclusive new files prevent overwriting an approval.
  const originals = new Map([...plans.keys()].map(path => [path, existsSync(join(root, path)) ? readFileSync(join(root, path)) : null]));
  const written = [];
  try {
    for (const path of [FORMAL, APPROVAL, ...[...plans.keys()].filter(path => path !== FORMAL && path !== APPROVAL)]) {
      if (path === FORMAL || path === APPROVAL) {
        const descriptor = openSync(join(root, path), 'wx');
        written.push({ path, ownedNew: true });
        try { writeFileSync(descriptor, plans.get(path)); } finally { closeSync(descriptor); }
      } else {
        written.push({ path, ownedNew: false });
        writeFileSync(join(root, path), plans.get(path));
      }
    }
    verifyFrozenRelease(root);
  } catch (error) {
    for (const { path, ownedNew } of written.reverse()) if (!ownedNew) writeFileSync(join(root, path), originals.get(path)); else if (existsSync(join(root, path))) unlinkSync(join(root, path));
    throw error;
  }
  return approval;
}
