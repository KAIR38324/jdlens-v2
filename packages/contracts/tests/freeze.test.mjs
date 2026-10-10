import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const origin = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sha = value => createHash('sha256').update(value).digest('hex');
const json = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/u, ''));
const write = (path, value) => writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
const snapshot = (root, prefix = '') => Object.fromEntries(readdirSync(join(root, prefix), { withFileTypes: true }).flatMap(entry => {
  const path = prefix ? `${prefix}/${entry.name}` : entry.name;
  return entry.isDirectory() ? Object.entries(snapshot(root, path)) : [[path, sha(readFileSync(join(root, path)))]];
}));
function withSandbox(run) {
  const temp = mkdtempSync(join(tmpdir(), 'jdlens-ccr13-freeze-'));
  const repo = join(temp, 'repo'), root = join(repo, 'packages/contracts');
  try {
    cpSync(origin, root, { recursive: true, filter: path => basename(path) !== 'node_modules' });
    const candidate = json(join(root, 'baselines/jdlens-api.2.1.0-candidate.json'));
    for (const path of Object.keys(candidate.openapi.info['x-source-hashes'])) if (!path.startsWith('packages/contracts/')) {
      mkdirSync(dirname(join(repo, path)), { recursive: true });
      cpSync(resolve(origin, '../..', path), join(repo, path));
    }
    // The archived candidate provides a real pre-approval test fixture even after root freezes the release.
    write(join(root, 'openapi/jdlens-api.v2.1.yaml'), candidate.openapi);
    write(join(root, 'fixtures/v2.1/manifest.json'), candidate.fixtureManifest);
    const artifacts = json(join(root, 'releases/2.1.0/artifacts.json'));
    artifacts.status = 'approved-scope-candidate';
    for (const path of Object.keys(artifacts.files)) artifacts.files[path] = sha(readFileSync(join(root, path)));
    write(join(root, 'releases/2.1.0/artifacts.json'), artifacts);
    const registry = json(join(root, 'manifest.json'));
    registry.versions['2.1.0'].status = 'approved-scope-candidate';
    for (const key of ['baseline', 'approval', 'approvedCandidateSha256', 'baselineSha256']) delete registry.versions['2.1.0'][key];
    write(join(root, 'manifest.json'), registry);
    for (const path of ['baselines/jdlens-api.2.1.0.json', 'releases/2.1.0/approval.json']) if (existsSync(join(root, path))) unlinkSync(join(root, path));
    const candidateSha = sha(readFileSync(join(root, 'baselines/jdlens-api.2.1.0-candidate.json')));
    const cli = args => spawnSync(process.execPath, [join(root, 'scripts/freeze-baseline.mjs'), ...args], { cwd: repo, encoding: 'utf8' });
    const approve = () => cli(['--approve', '--version', '2.1.0', '--expected-candidate-sha256', candidateSha]);
    const generate = () => spawnSync(process.execPath, [join(root, 'scripts/generate-contracts.mjs')], { cwd: repo, encoding: 'utf8' });
    run({ root, repo, candidateSha, cli, approve, generate });
  } finally {
    assert.ok(relative(resolve(tmpdir()), resolve(temp)).startsWith('jdlens-ccr13-freeze-'));
    rmSync(temp, { recursive: true, force: true });
  }
}
const success = result => assert.equal(result.status, 0, result.stderr || result.stdout);

test('freeze CLI rejects missing approval, wrong version, wrong hash and unknown arguments without writing', () => withSandbox(({ root, candidateSha, cli }) => {
  for (const args of [
    ['--version', '2.1.0', '--expected-candidate-sha256', candidateSha],
    ['--approve', '--version', '2.0.0', '--expected-candidate-sha256', candidateSha],
    ['--approve', '--version', '2.1.0'],
    ['--approve', '--version', '2.1.0', '--expected-candidate-sha256', '0'.repeat(64)],
    ['--approve', '--version', '2.1.0', '--expected-candidate-sha256', candidateSha, '--unknown'],
  ]) { const before = snapshot(root); assert.notEqual(cli(args).status, 0); assert.deepEqual(snapshot(root), before); }
}));

