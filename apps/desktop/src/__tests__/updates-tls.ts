import { generateKeyPairSync, randomBytes, sign } from 'node:crypto';
// Ephemeral X.509 fixture: no private key or trusted CA is stored in the repository.
export function tlsFixture() {
    const tlv = (tag: number, value: Buffer): Buffer => {
        const n = value.length, length = n < 128 ? Buffer.from([n]) : n < 256 ? Buffer.from([129, n]) : Buffer.from([130, n >> 8, n & 255]);
        return Buffer.concat([Buffer.from([tag]), length, value]);
    };
    const seq = (...items: Buffer[]) => tlv(48, Buffer.concat(items));
    const hex = (s: string) => Buffer.from(s, 'hex');
    const algorithm = seq(hex('06092a864886f70d01010b'), hex('0500'));
    const name = seq(tlv(49, seq(hex('0603550403'), tlv(12, Buffer.from('JDLens ephemeral test')))));
    const date = (delta: number) => tlv(24, Buffer.from(new Date(Date.now() + delta).toISOString().replace(/[-:T]/gu, '').replace(/\.\d{3}Z$/u, 'Z')));
    const keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
    const extensions = tlv(163, seq(seq(hex('0603551d13'), hex('0101ff'), tlv(4, seq(hex('0101ff')))), seq(hex('0603551d11'), tlv(4, seq(tlv(135, Buffer.from([127, 0, 0, 1])))))));
    const serial = randomBytes(16); serial[0] = serial[0]! | 128;
    const body = seq(tlv(160, hex('020102')), tlv(2, Buffer.concat([Buffer.from([0]), serial])), algorithm, name, seq(date(-86400000), date(86400000)), name, keys.publicKey.export({ type: 'spki', format: 'der' }), extensions);
    const der = seq(body, algorithm, tlv(3, Buffer.concat([Buffer.from([0]), sign('sha256', body, keys.privateKey)])));
    const cert = `-----BEGIN CERTIFICATE-----\n${der.toString('base64').match(/.{1,64}/gu)!.join('\n')}\n-----END CERTIFICATE-----\n`;
    return { cert, key: keys.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString() };
}
