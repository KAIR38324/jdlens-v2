/* 临时自检脚本：测量 t05 各数据集的页数与填充率（完成后删除） */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(
  'C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright/package.json'
);
const { chromium } = require('playwright');

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE = join(HERE, 'templates/t05-arch-blueprint.html');

const DATASETS = ['standard', 'short', 'long', 'english', 'mixed', 'stress', 'empty'];

async function measure(page, query) {
  await page.goto(pathToFileURL(PAGE).href + '?' + query, { waitUntil: 'networkidle' });
  await page.waitForTimeout(250);
  return page.evaluate(() => {
    const sheets = [...document.querySelectorAll('.r-sheet')];
    return sheets.map((s) => {
      const inner = s.firstElementChild;
      let maxBottom = 0;
      let colInfo = {};
      [...inner.children].forEach((k) => {
        if (k.classList.contains('r-2col')) {
          [...k.children].forEach((col) => {
            let colMax = 0;
            [...col.children].forEach((b) => {
              colMax = Math.max(colMax, b.getBoundingClientRect().bottom);
            });
            colInfo[col.classList.contains('r-rail') ? 'rail' : 'main'] =
              (((colMax - s.getBoundingClientRect().top) / s.clientHeight) * 100).toFixed(1);
            maxBottom = Math.max(maxBottom, colMax);
          });
        } else {
          maxBottom = Math.max(maxBottom, k.getBoundingClientRect().bottom);
        }
      });
      const top = s.getBoundingClientRect().top;
      return {
        fill: (((maxBottom - top) / s.clientHeight) * 100).toFixed(1),
        rail: colInfo.rail || '-',
        main: colInfo.main || '-',
      };
    });
  });
}

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 880, height: 1300 } });
  const page = await ctx.newPage();
  for (const d of DATASETS) {
    const r = await measure(page, 'data=' + d);
    console.log(d.padEnd(9), 'sheets=' + r.length,
      r.map((x, i) => `p${i + 1}: fill=${x.fill}% rail=${x.rail}% main=${x.main}%`).join('  '));
  }
  /* 灰度与 Letter 代表页 */
  const gray = await measure(page, 'data=standard&gray=1');
  console.log('gray      ', 'sheets=' + gray.length, gray.map((x) => `fill=${x.fill}%`).join(' '));
  const letter = await measure(page, 'data=standard&paper=letter');
  console.log('letter    ', 'sheets=' + letter.length, letter.map((x) => `fill=${x.fill}%`).join(' '));
  const relaxed = await measure(page, 'data=standard&density=relaxed');
  console.log('relaxed   ', 'sheets=' + relaxed.length, relaxed.map((x) => `fill=${x.fill}%`).join(' '));
  const compact = await measure(page, 'data=long&density=compact');
  console.log('long-compact', 'sheets=' + compact.length, compact.map((x) => `fill=${x.fill}%`).join(' '));
  await browser.close();
}

main();