test('exact isolated approval writes a distinct formal baseline and bound frozen registry, then rejects repetition', () => withSandbox(({ root, candidateSha, approve }) => {
  const legacy = json(join(root, 'releases/2.0.0/artifacts.json'));
  success(approve());
  const registry = json(join(root, 'manifest.json')).versions['2.1.0'];
  assert.equal(registry.status, 'frozen'); assert.equal(registry.baseline, 'baselines/jdlens-api.2.1.0.json');
  assert.equal(registry.approvedCandidateSha256, candidateSha);
  const receipt = json(join(root, registry.approval));
  assert.equal(receipt.approvedCandidateSha256, candidateSha);
  assert.equal(receipt.baselineSha256, sha(readFileSync(join(root, registry.baseline))));
  assert.equal(json(join(root, registry.baseline)).status, 'frozen');
  assert.equal(sha(readFileSync(join(root, 'baselines/jdlens-api.2.1.0-candidate.json'))), candidateSha);
  for (const [path, expected] of Object.entries(legacy.files)) assert.equal(sha(readFileSync(join(root, path))), expected);
  const before = snapshot(root); assert.notEqual(approve().status, 0); assert.deepEqual(snapshot(root), before);
}));

test('default generator verifies a frozen isolated release twice without rewriting it', () => withSandbox(({ root, approve, generate }) => {
  success(approve()); const before = snapshot(root);
  success(generate()); success(generate()); assert.deepEqual(snapshot(root), before);
}));

test('frozen source, artifact, receipt, missing file and extra file drift fail with zero generation writes', () => {
  for (const mutate of [
    ({ root }) => {
      const path = join(root, 'manifest.json'), registry = json(path);
      registry.versions['2.1.0'].status = 'approved-scope-candidate'; write(path, registry);
      unlinkSync(join(root, 'baselines/jdlens-api.2.1.0.json')); unlinkSync(join(root, 'releases/2.1.0/approval.json'));
    },
    ({ root }) => writeFileSync(join(root, 'package.json'), '\n', { flag: 'a' }),
    ({ root }) => writeFileSync(join(root, 'scripts/unapproved.mjs'), '// unapproved source\n'),
    ({ repo }) => writeFileSync(join(repo, 'docs/prd-v2/RESUME-ASSEMBLY-PRD.md'), '\n', { flag: 'a' }),
    ({ root }) => writeFileSync(join(root, 'scripts/freeze-baseline.mjs'), '\n', { flag: 'a' }),
    ({ root }) => writeFileSync(join(root, 'scripts/release-lifecycle.mjs'), '\n', { flag: 'a' }),
    ({ root }) => writeFileSync(join(root, 'schemas/v2.1/CustomResume.schema.json'), '\n', { flag: 'a' }),
    ({ root }) => writeFileSync(join(root, 'fixtures/v2.1/unapproved.json'), '{}\n'),
    ({ root }) => unlinkSync(join(root, 'fixtures/v2.1/custom-facts.json')),
    ({ root }) => unlinkSync(join(root, 'releases/2.1.0/approval.json')),
    ({ root }) => unlinkSync(join(root, 'baselines/jdlens-api.2.1.0.json')),
    ({ root }) => { const path = join(root, 'releases/2.1.0/approval.json'), receipt = json(path); receipt.approvedCandidateSha256 = '0'.repeat(64); write(path, receipt); },
  ]) withSandbox(context => {
    success(context.approve()); mutate(context); const before = snapshot(context.root);
    assert.notEqual(context.generate().status, 0); assert.deepEqual(snapshot(context.root), before);
  });
});

test('candidate drift is refused before approval without creating a formal release', () => withSandbox(({ root, approve }) => {
  writeFileSync(join(root, 'schemas/v2.1/CustomResume.schema.json'), '\n', { flag: 'a' });
  const before = snapshot(root); assert.notEqual(approve().status, 0); assert.deepEqual(snapshot(root), before);
}));
