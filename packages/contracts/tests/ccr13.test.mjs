import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const json = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
const copy = (value) => structuredClone(value);
let ajv, invariant;
const setup = async () => {
  assert.ok(existsSync(join(root, 'schemas/v2.1/ResumeComposeRequest.schema.json')), 'CCR-13 current request schema must exist');
  if (ajv) return;
  const { default: Ajv } = await import('ajv/dist/2020.js');
  const { default: formats } = await import('ajv-formats');
  ajv = new Ajv({ strict: true, allErrors: true });
  formats(ajv);
  for (const keyword of ['x-jdlens-contract-version', 'x-jdlens-source-hashes', 'x-jdlens-map']) ajv.addKeyword({ keyword, valid: true });
  for (const file of readdirSync(join(root, 'schemas/v2.1'))) ajv.addSchema(json(`schemas/v2.1/${file}`));
  invariant = await import('../scripts/assembly-invariants.mjs');
};
const valid = (name, value) => ajv.getSchema(`https://schemas.jdlens.local/v2/${name}.schema.json`)(value);
const fixture = (name) => json(`fixtures/v2.1/${name}.json`);

test('current bundle exists independently of original 2.0', async () => {
  await setup();
  assert.equal(json('schemas/v2/ResumeVariant.schema.json')['x-jdlens-contract-version'], '2.0.0');
  assert.equal(json('schemas/v2.1/CustomResume.schema.json')['x-jdlens-contract-version'], '2.1.0');
});

test('both compose modes and truthful creation modes validate', async () => {
  await setup();
  for (const name of ['suggestions.request', 'rewrite.request']) assert.equal(valid('ResumeComposeRequest', fixture(name)), true, name);
  for (const name of ['suggestions.response', 'rewrite.response']) assert.equal(valid('API13SuccessResponse', fixture(name)), true, name);
  for (const name of ['custom-facts', 'custom-direction-ai']) assert.equal(valid('CustomResume', fixture(name)), true, name);
  const facts = fixture('custom-facts'); facts.creationMeta.providerId = 'fake';
  assert.equal(valid('CustomResume', facts), false);
});

test('unknown modes, extra fields, malformed target paths and cross-mode input fail', async () => {
  await setup();
  for (const mutate of [
    (r) => { r.mode = 'unknown'; },
    (r) => { r.input.jd = {}; },
    (r) => { r.input.allowedTargets[0].mapping.targetFieldPath = '/work/0/title'; },
    (r) => { r.input.allowedTargets[0].mapping.targetFieldPath = '/work/0/bullets/0/extra'; },
    (r) => { r.mode = 'selection-suggestions'; },
    (r) => { r.input.allowedTargets[0].mapping.locator.sectionId = r.input.snapshotId; },
  ]) { const r = fixture('rewrite.request'); mutate(r); assert.equal(valid('ResumeComposeRequest', r), false); }
  const result = fixture('rewrite.response'); result.data.proposals[0].jdRequirement = 'fake';
  assert.equal(valid('API13SuccessResponse', result), false);
  result.data.proposals[0].evidenceLevel = 'E4'; delete result.data.proposals[0].jdRequirement;
  assert.equal(valid('API13SuccessResponse', result), false);
});

test('mother work/3 binds to immutable selected work/0 without index guessing', async () => {
  await setup();
  const request = fixture('rewrite.request'), response = fixture('rewrite.response');
  assert.equal(request.input.allowedTargets[0].mapping.sourceFieldPath, '/work/3/bullets/0');
  assert.equal(request.input.allowedTargets[0].mapping.snapshotFieldPath, '/work/0/bullets/0');
  assert.deepEqual(invariant.validateComposeExchange(request, response.data), []);
  for (const mutate of [
    (r) => { r.proposals[0].targetId = r.snapshotId; },
    (r) => { r.proposals[0].mapping.snapshotFieldPath = '/work/3/bullets/0'; },
    (r) => { r.proposals[0].originalText += ' invented'; },
    (r) => { r.proposals[0].evidenceRefs[0].fieldPath = '/work/3/bullets/0'; },
    (r) => { r.proposals[0].evidenceRefs[0].itemId = r.snapshotId; },
    (r) => { r.proposals[0].suggestedText = '将批处理耗时从 30 分钟降至 2 分钟。'; },
    (r) => { r.inputRevision += 1; },
  ]) { const r = copy(response.data); mutate(r); assert.notEqual(invariant.validateComposeExchange(request, r).length, 0); }
});

