import { ResumeHistoryBackupPackage as validateBackup, ResumeVersion as validateVersion } from './generated/resume-history/validators.js';
import type { ResumeHistoryBackupPackage, ResumeVersion } from './generated/resume-history/schemas/index.js';

export type { ResumeHistoryBackupPackage, ResumeVersion } from './generated/resume-history/schemas/index.js';
export const RESUME_HISTORY_FORMAT = '2.2.0' satisfies ResumeHistoryBackupPackage['schemaVersion'];

export function isResumeVersion(value: unknown): value is ResumeVersion {
  return validateVersion(value) === true;
}

export function isResumeHistoryBackupPackage(value: unknown): value is ResumeHistoryBackupPackage {
  return validateBackup(value) === true;
}
