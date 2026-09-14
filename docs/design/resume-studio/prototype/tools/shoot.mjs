/* JDLens V2 · Resume Studio 设计证据截图脚本（一次性工具）
 * 用法：node tools/shoot.mjs [nameFilter]
 * 依赖解析：复用主检出 C:\Users\KAIR\Desktop\JDLENS-V2 的 node_modules（只读，不在本工作树安装依赖）。
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(
  'C:/Users/KAIR/Desktop/JDLENS-V2/node_modules/.pnpm/playwright@1.59.0/node_modules/playwright/package.json'
);
const { chromium } = require('playwright');

const HERE = dirname(fileURLToPath(import.meta.url));
const PROTOTYPE = join(HERE, '..');
const EVIDENCE = join(HERE, '..', '..', 'evidence');

const T = (id) => `templates/t${id}.html`;
const E = (id) => `editor/e${id}.html`;

/* target: { name, page, viewport?, selector?, fullPage?, scale?, wait? } */
export const SHOTS = [
  /* —— 模板目录统一效果图（标准数据 · A4） —— */
  { name: 'templates/t01', page: T('01-inkline-ats'), selector: '#resume' },
  { name: 'templates/t02', page: T('02-classic-balance'), selector: '#resume' },
  { name: 'templates/t03', page: T('03-han-elegant'), selector: '#resume' },
  { name: 'templates/t04', page: T('04-stack-ledger'), selector: '#resume' },
  { name: 'templates/t05', page: T('05-arch-blueprint'), selector: '#resume' },
  { name: 'templates/t06', page: T('06-lead-vista'), selector: '#resume' },
  { name: 'templates/t07', page: T('07-consult-narrative'), selector: '#resume' },
  { name: 'templates/t08', page: T('08-product-case'), selector: '#resume' },
  { name: 'templates/t09', page: T('09-growth-pulse'), selector: '#resume' },
  { name: 'templates/t10', page: T('10-sales-compass'), selector: '#resume' },
  { name: 'templates/t11', page: T('11-campus-origin'), selector: '#resume' },
  { name: 'templates/t12', page: T('12-scholar-record'), selector: '#resume' },
  { name: 'templates/t13', page: T('13-global-english'), selector: '#resume' },
  { name: 'templates/t14', page: T('14-bilingual-twin'), selector: '#resume' },
  { name: 'templates/t15', page: T('15-portfolio-folio'), selector: '#resume' },

  /* —— 压力与代表场景 —— */
  { name: 'stress/s01-short-sparse', page: T('03-han-elegant'), query: 'data=short', selector: '#resume' },
  { name: 'stress/s02-two-pages', page: T('01-inkline-ats'), query: 'data=long', selector: '#resume' },
  { name: 'stress/s03-english', page: T('13-global-english'), query: 'data=english', selector: '#resume' },
  { name: 'stress/s04-mixed', page: T('14-bilingual-twin'), query: 'data=mixed', selector: '#resume' },
  { name: 'stress/s05-long-names-links', page: T('04-stack-ledger'), query: 'data=stress', selector: '#resume' },
  { name: 'stress/s06-empty-fields', page: T('02-classic-balance'), query: 'data=empty', selector: '#resume' },
  { name: 'stress/s07-density-relaxed', page: T('06-lead-vista'), query: 'data=short&density=relaxed', selector: '#resume' },
  { name: 'stress/s07-density-standard', page: T('06-lead-vista'), query: 'data=short&density=standard', selector: '#resume' },
  { name: 'stress/s07-density-compact', page: T('06-lead-vista'), query: 'data=standard&density=compact', selector: '#resume' },
  { name: 'stress/s08-grayscale-color', page: T('15-portfolio-folio'), query: 'gray=1', selector: '#resume' },
  { name: 'stress/s08-grayscale-sidebar', page: T('04-stack-ledger'), query: 'gray=1', selector: '#resume' },
  { name: 'stress/s09-letter-paper', page: T('05-arch-blueprint'), query: 'paper=letter', selector: '#resume' },

  /* —— 编辑器关键状态 —— */
  { name: 'editor/e01-default', page: E('01-default'), viewport: [1440, 900] },
  { name: 'editor/e02-left-collapsed', page: E('02-left-collapsed'), viewport: [1440, 900] },
  { name: 'editor/e03-card-collapsed', page: E('03-card-collapsed'), viewport: [1440, 900] },
  { name: 'editor/e04-hidden-restore', page: E('04-hidden-restore'), viewport: [1440, 900] },
  { name: 'editor/e05-dragging', page: E('05-dragging'), viewport: [1440, 900] },
  { name: 'editor/e06-keyboard-reorder', page: E('06-keyboard-reorder'), viewport: [1440, 900] },
  { name: 'editor/e07-issue-locate', page: E('07-issue-locate'), viewport: [1440, 900] },
  { name: 'editor/e08-saving', page: E('08-saving'), viewport: [1440, 900] },
  { name: 'editor/e09-saved', page: E('09-saved'), viewport: [1440, 900] },
  { name: 'editor/e10-save-failed', page: E('10-save-failed'), viewport: [1440, 900] },
  { name: 'editor/e11-preview-failed', page: E('11-preview-failed'), viewport: [1440, 900] },
  { name: 'editor/e12-preview-controls', page: E('12-preview-controls'), viewport: [1440, 900] },
  { name: 'editor/e13-tablet-tabs', page: E('13-tablet-tabs'), viewport: [1024, 768] },
  { name: 'editor/e14-tablet-drawer', page: E('14-tablet-drawer'), viewport: [1024, 768] },
  { name: 'editor/e15-mobile-edit', page: E('15-mobile-edit'), viewport: [390, 844] },
  { name: 'editor/e16-mobile-preview', page: E('16-mobile-preview'), viewport: [390, 844] },
];

async function main() {
  const filter = process.argv[2];
  const shots = filter ? SHOTS.filter((s) => s.name.includes(filter)) : SHOTS;
  const browser = await chromium.launch();
  let done = 0, failed = 0;

  for (const s of shots) {
    const ctx = await browser.newContext({
      viewport: { width: (s.viewport || [880, 1300])[0], height: (s.viewport || [880, 1300])[1] },
      deviceScaleFactor: s.scale || 2,
    });
    const page = await ctx.newPage();
    const url = pathToFileURL(join(PROTOTYPE, s.page)).href + (s.query ? '?' + s.query : '');
    try {
      await page.goto(url, { waitUntil: 'networkidle' });
      await page.waitForTimeout(350);
      const out = join(EVIDENCE, s.name + '.png');
      mkdirSync(dirname(out), { recursive: true });
      const target = s.selector ? page.locator(s.selector).first() : page;
      await target.screenshot({ path: out });
      done++;
      console.log('OK  ' + s.name);
    } catch (err) {
      failed++;
      console.log('FAIL ' + s.name + ' :: ' + err.message.split('\n')[0]);
    }
    await ctx.close();
  }
  await browser.close();
  console.log(`\n${done} shot(s) saved to evidence/, ${failed} failed.`);
}

main();
