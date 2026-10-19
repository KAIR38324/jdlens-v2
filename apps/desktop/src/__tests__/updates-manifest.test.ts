import assert from 'node:assert/strict';
import test from 'node:test';
import { parseConfig, authenticate, watermark } from '../updates/manifest.js';
import { envelope, manifest, testConfig, testNow } from './updates-fixture.js';
import { keys } from './updates-fixture.js';

const config = () => parseConfig(testConfig);
const read = (bytes: Buffer, state?: ReturnType<typeof watermark>) => authenticate(bytes, config(), '2.0.0-alpha.0', testNow, state);
test('signed raw bytes bind every field, file and publication identity', () => {
    const valid = read(envelope());
    assert.equal(valid.url, 'https://updates.example.test/jdlens/releases/2.0.0-alpha.1/JDLens-2.0.0-alpha.1-x64-Setup.exe');
    assert.ok(Object.isFrozen(valid.manifest.artifact));
    assert.equal(read(envelope(), watermark(valid)).digest, valid.digest);
    const changed = envelope(manifest({ publishedAt: '2026-10-19T00:00:01.000Z' }));
    assert.throws(() => read(changed, watermark(valid)), /UPDATE_REPLAY/u);
    const tampered = JSON.parse(envelope().toString()) as { manifest: string };
    tampered.manifest = Buffer.from(JSON.stringify(manifest({ sequence: 2 }))).toString('base64');
    assert.throws(() => read(Buffer.from(JSON.stringify(tampered))), /UPDATE_SIGNATURE/u);
});
test('bounded strict signed manifests reject wrong identity, replay and ambiguous encodings', () => {
    const original = manifest();
    const variants = [
        { appId: 'other' }, { platform: 'linux' }, { arch: 'arm64' }, { channel: 'beta' },
        { version: '2.0.0-alpha.0' }, { version: '2.0.0-alpha.01' }, { version: '2.0.0+local' },
        { sequence: 0 }, { sequence: Number.MAX_SAFE_INTEGER + 1 }, { admin: true },
        { publishedAt: '2026-10-20T00:00:00.000Z' }, { expiresAt: '2026-10-19T01:00:00.000Z' },
        ...['../evil.exe', 'x%2fy.exe', 'C:evil.exe', 'other.exe'].map(name => ({ artifact: { ...original.artifact, name } })),
        { artifact: { ...original.artifact, bytes: 536870913 } }, { artifact: { ...original.artifact, sha512: 'AAAA' } },
    ];
    for (const change of variants) assert.throws(() => read(envelope(manifest(change))), /UPDATE_/u, JSON.stringify(change));
    assert.throws(() => read(Buffer.alloc(32769)), /UPDATE_ENVELOPE/u);
    assert.throws(() => read(envelope(JSON.stringify(original).replace('"sequence":1', '"sequence":2,"sequence":1'))), /UPDATE_MANIFEST/u);
    const unknown = JSON.parse(envelope().toString()) as { keyId: string }; unknown.keyId = 'unknown';
    assert.throws(() => read(Buffer.from(JSON.stringify(unknown))), /UPDATE_SIGNATURE/u);
});
test('build policy is disabled by default and cannot be configured by arbitrary URLs or keys', () => {
    assert.deepEqual(parseConfig({ enabled: false }), { enabled: false });
    for (const httpsBase of ['http://example.test/', 'https://example.test/a/../', 'https://user@example.test/', 'https://example.test/?q=1', 'https://example.test:444/']) {
        assert.throws(() => parseConfig({ ...testConfig, httpsBase }), /UPDATE_CONFIG/u);
    }
    assert.throws(() => parseConfig({ enabled: false, httpsBase: 'https://example.test/' }), /UPDATE_CONFIG/u);
    assert.throws(() => parseConfig({ ...testConfig, trustedKeys: [] }), /UPDATE_CONFIG/u);
    assert.throws(() => authenticate(envelope(), parseConfig({ enabled: false }), '2.0.0-alpha.0', testNow), /UPDATE_DISABLED/u);
});
test('public key configuration rejects appended private keys, second blocks and junk', () => {
    const key = testConfig.trustedKeys[0]!;
    for (const suffix of [keys.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(), key.pem, 'junk']) {
        assert.throws(() => parseConfig({ ...testConfig, trustedKeys: [{ id: key.id, pem: key.pem + suffix }] }), /UPDATE_CONFIG/u);
    }
    assert.equal(parseConfig({ ...testConfig, trustedKeys: [{ ...key, pem: key.pem.replaceAll('\n', '\r\n') }] }).enabled, true);
});
test('outer signed envelopes reject duplicate fields and noncanonical encodings', () => {
    const raw = envelope().toString(), parsed = JSON.parse(raw) as Record<string, unknown>;
    for (const key of ['format', 'keyId', 'manifest', 'signature']) {
        const field = `${JSON.stringify(key)}:${JSON.stringify(parsed[key])}`;
        assert.throws(() => read(Buffer.from(raw.replace(field, `${field},${field}`))), /UPDATE_ENVELOPE/u);
    }
    assert.throws(() => read(Buffer.from(` ${raw}`)), /UPDATE_ENVELOPE/u);
});
