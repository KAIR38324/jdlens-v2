import { lstat, realpath, open } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { localUpdateConfig, reject, type UpdateConfig } from './manifest.js';
export async function verifyLocalUpdateConfig(resources: string, config: UpdateConfig): Promise<void> {
    try {
        let parent = resolve(resources);
        for (;;) {
            const stat = await lstat(parent); if (!stat.isDirectory() || stat.isSymbolicLink()) reject('UPDATE_CONFIG');
            const next = dirname(parent); if (next === parent) break; parent = next;
        }
        const path = join(resources, 'app-update.yml'), expected = Buffer.from(localUpdateConfig(config));
        const stat = await lstat(path);
        if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1 || stat.size !== expected.length || await realpath(path) !== join(await realpath(resources), 'app-update.yml')) reject('UPDATE_CONFIG');
        const file = await open(path, 'r');
        try {
            const bytes = Buffer.alloc(expected.length + 1); let total = 0;
            while (total < bytes.length) { const { bytesRead } = await file.read(bytes, total, bytes.length - total); if (!bytesRead) break; total += bytesRead; }
            const after = await file.stat();
            if (total !== expected.length || !bytes.subarray(0, total).equals(expected) || stat.ino !== after.ino || stat.dev !== after.dev || stat.size !== after.size || stat.mtimeMs !== after.mtimeMs || stat.ctimeMs !== after.ctimeMs) reject('UPDATE_CONFIG');
        } finally { await file.close(); }
    } catch { reject('UPDATE_CONFIG'); }
}
