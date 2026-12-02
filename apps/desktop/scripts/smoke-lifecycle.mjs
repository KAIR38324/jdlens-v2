import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createServer, request } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

// Author instrumentation uses development Electron, never the fused release EXE.
// The production bootstrap and real resource modules are reused unchanged.
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repository = resolve(desktop, '../..');
const runtimeRoot = resolve(process.argv[2] ?? join(desktop, 'resources/runtime'));
const ownRequire = createRequire(join(desktop, 'package.json'));
const webRequire = createRequire(join(repository, 'apps/web/package.json'));
const testRequire = createRequire(webRequire.resolve('@playwright/test'));
const { _electron } = testRequire('playwright');
const executablePath = ownRequire('electron');
const environment = { SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, TMP: process.env.TMP };
const run = await mkdtemp(join(tmpdir(), 'JDLens-lifecycle-'));
const version = ownRequire('../../package.json').version;
const cases = [];
let active, blocker;
const exists = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
async function waitUntil(check, label, timeout = 8000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) { if (await check()) return; await delay(100); }
  throw Error(`Lifecycle deadline: ${label}`);
}
const reachable = () => new Promise(resolve_ => {
  const probe = request('http://127.0.0.1:31873/health/ready', { timeout: 500 }, response => { response.resume(); resolve_(true); });
  probe.on('error', () => resolve_(false)); probe.on('timeout', () => { probe.destroy(); resolve_(false); }); probe.end();
});
async function launch(name) {
  const profile = join(run, name); await mkdir(profile);
  const harness = join(profile, 'harness.cjs');
  await writeFile(harness, `const {runDesktop}=require(${JSON.stringify(join(desktop, 'dist/bootstrap.cjs'))});void runDesktop(${JSON.stringify({runtimeRoot,appData:profile,codeRoot:join(desktop,'dist'),version})});`);
  active = await _electron.launch({ executablePath, args: [harness], env: environment, timeout: 30000 });
  return { page: await active.firstWindow(), profile, harness };
}
const children = () => active.evaluate(({ app }) => app.getAppMetrics().filter(value => value.type === 'Utility' && /^JDLens (web|gateway)$/u.test(value.name)).map(value => ({pid:value.pid,name:value.name})));
async function close() { if (active) { const current = active; active = undefined; await current.close(); } }
try {
  assert.equal(await reachable(), false, 'Fixed desktop port is already in use; do not disturb its owner');
  const normal = await launch('normal');
  await normal.page.waitForURL('http://127.0.0.1:31873/', { timeout: 35000 });
  await normal.page.getByRole('link', { name: '立即开始', exact: true }).first().click();
  await normal.page.waitForURL('http://127.0.0.1:31873/app', { timeout: 15000 });
  const fixture = JSON.parse(await readFile(join(repository, 'packages/contracts/fixtures/v2/api-03/success.request.json'), 'utf8'));
  const upload = input => normal.page.evaluate(async input => {
    const data = new FormData();
    data.append('file', new Blob([Uint8Array.from(atob(input.contentBase64), value => value.charCodeAt(0))], {type:input.mediaType}), input.fileName);
    const response = await fetch('/api/v2/files/resumes:parse', {method:'POST',body:data});
    return {status:response.status,body:await response.text()};
  }, input);
  const parseResult = await upload(fixture);
  assert.equal(parseResult.status, 200, JSON.stringify(parseResult)); assert.match(parseResult.body, /Synthetic resume text/u);
  cases.push({name:'real-electron-utility-pdf-parser',result:'success'});
  const docx = JSON.parse(await readFile(join(repository, 'packages/contracts/fixtures/v2/api-03/valid-docx.request.json'), 'utf8'));
  const docxResult = await upload(docx);
  assert.equal(docxResult.status, 200, JSON.stringify(docxResult)); assert.ok(JSON.parse(docxResult.body).data.blocks.some(block => block.text.trim()));
  cases.push({name:'real-electron-utility-docx-parser',result:'success'});
  const apiRequire = createRequire(join(repository, 'apps/api/package.json'));
  const {PDFDocument,PDFName} = apiRequire('pdf-lib');
  const malicious = await PDFDocument.load(Buffer.from(fixture.contentBase64, 'base64'));
  malicious.catalog.set(PDFName.of('OpenAction'), malicious.context.obj({S:PDFName.of('JavaScript'),JS:'app.alert(1)'}));
  const maliciousResult = await upload({...fixture,fileName:'synthetic-active-content.pdf',contentBase64:Buffer.from(await malicious.save()).toString('base64')});
  assert.equal(JSON.parse(maliciousResult.body).error?.code, 'SECURITY_MALICIOUS_DOCUMENT', JSON.stringify(maliciousResult));
  cases.push({name:'actual-malicious-pdf-rejected',result:'success'});
  const font = join(runtimeRoot,'api/apps/api/node_modules/pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf');
  await rename(font,font+'.lifecycle-hidden');
  try { const missingFont=await upload(fixture);assert.equal(JSON.parse(missingFont.body).error?.code,'PARSE_FILE_CORRUPT',JSON.stringify(missingFont)); }
  finally { await rename(font+'.lifecycle-hidden',font); }
  cases.push({name:'missing-standard-font-fails-closed',result:'success'});
  const managed = await children(); assert.equal(managed.length, 2);
  const secondary = spawn(executablePath, [normal.harness], { env: environment, stdio: 'ignore', windowsHide: true });
  const secondaryExit = await Promise.race([new Promise(resolve_ => secondary.once('exit', code => resolve_(code))), delay(10000).then(() => { secondary.kill(); throw Error('Secondary instance did not exit'); })]);
  assert.equal(secondaryExit, 0); assert.equal((await children()).length, 2);
  await close(); await waitUntil(async () => !(await reachable()) && managed.every(child => !exists(child.pid)), 'normal quit');
  cases.push({name:'single-instance-and-normal-quit',profile:normal.profile,children:managed,result:'success'});

  const worker=join(runtimeRoot,'api/apps/api/node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs');
  await rename(worker,worker+'.lifecycle-hidden');
  try { const missingWorker=await launch('missing-worker');await missingWorker.page.waitForFunction(()=>document.body.textContent.includes('DESKTOP_RESOURCES_MISSING'),undefined,{timeout:15000});assert.equal((await children()).length,0);await close(); }
  finally { await rename(worker+'.lifecycle-hidden',worker); }
  cases.push({name:'missing-worker-blocks-workbench-before-fork',result:'success'});

  blocker = createServer((_req, res) => res.end('owned-conflict-fixture'));
  await new Promise((resolve_, reject) => { blocker.once('error', reject); blocker.listen(31873, '127.0.0.1', resolve_); });
  const conflict = await launch('conflict');
  await conflict.page.waitForFunction(() => document.body.textContent.includes('DESKTOP_PORT_IN_USE'), undefined, { timeout: 35000 });
  assert.equal(blocker.listening, true); assert.equal((await children()).length, 0);
  await close(); await new Promise(resolve_ => blocker.close(resolve_)); blocker = undefined;
  cases.push({name:'owned-port-conflict-fails-closed',profile:conflict.profile,result:'success'});

  const failure = await launch('child-exit');
  await failure.page.waitForURL('http://127.0.0.1:31873/', { timeout: 35000 });
  const failingChildren = await children();
  process.kill(failingChildren.find(child => child.name === 'JDLens web').pid);
  await failure.page.waitForFunction(() => document.body.textContent.includes('DESKTOP_SERVICE_EXITED'), undefined, { timeout: 15000 });
  await waitUntil(async () => !(await reachable()) && failingChildren.every(child => !exists(child.pid)), 'service failure');
  await close(); cases.push({name:'child-exit-closes-sibling-and-listener',profile:failure.profile,result:'success'});

  const abrupt = await launch('parent-exit');
  await abrupt.page.waitForURL('http://127.0.0.1:31873/', { timeout: 35000 });
  const orphans = await children(), launcherPid = active.process().pid;
  const mainPid = await active.evaluate(({app}) => app.getAppMetrics().find(value => value.type === 'Browser').pid);
  // On Windows Playwright can hold a launcher, distinct from the Browser PID.
  // Terminate only the application identity obtained from its own main process.
  process.kill(mainPid, 'SIGKILL'); active = undefined;
  await waitUntil(async () => !(await reachable()) && orphans.every(child => !exists(child.pid)), 'abrupt parent exit');
  cases.push({name:'abrupt-parent-exit-leaves-no-managed-service',profile:abrupt.profile,launcherPid,mainPid,children:orphans,result:'success'});
  const receipt = {gate:'author-development-electron-lifecycle',runtimeRoot,run,cases,productionExeUi:'NOT RUN by this command'};
  await mkdir(join(desktop, '.test-profiles'), {recursive:true});
  await writeFile(join(desktop, '.test-profiles/lifecycle-receipt.json'), JSON.stringify(receipt,null,2)+'\n');
  console.log(JSON.stringify(receipt));
} finally {
  await close();
  if (blocker) await new Promise(resolve_ => blocker.close(resolve_));
}
