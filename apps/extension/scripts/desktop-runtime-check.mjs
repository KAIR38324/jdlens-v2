import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join, dirname, basename } from 'node:path';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { createGateway } from '../../desktop/dist/gateway.mjs';
import { ExtensionInbox } from '../../desktop/dist/extension-inbox.mjs';

// Real MV3 + normal production Next renderer, isolated profiles and synthetic content.
// This probe deliberately does not claim an installed Electron/NSIS acceptance.
const require = createRequire(resolve(import.meta.dirname, '../../web/package.json'));
const { chromium, expect } = require('@playwright/test');
const repo = resolve(import.meta.dirname, '../../..');
const output = resolve(repo, 'temp/desktop-extension-runtime'); await mkdir(output, { recursive: true });
const images = resolve(repo, 'apps/web/public/guide/images'); await mkdir(images, { recursive: true });
const profile = process.env.JDLENS_EXTENSION_TEST_PROFILE ? resolve(process.env.JDLENS_EXTENSION_TEST_PROFILE) : await mkdtemp(join(tmpdir(), 'jdlens-extension-runtime-'));
assert.equal(dirname(profile), resolve(tmpdir())); assert.ok(basename(profile).startsWith('jdlens-extension-runtime-'));
const inbox = new ExtensionInbox(join(profile, 'pairing.json')); await inbox.load();
const session = randomBytes(32).toString('hex'), base = 'http://127.0.0.1:31873';
const gateway = createGateway({ port: 31873, nextPort: 3105, token: session, api: (_req, res) => res.writeHead(503).end(), extension: (q, r, trusted) => { void inbox.handle(q, r, trusted); } });
const site = createServer((_q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>前端工程师 · 示例公司</title><body><main><h1>前端工程师</h1><h2>示例科技（合成）</h2><p>工作地点：上海</p><article>岗位职责：使用 TypeScript 与 React 开发产品界面，协作完成测试与上线。职位要求：熟悉前端基础，能够清楚沟通并核对真实项目经验。本页面是扩展验收的合成职位，不是真实招聘广告。</article></main></body></html>'); });
const listen = (server, port) => new Promise((yes, no) => { server.once('error', no); server.listen(port, '127.0.0.1', yes); });
const ask = async (path, body) => { const r = await fetch(`${base}/desktop-extension/${path}`, { method: body ? 'POST' : 'GET', headers: { 'x-jdlens-desktop-session': session, ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }); assert.equal(r.status, 200); return r.json(); };
let browser, context;
try {
  await listen(gateway, 31873); await listen(site, 3106);
  const extensionPath = resolve(repo, 'apps/extension/.output/chrome-mv3');
  context = await chromium.launchPersistentContext(join(profile, 'browser'), { channel: 'chromium', headless: process.env.JDLENS_EXTENSION_HEADED !== '1', args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`] });
  // Configure only this synthetic development browser through its real extension UI.
  // Do not edit Chrome Preferences/Secure Preferences or silently grant host access.
  const manager = await context.newPage(); await manager.goto('chrome://extensions/');
  const developer = manager.getByRole('button', { name: /^(开发者模式|Developer mode)$/u });
  if (await developer.getAttribute('aria-pressed') !== 'true') await developer.click();
  const previous = context.serviceWorkers()[0];
  const reloadReady = context.waitForEvent('serviceworker', { predicate: item => item !== previous, timeout: 15_000 });
  await manager.getByRole('button', { name: /^(重新加载|Reload)$/u }).click();
  const worker = await reloadReady;
  const extensionOrigin = worker.url().split('/').slice(0, 3).join('/');
  await manager.close();
  worker.on('console', message => { if (message.type() === 'error') console.log('SW error:', message.text().slice(0, 300)); });
  const options = await context.newPage(); await options.setViewportSize({ width: 1000, height: 900 });
  options.on('pageerror', error => console.log('Options page error:', error.message.slice(0, 300)));
  options.on('console', message => { if (message.type() === 'error') console.log('Options console error:', message.text().slice(0, 300)); });
  await options.goto(`${extensionOrigin}/options.html`);
  console.log('Options loaded');
  await expect(options.locator('#desktop-status')).not.toHaveText('', { timeout: 10_000 });
  console.log('Options initialized');
  const code = (await ask('manage', { action: 'pair' })).code;
  await options.locator('#desktop-code').fill(code);
  await options.getByRole('button', { name: '配对桌面版', exact: true }).click();
  // Optional headed mode leaves time for the user to approve the native host permission prompt.
  await options.waitForFunction(() => { const el = document.getElementById('desktop-status'); return el?.classList.contains('err') || el?.textContent === '当前发送到：已配对桌面版'; }, null, { timeout: process.env.JDLENS_EXTENSION_HEADED === '1' ? 300_000 : 15_000 });
  assert.equal(await options.locator('#desktop-status').textContent(), '当前发送到：已配对桌面版');
  console.log('Desktop paired');
  await options.screenshot({ path: join(images, 'extension-options.png'), fullPage: true });
  const payload = { captureId: randomUUID(), capturedAt: new Date().toISOString(), sourceUrl: 'http://127.0.0.1:3106/job', sourceType: 'manual', adapterId: null, title: '前端工程师（示例）', company: '示例科技（合成）', location: '上海', rawText: '岗位职责：使用 TypeScript 与 React 开发产品界面，协作完成测试与上线。职位要求：熟悉前端基础，清楚沟通，并用真实项目说明自己的经验。此职位仅用于本地验收。', userConfirmed: true };
  const sendResult = await options.evaluate(p => chrome.runtime.sendMessage({ type: 'jdlens-ext/create-handoff', payload: p }), payload);
  assert.equal(sendResult.ok, true, JSON.stringify(sendResult));
  assert.equal((await ask('pending')).items.length, 1);
  // The persisted capability cannot read the workbench or ordinary API.
  const publicProbe = await worker.evaluate(async () => {
    const config = (await chrome.storage.local.get('jdlens.desktop.config'))['jdlens.desktop.config'];
    const headers = { 'x-jdlens-extension-origin': `chrome-extension://${chrome.runtime.id}`, 'x-jdlens-extension-key': config.key };
    return { app: (await fetch('http://127.0.0.1:31873/app', { headers })).status, api: (await fetch('http://127.0.0.1:31873/api/v2/probe', { headers })).status };
  }); assert.deepEqual(publicProbe, { app: 403, api: 403 });
  browser = await chromium.launch({ channel: 'chromium', headless: true });
  const ui = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'zh-CN', serviceWorkers: 'block' });
  // Only this synthetic renderer harness gets the pre-existing desktop session.
  await ui.route(`${base}/**`, route => route.continue({ headers: { ...route.request().headers(), 'x-jdlens-desktop-session': session } }));
  await ui.addInitScript(() => { window.jdlensDesktop = Object.freeze({ version: 1, protect: async () => { throw Error('Synthetic guide harness never stores Key'); }, unprotect: async () => { throw Error('Synthetic guide harness never reads Key'); } }); });
  const page = await ui.newPage();
  page.on('framenavigated', frame => { if (frame === page.mainFrame()) console.log('Renderer navigation:', frame.url().split('?')[0]); });
  page.on('pageerror', error => console.log('Renderer error:', error.message.slice(0, 300)));
  await page.goto(`${base}/app`); await expect(page.locator('.jd-app-sidebar')).toBeVisible();
  await page.waitForLoadState('networkidle');
  const seed = JSON.parse(await readFile(resolve(repo, 'packages/contracts/fixtures/v2/common/zh-tech-resume.json'), 'utf8'));
  seed.meta.id = randomUUID(); seed.name = '示例母版 · 前端工程师'; seed.content.basics.fullName = '林晓（示例）'; seed.content.basics.email = 'linxiao@example.com'; seed.content.basics.phone = '138 **** 0000';
  await page.evaluate(async master => {
    const deadline = Date.now() + 15_000;
    while (Date.now() < deadline) {
      const done = await new Promise((yes, no) => { const open = indexedDB.open('jdlens-business-v2'); open.onerror = () => no(open.error); open.onsuccess = () => { const db = open.result; if (!db.objectStoreNames.contains('customResumes')) { db.close(); yes(false); return; } const tx = db.transaction('resumes', 'readwrite'); tx.objectStore('resumes').put({ ...master, ...master.meta }); tx.oncomplete = () => { db.close(); yes(true); }; tx.onerror = () => { db.close(); no(tx.error); }; tx.onabort = () => { db.close(); no(tx.error); }; }; });
      if (done) return; await new Promise(r => setTimeout(r, 100));
    } throw Error('Business store not ready');
  }, seed);
  const snap = async (path, name, text) => { await page.goto(`${base}${path}`); if (text) await expect(page.locator('main').getByText(text, { exact: false }).first()).toBeVisible(); await page.screenshot({ path: join(images, name), fullPage: false }); };
  await snap('/app', 'workbench.png', '总览');
  await snap('/app/resumes', 'resumes.png', seed.name);
  await snap(`/app/resumes/assemble?source=${seed.meta.id}`, 'assemble.png', '按原文生成');
  await snap(`/app/resumes/${seed.meta.id}/edit`, 'editor.png', '基本信息');
  await snap('/app/settings', 'settings.png', 'AI');
  await snap('/app/jds', 'jds.png', 'JD');
  await snap('/app/applications', 'applications.png', '投递');
  await snap('/app/data', 'backup.png', '备份');
  await snap('/app/help', 'extension-pair.png', '连接浏览器扩展');
  await page.goto(`${base}/app/jds/handoff?transport=desktop&handoffId=${sendResult.handoffId}`);
  await expect(page.getByRole('region', { name: '岗位正文全文' })).toContainText(payload.rawText);
  await page.screenshot({ path: join(images, 'handoff.png'), fullPage: false });
  await page.getByRole('button', { name: '保存到 JD 库', exact: true }).click();
  await expect(page.getByRole('heading', { name: '交接完成', exact: true })).toBeVisible();
  assert.equal((await ask('pending')).items.length, 0);
  const count = await page.evaluate(async () => new Promise((yes, no) => { const open = indexedDB.open('jdlens-business-v2'); open.onsuccess = () => { const db = open.result, tx = db.transaction('jds'), get = tx.objectStore('jds').getAll(); get.onsuccess = () => { db.close(); yes(get.result.length); }; get.onerror = () => no(get.error); }; open.onerror = () => no(open.error); }));
  assert.equal(count, 1);
  const repeat = await options.evaluate(p => chrome.runtime.sendMessage({ type: 'jdlens-ext/create-handoff', payload: p }), payload);
  assert.equal(repeat.ok, true); assert.equal((await ask('pending')).items.length, 0);
  // Render the unmodified popup document in a background tab. Chrome action popups
  // are not exposed as Playwright pages; keeping the job active preserves real extraction.
  const job = await context.newPage(); await job.goto('http://127.0.0.1:3106/job'); await job.bringToFront();
  const popupEvent = context.waitForEvent('page', { timeout: 10_000 });
  const cdp = await context.browser().newBrowserCDPSession();
  await cdp.send('Target.createTarget', { url: `${extensionOrigin}/popup.html`, background: true });
  const popup = await popupEvent;
  await expect(popup.locator('#view-preview')).toBeVisible();
  await popup.setViewportSize({ width: 360, height: 700 });
  await expect(popup.locator('#pv-raw')).toHaveValue(/岗位职责/u);
  await popup.locator('#pv-title').fill('前端工程师（示例）'); await popup.locator('#pv-company').fill('示例科技（合成）');
  await popup.screenshot({ path: join(images, 'extension-preview.png'), fullPage: true });
  await popup.locator('#pv-confirm').click();
  await expect(popup.locator('#view-sent')).toBeVisible();
  const incoming = (await ask('pending')).items;
  assert.equal(incoming.length, 1);
  await page.goto(`${base}/app/jds/handoff?transport=desktop&handoffId=${incoming[0].handoffId}`);
  await expect(page.getByRole('region', { name: '岗位正文全文' })).toContainText('岗位职责');
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await expect(page.getByRole('region', { name: '交接已取消', exact: true })).toBeVisible();
  assert.equal((await ask('pending')).items.length, 0);
  await writeFile(join(output, 'receipt.json'), JSON.stringify({ at: new Date().toISOString(), runtime: 'real Chromium MV3 + normal production Next + production gateway/inbox', installedElectron: false, rendererServiceWorkers: 'blocked for session-header harness', popupSurface: 'unmodified popup document in background tab', optionalPermissionAndPairUi: true, paired: true, writeOnly403: publicProbe, savedJdCount: count, repeatCreatedNoDraft: true, popupExtractSendCancel: true, syntheticOnly: true, images: 12 }, null, 2));
  console.log('Desktop extension runtime and guide screenshots: PASS');
} finally {
  await browser?.close(); await context?.close();
  gateway.closeAllConnections(); site.closeAllConnections();
  await Promise.all([new Promise(r => gateway.close(r)), new Promise(r => site.close(r))]);
}
