import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { mkdtemp, mkdir, writeFile, readFile, symlink, chmod, lstat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { authenticate, parseConfig } from '../updates/manifest.js';

const desktop = resolve(fileURLToPath(new URL('../..', import.meta.url)));
const cli = join(desktop, 'scripts/update-release.mjs');
const load = () => import(pathToFileURL(cli).href);
const digest = (bytes: Uint8Array | string, algorithm = 'sha256', encoding: 'hex' | 'base64' = 'hex') => createHash(algorithm).update(bytes).digest(encoding);
function git(root: string, args: string[]) {
    const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', windowsHide: true });
    assert.equal(result.status, 0, result.stderr); return result.stdout.trim();
}
async function fixture() {
    // Synthetic provenance exercises owner CLI validation only: no executable is run,
    // and this fixture is never evidence for a real package.mjs/fresh NSIS build.
    const outer = await mkdtemp(join(tmpdir(), 'jdlens-release-test-')), root = join(outer, 'repository');
    const release = join(root, 'apps/desktop/release'), resources = join(release, 'win-unpacked/resources');
    await mkdir(join(resources, 'runtime'), { recursive: true });
    const pair = generateKeyPairSync('ed25519'), privateKey = join(outer, 'ephemeral-key.pem');
    await writeFile(privateKey, pair.privateKey.export({ format: 'pem', type: 'pkcs8' }), { mode: 0o600 });
    const config = { enabled: true, httpsBase: 'https://updates.example.invalid/jdlens/', channel: 'alpha', trustedKeys: [{ id: 'ephemeral', pem: pair.publicKey.export({ format: 'pem', type: 'spki' }).toString() }], publisherNames: [] };
    const version = '2.0.0-alpha.1', name = `JDLens-${version}-x64-Setup.exe`;
    const setup = Buffer.from('ONLY-SYNTHETIC-NONEXECUTABLE-NSIS-FIXTURE'), asar = Buffer.from('ONLY-SYNTHETIC-ASAR');
    const payload = Buffer.from('ONLY-SYNTHETIC-RUNTIME');
    const manifest = JSON.stringify({ format: 'jdlens-runtime/v1', version, files: [{ path: 'payload.txt', bytes: payload.length, sha256: digest(payload) }] });
    const components = JSON.stringify({ format: 'jdlens-components/v1', components: [] });
    const updater = JSON.stringify({ format: 'ONLY-SYNTHETIC-UPDATER-COMPONENTS', components: [] });
    await writeFile(join(root, 'package.json'), JSON.stringify({ name: 'synthetic-release-fixture', version }));
    await writeFile(join(root, 'pnpm-lock.yaml'), 'ONLY-SYNTHETIC-LOCK\n');
    await writeFile(join(root, '.gitignore'), 'apps/desktop/release/\n');
    await writeFile(join(root, 'README.md'), 'Synthetic owner-tool input, not a release package.\n');
    await writeFile(join(root, 'apps/desktop/update-config.json'), JSON.stringify(config));
    await writeFile(join(release, name), setup);
    await writeFile(join(resources, 'app.asar'), asar);
    await writeFile(join(resources, 'runtime/payload.txt'), payload);
    await writeFile(join(resources, 'runtime/resources-manifest.json'), manifest);
    await writeFile(join(resources, 'runtime/components.json'), components);
    await writeFile(join(resources, 'runtime/THIRD-PARTY-NOTICES.txt'), 'synthetic licenses');
    await writeFile(join(resources, 'updater-components.json'), updater);
    // Actual pinned @electron/fuses parser reads this synthetic wire. This is not a PE.
    await writeFile(join(release, 'win-unpacked/JDLens.exe'), Buffer.concat([Buffer.from('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX'), Buffer.from([1, 8, 48, 48, 48, 48, 49, 49, 48, 48])]));
    git(root, ['init', '-q']); git(root, ['add', '.']);
    git(root, ['-c', 'user.name=Synthetic CLI Test', '-c', 'user.email=synthetic@example.invalid', 'commit', '-qm', 'test: synthetic release fixture']);
    const provenance = { format: 'jdlens-desktop-provenance/v1', sourceHead: git(root, ['rev-parse', 'HEAD']), sourceClean: true, buildMode: 'fresh-default', productVersion: version, lockSha256: digest(await readFile(join(root, 'pnpm-lock.yaml'))), updateConfigSha256: digest(JSON.stringify(config)), setup: { name, bytes: setup.length, sha256: digest(setup), sha512: digest(setup, 'sha512', 'base64') }, asar: { bytes: asar.length, sha256: digest(asar) }, runtimeManifestSha256: digest(manifest), runtimeComponentsSha256: digest(components), updaterComponentsSha256: digest(updater), fuses: { version: '1', runAsNode: false, nodeOptions: false, inspect: false, asarIntegrity: true, onlyAsar: true, fileProtocolPrivileges: false }, smoke: { native: 0 }, builtAtUtc: new Date().toISOString() };
    const receipt = join(release, 'update-provenance.json');
    await writeFile(receipt, JSON.stringify(provenance));
    return { outer, root, release, resources, config, version, name, setup, privateKey, receipt, provenance, out: join(outer, 'publish'), prepared: join(outer, 'publish/prepared-release.json') };
}
const dates = () => ({ sequence: '1', publishedAt: new Date(Date.now() - 1000).toISOString(), expiresAt: new Date(Date.now() + 86400000).toISOString() });

test('keygen writes only a new outside-Git key pair and CLI never prints private material', async () => {
    const { keygen } = await load(), f = await fixture(), target = join(f.outer, 'new-key.pem');
    const result = spawnSync(process.execPath, [cli, 'keygen', '--out', target], { encoding: 'utf8', windowsHide: true });
    assert.equal(result.status, 0, result.stderr);
    assert.match(await readFile(target, 'utf8'), /BEGIN PRIVATE KEY/u);
    assert.match(await readFile(`${target}.pub`, 'utf8'), /BEGIN PUBLIC KEY/u);
    assert.doesNotMatch(result.stdout + result.stderr, /BEGIN PRIVATE KEY|MC4CAQ/u);
    await assert.rejects(keygen(target), /UPDATE_RELEASE_EXISTS/u);
    await assert.rejects(keygen(join(f.root, 'private.pem')), /UPDATE_RELEASE_GIT_PATH/u);
    await assert.rejects(keygen(join(f.root, '.git/private.pem')), /UPDATE_RELEASE_GIT_PATH/u);
    const linked = join(f.outer, 'linked'); await symlink(f.root, linked, 'junction');
    await assert.rejects(keygen(join(linked, 'private.pem')), /UPDATE_RELEASE_PATH/u);
});

test('real CLI refuses inside-Git keys despite inherited Git discovery and repository redirects', async t => {
    const f = await fixture(), nested = join(f.root, 'nested'); await mkdir(nested);
    for (const [name, overrides] of [
        ['ceiling', { GIT_CEILING_DIRECTORIES: f.root }],
        ['redirect', { GIT_DIR: join(f.outer, 'not-a-git-directory'), GIT_WORK_TREE: f.outer }],
    ] as const) await t.test(name, async () => {
        const target = join(nested, `${name}.pem`);
        const result = spawnSync(process.execPath, [cli, 'keygen', '--out', target], { encoding: 'utf8', windowsHide: true, env: { ...process.env, ...overrides } });
        assert.equal(result.status, 1, `Git override ${name} must not authorize key creation`);
        assert.match(result.stderr, /UPDATE_RELEASE_GIT_PATH/u);
        assert.equal(await lstat(target).catch(() => null), null);
        assert.equal(await lstat(`${target}.pub`).catch(() => null), null);
        assert.doesNotMatch(result.stdout + result.stderr, /BEGIN PRIVATE KEY/u);
    });
});

test('source identity Git reads use the fixed root despite inherited GIT_DIR and GIT_WORK_TREE', async () => {
    const source = await fixture(), redirected = await fixture();
    const script = "const {git}=await import(process.argv[1]);process.stdout.write(JSON.stringify({head:git(process.argv[2],['rev-parse','HEAD']),status:git(process.argv[2],['status','--porcelain']),gitDir:process.env.GIT_DIR,ceiling:process.env.GIT_CEILING_DIRECTORIES}));";
    const result = spawnSync(process.execPath, ['--input-type=module', '--eval', script, pathToFileURL(join(desktop, 'scripts/update-release-provenance.mjs')).href, source.root], { encoding: 'utf8', windowsHide: true, env: { ...process.env, GIT_DIR: join(redirected.root, '.git'), GIT_WORK_TREE: redirected.root, GIT_CEILING_DIRECTORIES: source.root } });
    assert.equal(result.status, 0, result.stderr);
    const actual = JSON.parse(result.stdout);
    assert.equal(actual.head, source.provenance.sourceHead);
    assert.notEqual(actual.head, redirected.provenance.sourceHead);
    assert.equal(actual.status, '');
    assert.equal(actual.gitDir, join(redirected.root, '.git'));
    assert.equal(actual.ceiling, source.root);
});

test('real CLI fails closed when Git cannot start or discovery metadata is invalid', async t => {
    const f = await fixture(), nested = join(f.root, 'nested'); await mkdir(nested);
    await t.test('missing Git on the child PATH', async () => {
        const systemPath = process.platform === 'win32' ? join(process.env.SystemRoot ?? 'C:/Windows', 'System32') : join(f.outer, 'empty-path');
        if (process.platform !== 'win32') await mkdir(systemPath);
        const env = { ...Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toLowerCase() !== 'path')), PATH: systemPath };
        const discovery = spawnSync('git', ['-C', nested, 'rev-parse', '--absolute-git-dir'], { env, encoding: 'utf8', windowsHide: true });
        assert.equal(discovery.status, null);
        assert.equal((discovery.error as NodeJS.ErrnoException | undefined)?.code, 'ENOENT');
        const target = join(nested, 'no-git.pem');
        const result = spawnSync(process.execPath, [cli, 'keygen', '--out', target], { env, encoding: 'utf8', windowsHide: true });
        assert.equal(result.status, 1, 'missing Git must not authorize a key inside a real repository');
        assert.match(result.stderr, /UPDATE_RELEASE_GIT_DISCOVERY/u);
        assert.equal(await lstat(target).catch(() => null), null);
        assert.equal(await lstat(`${target}.pub`).catch(() => null), null);
    });
    await t.test('real Git reports invalid repository metadata', async () => {
        const invalid = join(f.outer, 'invalid-repository'), child = join(invalid, 'nested'); await mkdir(child, { recursive: true });
        await writeFile(join(invalid, '.git'), 'gitdir: ../missing-git-metadata\n');
        const discovery = spawnSync('git', ['-C', child, 'rev-parse', '--absolute-git-dir'], { encoding: 'utf8', windowsHide: true });
        assert.equal(discovery.status, 128);
        const target = join(child, 'invalid-metadata.pem');
        const result = spawnSync(process.execPath, [cli, 'keygen', '--out', target], { encoding: 'utf8', windowsHide: true });
        assert.equal(result.status, 1, 'abnormal Git discovery must not authorize a key');
        assert.match(result.stderr, /UPDATE_RELEASE_GIT_DISCOVERY/u);
        assert.equal(await lstat(target).catch(() => null), null);
        assert.equal(await lstat(`${target}.pub`).catch(() => null), null);
    });
});

