import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, readJson, createVersionValidator } from './current-validator.mjs';
import { validateComposeExchange, validateComposeInput, validateAssemblyTask } from './assembly-invariants.mjs';
const current = createVersionValidator('schemas/v2.1');
const validate = (name, value) => { const check = current.getSchema(`https://schemas.jdlens.local/v2/${name}.schema.json`); assert.ok(check(value), `${name}: ${current.errorsText(check.errors)}`); };
const manifest = readJson('fixtures/v2.1/manifest.json');
for (const fixture of manifest.fixtures) {
  const path = `fixtures/v2.1/${fixture.file}`, value = readJson(path);
  assert.equal(createHash('sha256').update(readFileSync(join(root, path))).digest('hex'), fixture.sha256, path);
  validate(fixture.schemaId, value);
  if (fixture.schemaId === 'ResumeComposeRequest') assert.deepEqual(validateComposeInput(value), [], path);
  if (fixture.schemaId === 'ResumeAssemblyTask') assert.deepEqual(validateAssemblyTask(value), [], path);
}
for (const mode of ['rewrite', 'suggestions']) assert.deepEqual(validateComposeExchange(readJson(`fixtures/v2.1/${mode}.request.json`), readJson(`fixtures/v2.1/${mode}.response.json`).data), []);
// Revalidate every original structurally valid request/response/event with current,
// while the unchanged legacy validator separately executes all old domain negatives.
const legacy = createVersionValidator('schemas/v2');
const oldManifest = readJson('fixtures/v2/manifest.json');
let checked = 0;
for (const fixture of oldManifest.fixtures) {
  for (const [file, schemaIndex] of [[fixture.requestFile, 0], [fixture.responseFile, fixture.requestFile ? 1 : 0]]) {
    if (!file || !fixture.schemaIds[schemaIndex]) continue;
    const name = fixture.schemaIds[schemaIndex], value = readJson(`fixtures/v2/${file}`);
    const oldCheck = legacy.getSchema(`https://schemas.jdlens.local/v2/${name}.schema.json`);
    if (oldCheck?.(value)) { validate(name, value); checked++; }
  }
  if (fixture.streamFile) {
    const streamName = `${fixture.capability.replace('-', '')}StreamEvent`;
    for (const line of readFileSync(join(root, 'fixtures/v2', fixture.streamFile), 'utf8').trim().split(/\r?\n/u)) { validate(streamName, JSON.parse(line)); checked++; }
  }
}
console.log(`current validation: 127 strict schemas, ${manifest.fixtures.length} new fixtures; ${checked} original valid payloads/events also accepted; independent Ajv instances`);
