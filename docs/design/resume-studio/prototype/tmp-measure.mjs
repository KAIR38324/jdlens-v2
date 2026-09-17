/* 临时自检脚本：测量 t11 各数据集的页数与末页填充率（用完即删，不进共享目录） */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(
  'C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright/package.json'
);
const { chromium } = require('playwright');

const PROTOTYPE = join(dirname(fileURLToPath(import.meta.url)));
const TPL = process.argv[2] || 't11-campus-origin';
const page = (q) => pathToFileURL(join(PROTOTYPE, 'templates/' + TPL + '.html')).href + '?' + q;

const browser = await chromium.launch();
for (const q of ['data=standard', 'data=long', 'data=stress', 'data=english', 'data=mixed', 'data=short', 'data=standard&gray=1']) {
  const ctx = await browser.newContext({ viewport: { width: 880, height: 1300 } });
  const p = await ctx.newPage();
  await p.goto(page(q), { waitUntil: 'networkidle' });
  await p.waitForTimeout(250);
  const r = await p.evaluate(() => {
    const sheets = [...document.querySelectorAll('.r-sheet')];
    return sheets.map((s) => {
      const cs = getComputedStyle(s);
      const padT = parseFloat(cs.paddingTop), padB = parseFloat(cs.paddingBottom);
      const inner = s.firstElementChild;
      let bottom = 0;
      [...inner.children].forEach((c) => { bottom = Math.max(bottom, c.getBoundingClientRect().bottom); });
      const rect = s.getBoundingClientRect();
      const usable = rect.height - padT - padB;
      const used = bottom - rect.top - padT;
      return { used: Math.round(used), usable: Math.round(usable), fill: Math.round(used / usable * 100) };
    });
  });
  console.log(q, '=> pages:', r.length, JSON.stringify(r));
  await ctx.close();
}
await browser.close();
