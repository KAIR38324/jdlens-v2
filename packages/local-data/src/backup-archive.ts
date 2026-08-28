/**
 * Budgeted ZIP archive reading for backup import (integration review B-04;
 * TRD §1.2/§5.5).
 *
 * `unzipSync()` inflates EVERY entry before returning, so a tiny but highly
 * compressed archive could allocate unbounded memory before the manifest is
 * even validated. This module walks the ZIP central directory FIRST (fflate's
 * `Unzip` reports per-entry compressed/uncompressed sizes without
 * decompressing when `file.start()` is never called) and enforces hard
 * budgets before any inflation happens:
 *
 * - compressed size of the whole archive;
 * - entry count;
 * - per-entry uncompressed size;
 * - cumulative uncompressed size;
 * - aggregate compression ratio (zip-bomb guard).
 *
 * Entries without a central-directory size (streaming-created zips) are
 * rejected fail-safe: their decompressed size cannot be bounded up front.
 * Only after all budgets pass does the bounded `unzipSync` run.
 */

import { Unzip, unzipSync } from "fflate";

export interface BackupBudgets {
  /** Max compressed size of the uploaded archive (bytes). */
  maxCompressedBytes: number;
  /** Max number of ZIP entries. */
  maxEntries: number;
  /** Max uncompressed size of a single entry (bytes). */
  maxEntryBytes: number;
  /** Max cumulative uncompressed size across all entries (bytes). */
  maxTotalUncompressedBytes: number;
  /** Max ratio totalUncompressed / compressed (zip-bomb guard). */
  maxCompressionRatio: number;
}

/**
 * Generous defaults: real backups hold 11 small canonical-JSON files, so even
 * heavy local usage stays far below these bounds.
 */
export const DEFAULT_BACKUP_BUDGETS: BackupBudgets = {
  maxCompressedBytes: 64 * 1024 * 1024,
  maxEntries: 64,
  maxEntryBytes: 32 * 1024 * 1024,
  maxTotalUncompressedBytes: 128 * 1024 * 1024,
  maxCompressionRatio: 100,
};

export class BackupBudgetError extends Error {
  constructor(
    readonly budget: keyof BackupBudgets | "unknown-entry-size",
    message: string,
  ) {
    super(message);
    this.name = "BackupBudgetError";
  }
}

interface CentralEntry {
  name: string;
  compressed: number;
  original: number;
}

/** Reads central-directory metadata WITHOUT inflating any entry. */
function readCentralDirectory(bytes: Uint8Array): CentralEntry[] {
  const entries: CentralEntry[] = [];
  const walker = new Unzip();
  walker.onfile = (file) => {
    entries.push({
      name: file.name,
      // Streaming-created archives omit sizes in the local header AND may
      // carry data descriptors; undefined means we cannot bound inflation.
      compressed: file.size ?? Number.NaN,
      original: file.originalSize ?? Number.NaN,
    });
    // Deliberately never call file.start(): no decompression in this pass.
  };
  walker.push(bytes, true);
  return entries;
}

/**
 * Enforces all budgets against the central directory, then inflates. Throws
 * BackupBudgetError on any violation; throws on malformed ZIP (callers map
 * that to the "not a ZIP" inspection issue, as before).
 */
export function readBackupArchive(
  bytes: Uint8Array,
  budgets: BackupBudgets = DEFAULT_BACKUP_BUDGETS,
): Record<string, Uint8Array> {
  if (bytes.length > budgets.maxCompressedBytes) {
    throw new BackupBudgetError(
      "maxCompressedBytes",
      `备份文件压缩后大小 ${bytes.length} 字节，超过预算 ${budgets.maxCompressedBytes} 字节`,
    );
  }

  const entries = readCentralDirectory(bytes);

  if (entries.length > budgets.maxEntries) {
    throw new BackupBudgetError(
      "maxEntries",
      `备份包含 ${entries.length} 个条目，超过预算 ${budgets.maxEntries}`,
    );
  }

  let totalUncompressed = 0;
  for (const entry of entries) {
    if (!Number.isFinite(entry.original) || !Number.isFinite(entry.compressed)) {
      throw new BackupBudgetError(
        "unknown-entry-size",
        `条目 ${entry.name} 缺少中央目录尺寸信息，无法预先限定解压大小`,
      );
    }
    if (entry.original > budgets.maxEntryBytes) {
      throw new BackupBudgetError(
        "maxEntryBytes",
        `条目 ${entry.name} 解压后 ${entry.original} 字节，超过单条目预算 ${budgets.maxEntryBytes} 字节`,
      );
    }
    totalUncompressed += entry.original;
  }

  if (totalUncompressed > budgets.maxTotalUncompressedBytes) {
    throw new BackupBudgetError(
      "maxTotalUncompressedBytes",
      `备份解压后共 ${totalUncompressed} 字节，超过累计预算 ${budgets.maxTotalUncompressedBytes} 字节`,
    );
  }

  if (bytes.length > 0 && totalUncompressed / bytes.length > budgets.maxCompressionRatio) {
    throw new BackupBudgetError(
      "maxCompressionRatio",
      `备份压缩比 ${(totalUncompressed / bytes.length).toFixed(1)} 超过预算 ${budgets.maxCompressionRatio}，疑似压缩炸弹`,
    );
  }

  // All budgets passed: inflation is now provably bounded.
  return unzipSync(bytes);
}
