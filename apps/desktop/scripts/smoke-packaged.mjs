import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFile, lstat, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyRuntime } from '../dist/resources.mjs';
import { verifyFuses } from './verify-fuses.mjs';
import { verifyDomainRuntime } from './verify-domain-runtime.mjs';
import { verifyLocalUpdateConfig } from '../dist/update-config.mjs';
import { parseConfig } from '../dist/update-protocol.mjs';

// This gate inspects the unchanged production payload. Actual installed UI and
// upgrade acceptance are separate Windows runs, never inferred from this gate.
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arguments_ = process.argv.slice(2).filter(value => value !== '--');
assert.ok(arguments_.every(value => value === '--verify-only'), 'Only --verify-only is supported');
const application = join(desktop, 'release/win-unpacked');
const expected = JSON.parse(await readFile(join(desktop, '../../package.json'), 'utf8'));
const ownRequire = createRequire(import.meta.url);
const builderRequire = createRequire(ownRequire.resolve('electron-builder'));
const libraryRequire = createRequire(builderRequire.resolve('app-builder-lib'));
const asar = libraryRequire('@electron/asar');
const archive = join(application, 'resources/app.asar');
const resourceRoot=join(application,'resources');
assert.deepEqual((await readdir(resourceRoot)).sort(),['app.asar','app-update.yml','runtime','updater-components.json','updater-notices.txt'].sort());
await verifyLocalUpdateConfig(resourceRoot,parseConfig(JSON.parse(await readFile(join(desktop,'update-config.json'),'utf8'))));
const updateComponents=JSON.parse(await readFile(join(resourceRoot,'updater-components.json'),'utf8'));
assert.equal(updateComponents.format,'jdlens-updater-components/v1');
assert.ok(updateComponents.components.some(component=>component.name==='electron-updater'&&component.version==='6.8.10'&&component.bundled===true));
const updateNotices=await readFile(join(resourceRoot,'updater-notices.txt'));
assert.equal(updateNotices.length,updateComponents.notices.bytes);
assert.equal(createHash('sha256').update(updateNotices).digest('hex'),updateComponents.notices.sha256);
for(const component of updateComponents.components){
  assert.ok(component.licenses.length>0);
  for(const license of [...component.licenses,...(component.licenseMetadata?[component.licenseMetadata]:[])]){
    const marker=Buffer.from(`===== ${component.name}@${component.version}/${license.name} =====\n`);
    const offset=updateNotices.indexOf(marker);assert.ok(offset>=0,`Missing updater notice ${component.name}/${license.name}`);
    const text=updateNotices.subarray(offset+marker.length,offset+marker.length+license.bytes);
    assert.equal(createHash('sha256').update(text).digest('hex'),license.sha256);
  }
}
const packageManifest = JSON.parse(asar.extractFile(archive, 'package.json').toString('utf8'));
assert.equal(packageManifest.version, expected.version);
assert.equal(packageManifest.main, 'dist/main.cjs');
const allowed = new Set(['/dist', '/dist/main.cjs', '/dist/preload.cjs', '/dist/web-service.mjs', '/dist/gateway-service.mjs', '/package.json']);
for (const file of asar.listPackage(archive)) assert.ok(allowed.has(file.replaceAll('\\', '/')), `Unexpected application archive entry: ${file}`);
for (const file of allowed) if (file !== '/dist') assert.ok(asar.extractFile(archive, file.slice(1)).length > 0);
for (const file of ['LICENSE.electron.txt', 'LICENSES.chromium.html']) assert.ok((await lstat(join(application, file))).size > 0);
const runtime = join(application, 'resources/runtime');
await verifyRuntime(runtime, expected.version, true);
await verifyDomainRuntime(join(runtime, 'api/apps/api'));
const notices = await readFile(join(runtime, 'THIRD-PARTY-NOTICES.txt'), 'utf8');
for (const file of ['next/LICENSE.md', 'react/LICENSE', 'react-dom/LICENSE', 'styled-jsx/license.md', '@swc/helpers/LICENSE']) assert.ok(notices.toLowerCase().includes(`web/node_modules/${file}`.toLowerCase()), `Missing production license: ${file}`);
assert.ok(notices.includes('LICENSE_FOXIT'), 'Missing PDF.js standard font license');
assert.ok(notices.includes('/OFL.txt'), 'Missing Noto font license');
assert.ok(notices.includes('/pdfjs-dist/NOTICE.jdlens'), 'Missing PDF.js modification notice');
const components = JSON.parse(await readFile(join(runtime, 'components.json'), 'utf8'));
const pdfjs = components.components.find(component => component.name === 'pdfjs-dist');
assert.equal(pdfjs.modified, true);
assert.equal(pdfjs.patch.path, 'api/apps/api/node_modules/pdfjs-dist/JDLENS-ELECTRON-UTILITY.patch');
assert.equal(pdfjs.patch.sha256, createHash('sha256').update(await readFile(join(runtime, pdfjs.patch.path))).digest('hex'));
const fuses = await verifyFuses(join(application, 'JDLens.exe'));
console.log(JSON.stringify({gate:'packaged-payload',version:expected.version,application,archive:'production-entry-allowlist',resources:'full-hash-verified',licenses:'runtime-and-electron',fuses,installedUi:'NOT RUN by this command'}));