test('synthetic fixed provenance prepares immutable bytes and signs a protocol-authentic envelope', async () => {
    const { prepareRelease, signRelease } = await load(), f = await fixture();
    await prepareRelease({ root: f.root, receipt: f.receipt, out: f.out });
    assert.deepEqual(await readFile(join(f.out, 'releases', f.version, f.name)), f.setup);
    await signRelease({ root: f.root, prepared: f.prepared, privateKey: f.privateKey, keyId: 'ephemeral', ...dates() });
    const envelope = await readFile(join(f.out, 'channels/alpha.json'));
    const accepted = authenticate(envelope, parseConfig(f.config), '2.0.0-alpha.0');
    assert.equal(accepted.manifest.version, f.version);
    assert.equal(accepted.manifest.artifact.sha512, digest(f.setup, 'sha512', 'base64'));
    const listing = JSON.parse(await readFile(join(f.out, 'upload-manifest.json'), 'utf8'));
    assert.equal(listing.files.length, 2);
    assert.doesNotMatch(JSON.stringify(listing), /PRIVATE KEY|ephemeral-key\.pem/u);
    await assert.rejects(prepareRelease({ root: f.root, receipt: f.receipt, out: f.out }), /UPDATE_RELEASE_EXISTS/u);
    await assert.rejects(signRelease({ root: f.root, prepared: f.prepared, privateKey: f.privateKey, keyId: 'ephemeral', ...dates() }), /UPDATE_RELEASE_EXISTS/u);
});

