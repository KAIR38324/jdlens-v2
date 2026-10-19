import assert from 'node:assert/strict';
import test from 'node:test';
test('bundled update runtime refuses unresolved third-party imports and disabled safety fuses', async () => {
    const noticesURL = new URL('../../scripts/updater-notices.mjs', import.meta.url).href;
    const provenanceURL = new URL('../../scripts/package-provenance.mjs', import.meta.url).href;
    const { checkBundle } = await import(noticesURL) as { checkBundle(value: unknown): void };
    const { checkFuses } = await import(provenanceURL) as { checkFuses(value: unknown): void };
    checkBundle({ outputs: { main: { imports: [{ path: 'electron', external: true }, { path: 'node:fs', external: true }] } } });
    assert.throws(() => checkBundle({ outputs: { main: { imports: [{ path: 'electron-updater', external: true }] } } }), /Unbundled/u);
    const fuses = { version: '1', runAsNode: false, nodeOptions: false, inspect: false, asarIntegrity: true, onlyAsar: true, fileProtocolPrivileges: false };
    checkFuses(fuses);
    for (const key of ['runAsNode', 'nodeOptions', 'inspect', 'asarIntegrity', 'onlyAsar', 'fileProtocolPrivileges']) assert.throws(() => checkFuses({ ...fuses, [key]: !fuses[key as keyof typeof fuses] }), /fuse/u);
});
