import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile, readdir, realpath } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { homedir } from 'node:os';
import { parseConfig, assertUpdateChannel, object } from '../dist/update-protocol.mjs';
import { verifyFuses } from './verify-fuses.mjs';

export function fail(code) { throw Error(`UPDATE_RELEASE_${code}`); }
function trustedGitEnv() {
    // Inherited discovery ceilings, repository/index redirects and config injection
    // must not change these fixed read-only repository checks. Do not mutate env.
    return Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^GIT_/iu.test(name)));
}
export function inside(root, path) { const rel = relative(root, path); return rel === '' || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${process.platform === 'win32' ? '\\' : '/'}`)); }
const equalPath = (a, b) => process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b;
export async function ordinary(path, kind = 'file') {
    const absolute = resolve(path), chain = [];
    for (let part = absolute; ; part = dirname(part)) { chain.push(part); if (dirname(part) === part) break; }
    for (const part of chain.reverse()) {
        const stat = await lstat(part).catch(() => fail('PATH'));
        if (stat.isSymbolicLink() || (part === absolute ? kind === 'file' ? !stat.isFile() : !stat.isDirectory() : !stat.isDirectory())) fail('PATH');
    }
    return realpath(absolute);
}
export async function jsonFile(path, max = 65536) {
    await ordinary(path); const info = await lstat(path); if (info.size > max) fail('JSON');
    try { return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await readFile(path))); } catch { return fail('JSON'); }
}
export function git(root, args) {
    const result = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', windowsHide: true, maxBuffer: 4 * 1024 * 1024, env: trustedGitEnv() });
    if (result.status !== 0) fail('SOURCE'); return result.stdout.trim();
}
export async function outsideGit(path) {
    let parent = resolve(path);
    while (!(await lstat(parent).catch(() => null))) { const next = dirname(parent); if (next === parent) fail('PATH'); parent = next; }
    const info = await lstat(parent); if (info.isFile()) parent = dirname(parent);
    await ordinary(parent, 'directory');
    const probe = spawnSync('git', ['-C', parent, 'rev-parse', '--absolute-git-dir'], { encoding: 'utf8', windowsHide: true, env: { ...trustedGitEnv(), LC_ALL: 'C', LANGUAGE: 'C' } });
    // Also reject .git storage and bare repositories, where --is-inside-work-tree
    // legitimately returns false but private material is still inside Git.
    if (probe.status === 0) fail('GIT_PATH');
    // Exit 128 alone is ambiguous (corrupt metadata, permissions, configuration).
    // Only Git's explicit, locale-fixed outside-repository result authorizes use.
    // Missing executable, signals and every other diagnostic fail closed.
    if (probe.error || probe.signal || probe.status !== 128 || probe.stdout !== '' || probe.stderr.trim() !== 'fatal: not a git repository (or any of the parent directories): .git') fail('GIT_DISCOVERY');
    // Profiles and standard per-user/system installation locations are never release storage.
    const absolute = resolve(path), home = homedir();
    const forbidden = [join(home, 'AppData/Roaming'), join(home, 'AppData/Local/Programs'), process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.SystemRoot].filter(Boolean);
    if (forbidden.some(root => inside(resolve(root), absolute)) || absolute.split(/[\\/]/u).some(part => /^JDLens$/iu.test(part))) fail('PATH');
    return absolute;
}
export async function freshPath(path) {
    const absolute = await outsideGit(path);
    if (await lstat(absolute).catch(() => null)) fail('EXISTS');
    await ordinary(dirname(absolute), 'directory'); return absolute;
}
export async function hashFile(path, max = 536870912) {
    await ordinary(path); const info = await lstat(path);
    if (info.size < 1 || info.size > max) fail('SIZE');
    const sha256 = createHash('sha256'), sha512 = createHash('sha512'); let bytes = 0;
    for await (const chunk of createReadStream(path)) { bytes += chunk.length; if (bytes > max) fail('SIZE'); sha256.update(chunk); sha512.update(chunk); }
    if (bytes !== info.size) fail('SIZE');
    return { bytes, sha256: sha256.digest('hex'), sha512: sha512.digest('base64') };
}
function hex(value) { if (typeof value !== 'string' || !/^[a-f0-9]{64}$/u.test(value)) fail('RECEIPT'); }
function exact(value, keys, code = 'RECEIPT') { try { return object(value, keys, `UPDATE_RELEASE_${code}`); } catch { return fail(code); } }
export const expectedFuses = Object.freeze({ version: '1', runAsNode: false, nodeOptions: false, inspect: false, asarIntegrity: true, onlyAsar: true, fileProtocolPrivileges: false });
async function runtimeTree(root, version) {
    const canonical = await ordinary(root, 'directory'), manifest = await jsonFile(join(root, 'resources-manifest.json'), 8 * 1024 * 1024);
    if (manifest.format !== 'jdlens-runtime/v1' || manifest.version !== version || !Array.isArray(manifest.files) || manifest.files.length < 1 || manifest.files.length > 30000) fail('RUNTIME');
    const expected = new Set(['resources-manifest.json', 'components.json', 'THIRD-PARTY-NOTICES.txt']);
    for (const entry of manifest.files) {
        exact(entry, ['path', 'bytes', 'sha256'], 'RUNTIME');
        if (typeof entry.path !== 'string' || entry.path.length > 512 || !/^[^\\:]+$/u.test(entry.path) || entry.path.split('/').some(p => !p || p === '.' || p === '..') || expected.has(entry.path) || !Number.isSafeInteger(entry.bytes) || entry.bytes < 0) fail('RUNTIME');
        hex(entry.sha256); expected.add(entry.path);
        const file = join(root, entry.path), location = await ordinary(file);
        if (!inside(canonical, location)) fail('PATH');
        if (entry.bytes === 0) { if ((await lstat(file)).size !== 0 || entry.sha256 !== createHash('sha256').digest('hex')) fail('RUNTIME'); }
        else { const actual = await hashFile(file); if (actual.bytes !== entry.bytes || actual.sha256 !== entry.sha256) fail('RUNTIME'); }
    }
    const actual = [];
    async function walk(directory) {
        for (const name of await readdir(directory)) {
            const path = join(directory, name), info = await lstat(path); if (info.isSymbolicLink()) fail('PATH');
            if (info.isDirectory()) await walk(path); else if (info.isFile()) actual.push(relative(root, path).replaceAll('\\', '/')); else fail('PATH');
        }
    }
    await walk(root);
    if (actual.length !== expected.size || actual.some(path => !expected.has(path))) fail('RUNTIME');
}
/** Revalidation proves a consistent local package chain, not hostile-user attestation. */
export async function verifyProvenance(root, receipt) {
    root = resolve(root); await ordinary(root, 'directory');
    const release = join(root, 'apps/desktop/release'), fixed = join(release, 'update-provenance.json');
    if (!equalPath(resolve(receipt), fixed)) fail('RECEIPT');
    const config = parseConfig(await jsonFile(join(root, 'apps/desktop/update-config.json')));
    if (!config.enabled) fail('DISABLED');
    const p = exact(await jsonFile(fixed), ['format', 'sourceHead', 'sourceClean', 'buildMode', 'productVersion', 'lockSha256', 'updateConfigSha256', 'setup', 'asar', 'runtimeManifestSha256', 'runtimeComponentsSha256', 'updaterComponentsSha256', 'fuses', 'smoke', 'builtAtUtc']);
    const pkg = await jsonFile(join(root, 'package.json'));
    if (typeof pkg.version !== 'string') fail('VERSION'); assertUpdateChannel(pkg.version, config.channel);
    if (p.format !== 'jdlens-desktop-provenance/v1' || p.sourceClean !== true || p.buildMode !== 'fresh-default' || p.productVersion !== pkg.version || typeof p.sourceHead !== 'string' || !/^[a-f0-9]{40}$/u.test(p.sourceHead)) fail('RECEIPT');
    if (git(root, ['rev-parse', 'HEAD']) !== p.sourceHead || git(root, ['status', '--porcelain', '--untracked-files=all']) !== '') fail('SOURCE');
    exact(p.smoke, ['native']); if (p.smoke.native !== 0) fail('RECEIPT');
    if (typeof p.builtAtUtc !== 'string' || new Date(p.builtAtUtc).toISOString() !== p.builtAtUtc || Date.parse(p.builtAtUtc) > Date.now() + 300000) fail('RECEIPT');
    for (const key of ['lockSha256', 'updateConfigSha256', 'runtimeManifestSha256', 'runtimeComponentsSha256', 'updaterComponentsSha256']) hex(p[key]);
    exact(p.setup, ['name', 'bytes', 'sha256', 'sha512']); exact(p.asar, ['bytes', 'sha256']);
    if (p.setup.name !== `JDLens-${pkg.version}-x64-Setup.exe`) fail('SETUP');
    const resources = join(release, 'win-unpacked/resources');
    for (const [path, expected] of [[join(root, 'pnpm-lock.yaml'), p.lockSha256], [join(root, 'apps/desktop/update-config.json'), p.updateConfigSha256], [join(resources, 'runtime/resources-manifest.json'), p.runtimeManifestSha256], [join(resources, 'runtime/components.json'), p.runtimeComponentsSha256], [join(resources, 'updater-components.json'), p.updaterComponentsSha256]]) if ((await hashFile(path)).sha256 !== expected) fail('RECEIPT');
    const setup = await hashFile(join(release, p.setup.name)), asar = await hashFile(join(resources, 'app.asar'));
    if (setup.bytes !== p.setup.bytes || setup.sha256 !== p.setup.sha256 || setup.sha512 !== p.setup.sha512) fail('SETUP');
    if (asar.bytes !== p.asar.bytes || asar.sha256 !== p.asar.sha256) fail('ASAR');
    exact(p.fuses, Object.keys(expectedFuses));
    if (Object.entries(expectedFuses).some(([key, value]) => p.fuses[key] !== value)) fail('FUSES');
    const actualFuses = await verifyFuses(await ordinary(join(release, 'win-unpacked/JDLens.exe'))).catch(() => fail('FUSES'));
    if (Object.entries(expectedFuses).some(([key, value]) => actualFuses[key] !== value)) fail('FUSES');
    await runtimeTree(join(resources, 'runtime'), pkg.version);
    return { provenance: p, provenanceSha256: (await hashFile(fixed)).sha256, config, setupPath: join(release, p.setup.name), setup };
}
