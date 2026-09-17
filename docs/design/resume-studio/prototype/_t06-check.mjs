/* 临时自检脚本：t06 各数据集散图 + 分页数/填充率测量（完成后删除） */
import { createRequire } from 'node:module';
import { mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(
  'C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright/package.json'
);
const { chromium } = require('playwright');

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '_t06-check');

const jobs = process.argv[2] === 't01'
  ? [['t01-standard', 'templates/t01-inkline-ats.html', 'data=standard'],
     ['t01-letter', 'templates/t01-inkline-ats.html', 'data=standard&paper=letter']]
  : [
    ['standard', 'templates/t06-lead-vista.html', 'data=standard'],
    ['short', 'templates/t06-lead-vista.html', 'data=short'],
    ['long', 'templates/t06-lead-vista.html', 'data=long'],
    ['english', 'templates/t06-lead-vista.html', 'data=english'],
    ['mixed', 'templates/t06-lead-vista.html', 'data=mixed'],
    ['stress', 'templates/t06-lead-vista.html', 'data=stress'],
    ['empty', 'templates/t06-lead-vista.html', 'data=empty'],
    ['gray', 'templates/t06-lead-vista.html', 'data=standard&gray=1'],
    ['letter', 'templates/t06-lead-vista.html', 'data=standard&paper=letter'],
  ];

async function main() {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const [name, pagePath, query] of jobs) {
    const ctx = await browser.newContext({ viewport: { width: 940, height: 1400 }, deviceScaleFactor: 1.5 });
    const page = await ctx.newPage();
    const url = pathToFileURL(join(HERE, pagePath)).href + '?' + query;
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    await page.locator('#resume').screenshot({ path: join(OUT, name + '.png') });
    const m = await page.evaluate(() => {
      const sheets = Array.from(document.querySelectorAll('.r-sheet'));
      return sheets.map((s) => {
        const inner = s.firstElementChild;
        const cs = getComputedStyle(s);
        const contentH = s.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        return +(inner.getBoundingClientRect().height / contentH).toFixed(3);
      });
    });
    console.log(name.padEnd(10), 'sheets=' + m.length, 'fill=' + m.join(' / '));
    await ctx.close();
  }
  await browser.close();
}
main();
