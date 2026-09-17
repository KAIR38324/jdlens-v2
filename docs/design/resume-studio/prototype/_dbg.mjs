import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const require = createRequire('C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright/package.json');
const { chromium } = require('playwright');
const browser = await chromium.launch();
for (const q of ['', '?data=long']) {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(process.cwd() + '/templates/t04-stack-ledger.html').href + q);
  await page.waitForTimeout(300);
  console.log(q || 'standard', await page.evaluate(() => {
    return Array.from(document.querySelectorAll('.r-sheet')).map((sh) => {
      const rail = sh.querySelector('.r-rail'), grid = sh.querySelector('.r-2col');
      const rb = rail.getBoundingClientRect(), gb = grid.getBoundingClientRect(), sb = sh.getBoundingClientRect();
      return JSON.stringify({
        railTop: +(rb.top - sb.top).toFixed(1), railBot: +(rb.bottom - sb.top).toFixed(1),
        gridBot: +(gb.bottom - sb.top).toFixed(1), sheetH: +sb.height.toFixed(1),
        railKids: rail.children.length,
      });
    }).join(' | ');
  }));
  await page.close();
}
await browser.close();