test('receipt claims for stale, dirty, partial, failed-smoke and different bytes are rejected before output', async () => {
    const { prepareRelease } = await load(), f = await fixture();
    const mutations = [
        { sourceHead: '0'.repeat(40) }, { sourceClean: false }, { buildMode: 'reused-stage' },
        { productVersion: '2.0.0-alpha.2' }, { smoke: { native: 1 } }, { lockSha256: '0'.repeat(64) },
        { updateConfigSha256: '0'.repeat(64) }, { asar: { bytes: 2, sha256: '0'.repeat(64) } },
        { setup: { ...f.provenance.setup, bytes: 2 } }, { runtimeManifestSha256: '0'.repeat(64) },
        { fuses: { ...f.provenance.fuses, runAsNode: true } }, { unexpectedFile: '../outside.exe' },
    ];
    for (const [index, patch] of mutations.entries()) {
        await writeFile(f.receipt, JSON.stringify({ ...f.provenance, ...patch }));
        await assert.rejects(prepareRelease({ root: f.root, receipt: f.receipt, out: `${f.out}-${index}` }), /UPDATE_RELEASE_/u);
    }
    await writeFile(f.receipt, JSON.stringify(f.provenance));
    for (const path of [join(f.release, f.name), join(f.resources, 'app.asar'), join(f.resources, 'runtime/payload.txt')]) {
        const original = await readFile(path); await writeFile(path, Buffer.concat([original, Buffer.from('tampered')]));
        await assert.rejects(prepareRelease({ root: f.root, receipt: f.receipt, out: f.out }), /UPDATE_RELEASE_/u);
        await writeFile(path, original);
    }
    const executable = join(f.release, 'win-unpacked/JDLens.exe'), wire = await readFile(executable), changed = Buffer.from(wire);
    changed[Buffer.byteLength('dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX') + 2] = 49;
    await writeFile(executable, changed);
    await assert.rejects(prepareRelease({ root: f.root, receipt: f.receipt, out: f.out }), /UPDATE_RELEASE_FUSES/u);
    await writeFile(executable, wire);
    await writeFile(join(f.resources, 'runtime/extra.exe'), 'outside manifest');
    await assert.rejects(prepareRelease({ root: f.root, receipt: f.receipt, out: f.out }), /UPDATE_RELEASE_RUNTIME/u);
});

