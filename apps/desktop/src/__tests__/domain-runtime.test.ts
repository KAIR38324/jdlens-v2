import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transformSync } from 'esbuild';
import test from 'node:test';

test('packaging guard requires both compiled modules and the real ESM import condition', async () => {
  const api = await mkdtemp(join(tmpdir(), 'jdlens-domain-gate-'));
  const domain = join(api, 'node_modules/@jdlens/domain');
  const output = join(domain, 'dist/packages/domain/src');
  await mkdir(output, { recursive: true });
  await writeFile(join(domain, 'package.json'), JSON.stringify({ name: '@jdlens/domain', type: 'module', exports: { './interview-report': { import: './dist/packages/domain/src/interview-report.js' } } }));
  for (const name of ['interview-report', 'interview-report-facts']) {
    const source = await readFile(new URL(`../../../../packages/domain/src/${name}.ts`, import.meta.url), 'utf8');
    await writeFile(join(output, `${name}.js`), transformSync(source, { loader: 'ts', format: 'esm' }).code);
  }
  const helper = fileURLToPath(new URL('../../scripts/verify-domain-runtime.mjs', import.meta.url));
  const verify = () => spawnSync(process.execPath, [helper, api], { encoding: 'utf8' });
  let result = verify(); assert.equal(result.status, 0, result.stderr);
  const facts = join(output, 'interview-report-facts.js'), saved = await readFile(facts);
  await rm(facts); assert.notEqual(verify().status, 0, 'missing dependency must fail');
  await writeFile(facts, ''); assert.notEqual(verify().status, 0, 'empty dependency must fail');
  await writeFile(facts, saved);
  await writeFile(join(domain, 'package.json'), JSON.stringify({ name: '@jdlens/domain', type: 'module', exports: { './interview-report': { require: './dist/packages/domain/src/interview-report.js' } } }));
  result = verify(); assert.notEqual(result.status, 0, 'require-only export cannot satisfy the API ESM import');
});
