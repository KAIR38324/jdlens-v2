import assert from 'node:assert/strict';
import test from 'node:test';
import { serviceEnvironment } from '../environment.js';
test('services inherit only required Windows variables, never keys/proxies/runtime overrides', () => {
    const env = serviceEnvironment({ SystemRoot: 'C:\\Windows', TEMP: 'C:\\Temp', PATH: 'poison', NODE_OPTIONS: '--inspect', NODE_PATH: 'C:\\source', HTTPS_PROXY: 'http://secret', OPENAI_API_KEY: 'private', NEXT_PUBLIC_JDLENS_API_BASE: 'http://old' });
    assert.deepEqual(env, { SystemRoot: 'C:\\Windows', TEMP: 'C:\\Temp', NODE_ENV: 'production' });
});
