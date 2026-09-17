/* 临时自检脚本：t08 多数据集截图 + 填充率测量（完成后删除） */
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
const OUT = join(HERE, '.tmp-t08');

const SHOTS = [
  { name: 'standard', query: 'data=standard' },
  { name: 'long', query: 'data=long' },
  { name: 'stress', query: 'data=stress' },
  { name: 'english', query: 'data=english' },
  { name: 'mixed', query: 'data=mixed' },
  { name: 'empty', query: 'data=empty' },
  { name: 'short', query: 'data=short' },
  { name: 'gray', query: 'data=standard&gray=1' },
  { name: 'letter', query: 'data=standard&paper=letter' },
  { name: 'compact', query: 'data=long&density=compact' },
];

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const s of SHOTS) {
    const ctx = await browser.newContext({ viewport: { width: 880, height: 1300 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const url = pathToFileURL(join(PROTOTYPE, 'templates/t08-product-case.html')).href + '?' + s.query;
    try {
      await page.goto(url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(350);
      await page.locator('#resume').screenshot({ path: join(OUT, s.name + '.png') });
      const m = await page.evaluate(() => {
        const sheets = Array.from(document.querySelectorAll('.r-sheet'));
        return sheets.map((sh) => {
          const inner = sh.firstElementChild;
          const r = inner.getBoundingClientRect();
          // 实际内容底部（含绝对/相对子元素）
          let bottom = 0;
          inner.querySelectorAll('*').forEach((el) => {
            const b = el.getBoundingClientRect().bottom;
            if (b > bottom && el.getBoundingClientRect().height > 0) bottom = b;
          });
          const top = r.top;
          const usable = sh.clientHeight;
          const lastSheetFill = Math.round(((bottom - top) / usable) * 100);
          return { page: Math.round(usable), fill: Math.min(lastSheetFill, 100) };
        });
      });
      console.log(s.name.padEnd(10), JSON.stringify(m));
    } catch (err) {
      console.log('FAIL ' + s.name + ' :: ' + err.message.split('\n')[0]);
    }
    await ctx.close();
  }
  await browser.close();
}
main();