test('ambiguous scoped selections and unselected targets fail without global mother IDs rule', async () => {
  await setup();
  const request = fixture('rewrite.request');
  const ambiguous = copy(request); ambiguous.input.selection.items.push(copy(ambiguous.input.selection.items[0]));
  assert.notEqual(invariant.validateComposeInput(ambiguous).length, 0);
  const unselected = copy(request); unselected.input.selection.items = [];
  assert.notEqual(invariant.validateComposeInput(unselected).length, 0);
  const mismatch = copy(request); mismatch.input.allowedTargets[0].mapping.locator.itemId = mismatch.input.snapshotId;
  assert.notEqual(invariant.validateComposeInput(mismatch).length, 0);
});

test('different valid targets cannot reuse a proposalId', async () => {
  await setup();
  const request = fixture('rewrite.request'), result = fixture('rewrite.response').data;
  request.input.snapshot.work[0].bullets.push(request.input.snapshot.work[0].bullets[0]);
  const target = copy(request.input.allowedTargets[0]);
  target.targetId = '13000000-0000-4000-8000-000000000090';
  for (const path of ['sourceFieldPath', 'snapshotFieldPath', 'targetFieldPath']) target.mapping[path] = target.mapping[path].replace(/\/0$/u, '/1');
  request.input.allowedTargets.push(target);
  const second = copy(result.proposals[0]);
  second.targetId = target.targetId; second.mapping = copy(target.mapping);
  second.evidenceRefs[0].fieldPath = target.mapping.snapshotFieldPath;
  second.proposalId = '13000000-0000-4000-8000-000000000091';
  result.proposals.push(second);
  assert.equal(valid('ResumeComposeRequest', request), true);
  assert.equal(valid('ResumeComposeResult', result), true);
  assert.deepEqual(invariant.validateComposeExchange(request, result), []);
  second.proposalId = result.proposals[0].proposalId;
  assert.ok(invariant.validateComposeExchange(request, result).includes('duplicate proposalId'));
});

test('task stages require identities and completed commit, never accept unknown states', async () => {
  await setup();
  const task = fixture('assembly-task'); assert.equal(valid('ResumeAssemblyTask', task), true);
  for (const stage of ['draft', 'generating', 'validating', 'saving', 'completed', 'failed', 'cancelled']) assert.equal(valid('ResumeAssemblyTask', fixture(`task-${stage}`)), true, stage);
  const complete = fixture('task-completed'); delete complete.commit;
  assert.equal(valid('ResumeAssemblyTask', complete), false);
  task.stage = 'reviewable'; assert.equal(valid('ResumeAssemblyTask', task), false);
});

test('Application custom reference is exclusive while original null variant stays valid', async () => {
  await setup();
  const app = fixture('application-custom'); assert.equal(valid('Application', app), true);
  app.resumeVariantId = app.customResumeId; assert.equal(valid('Application', app), false);
  const legacy = fixture('application-custom'); delete legacy.customResumeId; delete legacy.customResumeSnapshot;
  assert.equal(valid('Application', legacy), true);
});

test('2.1 backup accepts original 2.0 entities and excludes tasks and unknown collections', async () => {
  await setup();
  const backup = fixture('backup-mixed'); assert.equal(valid('BackupPackage', backup), true);
  assert.equal(backup.schemaVersion, '2.1.0'); assert.equal(backup.entities.resumes[0].meta.schemaVersion, '2.0.0');
  delete backup.entities.customResumes; assert.equal(valid('BackupPackage', backup), true);
  backup.entities.taskStates = []; assert.equal(valid('BackupPackage', backup), false);
});

