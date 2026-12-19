import { createHash, randomBytes } from 'node:crypto';
import { lstat, realpath, mkdir, open, readdir, rename, unlink } from 'node:fs/promises';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { authenticate, cacheDirectoryName, compareVersions, object, parseWatermark, reject, watermark, type Candidate, type EnabledConfig, type Watermark } from './manifest.js';

function missing(error: unknown): boolean { return !!error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT'; }
function samePath(a: string, b: string): boolean { return process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b; }
async function directory(path: string): Promise<void> {
    let current = resolve(path);
    for (;;) {
        const info = await lstat(current);
        if (!info.isDirectory() || info.isSymbolicLink()) reject('UPDATE_CACHE');
        const parent = dirname(current); if (parent === current) return; current = parent;
    }
}
async function regular(path: string, parent: string) {
    await directory(parent);
    const stat = await lstat(path);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || !samePath(await realpath(path), join(await realpath(parent), path.slice(parent.length + 1)))) reject('UPDATE_CACHE');
    return stat;
}
async function smallFile(path: string, parent: string, max: number): Promise<Buffer> {
    const before = await regular(path, parent); if (before.size > max) reject('UPDATE_CACHE');
    const file = await open(path, 'r'), bytes = Buffer.alloc(max + 1); let total = 0;
    try {
        const opened = await file.stat(); if (opened.ino !== before.ino || opened.dev !== before.dev || opened.size !== before.size) reject('UPDATE_CACHE');
        while (total < bytes.length) { const { bytesRead } = await file.read(bytes, total, bytes.length - total); if (!bytesRead) break; total += bytesRead; }
        const after = await file.stat();
        if (total > max || total !== before.size || after.size !== before.size || after.mtimeMs !== before.mtimeMs || after.ctimeMs !== before.ctimeMs) reject('UPDATE_CACHE');
        return bytes.subarray(0, total);
    } finally { await file.close(); }
}
export async function defaultCacheRoot(home: string, local: string | undefined, config: EnabledConfig): Promise<string> {
    if (!local || !isAbsolute(home) || !isAbsolute(local) || resolve(local) !== local) reject('UPDATE_CACHE');
    const expected = join(home, 'AppData', 'Local');
    await directory(expected); await directory(local);
    if (!samePath(await realpath(expected), await realpath(local))) reject('UPDATE_CACHE');
    return join(local, cacheDirectoryName(config));
}
export class UpdateCache {
    constructor(readonly root: string, readonly config: EnabledConfig, readonly currentVersion: string, private readonly now: () => number = Date.now) {
        if (!isAbsolute(root) || resolve(root) !== root) reject('UPDATE_CACHE');
    }
    private async safe<T>(operation: () => Promise<T>): Promise<T> {
        try { return await operation(); } catch { return reject('UPDATE_CACHE'); }
    }
    async initialize(): Promise<void> {
        await this.safe(async () => {
            await directory(dirname(this.root));
            try { await mkdir(this.root); } catch (e) { if (!(e && typeof e === 'object' && 'code' in e && e.code === 'EEXIST')) throw e; }
            await this.layout();
            try { await mkdir(join(this.root, 'pending')); } catch (e) { if (!(e && typeof e === 'object' && 'code' in e && e.code === 'EEXIST')) throw e; }
            await directory(join(this.root, 'pending'));
        });
    }
    private async layout(): Promise<void> {
        await directory(this.root);
        for (const item of await readdir(this.root)) {
            if (!['pending', 'state.json', 'pending-envelope.json', 'download-envelope.json', 'last-check.json'].includes(item)) reject('UPDATE_CACHE');
            if (item === 'pending') await directory(join(this.root, item)); else await regular(join(this.root, item), this.root);
        }
    }
    private async read(name: string, max: number): Promise<Buffer | undefined> {
        const path = join(this.root, name);
        try {
            return await smallFile(path, this.root, max);
        } catch (e) { if (missing(e)) return undefined; throw e; }
    }
    private async atomic(name: string, bytes: string): Promise<void> {
        await this.layout();
        const path = join(this.root, name), temp = `${path}.tmp-${randomBytes(8).toString('hex')}`;
        const file = await open(temp, 'wx', 0o600);
        try { await file.writeFile(bytes); await file.sync(); } finally { await file.close(); }
        try { await rename(temp, path); } finally { await unlink(temp).catch(() => {}); }
    }
    async state(): Promise<Watermark | undefined> {
        return this.safe(async () => { await this.layout(); const bytes = await this.read('state.json', 2048); return bytes ? parseWatermark(JSON.parse(bytes.toString('utf8')), this.config.channel) : undefined; });
    }
    async accept(candidate: Candidate): Promise<void> {
        await this.safe(async () => {
            const verified = authenticate(Buffer.from(candidate.envelope), this.config, this.currentVersion, this.now(), await this.state());
            if (verified.digest !== candidate.digest) reject('UPDATE_CACHE');
            await this.atomic('state.json', JSON.stringify(watermark(verified)));
        });
    }
    async verify(candidate: Candidate): Promise<string> {
        return this.safe(async () => {
            await this.layout();
            const pending = join(this.root, 'pending'), name = candidate.manifest.artifact.name;
            await directory(pending);
            const names = (await readdir(pending)).sort();
            if (names.join(',') !== [name, 'update-info.json'].sort().join(',')) reject('UPDATE_CACHE');
            const metadataPath = join(pending, 'update-info.json');
            const metadata = object(JSON.parse((await smallFile(metadataPath, pending, 2048)).toString()), ['fileName', 'sha512', 'isAdminRightsRequired'], 'UPDATE_CACHE');
            if (metadata.fileName !== name || metadata.sha512 !== candidate.manifest.artifact.sha512 || metadata.isAdminRightsRequired !== false) reject('UPDATE_CACHE');
            const path = join(pending, name), before = await regular(path, pending);
            if (before.size !== candidate.manifest.artifact.bytes) reject('UPDATE_CACHE');
            const file = await open(path, 'r'), hash = createHash('sha512'), chunk = Buffer.alloc(1024 * 1024);
            try {
                const opened = await file.stat(); if (opened.ino !== before.ino || opened.dev !== before.dev || opened.size !== before.size) reject('UPDATE_CACHE');
                for (;;) { const { bytesRead } = await file.read(chunk); if (!bytesRead) break; hash.update(chunk.subarray(0, bytesRead)); }
                const after = await file.stat();
                if (after.size !== before.size || after.mtimeMs !== before.mtimeMs || after.ctimeMs !== before.ctimeMs || hash.digest('base64') !== candidate.manifest.artifact.sha512) reject('UPDATE_CACHE');
            } finally { await file.close(); }
            const final = await regular(path, pending);
            if (final.ino !== before.ino || final.dev !== before.dev || final.size !== before.size || final.mtimeMs !== before.mtimeMs || final.ctimeMs !== before.ctimeMs) reject('UPDATE_CACHE');
            return path;
        });
    }
    private async removeComplete(candidate: Candidate): Promise<void> {
        await this.verify(candidate);
        for (const name of [candidate.manifest.artifact.name, 'update-info.json']) await unlink(join(this.root, 'pending', name));
        await unlink(join(this.root, 'pending-envelope.json'));
    }
    private async clearIntent(candidate: Candidate): Promise<void> {
        const pending = join(this.root, 'pending'), base = candidate.manifest.artifact.name;
        const allowed = new Set([base, 'update-info.json', `temp-${base}`, `0-temp-${base}`, `1-temp-${base}`, `2-temp-${base}`]);
        const names = await readdir(pending);
        // Validate the entire set before unlinking even one file. No recursive cleanup.
        for (const name of names) {
            if (!allowed.has(name)) reject('UPDATE_CACHE');
            const stat = await regular(join(pending, name), pending);
            if (stat.size > (name === 'update-info.json' ? 2048 : candidate.manifest.artifact.bytes)) reject('UPDATE_CACHE');
        }
        for (const name of names) await unlink(join(pending, name));
        await unlink(join(this.root, 'download-envelope.json'));
    }
    async prepareDownload(candidate: Candidate): Promise<void> {
        await this.safe(async () => {
            await this.layout(); await directory(join(this.root, 'pending'));
            const old = await this.read('pending-envelope.json', 32768);
            const intentRaw = await this.read('download-envelope.json', 32768);
            const intent = intentRaw ? authenticate(intentRaw, this.config, '0.0.0-0', this.now()) : undefined;
            if (old) {
                // This authenticates an owned old cache solely for bounded cleanup, never installation.
                const previous = authenticate(old, this.config, '0.0.0-0', this.now());
                if (intent && intent.digest !== previous.digest) reject('UPDATE_CACHE');
                if (previous.digest === candidate.digest) { await this.verify(candidate); return; }
                await this.removeComplete(previous);
            }
            if (intent) await this.clearIntent(intent);
            if ((await readdir(join(this.root, 'pending'))).length !== 0) reject('UPDATE_CACHE');
            await this.atomic('download-envelope.json', candidate.envelope);
        });
    }
    async complete(candidate: Candidate): Promise<void> {
        await this.safe(async () => {
            const state = await this.state(); if (!state) reject('UPDATE_CACHE');
            const current = authenticate(Buffer.from(candidate.envelope), this.config, this.currentVersion, this.now(), state);
            if (current.digest !== candidate.digest) reject('UPDATE_CACHE');
            await this.verify(current); await this.atomic('pending-envelope.json', current.envelope);
        });
    }
    async discardCompletion(candidate: Candidate): Promise<void> {
        await this.safe(async () => {
            await this.layout(); const bytes = await this.read('pending-envelope.json', 32768); if (!bytes) return;
            const existing = authenticate(bytes, this.config, '0.0.0-0', this.now());
            if (existing.digest !== candidate.digest) reject('UPDATE_CACHE');
            await unlink(join(this.root, 'pending-envelope.json'));
        });
    }
    async startup(): Promise<Candidate | undefined> {
        return this.safe(async () => {
            await this.layout(); const bytes = await this.read('pending-envelope.json', 32768); if (!bytes) return undefined;
            const owned = authenticate(bytes, this.config, '0.0.0-0', this.now());
            if (compareVersions(owned.manifest.version, this.currentVersion) <= 0) {
                const intentRaw = await this.read('download-envelope.json', 32768);
                const intent = intentRaw ? authenticate(intentRaw, this.config, '0.0.0-0', this.now()) : undefined;
                if (intent && intent.digest !== owned.digest) reject('UPDATE_CACHE');
                await this.removeComplete(owned); if (intent) await this.clearIntent(intent); return undefined;
            }
            const state = await this.state(); if (!state) reject('UPDATE_CACHE');
            const candidate = authenticate(bytes, this.config, this.currentVersion, this.now(), state);
            await this.verify(candidate); return candidate;
        });
    }
    async reserveAutomaticCheck(): Promise<boolean> {
        return this.safe(async () => {
            await this.layout(); const raw = await this.read('last-check.json', 1024), now = this.now();
            if (raw) {
                const value = object(JSON.parse(raw.toString()), ['format', 'at'], 'UPDATE_CACHE');
                if (value.format !== 'jdlens-update-check/v1' || typeof value.at !== 'number' || !Number.isSafeInteger(value.at) || value.at < 0 || value.at > now) reject('UPDATE_CACHE');
                if (now - value.at < 86400000) return false;
            }
            await this.atomic('last-check.json', JSON.stringify({ format: 'jdlens-update-check/v1', at: now })); return true;
        });
    }
}
