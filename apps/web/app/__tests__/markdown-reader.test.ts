import { describe, expect, it } from 'vitest';
import { readMarkdownFile } from '../app/resumes/import/_lib/markdown-import';

const signal = () => new AbortController().signal;
const file = (text: string | Uint8Array, type = 'text/markdown') => new File([text as BlobPart], 'resume.md', { type });
describe('whole Markdown local reading', () => {
  it('preserves raw headings, tables, links, emoji, CRLF and HTML-like text without rendering', async () => {
    const raw = '# 示例 😀\r\n\r\n| 学校 | 专业 |\r\n|---|---|\r\n| 示例大学 | 软件 |\r\n\n[作品](https://example.invalid/)\n<script>synthetic()</script>';
    const source = await readMarkdownFile(file('\ufeff' + raw), signal());
    expect(source.mediaType).toBe('text/markdown'); expect(source.pageCount).toBeNull();
    expect(source.blocks).toHaveLength(1); expect(source.blocks[0]?.text).toBe(raw);
    expect(source.blocks[0]?.styleHints).toEqual(['source:markdown']);
  });
  it('counts Unicode code points, accepts exactly 20000 and rejects 20001 without truncation', async () => {
    expect((await readMarkdownFile(file('😀'.repeat(20000)), signal())).blocks[0]?.text).toBe('😀'.repeat(20000));
    await expect(readMarkdownFile(file('😀'.repeat(20001)), signal())).rejects.toMatchObject({ code: 'VALIDATION_PAYLOAD_TOO_LARGE', message: expect.stringContaining('20000') });
  });
  it('differentiates invalid UTF-8, binary controls and whitespace-only input', async () => {
    await expect(readMarkdownFile(file(new Uint8Array([0xff, 0xfe, 0x61])), signal())).rejects.toMatchObject({ code: 'PARSE_FILE_CORRUPT' });
    await expect(readMarkdownFile(file('MZ\u0000binary'), signal())).rejects.toMatchObject({ code: 'SECURITY_FILE_SIGNATURE_MISMATCH' });
    await expect(readMarkdownFile(file(' \r\n\t'), signal())).rejects.toMatchObject({ code: 'PARSE_FILE_NO_TEXT' });
  });
  it('rejects metadata limits before reading and ignores late bytes after cancellation', async () => {
    let reads = 0;
    const oversized = { name: 'resume.md', type: '', size: 10485761, arrayBuffer: async () => { reads++; return new ArrayBuffer(1); } } as File;
    await expect(readMarkdownFile(oversized, signal())).rejects.toMatchObject({ code: 'VALIDATION_PAYLOAD_TOO_LARGE' });
    expect(reads).toBe(0);
    const controller = new AbortController();
    let finish!: (value: ArrayBuffer) => void;
    const delayed = { name: 'resume.md', type: '', size: 10, arrayBuffer: () => new Promise<ArrayBuffer>(resolve => { finish = resolve; }) } as File;
    const reading = readMarkdownFile(delayed, controller.signal);
    controller.abort(); finish(new TextEncoder().encode('# 示例').buffer);
    await expect(reading).rejects.toMatchObject({ code: 'CLIENT_CANCELLED' });
  });
});
