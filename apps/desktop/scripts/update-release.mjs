import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { constants } from 'node:fs';
import { chmod, copyFile, link, mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { authenticate, object } from '../dist/update-protocol.mjs';
import { fail, freshPath, hashFile, jsonFile, ordinary, outsideGit, verifyProvenance } from './update-release-provenance.mjs';

const rootDefault = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const preparedKeys = ['format', 'sourceHead', 'productVersion', 'provenanceSha256', 'updateConfigSha256', 'setup'];
const json = value => `${JSON.stringify(value, null, 2)}\n`;

// link provides an atomic, exclusive final name: rename alone may overwrite a
// concurrently created destination on POSIX. Only our temporary file is removed.
async function writeNew(path, bytes, mode = 0o444) {
    const temporary = join(dirname(path), `.jdlens-update-${randomUUID()}.tmp`);
    await writeFile(temporary, bytes, { flag: 'wx', mode });
    try { await link(temporary, path); } catch (error) { if (error.code === 'EEXIST') fail('EXISTS'); throw error; }
    finally { await unlink(temporary); }
}
async function securePrivateKey(path) {
    await chmod(path, 0o600);
    if (process.platform !== 'win32') return;
    const identity = spawnSync('whoami.exe', ['/user', '/fo', 'csv', '/nh'], { encoding: 'utf8', windowsHide: true });
    const sid = identity.status === 0 ? identity.stdout.match(/S-1-5-(?:\d+-)*\d+/u)?.[0] : undefined;
    if (!sid) fail('KEY_PERMISSIONS');
    const acl = spawnSync('icacls.exe', [path, '/inheritance:r', '/grant:r', `*${sid}:(F)`, '*S-1-5-18:(F)'], { encoding: 'utf8', windowsHide: true });
    if (acl.status !== 0) fail('KEY_PERMISSIONS');
}

export async function keygen(out) {
    const path = await freshPath(out), publicPath = await freshPath(`${path}.pub`);
    const keys = generateKeyPairSync('ed25519');
    // Never print, return, serialize into receipts, or put private bytes in argv.
    await writeFile(path, keys.privateKey.export({ format: 'pem', type: 'pkcs8' }), { flag: 'wx', mode: 0o600 });
    try {
        await securePrivateKey(path);
        await writeNew(publicPath, keys.publicKey.export({ format: 'pem', type: 'spki' }));
    } catch (error) { await unlink(path); throw error; }
}

export async function prepareRelease({ root = rootDefault, receipt, out }) {
    const output = await freshPath(out);
    const checked = await verifyProvenance(root, receipt);
    const p = checked.provenance;
    // Reserve the entire new publish root before creating any versioned file.
    await mkdir(output).catch(error => { if (error.code === 'EEXIST') fail('EXISTS'); throw error; });
    const versionDirectory = join(output, 'releases', p.productVersion);
    await mkdir(versionDirectory, { recursive: true });
    const destination = join(versionDirectory, p.setup.name);
    await copyFile(checked.setupPath, destination, constants.COPYFILE_EXCL);
    const actual = await hashFile(destination);
    if (JSON.stringify(actual) !== JSON.stringify(checked.setup)) fail('SETUP');
    await chmod(destination, 0o444);
    // Recheck after the potentially lengthy copy: source edits/package replacement
    // cannot obtain a valid prepared receipt by racing the first verification.
    const final = await verifyProvenance(root, receipt);
    if (final.provenanceSha256 !== checked.provenanceSha256) fail('RECEIPT');
    const prepared = { format: 'jdlens-prepared-release/v1', sourceHead: p.sourceHead, productVersion: p.productVersion, provenanceSha256: checked.provenanceSha256, updateConfigSha256: p.updateConfigSha256, setup: p.setup };
    await writeNew(join(output, 'prepared-release.json'), json(prepared));
}

export async function signRelease({ root = rootDefault, prepared, privateKey, keyId, sequence, publishedAt, expiresAt }) {
    const preparedPath = resolve(prepared), output = dirname(preparedPath);
    if (preparedPath !== join(output, 'prepared-release.json')) fail('PREPARED');
    await outsideGit(output); await ordinary(output, 'directory');
    const p = await jsonFile(preparedPath);
    try { object(p, preparedKeys, 'UPDATE_RELEASE_PREPARED'); } catch { fail('PREPARED'); }
    const checked = await verifyProvenance(root, join(root, 'apps/desktop/release/update-provenance.json'));
    const expected = { format: 'jdlens-prepared-release/v1', sourceHead: checked.provenance.sourceHead, productVersion: checked.provenance.productVersion, provenanceSha256: checked.provenanceSha256, updateConfigSha256: checked.provenance.updateConfigSha256, setup: checked.provenance.setup };
    if (JSON.stringify(p) !== JSON.stringify(expected)) fail('PREPARED');
    const copy = join(output, 'releases', p.productVersion, p.setup.name);
    const actual = await hashFile(copy);
    if (actual.bytes !== p.setup.bytes || actual.sha256 !== p.setup.sha256 || actual.sha512 !== p.setup.sha512) fail('SETUP');
    const configured = checked.config.trustedKeys.find(key => key.id === keyId);
    if (!configured || typeof sequence !== 'string' || !/^[1-9]\d*$/u.test(sequence) || !Number.isSafeInteger(Number(sequence))) fail('KEY_OR_SEQUENCE');
    const keyPath = await outsideGit(privateKey); await ordinary(keyPath);
    if ((await hashFile(keyPath, 4096)).bytes > 4096) fail('KEY');
    let signingKey;
    try {
        signingKey = createPrivateKey(await readFile(keyPath));
        if (signingKey.asymmetricKeyType !== 'ed25519' || !createPublicKey(signingKey).export({ format: 'der', type: 'spki' }).equals(createPublicKey(configured.pem).export({ format: 'der', type: 'spki' }))) fail('KEY');
    } catch { fail('KEY'); }
    const manifest = { format: 'jdlens-update/v1', appId: 'io.jdlens.desktop', platform: 'win32', arch: 'x64', channel: checked.config.channel, version: p.productVersion, sequence: Number(sequence), publishedAt, expiresAt, artifact: { name: p.setup.name, bytes: actual.bytes, sha512: actual.sha512 } };
    const raw = Buffer.from(JSON.stringify(manifest));
    const envelope = Buffer.from(JSON.stringify({ format: 'jdlens-update-envelope/v1', keyId, manifest: raw.toString('base64'), signature: sign(null, raw, signingKey).toString('base64') }));
    // Same bounded parser/version/channel/time/signature rules as the application.
    const candidate = authenticate(envelope, checked.config, '0.0.0-0');
    const channels = join(output, 'channels'), channelFile = join(channels, `${checked.config.channel}.json`), listing = join(output, 'upload-manifest.json');
    await freshPath(listing);
    // Existing channel dirs/files cannot be adopted or replaced by this command.
    await freshPath(channels); await mkdir(channels);
    await writeNew(channelFile, envelope);
    const channelHash = createHash('sha256').update(envelope).digest('hex');
    await writeNew(listing, json({ format: 'jdlens-update-upload/v1', sourceHead: p.sourceHead, productVersion: p.productVersion, channel: checked.config.channel, sequence: Number(sequence), manifestSha256: candidate.digest, files: [{ path: `releases/${p.productVersion}/${p.setup.name}`, bytes: actual.bytes, sha256: actual.sha256, sha512: actual.sha512, cache: 'immutable', order: 1 }, { path: `channels/${checked.config.channel}.json`, bytes: envelope.length, sha256: channelHash, cache: 'no-cache', order: 2 }], deployment: 'Manual review required; upload the immutable EXE first, then atomically replace the channel envelope. No upload has occurred.' }));
}

function options(args, names) {
    if (args.length !== names.length * 2) fail('ARGUMENTS');
    const result = {};
    for (let i = 0; i < args.length; i += 2) {
        const name = args[i]; if (!names.includes(name) || name in result || !args[i + 1] || args[i + 1].startsWith('--')) fail('ARGUMENTS');
        result[name] = args[i + 1];
    }
    return result;
}
async function main(args) {
    const [command, ...rest] = args;
    if (command === 'keygen') { const o = options(rest, ['--out']); await keygen(o['--out']); }
    else if (command === 'prepare') { const o = options(rest, ['--receipt', '--out']); await prepareRelease({ receipt: o['--receipt'], out: o['--out'] }); }
    else if (command === 'sign') { const o = options(rest, ['--prepared', '--private-key', '--key-id', '--sequence', '--published-at', '--expires-at']); await signRelease({ prepared: o['--prepared'], privateKey: o['--private-key'], keyId: o['--key-id'], sequence: o['--sequence'], publishedAt: o['--published-at'], expiresAt: o['--expires-at'] }); }
    else fail('ARGUMENTS');
    console.log(`UPDATE_RELEASE_${command.toUpperCase()}_COMPLETE`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main(process.argv.slice(2)).catch(error => {
        // Fixed codes only: crypto/filesystem/Git failures may contain private paths,
        // malformed PEM contents or command arguments and must never be echoed.
        console.error(/^UPDATE_[A-Z_]+$/u.test(error.message) ? error.message : 'UPDATE_RELEASE_FAILED'); process.exitCode = 1;
    });
}
