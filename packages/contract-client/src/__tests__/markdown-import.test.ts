import { describe, expect, it } from 'vitest';
import * as client from '../index.js';

describe('approved local Markdown task validation', () => {
  it('exposes a CSP-safe local validator without broadening frozen FileParseResult', () => {
    expect('validateLocalImportTask' in client).toBe(true);
    const parseResult = { mediaType: 'text/markdown', sizeBytes: 8, pageCount: null, blocks: [{ blockId: '11111111-1111-4111-8111-111111111111', blockIndex: 0, pageNumber: null, text: '# 林示例', confidence: 1, styleHints: ['source:markdown'], warnings: [] }], warnings: [] };
    const task = { taskId: '22222222-2222-4222-8222-222222222222', stage: 'extracting', progress: 0.4, parseResult, structureResult: null, reviewDraft: null, unclassifiedFragmentDecisions: [], error: null, expiresAt: '2026-10-31T00:00:00Z', updatedAt: '2026-10-24T00:00:00Z' };
    const validate = (client as unknown as Record<string, (v: unknown) => boolean>).validateLocalImportTask!;
    expect(validate(task)).toBe(true);
    expect(client.validateSchema('FileParseResult', parseResult).valid).toBe(false);
    expect(validate({ ...task, leakedKey: 'fake' })).toBe(false);
    expect(validate({ ...task, parseResult: { ...parseResult, blocks: [parseResult.blocks[0], parseResult.blocks[0]] } })).toBe(false);
    expect(validate({ ...task, parseResult: { ...parseResult, mediaType: 'application/pdf', blocks: [{ ...parseResult.blocks[0], styleHints: [] }] } })).toBe(true);
  });
});
