/* 临时自检脚本：t09 多数据集截图（用完即删，不入 tools/） */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(
  'C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright/package.json'
);
const { chromium } = require('playwright');

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE = join(HERE, 'templates/t09-growth-pulse.html');
const OUT = join(HERE, '.tmp-shots');

const shots = [
  ['long', 'data=long'],
  ['stress', 'data=stress'],
  ['english', 'data=english'],
  ['mixed', 'data=mixed'],
  ['gray', 'gray=1'],
  ['empty', 'data=empty'],
  ['short', 'data=short'],
  ['letter', 'paper=letter'],
  ['relaxed', 'data=short&density=relaxed'],
  ['compact', 'data=long&density=compact'],
];

const browser = await chromium.launch();
for (const [name, query] of shots) {
  const ctx = await browser.newContext({ viewport: { width: 880, height: 1300 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(PAGE).href + '?' + query, { waitUntil: 'networkidle' });
  await page.waitForTimeout(350);
  mkdirSync(OUT, { recursive: true });
  await page.locator('#resume').first().screenshot({ path: join(OUT, name + '.png') });
  // 页数与填充率数据
  const metrics = await page.evaluate(() => {
    const sheets = document.querySelectorAll('.r-sheet');
    return Array.from(sheets).map((s) => {
      const inner = s.firstElementChild;
      const last = inner.lastElementChild;
      let fill = 0;
      if (last) {
        const sr = s.getBoundingClientRect();
        fill = (last.getBoundingClientRect().bottom - sr.top - parseFloat(getComputedStyle(s).paddingTop)) /
               (sr.height - parseFloat(getComputedStyle(s).paddingTop) - parseFloat(getComputedStyle(s).paddingBottom));
      }
      return { fill: +(fill * 100).toFixed(1), blocks: inner.children.length };
    });
  });
  console.log(name, JSON.stringify(metrics));
  await ctx.close();
}
await browser.close();
