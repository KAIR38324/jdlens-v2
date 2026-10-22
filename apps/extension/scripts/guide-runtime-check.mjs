import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
const repo = resolve(import.meta.dirname, '../../..');
const require = createRequire(resolve(repo, 'apps/web/package.json'));
const { chromium } = require('@playwright/test');
const { unzipSync } = require('fflate');
const guide = resolve(repo, 'apps/web/public/guide');
const output = resolve(repo, 'temp/desktop-extension-delivery');
await mkdir(output, { recursive: true });
const zipped = unzipSync(await readFile(join(output, 'JDLens-扩展与入门.zip')));
for (const browser of ['chrome', 'edge']) {
  const manifest = JSON.parse(new TextDecoder().decode(zipped[`extensions/${browser}/manifest.json`]));
  assert.equal(manifest.manifest_version, 3);
  assert.deepEqual(manifest.permissions.toSorted(), ['activeTab', 'alarms', 'scripting', 'storage']);
  assert.ok(!manifest.host_permissions?.length);
}
const browser = await chromium.launch({ channel: 'chromium', headless: true });
try {
  const context = await browser.newContext({ offline: true, viewport: { width: 1280, height: 900 } });
  const page = await context.newPage(), errors = [], remote = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/u.test(request.url())) remote.push(request.url()); });
  await page.goto(pathToFileURL(join(guide, 'index.html')).href);
  await page.waitForLoadState('load');
  const inspected = await page.evaluate(() => ({
    title: document.title,
    images: [...document.images].map(image => ({ path: image.getAttribute('src').replace(/^\.\//u, ''), loaded: image.complete && image.naturalWidth > 0 })),
    missingAnchors: [...document.querySelectorAll('a[href^="#"]')].filter(link => !document.getElementById(link.hash.slice(1))).map(link => link.hash),
    styled: getComputedStyle(document.querySelector('.layout')).display === 'grid',
  }));
  assert.equal(inspected.images.length, 12);
  assert.ok(inspected.images.every(item => item.loaded));
  assert.deepEqual(inspected.missingAnchors, []); assert.equal(inspected.styled, true);
  for (const name of ['index.html', 'style.css', ...inspected.images.map(image => image.path)]) {
    assert.deepEqual(Buffer.from(zipped[name]), await readFile(join(guide, name)), `Bundle mismatch: ${name}`);
  }
  await page.screenshot({ path: join(output, 'guide-desktop.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.screenshot({ path: join(output, 'guide-mobile.png') });
  await page.emulateMedia({ media: 'print' });
  assert.equal(await page.locator('nav').evaluate(node => getComputedStyle(node).position), 'static');
  assert.deepEqual(errors, []); assert.deepEqual(remote, []);
  await writeFile(join(output, 'guide-runtime-receipt.json'), JSON.stringify({ at: new Date().toISOString(), offlineFile: true, ...inspected, bundleIdentical: true, chromeEdgeManifest: true, mobileNoOverflow: true, printNavigationStatic: true, remoteRequests: remote.length }, null, 2));
  console.log('Offline guide, 12 images, anchors, mobile, print and ZIP: PASS');
} finally { await browser.close(); }
