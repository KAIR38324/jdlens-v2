/**
 * Regression tests for integration review B-04: backup archives must be
 * read under hard resource budgets — compressed size, entry count, per-entry
 * size, cumulative uncompressed size and compression ratio — enforced from
 * the ZIP central directory BEFORE any inflation.
 */
import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import {
  BackupBudgetError,
  DEFAULT_BACKUP_BUDGETS,
  readBackupArchive,
  type BackupBudgets,
} from "../backup-archive.js";
import { inspectBackupZip } from "../backup.js";

const SMALL = { "manifest.json": strToU8("{}") };

function budgets(overrides: Partial<BackupBudgets>): BackupBudgets {
  return { ...DEFAULT_BACKUP_BUDGETS, ...overrides };
}

describe("readBackupArchive budgets (B-04)", () => {
  it("accepts a well-formed small archive", () => {
    const files = readBackupArchive(zipSync(SMALL));
    expect(Object.keys(files)).toContain("manifest.json");
  });

  it("rejects archives exceeding the compressed-size budget", () => {
    const bytes = zipSync({ "a.bin": new Uint8Array(4096).fill(1) }, { level: 0 });
    expect(() => readBackupArchive(bytes, budgets({ maxCompressedBytes: 1024 }))).toThrow(
      BackupBudgetError,
    );
    expect(() => readBackupArchive(bytes, budgets({ maxCompressedBytes: 1024 }))).toThrow(
      /压缩后大小/,
    );
  });

  it("rejects archives exceeding the entry-count budget", () => {
    const many: Record<string, Uint8Array> = {};
    for (let i = 0; i < 8; i += 1) many[`e${i}.json`] = strToU8("[]");
    expect(() => readBackupArchive(zipSync(many), budgets({ maxEntries: 4 }))).toThrow(/8 个条目/);
  });

  it("rejects a single entry exceeding the per-entry uncompressed budget", () => {
    const bytes = zipSync({ "big.json": new Uint8Array(64 * 1024).fill(120) });
    expect(() => readBackupArchive(bytes, budgets({ maxEntryBytes: 1024 }))).toThrow(/单条目预算/);
  });

  it("rejects archives exceeding the cumulative uncompressed budget", () => {
    const bytes = zipSync({
      "a.json": new Uint8Array(8 * 1024).fill(97),
      "b.json": new Uint8Array(8 * 1024).fill(98),
    });
    expect(() =>
      readBackupArchive(bytes, budgets({ maxTotalUncompressedBytes: 10 * 1024 })),
    ).toThrow(/累计预算/);
  });

  it("rejects high-compression-ratio bombs before inflating", () => {
    // ~4MB of highly compressible content in a few KB of zip.
    const bomb = zipSync(
      { "bomb.json": new Uint8Array(4 * 1024 * 1024).fill(32) },
      { level: 9 },
    );
    expect(bomb.length).toBeLessThan(64 * 1024);
    expect(() => readBackupArchive(bomb, budgets({ maxCompressionRatio: 50 }))).toThrow(/压缩比/);
    expect(() => readBackupArchive(bomb, budgets({ maxCompressionRatio: 50 }))).toThrow(
      BackupBudgetError,
    );
  });

  it("throws on malformed ZIP (caller maps to 不是合法的 ZIP 文件)", () => {
    expect(() => readBackupArchive(strToU8("definitely not a zip"))).toThrow();
  });

  it("inspectBackupZip surfaces budget violations as a safe refusal", async () => {
    const bomb = zipSync(
      { "manifest.json": new Uint8Array(2 * 1024 * 1024).fill(32) },
      { level: 9 },
    );
    const inspection = await inspectBackupZip(bomb, {
      budgets: budgets({ maxCompressionRatio: 50 }),
    });
    expect(inspection.valid).toBe(false);
    expect(inspection.issues.some((i) => i.includes("超出备份资源预算"))).toBe(true);
    expect(inspection.manifest).toBeNull();
  });
});