test('changed source, arbitrary receipt, inside-Git output and linked payload are refused', async () => {
    const { prepareRelease } = await load(), f = await fixture();
    await assert.rejects(prepareRelease({ root: f.root, receipt: join(f.outer, 'forged.json'), out: f.out }), /UPDATE_RELEASE_RECEIPT/u);
    await assert.rejects(prepareRelease({ root: f.root, receipt: f.receipt, out: join(f.root, 'publish') }), /UPDATE_RELEASE_GIT_PATH/u);
    await writeFile(join(f.root, 'README.md'), 'dirty source');
    await assert.rejects(prepareRelease({ root: f.root, receipt: f.receipt, out: f.out }), /UPDATE_RELEASE_SOURCE/u);
    git(f.root, ['add', 'README.md']); git(f.root, ['-c', 'user.name=Synthetic CLI Test', '-c', 'user.email=synthetic@example.invalid', 'commit', '-qm', 'test: changed source']);
    await assert.rejects(prepareRelease({ root: f.root, receipt: f.receipt, out: f.out }), /UPDATE_RELEASE_SOURCE/u);
    const linked = await fixture(), target = join(linked.resources, 'runtime');
    const fs = await import('node:fs/promises'), preserved = join(linked.outer, 'preserved-runtime');
    await fs.rename(target, preserved); await symlink(preserved, target, 'junction');
    await assert.rejects(prepareRelease({ root: linked.root, receipt: linked.receipt, out: linked.out }), /UPDATE_RELEASE_PATH/u);
});

