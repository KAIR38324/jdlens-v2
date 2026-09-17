import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const require = createRequire(
  'C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright/package.json'
);
const { chromium } = require('playwright');
const PROTOTYPE = join(dirname(fileURLToPath(import.meta.url)));
const url = pathToFileURL(join(PROTOTYPE, 'templates/t11-campus-origin.html')).href + '?data=standard';
const browser = await chromium.launch();
const p = await (await browser.newContext()).newPage();
await p.goto(url, { waitUntil: 'networkidle' });
const r = await p.evaluate(() => {
  const data = window.JD_DATASETS.standard;
  const L = window.JD_LABELS['zh-CN'];
  const ctx = {
    data, L, lang: 'zh-CN',
    esc: JD.esc, dateRange: JD.dateRange, bullets: JD.bullets, chips: JD.chips,
    details: JD.details, contact: JD.contact,
    sections: () => JD.sections(data, L), stdSection: JD.stdSection
  };
  const html = JD_TPL.render(ctx);
  const tmp = document.createElement('div');
  tmp.innerHTML = html;
  return [...tmp.children].map((c) =>
    (c.tagName === 'HEADER' ? 'header' : c.dataset.sec) +
    (c.querySelectorAll ? '[' + c.querySelectorAll('.r-item').length + ']' : '')
  ).join(' ');
});
console.log(r);
await browser.close();
