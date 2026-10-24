import { ContractError } from '@jdlens/contract-client';
import { validateMarkdownParseResult, type MarkdownParseResult } from '@jdlens/contract-client/markdown';
import { preflightImportFileMeta, IMPORT_FILE_MAX_BYTES } from '@jdlens/domain';

export const MARKDOWN_MAX_CODE_POINTS = 20_000;
export function isMarkdownFileName(name: string): boolean { return /\.(md|markdown)$/iu.test(name); }
const fail = (code: string, message: string): ContractError => new ContractError({ code, message, retryable: false });
const cancelled = (): ContractError => fail('CLIENT_CANCELLED', '已取消读取 Markdown。');

async function readBytes(file: File, signal: AbortSignal): Promise<ArrayBuffer> {
  if (signal.aborted) throw cancelled();
  // FileReader supports older desktop WebViews and the same abort semantics.
  if (typeof file.arrayBuffer === 'function') return file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    const abort = () => { reader.abort(); reject(cancelled()); };
    const clean = () => signal.removeEventListener('abort', abort);
    reader.onload = () => { clean(); resolve(reader.result as ArrayBuffer); };
    reader.onerror = () => { clean(); reject(fail('PARSE_FILE_CORRUPT', 'Markdown 文件读取失败，请重新选择。')); };
    reader.onabort = () => { clean(); reject(cancelled()); };
    signal.addEventListener('abort', abort, { once: true });
    reader.readAsArrayBuffer(file);
  });
}

/** Keep the exact decoded source (except optional UTF-8 BOM), never render or split it. */
export async function readMarkdownFile(file: File, signal: AbortSignal): Promise<MarkdownParseResult> {
  const meta = preflightImportFileMeta({ fileName: file.name, mimeType: file.type, sizeBytes: file.size });
  if (!meta.ok) throw fail(meta.code, meta.message);
  if (!isMarkdownFileName(file.name)) throw fail('PARSE_FILE_UNSUPPORTED', '请选择 .md 或 .markdown 文档。');
  const bytes = await readBytes(file, signal);
  if (signal.aborted) throw cancelled();
  if (bytes.byteLength > IMPORT_FILE_MAX_BYTES) throw fail('VALIDATION_PAYLOAD_TOO_LARGE', 'Markdown 文件超过 10MB 上限。');
  let text: string;
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { throw fail('PARSE_FILE_CORRUPT', 'Markdown 不是有效的 UTF-8 文本，请另存为 UTF-8 后重试。'); }
  // UTF-8 has no magic number: validate actual text instead of trusting its suffix/MIME.
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(text)) throw fail('SECURITY_FILE_SIGNATURE_MISMATCH', 'Markdown 包含二进制或不支持的控制字符，请重新导出为 UTF-8 文本。');
  if (!text.trim()) throw fail('PARSE_FILE_NO_TEXT', 'Markdown 中没有可导入的文字。');
  let count = 0;
  for (const _point of text) {
    if (++count > MARKDOWN_MAX_CODE_POINTS) throw fail('VALIDATION_PAYLOAD_TOO_LARGE', 'Markdown 整篇导入最多支持 20000 字符（含空格和换行）；请精简或另存为多份文档后分别导入。原文未截断，也未调用 AI。');
  }
  const result: MarkdownParseResult = { mediaType: 'text/markdown', sizeBytes: bytes.byteLength, pageCount: null, blocks: [{ blockId: crypto.randomUUID(), blockIndex: 0, pageNumber: null, text, bbox: null, styleHints: ['source:markdown'], confidence: 1, warnings: [] }], warnings: [] };
  if (!validateMarkdownParseResult(result)) throw fail('VALIDATION_SCHEMA', 'Markdown 原文未通过本地结构校验，请重新选择文件。');
  return result;
}
