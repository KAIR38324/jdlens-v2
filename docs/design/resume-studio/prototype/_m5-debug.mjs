/* 临时调试：查看每页放置的块与高度（完成后删除） */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(
  'C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright/package.json'
);
const { chromium } = require('playwright');

const HERE = dirname(fileURLToPath(import.meta.url));
const PAGE = join(HERE, 'templates/t05-arch-blueprint.html');

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 880, height: 1300 } });
  const page = await ctx.newPage();
  for (const q of ['data=standard', 'data=english']) {
    await page.goto(pathToFileURL(PAGE).href + '?' + q, { waitUntil: 'networkidle' });
    await page.waitForTimeout(250);
    const r = await page.evaluate(() => {
      const out = [];
      document.querySelectorAll('.r-sheet').forEach((s, i) => {
        const top = s.getBoundingClientRect().top;
        const rows = [];
        [...s.querySelector('.r-sheet-inner').children].forEach((k) => {
          if (k.classList.contains('r-2col')) {
            ['.r-rail', '.r-main'].forEach((sel) => {
              const col = k.querySelector(sel);
              [...col.children].forEach((b) => {
                rows.push(`${sel.slice(1)}:${b.dataset.sec || b.className.split(' ')[0]}@${(((b.getBoundingClientRect().bottom - top) / s.clientHeight) * 100).toFixed(0)}%`);
              });
            });
          } else {
            rows.push(`${k.className.split(' ')[0]}@${(((k.getBoundingClientRect().bottom - top) / s.clientHeight) * 100).toFixed(0)}%`);
          }
        });
        out.push(`sheet${i + 1} (h=${s.clientHeight}): ` + rows.join(' | '));
      });
      return out;
    });
    console.log('=== ' + q + ' ===');
    r.forEach((x) => console.log(x));
  }
  await browser.close();
}
main();
