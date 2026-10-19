import assert from 'node:assert/strict';
import test from 'node:test';
import { createRequire } from 'node:module';

test('reviewed updater runtime is available at the desktop boundary', () => {
    const require = createRequire(import.meta.url);
    let version: string | undefined;
    try { version = (require('electron-updater/package.json') as { version: string }).version; }
    catch { /* absent before the update dependency is introduced */ }
    assert.equal(version, '6.8.10');
});
