import assert from 'node:assert/strict';
import test from 'node:test';
import { desktopPage, startupBackground } from '../startup-page.js';

function render(code: string, version = '2.0.0') {
  const url = desktopPage(code, version);
  assert.ok(url.startsWith('data:text/html;charset=utf-8,'));
  return decodeURIComponent(url.slice(url.indexOf(',') + 1));
}

test('the first frame is self-contained and motion is an opt-in enhancement', () => {
  const html = render('STARTING');
  assert.ok(html.includes(startupBackground));
  assert.match(html, /role="status">正在启动本机工作台/);
  assert.match(html, /<footer>v2\.0\.0<\/footer>/);
  assert.match(html, /default-src 'none'; style-src 'unsafe-inline'/);
  assert.doesNotMatch(html, /<script|https?:|src=|<progress|aria-valuenow/);
  assert.doesNotMatch(html, /gradient\s*\(|<(?:radial|linear)gradient\b/i);
  assert.match(html, /prefers-reduced-motion: no-preference/);
  assert.match(html, /<svg [^>]+aria-hidden="true"/);
});

test('startup failures immediately replace all loading cues with actionable, escaped text', () => {
  const conflict = render('DESKTOP_PORT_IN_USE');
  assert.match(conflict, /role="alert"/);
  assert.match(conflict, /DESKTOP_PORT_IN_USE/);
  assert.match(conflict, /31873/);
  assert.match(conflict, /不要删除本地资料/);
  assert.doesNotMatch(conflict, /role="status"|<svg|正在启动/);
  const failure = render('a<b>&', '0.0.0<script>');
  assert.match(failure, /a&lt;b&gt;&amp;/);
  assert.match(failure, /已保存的资料仍保留在本机/);
  assert.doesNotMatch(failure, /<script>|<b>|<svg/);
});
