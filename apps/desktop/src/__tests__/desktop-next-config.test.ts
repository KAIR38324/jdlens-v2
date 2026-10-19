import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { relocateStandaloneConfiguration } from '../package-copy.js';

const helper = new URL('../../scripts/desktop-next-config.mjs', import.meta.url).href;
const configure = async (source: string): Promise<string> => {
  const module = await import(helper) as { configureDesktopNextRuntime: (source: string) => string };
  return module.configureDesktopNextRuntime(relocateStandaloneConfiguration(source));
};
function sourceFor(extra: Record<string, unknown> = {}): string {
  return `const nextConfig = ${JSON.stringify({ output: 'standalone', outputFileTracingRoot: 'C:/build-only', repoRoot: 'C:/build-only', turbopack: { root: 'C:/build-only' }, cacheMaxMemorySize: 0, experimental: { isrFlushToDisk: true, optimizeCss: false }, env: {}, images: { remotePatterns: [] }, ...extra })}\nglobalThis.configuration = nextConfig;`;
}
type Configuration = { cacheMaxMemorySize: number; experimental: { isrFlushToDisk: boolean; optimizeCss: boolean }; repoRoot: string; outputFileTracingRoot: string; turbopack: { root: string }; images: { remotePatterns: unknown[] } };
async function desktopConfiguration(): Promise<Configuration> {
  const context = { path, __dirname: path.join(tmpdir(), 'desktop program/web/apps/web'), configuration: undefined as Configuration | undefined };
  runInNewContext(await configure(sourceFor()), context);
  assert.ok(context.configuration);
  return context.configuration;
}

test('desktop standalone config retains settings and relative roots while bounding cache memory without disk writes', async () => {
  const configuration = await desktopConfiguration();
  assert.equal(configuration.experimental.isrFlushToDisk, false);
  assert.equal(configuration.cacheMaxMemorySize, 50 * 1024 * 1024);
  assert.equal(configuration.experimental.optimizeCss, false);
  assert.equal(configuration.images.remotePatterns.length, 0);
  assert.equal(configuration.repoRoot, path.resolve(tmpdir(), 'desktop program/web'));
  assert.equal(configuration.outputFileTracingRoot, configuration.repoRoot);
  assert.equal(configuration.turbopack.root, configuration.repoRoot);
  await assert.rejects(configure('const nextConfig = {}'), /DESKTOP_STANDALONE_CONFIG_UNSUPPORTED/u);
  await assert.rejects(configure(sourceFor({ experimental: null })), /DESKTOP_STANDALONE_CONFIG_UNSUPPORTED/u);
  await assert.rejects(configure(sourceFor({ experimental: [] })), /DESKTOP_STANDALONE_CONFIG_UNSUPPORTED/u);
});

test('real Next filesystem cache reads verified immutable seeds and memory entries without changing program files', async () => {
  const configuration = await desktopConfiguration();
  const root = await mkdtemp(path.join(tmpdir(), 'jdlens-next-cache-')), serverDistDir = path.join(root, '.next/server');
  const app = path.join(serverDistDir, 'app'); await mkdir(app, { recursive: true });
  const nextRequire = createRequire(new URL('../../../web/package.json', import.meta.url));
  const { default: FileSystemCache } = nextRequire('next/dist/server/lib/incremental-cache/file-system-cache.js');
  const { nodeFs } = nextRequire('next/dist/server/lib/node-fs-methods.js');
  const owner = { kind: 'APP_PAGE', sourceRoute: '/probe/page' };
  const key = `/route-cache/APP_PAGE/${createHash('sha256').update(owner.sourceRoute).digest('hex')}/$/probe`;
  await writeFile(path.join(app, 'probe.html'), '<html>immutable seed</html>');
  await writeFile(path.join(app, 'probe.rsc'), 'synthetic-rsc-seed');
  await writeFile(path.join(app, 'probe.meta'), JSON.stringify({ status: 200, headers: {}, routeCache: { key, owner, isFallback: false } }));
  async function inventory(directory: string): Promise<Record<string, string>> {
    const files: Record<string, string> = {};
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const filename = path.join(directory, entry.name);
      if (entry.isDirectory()) Object.assign(files, await inventory(filename));
      else files[path.relative(root, filename)] = createHash('sha256').update(await readFile(filename)).digest('hex');
    }
    return files;
  }
  const before = await inventory(root);
  const cache = new FileSystemCache({ dev: false, fs: nodeFs, serverDistDir, revalidatedTags: [], maxMemoryCacheSize: configuration.cacheMaxMemorySize, flushToDisk: configuration.experimental.isrFlushToDisk, _requestHeaders: {} });
  const seeded = await cache.get(key, { kind: 'APP_PAGE', isFallback: false });
  assert.equal(seeded?.value.html, '<html>immutable seed</html>');
  assert.equal(seeded?.value.rscData.toString(), 'synthetic-rsc-seed');
  const generatedKey = key.replace('/APP_PAGE/', '/APP_ROUTE/') + '/generated';
  await cache.set(generatedKey, { kind: 'APP_ROUTE', body: Buffer.from('memory-only response'), status: 200, headers: {} }, { fetchCache: false, isFallback: false });
  const generated = await cache.get(generatedKey, { kind: 'APP_ROUTE', isFallback: false });
  assert.equal(generated?.value.body.toString(), 'memory-only response');
  assert.equal(FileSystemCache.memoryCache.maxSize, 50 * 1024 * 1024);
  assert.ok(FileSystemCache.memoryCache.currentSize <= FileSystemCache.memoryCache.maxSize);
  assert.deepEqual(await inventory(root), before);
});
