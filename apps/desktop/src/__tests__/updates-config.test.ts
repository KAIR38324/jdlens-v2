import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, writeFile, link, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyLocalUpdateConfig } from '../updates/config.js';
import { localUpdateConfig, parseConfig } from '../updates/manifest.js';
test('SDK disk config must be the fixed ordinary cache and publisher policy before SDK reads it', async () => {
    const root = await mkdtemp(join(tmpdir(), 'JDLens-update-config-')), config = parseConfig({ enabled: false });
    const file = join(root, 'app-update.yml'); await writeFile(file, localUpdateConfig(config));
    await verifyLocalUpdateConfig(root, config);
    for (const yaml of ['updaterCacheDirName: ../../elsewhere\n', 'updaterCacheDirName: JDLens-update-cache\npublisherName: other\n', localUpdateConfig(config) + 'url: https://evil.test/\n']) {
        await writeFile(file, yaml); await assert.rejects(verifyLocalUpdateConfig(root, config), /UPDATE_CONFIG/u);
    }
    await unlink(file); const outside = join(root, '..', 'other-' + Date.now() + '.yml'); await writeFile(outside, localUpdateConfig(config));
    await link(outside, file); await assert.rejects(verifyLocalUpdateConfig(root, config), /UPDATE_CONFIG/u);
});
