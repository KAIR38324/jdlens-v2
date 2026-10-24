import { expect, it } from 'vitest';
import { preflightImportFileMeta } from '../import-review.js';

it('accepts Markdown extensions with common OS MIME reports while rejecting binary declarations', () => {
  for (const fileName of ['resume.md', 'RESUME.MD', 'resume.markdown']) for (const mimeType of ['', 'text/markdown', 'text/x-markdown', 'text/plain', 'application/octet-stream']) expect(preflightImportFileMeta({ fileName, mimeType, sizeBytes: 100 })).toEqual({ ok: true });
  for (const [fileName, mimeType] of [['evil.md', 'application/x-msdownload'], ['resume.pdf', 'text/markdown'], ['notes.txt', 'text/plain']]) expect(preflightImportFileMeta({ fileName: fileName!, mimeType: mimeType!, sizeBytes: 100 }).ok).toBe(false);
});
