import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const read = (name) => JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), 'utf8'));
const extension = 'extensions/resume-history';
const manifest = read(`${extension}/manifest.json`);
const titles = ['ResumeHistoryBackupPackage', 'ResumeVersion'];
const localSchemas = titles.map((title) => read(`${extension}/${title}.schema.json`));

test('CCR-15 keeps the exact approved local schemas and the frozen paper reference graph', () => {
  assert.equal(manifest.approvedCandidateSha256, '851ad66397ed67b0af8315789060ffc6831c4c580947bbda6d0da2c603232507');
  assert.deepEqual(Object.keys(manifest.files), titles.map((title) => `${title}.schema.json`));
  assert.deepEqual(Object.values(manifest.files), [
    '47645a619b53564017e310ea834dca2d05eb6a30cefd71333a04f2898d16958b',
    '055c6f55552c83b957cd85cc061f7f50a3580255a879c495ee52a496eb822808',
  ]);
  for (const [name, hash] of Object.entries(manifest.files)) {
    const bytes = readFileSync(new URL(`../${extension}/${name}`, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
  }
  const paperShape = (dir, title) => Object.fromEntries(Object.entries(read(`schemas/${dir}/${title}.schema.json`)).filter(([key]) => !key.startsWith('x-jdlens-')));
  for (const title of ['ResumeContent', 'ResumePresentation', 'EntityMeta', 'PartialDate']) {
    assert.deepEqual(paperShape('v2', title), paperShape('v2.1', title), title);
  }
});

test('CCR-15 validates named and before-restore versions while keeping the 2.1 archive shape closed', () => {
  const ajv = new Ajv2020({ strict: true, allErrors: true });
  addFormats(ajv);
  for (const keyword of ['x-jdlens-contract-version', 'x-jdlens-source-hashes', 'x-jdlens-map']) ajv.addKeyword({ keyword });
  for (const name of readdirSync(new URL('../schemas/v2.1/', import.meta.url))) ajv.addSchema(read(`schemas/v2.1/${name}`));
  for (const schema of localSchemas) ajv.addSchema(schema);

  const archive = read('fixtures/v2.1/backup-mixed.json');
  const originalValidator = ajv.getSchema('https://schemas.jdlens.local/v2/BackupPackage.schema.json');
  const historyValidator = ajv.getSchema(localSchemas[0].$id);
  const versionValidator = ajv.getSchema(localSchemas[1].$id);
  const { meta, content, presentation } = archive.entities.resumes[0];
  const version = {
    meta: { ...meta, id: '680a52a5-56c3-499c-8e5b-446d46357d4a', schemaVersion: '2.2.0', revision: 1, archivedAt: null },
    owner: { collection: 'resumes', id: meta.id },
    kind: 'named',
    label: '送审稿',
    capturedRevision: meta.revision,
    snapshotSchemaVersion: '2.0.0',
    snapshot: { content, presentation },
  };
  assert.equal(versionValidator(version), true, JSON.stringify(versionValidator.errors));
  assert.equal(versionValidator({ ...version, label: '   ' }), false);
  assert.equal(versionValidator({ ...version, kind: 'before-restore' }), false);
  assert.equal(versionValidator({ ...version, owner: { ...version.owner, collection: 'customResumes' } }), false);
  const before = { ...version, kind: 'before-restore' };
  delete before.label;
  const backup = {
    ...archive,
    schemaVersion: '2.2.0',
    counts: { ...archive.counts, resumeVersions: 1, 'fileSha256.resumeVersions': 'a'.repeat(64) },
    entities: { ...archive.entities, resumeVersions: [before] },
  };
  assert.equal(historyValidator(backup), true, JSON.stringify(historyValidator.errors));
  assert.equal(historyValidator(archive), false);
  assert.equal(originalValidator({ ...backup, schemaVersion: '2.1.0' }), false);
  assert.equal(historyValidator({ ...backup, counts: { ...backup.counts, extra: 1 } }), false);
});
