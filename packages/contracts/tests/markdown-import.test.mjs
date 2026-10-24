import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { buildMarkdownSchemas, sha256 } from '../extensions/markdown-import/source.mjs';

const root = new URL('../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/u, '$1');
const read = path => JSON.parse(readFileSync(join(root, path), 'utf8'));
function validator() {
  assert.ok(existsSync(join(root, 'extensions/markdown-import/ResumeImportTask.schema.json')), 'Markdown local contract is missing');
  const ajv = new Ajv2020({ strict: true, allErrors: true });
  addFormats(ajv);
  for (const keyword of ['x-jdlens-contract-version', 'x-jdlens-source-hashes', 'x-jdlens-map']) ajv.addKeyword({ keyword });
  for (const name of readdirSync(join(root, 'schemas/v2'))) ajv.addSchema(read(`schemas/v2/${name}`));
  ajv.addSchema(read('extensions/markdown-import/MarkdownParseResult.schema.json'));
  return ajv.compile(read('extensions/markdown-import/ResumeImportTask.schema.json'));
}
test('CCR14 extension is exactly derived from frozen definitions with bound source artifacts', () => {
  for (const [title, schema] of Object.entries(buildMarkdownSchemas())) assert.deepEqual(read(`extensions/markdown-import/${title}.schema.json`), schema);
  for (const [path, hash] of Object.entries(read('extensions/markdown-import/manifest.json').files)) assert.equal(sha256(readFileSync(join(root, 'extensions/markdown-import', path))), hash);
});
const block = { blockId: '11111111-1111-4111-8111-111111111111', blockIndex: 0, pageNumber: null, text: '# 示例\n\n| 学校 | 专业 |\n|---|---|\n| 示例大学 | 软件 |', styleHints: ['source:markdown'], confidence: 1, warnings: [] };
const task = () => ({ taskId: '22222222-2222-4222-8222-222222222222', stage: 'extracting', progress: 0.4, parseResult: { mediaType: 'text/markdown', sizeBytes: 100, pageCount: null, blocks: [structuredClone(block)], warnings: [] }, structureResult: null, reviewDraft: null, unclassifiedFragmentDecisions: [], error: null, expiresAt: '2026-10-31T00:00:00Z', updatedAt: '2026-10-24T00:00:00Z' });
test('CCR14 accepts one whole Markdown source and the original PDF task', () => {
  const validate = validator(); const value = task();
  assert.equal(validate(value), true, JSON.stringify(validate.errors));
  value.parseResult.mediaType = 'application/pdf'; value.parseResult.blocks[0].styleHints = [];
  assert.equal(validate(value), true, JSON.stringify(validate.errors));
});
test('CCR14 rejects fragmented Markdown, forged pages, unknown fields and unknown media', () => {
  const validate = validator();
  for (const mutate of [v => v.parseResult.blocks.push(structuredClone(block)), v => v.parseResult.pageCount = 1, v => v.parseResult.blocks[0].pageNumber = 1, v => v.parseResult.secret = 'x', v => v.parseResult.mediaType = 'application/zip', v => v.parseResult.blocks[0].styleHints = []]) {
    const value = task(); mutate(value); assert.equal(validate(value), false);
  }
});
