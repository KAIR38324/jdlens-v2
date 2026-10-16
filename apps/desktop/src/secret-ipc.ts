import { ORIGIN } from './paths.js';
export type SecretResult = {
    ok: true;
    value: string;
} | {
    ok: false;
    code: 'SECRET_PROTECTION_UNAVAILABLE' | 'SECRET_ENCRYPT_FAILED' | 'SECRET_DECRYPT_FAILED' | 'SECRET_INPUT_INVALID';
};
type Context = {
    senderId: number;
    ownerId: number;
    mainFrame: boolean;
    origin: string;
};
type Protector = {
    isEncryptionAvailable(): boolean;
    encryptString(value: string): Buffer;
    decryptString(value: Buffer): string;
};
export function secretOperation(operation: 'protect' | 'unprotect', input: unknown, context: Context, protector: Protector): SecretResult {
    const invalid: SecretResult = { ok: false, code: 'SECRET_INPUT_INVALID' };
    if (context.senderId !== context.ownerId || !context.mainFrame || context.origin !== ORIGIN || typeof input !== 'string' || !input.length || Buffer.byteLength(input) > (operation === 'protect' ? 4096 : 65536))
        return invalid;
    if (operation === 'unprotect' && (!/^[A-Za-z0-9+/]+={0,2}$/u.test(input) || Buffer.from(input, 'base64').toString('base64') !== input))
        return invalid;
    try {
        if (!protector.isEncryptionAvailable())
            return { ok: false, code: 'SECRET_PROTECTION_UNAVAILABLE' };
        const value = operation === 'protect' ? protector.encryptString(input).toString('base64') : protector.decryptString(Buffer.from(input, 'base64'));
        if (Buffer.byteLength(value) > (operation === 'protect' ? 65536 : 4096))
            return invalid;
        return { ok: true, value };
    }
    catch {
        return { ok: false, code: operation === 'protect' ? 'SECRET_ENCRYPT_FAILED' : 'SECRET_DECRYPT_FAILED' };
    }
}
