import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const LOCAL_IMPORT_VERSION = 'markdown-import/1';
export const MARKDOWN_SCHEMA_BASE = 'https://schemas.jdlens.local/extensions/markdown-import/v1/';
export const MARKDOWN_SCHEMA_TITLES = ['MarkdownParseResult', 'ResumeImportTask'];
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export function buildMarkdownSchemas() {
  const read = title => JSON.parse(readFileSync(new URL(`../../schemas/v2/${title}.schema.json`, import.meta.url), 'utf8'));
  const derive = (title, original) => ({ ...original, $id: `${MARKDOWN_SCHEMA_BASE}${title}.schema.json`, title, 'x-jdlens-contract-version': LOCAL_IMPORT_VERSION });
  const parsed = derive('MarkdownParseResult', read('FileParseResult'));
  parsed.properties.mediaType = { const: 'text/markdown' };
  parsed.properties.pageCount = { type: 'null' };
  parsed.properties.blocks = { ...parsed.properties.blocks, minItems: 1, maxItems: 1, items: { allOf: [parsed.properties.blocks.items, { type: 'object', properties: { pageNumber: { type: 'null' }, styleHints: { type: 'array', contains: { const: 'source:markdown' } } }, required: ['styleHints'] }] } };
  const task = derive('ResumeImportTask', read('ImportTask'));
  task.properties.parseResult = { anyOf: [{ $ref: 'https://schemas.jdlens.local/v2/FileParseResult.schema.json' }, { $ref: parsed.$id }, { type: 'null' }] };
  return { MarkdownParseResult: parsed, ResumeImportTask: task };
}
