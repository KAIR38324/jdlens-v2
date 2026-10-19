import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { UpdateController, type UpdateUI } from '../updates/controller.js';
import { UpdateCache } from '../updates/cache.js';
import { SnapshotUpdater } from '../updates/provider.js';
import { authenticate, parseConfig, type Candidate } from '../updates/manifest.js';
import { envelope, testConfig, testNow } from './updates-fixture.js';
async function fixture() {
    const temp = await mkdtemp(join(tmpdir(), 'JDLens-update-controller-')), config = parseConfig(testConfig); assert.ok(config.enabled);
    const cache = new UpdateCache(join(temp, 'JDLens-update-cache'), config, '2.0.0-alpha.0', () => testNow);
    await cache.initialize();
    const path = join(temp, 'app-update.yml'); await writeFile(path, 'updaterCacheDirName: JDLens-update-cache\n');
    let applies = 0, fetches = 0, downloadPrompts = 0, installPrompts = 0;
    let release: (() => void) | undefined;
    let delayed = false, installChoice = false;
    const notices: string[] = [];
    const writePayload = async (c: Candidate) => {
        await writeFile(join(cache.root, 'pending', c.manifest.artifact.name), 'fixture');
        await writeFile(join(cache.root, 'pending', 'update-info.json'), JSON.stringify({ fileName: c.manifest.artifact.name, sha512: c.manifest.artifact.sha512, isAdminRightsRequired: false }));
    };
    class ControlledSDK extends SnapshotUpdater {
        constructor(c: Candidate) { super(c, { version: '2.0.0-alpha.0', name: 'test', isPackaged: true, appUpdateConfigPath: path, userDataPath: temp, baseCachePath: temp, whenReady: async () => {}, quit() {}, relaunch() {}, onQuit() {} }); }
        override async downloadUpdate(): Promise<string[]> { if (delayed) await new Promise<void>(yes => { release = yes; }); await writePayload(this.candidate); return [join(cache.root, 'pending', this.candidate.manifest.artifact.name)]; }
        async apply() { applies++; return true; }
    }
    const ui: UpdateUI = { changed() {}, async askDownload() { downloadPrompts++; return true; }, async askInstall() { installPrompts++; return installChoice; }, notify(message) { notices.push(message); } };
    const make = () => new UpdateController(config, '2.0.0-alpha.0', cache, { ui, fetch: async () => { fetches++; return envelope(); }, create: candidate => ({ sdk: new ControlledSDK(candidate), networkOff() {} }), now: () => testNow });
    return { make, cache, notices, counters: () => ({ applies, fetches, downloadPrompts, installPrompts }), delay() { delayed = true; }, release() { release?.(); }, chooseInstall() { installChoice = true; }, writePayload, candidate: authenticate(envelope(), config, '2.0.0-alpha.0', testNow) };
}
test('workbench-ready automatic check downloads only after consent and installs only in a new process', async () => {
    const f = await fixture(), first = f.make();
    assert.equal(await first.startup(), 'continue');
    assert.equal(f.counters().fetches, 0);
    await first.workbenchReady();
    assert.equal(first.view.status, 'ready'); assert.equal(f.counters().applies, 0); assert.equal(f.counters().installPrompts, 0);
    first.close(); assert.equal(f.counters().applies, 0);
    const later = f.make(); assert.equal(await later.startup(), 'continue');
    assert.equal(f.counters().installPrompts, 1); assert.equal(f.counters().applies, 0);
    await later.workbenchReady(); assert.equal(f.counters().fetches, 1); later.close();
    f.chooseInstall(); const next = f.make(); assert.equal(await next.startup(), 'installing');
    assert.equal(f.counters().applies, 1); await next.workbenchReady(); assert.equal(f.counters().fetches, 1);
});
test('cancellation wins against late download completion and concurrent clicks', async () => {
    const f = await fixture(), controller = f.make(); await controller.startup();
    // Suppress this test's automatic check; manual checking exercises the same operation.
    await f.cache.reserveAutomaticCheck(); await controller.workbenchReady(); f.delay();
    const one = controller.check(false), two = controller.check(false);
    while (controller.view.status !== 'downloading') await new Promise<void>(yes => setTimeout(yes, 1));
    controller.cancel(); f.release(); await Promise.all([one, two]);
    assert.equal(f.counters().fetches, 1); assert.equal(f.counters().applies, 0);
    assert.equal(await f.cache.startup(), undefined); assert.equal(f.notices.length, 0);
    controller.close();
});
