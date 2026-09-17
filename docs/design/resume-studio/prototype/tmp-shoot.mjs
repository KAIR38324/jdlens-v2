/* 临时自检截图：t11 各数据集变体，输出到本目录 tmp-shots/（用完即删） */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(
  'C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright/package.json'
);
const { chromium } = require('playwright');
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'tmp-shots');
const url = (q) => pathToFileURL(join(HERE, 'templates/t11-campus-origin.html')).href + '?' + q;
const shots = [
  ['long', 'data=long'], ['stress', 'data=stress'], ['english', 'data=english'],
  ['mixed', 'data=mixed'], ['gray', 'data=standard&gray=1'], ['short', 'data=short']
];
const browser = await chromium.launch();
for (const [name, q] of shots) {
  const ctx = await browser.newContext({ viewport: { width: 880, height: 1300 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(url(q), { waitUntil: 'networkidle' });
  await p.waitForTimeout(300);
  mkdirSync(OUT, { recursive: true });
  await p.locator('#resume').screenshot({ path: join(OUT, name + '.png') });
  console.log('OK', name);
  await ctx.close();
}
await browser.close();
