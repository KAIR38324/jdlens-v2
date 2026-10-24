import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

test('packaging copies both Markdown scenes into the exact API prompt root and fails if one is missing', async () => {
  const moduleUrl = new URL('../../scripts/markdown-prompt-assets.mjs', import.meta.url);
  assert.ok(existsSync(fileURLToPath(moduleUrl)), 'Desktop Markdown scene copying is missing');
  const { copyMarkdownPromptAssets } = await import(moduleUrl.href) as { copyMarkdownPromptAssets(repo: string, apiRoot: string): Promise<void> };
  const temp = await mkdtemp(join(tmpdir(), 'jdlens-md-scenes-'));
  try {
    const repo = join(temp, 'repo'); const apiRoot = join(temp, 'runtime/api');
    const source = join(repo, 'apps/api/prompts/api04/markdown-v1');
    await mkdir(source, { recursive: true });
    for (const language of ['zh-CN', 'en-US']) await writeFile(join(source, `scene.${language}.md`), `SYNTHETIC-${language}\r\n`);
    await copyMarkdownPromptAssets(repo, apiRoot);
    for (const language of ['zh-CN', 'en-US']) assert.deepEqual(await readFile(join(apiRoot, `apps/api/prompts/api04/markdown-v1/scene.${language}.md`)), await readFile(join(source, `scene.${language}.md`)));
    await rm(join(source, 'scene.en-US.md'));
    await assert.rejects(copyMarkdownPromptAssets(repo, join(temp, 'missing-api-root')));
  } finally {
    assert.equal(dirname(resolve(temp)), resolve(tmpdir()));
    assert.ok(temp.split(/[\\/]/u).at(-1)?.startsWith('jdlens-md-scenes-'));
    await rm(temp, { recursive: true, force: true });
  }
});