test('old APIs and health preserve exact operations and const identity', () => {
  assert.ok(existsSync(join(root, 'openapi/jdlens-api.v2.1.yaml')), 'CCR-13 OpenAPI must exist');
  const old = json('openapi/jdlens-api.v2.yaml'), current = json('openapi/jdlens-api.v2.1.yaml');
  for (const [path, operation] of Object.entries(old.paths)) assert.deepEqual(current.paths[path], operation, path);
  const api13 = current.paths['/api/v2/ai/resumes:compose'].post;
  assert.equal(api13.responses['200'].headers['X-Contract-Version'].schema.const, '2.1.0');
  assert.equal(api13.responses['200'].content['text/event-stream'], undefined);
});

test('compatibility diff catches required removal, enum addition and const/header drift', async () => {
  const { structuralDiff, isApprovedIncrement } = await import('../scripts/compare-compatibility.mjs');
  for (const [before, after] of [
    [{ required: ['a', 'b'] }, { required: ['a'] }],
    [{ enum: ['E1', 'E2'] }, { enum: ['E1', 'E2', 'E4'] }],
    [{ const: '2.0.0' }, { const: '2.1.0' }],
    [{ headers: { version: { const: '2.0.0' } } }, { headers: { version: { const: '2.1.0' } } }],
  ]) {
    const diffs = structuralDiff(before, after); assert.notEqual(diffs.length, 0);
    assert.ok(diffs.every((diff) => !isApprovedIncrement('Application.schema.json', diff)));
  }
});

test('custom assets reject empty selection', async () => {
  await setup();
  const asset = fixture('custom-facts'); asset.selection.items = [];
  assert.equal(valid('CustomResume', asset), false);
});

test('tasks reject stale embedded request identity', async () => {
  await setup();
  const task = fixture('task-generating'); task.request.requestSnapshot.input.resultId = task.taskId;
  assert.notEqual(invariant.validateAssemblyTask(task).length, 0);
});

test('draft persists an incomplete form before choosing mother or name', async () => {
  await setup();
  const complete = fixture('assembly-task');
  const draft = Object.fromEntries(['taskId', 'resultId', 'stage', 'inputRevision', 'snapshotId', 'updatedAt', 'expiresAt'].map((key) => [key, complete[key]]));
  draft.name = ''; draft.selection = { includeSummary: false, items: [] };
  assert.equal(valid('ResumeAssemblyTask', draft), true);
  draft.stage = 'generating'; assert.equal(valid('ResumeAssemblyTask', draft), false);
});

const canonical = (value) => value === null || typeof value !== 'object' ? JSON.stringify(value) : Array.isArray(value) ? `[${value.map(canonical).join(',')}]` : `{${Object.keys(value).filter((key) => value[key] !== undefined).sort().map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
const digest = (value) => createHash('sha256').update(canonical(value)).digest('hex');
test('backup checksum covers original canonical package before collection normalization', () => {
  const { checksum, ...original } = fixture('backup-mixed');
  assert.equal(checksum, digest(original));
});
test('backup declares canonical file hashes for every actual collection', () => {
  const backup = fixture('backup-mixed');
  for (const [collection, entities] of Object.entries(backup.entities)) assert.equal(backup.counts[`fileSha256.${collection}`], digest(entities));
});
test('creation snapshot hash uses canonical original facts', () => {
  const asset = fixture('custom-facts');
  assert.equal(asset.creationMeta.snapshotHash, digest(asset.sourceContentSnapshot));
});
test('new synthetic legacy backup validates in both bundles without adding collections first', async () => {
  await setup();
  assert.ok(existsSync(join(root, 'fixtures/v2.1/backup-original-2.0.json')), 'synthetic original-shape backup must be supplied');
  const { createVersionValidator } = await import('../scripts/current-validator.mjs');
  const backup = fixture('backup-original-2.0');
  assert.equal(backup.schemaVersion, '2.0.0'); assert.equal(backup.entities.customResumes, undefined);
  assert.equal(createVersionValidator('schemas/v2').getSchema('https://schemas.jdlens.local/v2/BackupPackage.schema.json')(backup), true);
  assert.equal(valid('BackupPackage', backup), true);
  const { checksum, ...original } = backup; assert.equal(checksum, digest(original));
  assert.notEqual(checksum, digest({ ...original, entities: { ...original.entities, customResumes: [] } }));
});
