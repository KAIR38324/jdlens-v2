import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

test('pinned PDF.js recognizes Node utility processes while excluding Electron renderers', async () => {
    const apiRequire = createRequire(new URL('../../../api/package.json', import.meta.url));
    const root = dirname(apiRequire.resolve('pdfjs-dist/package.json'));
    for (const file of ['pdf.mjs', 'pdf.worker.mjs']) {
        const source = await readFile(join(root, 'legacy/build', file), 'utf8');
        const expression = source.match(/^const isNodeJS = (.+);$/mu)?.[1];
        assert.ok(expression, 'Pinned upstream environment detector must remain identifiable');
        const detect = (type: string | undefined, electron: string | undefined, nw?: string) => runInNewContext(expression, {process:{type,versions:{electron,nw},[Symbol.toPrimitive]:()=>'[object process]'}});
        assert.equal(detect(undefined, undefined), true);
        assert.equal(detect('browser', '44.8.0'), true);
        assert.equal(detect('utility', '44.8.0'), true);
        assert.equal(detect('renderer', '44.8.0'), false);
        assert.equal(detect('utility', '44.8.0', '1'), false);
    }
});