test('disabled configuration and unconfigured signing keys cannot create a release', async () => {
    const { prepareRelease, signRelease } = await load(), f = await fixture();
    await prepareRelease({ root: f.root, receipt: f.receipt, out: f.out });
    await assert.rejects(signRelease({ root: f.root, prepared: f.prepared, privateKey: f.privateKey, keyId: 'unknown', ...dates() }), /UPDATE_RELEASE_KEY/u);
    const other = generateKeyPairSync('ed25519'), wrong = join(f.outer, 'wrong.pem');
    await writeFile(wrong, other.privateKey.export({ format: 'pem', type: 'pkcs8' }), { mode: 0o600 });
    await assert.rejects(signRelease({ root: f.root, prepared: f.prepared, privateKey: wrong, keyId: 'ephemeral', ...dates() }), /UPDATE_RELEASE_KEY/u);
    await writeFile(join(f.root, 'apps/desktop/update-config.json'), '{"enabled":false}');
    await assert.rejects(prepareRelease({ root: f.root, receipt: f.receipt, out: `${f.out}-disabled` }), /UPDATE_RELEASE_DISABLED/u);
});

test('sign revalidates prepared receipt, immutable Setup and sequence/time without emitting secret errors', async () => {
    const { prepareRelease, signRelease } = await load(), f = await fixture();
    await prepareRelease({ root: f.root, receipt: f.receipt, out: f.out });
    const args = { root: f.root, prepared: f.prepared, privateKey: f.privateKey, keyId: 'ephemeral', ...dates() };
    for (const sequence of ['0', '-1', '1.0', '01', '9007199254740992']) await assert.rejects(signRelease({ ...args, sequence }), /UPDATE_RELEASE_/u);
    await assert.rejects(signRelease({ ...args, expiresAt: new Date(Date.now() - 1000).toISOString() }), /UPDATE_/u);
    const original = await readFile(f.prepared);
    await chmod(f.prepared, 0o600);
    await writeFile(f.prepared, JSON.stringify({ ...JSON.parse(original.toString()), version: '9.9.9' }));
    await assert.rejects(signRelease(args), /UPDATE_RELEASE_PREPARED/u);
    await writeFile(f.prepared, original);
    const copied = join(f.out, 'releases', f.version, f.name); await chmod(copied, 0o600); await writeFile(copied, 'tampered');
    await assert.rejects(signRelease(args), /UPDATE_RELEASE_SETUP/u);
    const secret = '-----BEGIN PRIVATE KEY-----\nNEVER-ECHO-THIS-ARGUMENT';
    const run = spawnSync(process.execPath, [cli, 'sign', '--private-key', secret], { encoding: 'utf8', windowsHide: true });
    assert.equal(run.status, 1); assert.doesNotMatch(run.stdout + run.stderr, /NEVER-ECHO-THIS-ARGUMENT/u);
});
