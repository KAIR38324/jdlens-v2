/* 临时自检脚本（非共享文件）：测量页数 / 填充率 / 溢出并截图，用完即删 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(
  'C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright/package.json'
);
const { chromium } = require('playwright');

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE = join(HERE, 'templates', 't12-scholar-record.html');
const OUT = join(HERE, '.t12-check');
mkdirSync(OUT, { recursive: true });

const CASES = [
  ['standard', 'data=standard'],
  ['long', 'data=long'],
  ['english', 'data=english'],
  ['mixed', 'data=mixed'],
  ['stress', 'data=stress'],
  ['gray', 'data=standard&gray=1'],
  ['short', 'data=short'],
  ['empty', 'data=empty'],
  ['letter', 'data=standard&paper=letter'],
  ['long-gray', 'data=long&gray=1'],
  ['relaxed', 'data=standard&density=relaxed'],
  ['compact', 'data=standard&density=compact'],
];

const browser = await chromium.launch();
for (const [name, query] of CASES) {
  const ctx = await browser.newContext({ viewport: { width: 880, height: 1300 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(pathToFileURL(PAGE).href + '?' + query, { waitUntil: 'networkidle' });
  await page.waitForTimeout(300);
  const m = await page.evaluate(() => {
    const sheets = [...document.querySelectorAll('.r-sheet')];
    return sheets.map((s) => {
      const inner = s.firstElementChild;
      const kids = [...inner.children];
      const last = kids[kids.length - 1];
      const sr = s.getBoundingClientRect();
      const cs = getComputedStyle(s);
      const padT = parseFloat(cs.paddingTop) || 0;
      const padB = parseFloat(cs.paddingBottom) || 0;
      const usable = s.clientHeight - padT - padB;
      const used = last ? last.getBoundingClientRect().bottom - sr.top - padT : 0;
      return {
        fillPct: Math.round((used / usable) * 1000) / 10,
        hOverflow: s.scrollWidth > s.clientWidth + 2,
        blocks: kids.map((k) => k.className.split(' ')[0] + (k.dataset.sec ? ':' + k.dataset.sec : '')).join(' | '),
      };
    });
  });
  console.log(name, JSON.stringify(m, null, 0));
  await page.locator('#resume').screenshot({ path: join(OUT, name + '.png') });
  await ctx.close();
}
await browser.close();
console.log('done ->', OUT);
