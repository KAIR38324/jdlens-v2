import { cp, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';

/** Fixed reviewed scene files only; never copy evals, private data or remote assets. */
export async function copyMarkdownPromptAssets(repo, apiRoot) {
  for (const language of ['zh-CN', 'en-US']) {
    const path = `apps/api/prompts/api04/markdown-v1/scene.${language}.md`;
    const target = join(apiRoot, path);
    await mkdir(dirname(target), { recursive: true });
    await cp(join(repo, path), target);
  }
}
