import { generateKeyPairSync, sign, createHash } from 'node:crypto';
export const keys = generateKeyPairSync('ed25519');
export const testConfig = { enabled: true, httpsBase: 'https://updates.example.test/jdlens/', channel: 'alpha', trustedKeys: [{ id: 'test', pem: keys.publicKey.export({ type: 'spki', format: 'pem' }).toString() }] };
export const testNow = Date.parse('2026-10-19T12:00:00.000Z');
export function manifest(changes: Record<string, unknown> = {}) {
    return { format: 'jdlens-update/v1', appId: 'io.jdlens.desktop', platform: 'win32', arch: 'x64', channel: 'alpha', version: '2.0.0-alpha.1', sequence: 1, publishedAt: '2026-10-19T00:00:00.000Z', expiresAt: '2026-11-18T00:00:00.000Z', artifact: { name: 'JDLens-2.0.0-alpha.1-x64-Setup.exe', bytes: 7, sha512: createHash('sha512').update('fixture').digest('base64') }, ...changes };
}
export function envelope(value: unknown = manifest(), key = keys.privateKey): Buffer {
    const bytes = Buffer.from(typeof value === 'string' ? value : JSON.stringify(value));
    return Buffer.from(JSON.stringify({ format: 'jdlens-update-envelope/v1', keyId: 'test', manifest: bytes.toString('base64'), signature: sign(null, bytes, key).toString('base64') }));
}
