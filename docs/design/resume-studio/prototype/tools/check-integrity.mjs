/* 完整性校验：模板渲染条目 vs 数据集条目（防分页丢条目/模板丢字段）
 * 用法：node tools/check-integrity.mjs
 */
import { createRequire } from 'node:module';
import { readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright');

const HERE = dirname(fileURLToPath(import.meta.url));
const TPL_DIR = join(HERE, '..', 'templates');
const base = pathToFileURL(TPL_DIR).href + '/';

function titlesOf(ds) {
  const t = [];
  ['work', 'projects', 'education', 'skills', 'certifications', 'awards', 'languages']
    .forEach((k) => (ds[k] || []).forEach((it) => it.title && t.push(it.title)));
  (ds.customSections || []).forEach((cs) => cs.items.forEach((it) => it.title && t.push(it.title)));
  return t;
}

const tpls = readdirSync(TPL_DIR).filter((f) => f.endsWith('.html')).map((f) => f.replace('.html', ''));

(async () => {
  const browser = await chromium.launch();
  let failures = 0;

  const probe = await browser.newPage();
  await probe.goto(base + tpls[0] + '.html');
  const D = await probe.evaluate(() => window.JD_DATASETS);
  await probe.close();

  for (const t of tpls) {
    const p = await browser.newPage();
    for (const dn of ['standard', 'long', 'stress', 'empty']) {
      await p.goto(base + t + '.html?data=' + dn);
      await p.waitForTimeout(200);
      const got = await p.evaluate(() => {
        const m = {};
        document.querySelectorAll('.r-item h3, .r-item strong').forEach((el) => {
          const tt = el.textContent.trim();
          if (tt) m[tt] = (m[tt] || 0) + 1;
        });
        return m;
      });
      /* 期望值：所选数据集；t14 双语模板 = 所选数据 + 英文数据 */
      let expect = titlesOf(D[dn]);
      if (t.startsWith('t14')) expect = expect.concat(titlesOf(D.english));
      const missing = expect.filter((tt) => !got[tt]);
      if (missing.length) {
        failures++;
        console.log(`${t} [${dn}] MISSING ${missing.length}: ${missing.slice(0, 5).join(' | ')}`);
      }
    }
    await p.close();
  }
  console.log(failures ? `\n${failures} integrity failure(s)` : '\nintegrity OK: all templates render every dataset item');
  await browser.close();
  process.exit(failures ? 1 : 0);
})();
