/* 临时自检脚本（一次性，完成后删除）：t04 全数据集截图 + 填充率指标 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(
  'C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright/package.json'
);
const { chromium } = require('playwright');

const HERE = dirname(fileURLToPath(import.meta.url));
const PROTOTYPE = HERE;
const EVIDENCE = join(HERE, '..', 'evidence');
const PAGE = 'templates/t04-stack-ledger.html';

const SHOTS = [
  { name: 'templates/t04', query: '' },
  { name: 'stress/t04-long', query: 'data=long' },
  { name: 'stress/t04-stress', query: 'data=stress' },
  { name: 'stress/t04-english', query: 'data=english' },
  { name: 'stress/t04-mixed', query: 'data=mixed' },
  { name: 'stress/t04-gray', query: 'gray=1' },
  { name: 'stress/t04-short', query: 'data=short' },
  { name: 'stress/t04-empty', query: 'data=empty' },
  { name: 'stress/t04-letter', query: 'paper=letter' },
];

async function main() {
  const browser = await chromium.launch();
  for (const s of SHOTS) {
    const ctx = await browser.newContext({ viewport: { width: 880, height: 1300 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const url = pathToFileURL(join(PROTOTYPE, PAGE)).href + (s.query ? '?' + s.query : '');
    try {
      await page.goto(url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(350);
      const out = join(EVIDENCE, s.name + '.png');
      mkdirSync(dirname(out), { recursive: true });
      await page.locator('#resume').first().screenshot({ path: out });

      const metrics = await page.evaluate(() => {
        const sheets = Array.from(document.querySelectorAll('.r-sheet'));
        const fill = (el) => {
          const kids = el.children;
          if (!kids.length) return { kids: 0, fillPct: 0, overflow: el.scrollHeight > el.clientHeight + 2 };
          const box = el.getBoundingClientRect();
          const last = kids[kids.length - 1].getBoundingClientRect();
          return {
            kids: kids.length,
            fillPct: Math.round(((last.bottom - box.top) / box.height) * 100),
            overflow: el.scrollHeight > el.clientHeight + 2,
          };
        };
        return sheets.map((sh, i) => {
          const info = { page: i + 1 };
          info.sheetOverflow = sh.scrollHeight > sh.clientHeight + 2 || sh.scrollWidth > sh.clientWidth + 2;
          const main = sh.querySelector('.r-main');
          const rail = sh.querySelector('.r-rail');
          if (main) info.main = fill(main);
          if (rail) info.rail = fill(rail);
          return info;
        });
      });
      console.log('OK   ' + s.name + '  ' + JSON.stringify(metrics));
    } catch (err) {
      console.log('FAIL ' + s.name + ' :: ' + err.message.split('\n')[0]);
    }
    await ctx.close();
  }
  await browser.close();
}

main();
