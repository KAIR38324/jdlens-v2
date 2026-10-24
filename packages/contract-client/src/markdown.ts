/** CCR-14 local-only import extension; frozen HTTP and entity contracts stay unchanged. */
import { ResumeImportTask as relaxed } from './generated/markdown/relaxed-ResumeImportTask.js';
import { MarkdownParseResult as strict } from './generated/markdown/validators.js';
import type { ResumeImportTask } from './generated/markdown/schemas/index.js';

export type { MarkdownParseResult, ResumeImportTask } from './generated/markdown/schemas/index.js';
export type ImportSourceResult = NonNullable<ResumeImportTask['parseResult']>;
export function validateLocalImportTask(value: unknown): boolean { return relaxed(value) === true; }
export function validateMarkdownParseResult(value: unknown): boolean { return strict(value) === true; }
