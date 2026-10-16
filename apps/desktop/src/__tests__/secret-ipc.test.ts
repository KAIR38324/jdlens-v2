import assert from 'node:assert/strict';
import test from 'node:test';
import { secretOperation } from '../secret-ipc.js';
const protector = { isEncryptionAvailable: () => true, encryptString: (v: string) => Buffer.from('cipher:' + v), decryptString: (b: Buffer) => b.toString().slice(7) };
test('only the owner main frame at the precise origin may protect secrets', () => {
    const context = { senderId: 7, ownerId: 7, mainFrame: true, origin: 'http://127.0.0.1:31873' };
    assert.deepEqual(secretOperation('protect', 'sk-synthetic', { ...context, senderId: 8 }, protector), { ok: false, code: 'SECRET_INPUT_INVALID' });
    assert.deepEqual(secretOperation('protect', 'sk-synthetic', { ...context, mainFrame: false }, protector), { ok: false, code: 'SECRET_INPUT_INVALID' });
    assert.deepEqual(secretOperation('protect', 'sk-synthetic', { ...context, origin: 'https://evil.test' }, protector), { ok: false, code: 'SECRET_INPUT_INVALID' });
    assert.deepEqual(secretOperation('protect', 's'.repeat(4097), context, protector), { ok: false, code: 'SECRET_INPUT_INVALID' });
    assert.deepEqual(secretOperation('protect', 'secret', context, { ...protector, isEncryptionAvailable: () => false }), { ok: false, code: 'SECRET_PROTECTION_UNAVAILABLE' });
    const encrypted = secretOperation('protect', 'sk-synthetic', context, protector);
    assert.equal(encrypted.ok, true);
    if (encrypted.ok)
        assert.deepEqual(secretOperation('unprotect', encrypted.value, context, protector), { ok: true, value: 'sk-synthetic' });
    assert.deepEqual(secretOperation('unprotect', 'not base64!', context, protector), { ok: false, code: 'SECRET_INPUT_INVALID' });
    assert.deepEqual(secretOperation('protect', 'secret', context, { ...protector, encryptString: () => { throw Error('sensitive'); } }), { ok: false, code: 'SECRET_ENCRYPT_FAILED' });
});
