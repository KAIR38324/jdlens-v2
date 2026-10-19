import assert from 'node:assert/strict';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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
test('package provenance queries its own clean source even with mixed-case Windows Git redirects', async () => {
    const temp = await mkdtemp(join(tmpdir(), 'JDLens-provenance-git-'));
    const cleanEnv = { ...process.env };
    for (const key of Object.keys(cleanEnv)) if (/^GIT_/iu.test(key)) delete cleanEnv[key];
    const git = (cwd: string, ...args: string[]) => execFileSync('git', ['-C', cwd, ...args], { env: cleanEnv, encoding: 'utf8' }).trim();
    async function repository(name: string) {
        const root = join(temp, name); await mkdir(root); git(root, 'init', '--quiet');
        await writeFile(join(root, 'source.txt'), name); git(root, 'add', 'source.txt');
        git(root, '-c', 'user.name=JDLens test', '-c', 'user.email=fixture@invalid.test', 'commit', '--quiet', '-m', name);
        return { root, head: git(root, 'rev-parse', 'HEAD') };
    }
    const owned = await repository('owned'), redirected = await repository('redirected');
    const module = new URL('../../scripts/package-provenance.mjs', import.meta.url).href;
    const script = `import {sourceIdentity} from ${JSON.stringify(module)};console.log(sourceIdentity(${JSON.stringify(owned.root)}));`;
    const query = (env: NodeJS.ProcessEnv) => execFileSync(process.execPath, ['--input-type=module', '-e', script], { env, encoding: 'utf8' }).trim();
    assert.equal(query(cleanEnv), owned.head);
    assert.notEqual(owned.head, redirected.head);
    assert.equal(query({ ...cleanEnv, GiT_DIR: join(redirected.root, '.git'), GiT_WORK_TREE: redirected.root }), owned.head);
});
