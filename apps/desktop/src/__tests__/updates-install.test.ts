import assert from 'node:assert/strict';
import test from 'node:test';
import { EventEmitter } from 'node:events';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { StartupUpdater } from '../updates/nsis-updater.js';
import { UpdateCache } from '../updates/cache.js';
import { authenticate, parseConfig } from '../updates/manifest.js';
import { envelope, testConfig, testNow } from './updates-fixture.js';
test('startup creation failures stay in the current app and never fall back to elevation or shell', async () => {
    for (const code of ['EACCES', 'UNKNOWN', 'ENOENT']) {
        const temp = await mkdtemp(join(tmpdir(), 'JDLens-update-spawn-test-')), root = join(temp, 'JDLens-update-cache');
        const config = parseConfig(testConfig); assert.ok(config.enabled);
        const candidate = authenticate(envelope(), config, '2.0.0-alpha.0', testNow);
        const cache = new UpdateCache(root, config, '2.0.0-alpha.0', () => testNow); await cache.initialize(); await cache.accept(candidate); await cache.prepareDownload(candidate);
        await writeFile(join(root, 'pending', candidate.manifest.artifact.name), 'fixture');
        await writeFile(join(root, 'pending', 'update-info.json'), JSON.stringify({ fileName: candidate.manifest.artifact.name, sha512: candidate.manifest.artifact.sha512, isAdminRightsRequired: false }));
        await cache.complete(candidate);
        const configPath = join(temp, 'app-update.yml'); await writeFile(configPath, 'updaterCacheDirName: JDLens-update-cache\n');
        let quits = 0, calls = 0;
        const updater = new StartupUpdater(candidate, cache, config, { version: '2.0.0-alpha.0', name: 'JDLens', isPackaged: true, appUpdateConfigPath: configPath, userDataPath: temp, baseCachePath: temp, whenReady: async () => {}, quit() { quits++; }, relaunch() {}, onQuit() {} }, (path, args) => {
            calls++; assert.equal(path, join(root, 'pending', candidate.manifest.artifact.name)); assert.deepEqual(args, ['--updated', '/S']);
            if (code === 'EACCES') throw Object.assign(Error('denied'), { code });
            const child = Object.assign(new EventEmitter(), { pid: undefined, unref() {} });
            setImmediate(() => child.emit('error', Object.assign(Error('not created'), { code }))); return child;
        }, () => testNow);
        assert.equal((await updater.checkForUpdates())?.isUpdateAvailable, true);
        await updater.downloadUpdate();
        assert.equal(await updater.apply(), false); assert.equal(await updater.apply(), false);
        await new Promise<void>(resolve => setImmediate(resolve));
        assert.equal(calls, 1); assert.equal(quits, 0);
    }
});
