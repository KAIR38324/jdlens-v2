/* 一次性自检脚本（t13 专用，跑完即删）：页数 / 填充率 / 溢出 / 条目数 / 截图 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(
  'C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright/package.json'
);
const { chromium } = require('playwright');

const HERE = dirname(fileURLToPath(import.meta.url));
const EVIDENCE = join(HERE, '..', 'evidence');
const PAGE = join(HERE, 'templates', 't13-global-english.html');

const RUNS = [
  { data: 'standard', shot: 'templates/t13' },
  { data: 'long',     shot: 'stress/t13-02-long' },
  { data: 'english',  shot: 'stress/s03-english' },
  { data: 'mixed',    shot: 'stress/t13-04-mixed' },
  { data: 'stress',   shot: 'stress/t13-05-stress' },
  { data: 'short',    shot: 'stress/t13-01-short' },
  { data: 'empty',    shot: 'stress/t13-06-empty' },
  { data: 'standard', shot: 'stress/t13-08-gray', query: '&gray=1' },
  { data: 'standard', shot: 'stress/t13-07-compact', query: '&density=compact' },
  { data: 'long',     shot: 'stress/t13-09-long-letter', query: '&paper=letter' },
];

async function main() {
  const browser = await chromium.launch();
  for (const r of RUNS) {
    const ctx = await browser.newContext({
      viewport: { width: 880, height: 1300 }, deviceScaleFactor: 2,
    });
    const page = await ctx.newPage();
    const url = pathToFileURL(PAGE).href + '?data=' + r.data + (r.query || '');
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const m = await page.evaluate(() => {
      const sheets = Array.prototype.slice.call(document.querySelectorAll('.r-sheet'));
      return {
        sheets: sheets.length,
        pages: sheets.map((sh) => {
          const inner = sh.firstElementChild;
          return {
            fill: +(inner.scrollHeight / sh.clientHeight).toFixed(3),
            hOverflow: sh.scrollWidth > sh.clientWidth + 2,
            vOverflow: sh.scrollHeight > sh.clientHeight + 2,
            items: inner.querySelectorAll('.r-item').length,
            contHeads: inner.querySelectorAll('.r-sec-cont').length,
          };
        }),
        totalItems: document.querySelectorAll('.r-item').length,
      };
    });
    console.log(r.data + (r.query || ''), JSON.stringify(m));
    const out = join(EVIDENCE, r.shot + '.png');
    mkdirSync(dirname(out), { recursive: true });
    await page.locator('#resume').first().screenshot({ path: out });
    await ctx.close();
  }
  await browser.close();
}

main();
