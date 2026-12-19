import { createHash, createPublicKey, verify } from 'node:crypto';

export type EnabledConfig = Readonly<{ enabled: true; httpsBase: string; channel: string; trustedKeys: readonly Readonly<{ id: string; pem: string }>[]; publisherNames: readonly string[] }>;
export type UpdateConfig = Readonly<{ enabled: false }> | EnabledConfig;
export type Manifest = Readonly<{ format: 'jdlens-update/v1'; appId: 'io.jdlens.desktop'; platform: 'win32'; arch: 'x64'; channel: string; version: string; sequence: number; publishedAt: string; expiresAt: string; artifact: Readonly<{ name: string; bytes: number; sha512: string }> }>;
export type Candidate = Readonly<{ manifest: Manifest; digest: string; envelope: string; url: string }>;
export type Watermark = Readonly<{ format: 'jdlens-update-state/v1'; channel: string; sequence: number; manifestSha256: string; version: string; artifactSha512: string }>;
// Preserve the original alpha watermark and pending files across manual upgrades.
export function cacheDirectoryName(config: UpdateConfig): string {
    return !config.enabled || config.channel === 'alpha' ? 'JDLens-update-cache' : `JDLens-update-cache-${config.channel}`;
}
export function localUpdateConfig(config: UpdateConfig): string {
    return `updaterCacheDirName: ${cacheDirectoryName(config)}\n${config.enabled && config.publisherNames.length ? `publisherName: ${JSON.stringify(config.publisherNames)}\n` : ''}`;
}
export function reject(code: string): never { throw Error(code); }
export function object(value: unknown, keys: readonly string[], code: string): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).sort().join(',') !== [...keys].sort().join(',')) reject(code);
    return value as Record<string, unknown>;
}
export function base64(value: unknown, max: number, code: string): Buffer {
    if (typeof value !== 'string' || value.length > Math.ceil(max / 3) * 4 || !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/u.test(value)) reject(code);
    const bytes = Buffer.from(value, 'base64');
    if (bytes.length > max || bytes.toString('base64') !== value) reject(code);
    return bytes;
}
function integer(value: unknown): value is number { return Number.isSafeInteger(value) && (value as number) > 0; }
function text(value: unknown, max: number): value is string { return typeof value === 'string' && value.length > 0 && value.length <= max; }
export function versionParts(value: string): readonly (string | number)[] {
    if (value.length > 64 || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/u.test(value)) reject('UPDATE_VERSION');
    const [release, pre] = value.split('-');
    const main = release!.split('.').map(Number);
    if (main.some(n => !Number.isSafeInteger(n))) reject('UPDATE_VERSION');
    const suffix = pre === undefined ? [] : value.slice(release!.length + 1).split('.').map(part => {
        if (/^\d+$/u.test(part)) {
            if ((part.length > 1 && part.startsWith('0')) || !Number.isSafeInteger(Number(part))) reject('UPDATE_VERSION');
            return Number(part);
        }
        return part;
    });
    return [...main, ...suffix];
}
export function assertUpdateChannel(version: string, channel: string): void {
    const prerelease = versionParts(version)[3];
    if (channel === 'stable' ? prerelease !== undefined : prerelease !== channel) reject('UPDATE_CHANNEL');
}
export function compareVersions(a: string, b: string): number {
    const aa = versionParts(a), bb = versionParts(b);
    for (let i = 0; i < 3; i++) if (aa[i] !== bb[i]) return (aa[i] as number) > (bb[i] as number) ? 1 : -1;
    if (aa.length === 3 || bb.length === 3) return aa.length === bb.length ? 0 : aa.length === 3 ? 1 : -1;
    for (let i = 3; i < Math.max(aa.length, bb.length); i++) {
        const x = aa[i], y = bb[i]; if (x === y) continue;
        if (x === undefined || y === undefined) return x === undefined ? -1 : 1;
        if (typeof x !== typeof y) return typeof x === 'number' ? -1 : 1;
        return x > y ? 1 : -1;
    }
    return 0;
}
export function parseConfig(value: unknown): UpdateConfig {
    try {
        if (value && typeof value === 'object' && 'enabled' in value && value.enabled === false) { object(value, ['enabled'], 'UPDATE_CONFIG'); return Object.freeze({ enabled: false }); }
        if (!value || typeof value !== 'object') reject('UPDATE_CONFIG');
        const hasPublisher = 'publisherNames' in value;
        const v = object(value, ['enabled', 'httpsBase', 'channel', 'trustedKeys', ...(hasPublisher ? ['publisherNames'] : [])], 'UPDATE_CONFIG');
        if (v.enabled !== true || !text(v.httpsBase, 1024) || !text(v.channel, 32) || !/^[a-z][a-z0-9-]*$/u.test(v.channel)) reject('UPDATE_CONFIG');
        const url = new URL(v.httpsBase);
        if (url.protocol !== 'https:' || url.username || url.password || url.port || url.search || url.hash || !url.hostname || !url.pathname.endsWith('/') || !/^\/[A-Za-z0-9_/-]*$/u.test(url.pathname) || url.href !== v.httpsBase) reject('UPDATE_CONFIG');
        if (!Array.isArray(v.trustedKeys) || v.trustedKeys.length < 1 || v.trustedKeys.length > 4) reject('UPDATE_CONFIG');
        const ids = new Set<string>();
        const trustedKeys = v.trustedKeys.map(item => {
            const k = object(item, ['id', 'pem'], 'UPDATE_CONFIG');
            if (!text(k.id, 64) || !/^[A-Za-z0-9_-]+$/u.test(k.id) || ids.has(k.id) || !text(k.pem, 1024) || !k.pem.startsWith('-----BEGIN PUBLIC KEY-----') || createPublicKey(k.pem).asymmetricKeyType !== 'ed25519') reject('UPDATE_CONFIG');
            const pem = createPublicKey(k.pem).export({ type: 'spki', format: 'pem' }).toString();
            if (k.pem.replaceAll('\r\n', '\n') !== pem) reject('UPDATE_CONFIG');
            ids.add(k.id); return Object.freeze({ id: k.id, pem });
        });
        const publishers = hasPublisher ? v.publisherNames : [];
        if (!Array.isArray(publishers) || publishers.length > 4 || publishers.some(n => !text(n, 256))) reject('UPDATE_CONFIG');
        return Object.freeze({ enabled: true, httpsBase: url.href, channel: v.channel, trustedKeys: Object.freeze(trustedKeys), publisherNames: Object.freeze(publishers as string[]) });
    } catch { return reject('UPDATE_CONFIG'); }
}
function timestamp(value: unknown): number {
    if (!text(value, 24) || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/u.test(value)) reject('UPDATE_MANIFEST');
    const result = Date.parse(value); if (!Number.isFinite(result) || new Date(result).toISOString() !== value) reject('UPDATE_MANIFEST'); return result;
}
export function parseWatermark(value: unknown, channel: string): Watermark {
    const v = object(value, ['format', 'channel', 'sequence', 'manifestSha256', 'version', 'artifactSha512'], 'UPDATE_STATE');
    if (v.format !== 'jdlens-update-state/v1' || v.channel !== channel || !integer(v.sequence) || typeof v.manifestSha256 !== 'string' || !/^[a-f0-9]{64}$/u.test(v.manifestSha256) || typeof v.version !== 'string' || base64(v.artifactSha512, 64, 'UPDATE_STATE').length !== 64) reject('UPDATE_STATE');
    versionParts(v.version); return Object.freeze(v as Watermark);
}
export function watermark(candidate: Candidate): Watermark {
    const m = candidate.manifest;
    return Object.freeze({ format: 'jdlens-update-state/v1', channel: m.channel, sequence: m.sequence, manifestSha256: candidate.digest, version: m.version, artifactSha512: m.artifact.sha512 });
}
export function authenticate(bytes: Uint8Array, config: UpdateConfig, currentVersion: string, now = Date.now(), state?: Watermark): Candidate {
    if (!config.enabled) reject('UPDATE_DISABLED');
    if (bytes.length > 32768) reject('UPDATE_ENVELOPE');
    let e: Record<string, unknown>;
    try { e = object(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)), ['format', 'keyId', 'manifest', 'signature'], 'UPDATE_ENVELOPE'); } catch { return reject('UPDATE_ENVELOPE'); }
    if (JSON.stringify({ format: e.format, keyId: e.keyId, manifest: e.manifest, signature: e.signature }) !== Buffer.from(bytes).toString('utf8')) reject('UPDATE_ENVELOPE');
    if (e.format !== 'jdlens-update-envelope/v1') reject('UPDATE_ENVELOPE');
    const key = config.trustedKeys.find(k => k.id === e.keyId);
    const raw = base64(e.manifest, 8192, 'UPDATE_SIGNATURE'), signature = base64(e.signature, 64, 'UPDATE_SIGNATURE');
    if (!key || signature.length !== 64 || !verify(null, raw, key.pem, signature)) reject('UPDATE_SIGNATURE');
    let v: Record<string, unknown>;
    try { v = object(JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(raw)), ['format', 'appId', 'platform', 'arch', 'channel', 'version', 'sequence', 'publishedAt', 'expiresAt', 'artifact'], 'UPDATE_MANIFEST'); } catch { return reject('UPDATE_MANIFEST'); }
    if (v.format !== 'jdlens-update/v1' || v.appId !== 'io.jdlens.desktop' || v.platform !== 'win32' || v.arch !== 'x64' || v.channel !== config.channel || typeof v.version !== 'string' || !integer(v.sequence)) reject('UPDATE_MANIFEST');
    assertUpdateChannel(v.version, config.channel);
    if (compareVersions(v.version, currentVersion) <= 0) reject('UPDATE_VERSION');
    const published = timestamp(v.publishedAt), expires = timestamp(v.expiresAt);
    if (!Number.isFinite(now) || published > now + 300000 || expires <= now || expires <= published || expires - published > 31 * 86400000) reject('UPDATE_TIME');
    const a = object(v.artifact, ['name', 'bytes', 'sha512'], 'UPDATE_MANIFEST');
    if (a.name !== `JDLens-${v.version}-x64-Setup.exe` || !integer(a.bytes) || a.bytes > 536870912 || base64(a.sha512, 64, 'UPDATE_MANIFEST').length !== 64) reject('UPDATE_MANIFEST');
    const artifact = Object.freeze({ name: a.name as string, bytes: a.bytes, sha512: a.sha512 as string });
    const manifest: Manifest = Object.freeze({ format: 'jdlens-update/v1', appId: 'io.jdlens.desktop', platform: 'win32', arch: 'x64', channel: config.channel, version: v.version, sequence: v.sequence, publishedAt: v.publishedAt as string, expiresAt: v.expiresAt as string, artifact });
    if (!Buffer.from(JSON.stringify(manifest)).equals(raw)) reject('UPDATE_MANIFEST');
    const digest = createHash('sha256').update(raw).digest('hex');
    if (state) {
        parseWatermark(state, config.channel);
        if (manifest.sequence < state.sequence || (manifest.sequence === state.sequence && (digest !== state.manifestSha256 || manifest.version !== state.version || artifact.sha512 !== state.artifactSha512)) || (manifest.sequence > state.sequence && compareVersions(manifest.version, state.version) <= 0)) reject('UPDATE_REPLAY');
    }
    return Object.freeze({ manifest, digest, envelope: Buffer.from(bytes).toString('utf8'), url: `${config.httpsBase}releases/${manifest.version}/${artifact.name}` });
}
