import assert from 'node:assert/strict';
import { access, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { copyRuntimeTree } from '../package-copy.js';

const helper = new URL('../../scripts/next-app-routes.mjs', import.meta.url).href;
type CopyTree = (source: string, target: string) => Promise<void>;
const preserve = async (source: string, target: string) => {
  const module = await import(helper) as { copyCompiledNextAppRoutes: (source: string, target: string, copy: CopyTree) => Promise<void> };
  await module.copyCompiledNextAppRoutes(source, target, copyRuntimeTree);
};

test('manifest-listed compiled docs route and metadata survive while source docs and fixtures remain excluded', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jdlens-next-app-routes-')), source = join(root, 'source'), target = join(root, 'target');
  const sourceServer = join(source, '.next/server'), targetServer = join(target, '.next/server');
  for (const directory of ['.next/server/app/docs/fixtures', '.next/server/app/docs/src', 'docs', 'benchmarks']) await mkdir(join(source, directory), { recursive: true });
  await writeFile(join(sourceServer, 'app-paths-manifest.json'), JSON.stringify({ '/docs/page': 'app/docs/page.js', '/page': 'app/page.js' }));
  await writeFile(join(sourceServer, 'app/page.js'), 'compiled root page');
  for (const name of ['page.js', 'page_client-reference-manifest.js', 'page.js.nft.json']) await writeFile(join(sourceServer, 'app/docs', name), name);
  await writeFile(join(sourceServer, 'app/docs/fixtures/unused.js'), 'fixture');
  await writeFile(join(sourceServer, 'app/docs/src/unused.ts'), 'source');
  await writeFile(join(source, 'docs/developer-notes.md'), 'source documentation');
  await writeFile(join(source, 'benchmarks/unused.js'), 'benchmark');
  await copyRuntimeTree(source, target);
  await assert.rejects(access(join(targetServer, 'app/docs/page.js')));
  await preserve(sourceServer, targetServer);
  for (const name of ['page.js', 'page_client-reference-manifest.js', 'page.js.nft.json']) assert.equal(await readFile(join(targetServer, 'app/docs', name), 'utf8'), name);
  assert.equal(await readFile(join(targetServer, 'app/page.js'), 'utf8'), 'compiled root page');
  for (const forbidden of ['docs', 'benchmarks', '.next/server/app/docs/fixtures', '.next/server/app/docs/src']) await assert.rejects(access(join(target, forbidden)));
});

test('compiled-route preservation rejects escaping or unsupported manifest entries before copying', async () => {
  const root = await mkdtemp(join(tmpdir(), 'jdlens-next-route-boundary-')), source = join(root, 'source'), target = join(root, 'target');
  await mkdir(join(source, 'app/docs'), { recursive: true }); await mkdir(target);
  await writeFile(join(source, 'app/docs/page.js'), 'compiled page');
  for (const invalid of ['../outside.js', 'app/../outside.js', '/app/docs/page.js', 'app\\docs\\page.js', 'app/docs/source.ts', 'app/docs/other.js']) {
    await writeFile(join(source, 'app-paths-manifest.json'), JSON.stringify({ '/docs/page': 'app/docs/page.js', '/invalid': invalid }));
    await assert.rejects(preserve(source, target), /DESKTOP_NEXT_APP_ROUTE_UNSUPPORTED/u);
    await assert.rejects(access(join(target, 'app/docs/page.js')));
  }
});
