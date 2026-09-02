/**
 * Budgeted ZIP archive reading for backup import (integration review B-04 /
 * rework F-R2-B01; TRD §1.2/§5.5).
 *
 * Security boundary: entry metadata is taken from the EOCD/ZIP64 central
 * directory ONLY — never from attacker-controlled local file headers — and
 * every central entry is cross-checked against its local header (name,
 * method, flags, CRC and sizes, with the data-descriptor carve-out). The
 * physical layout must be contiguous: first entry at offset 0, each entry's
 * data (+ descriptor) ending exactly where the next local header starts, and
 * the last entry ending exactly at the central directory. Hidden local
 * entries, duplicate names, overlapping entries and trailing garbage are
 * rejected before any inflation.
 *
 * Hard budgets are enforced twice:
 *
 * - BEFORE inflation, from central-directory metadata: whole-archive
 *   compressed size, entry count, per-entry uncompressed size, cumulative
 *   uncompressed size, aggregate compression ratio;
 * - DURING inflation, by counting actual output bytes per entry (fail
 *   closed the moment an entry produces more than it declared).
 *
 * Inflation runs entry by entry under those counters; a final CRC-32 check
 * per entry rejects corrupted or tampered streams. There is no unconstrained
 * `unzipSync()` anywhere in this module.
 */

import { Inflate } from "fflate";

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

/** Structural / integrity failure of the archive itself (not a budget). */
export class BackupArchiveError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackupArchiveError";
  }
}

// ---------------------------------------------------------------------------
// Binary helpers
// ---------------------------------------------------------------------------

const SIG_LOCAL = 0x04034b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_EOCD = 0x06054b50;
const SIG_ZIP64_EOCD = 0x06064b50;
const SIG_ZIP64_LOCATOR = 0x07064b50;
const SIG_DATA_DESCRIPTOR = 0x08074b50;

const FLAG_ENCRYPTED = 0x0001;
const FLAG_DATA_DESCRIPTOR = 0x0008;

const METHOD_STORED = 0;
const METHOD_DEFLATE = 8;

const textDecoder = new TextDecoder();

function u16(view: DataView, offset: number): number {
  return view.getUint16(offset, true);
}

function u32(view: DataView, offset: number): number {
  return view.getUint32(offset, true);
}

/** 64-bit little-endian read; rejects values beyond the safe-integer range. */
function u64(view: DataView, offset: number): number {
  const lo = view.getUint32(offset, true);
  const hi = view.getUint32(offset + 4, true);
  const value = hi * 0x100000000 + lo;
  if (!Number.isSafeInteger(value)) {
    throw new BackupArchiveError("ZIP64 数值超出安全整数范围");
  }
  return value;
}

// CRC-32 (IEEE), table-driven — fflate does not export one.
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < data.length; i += 1) {
    crc = CRC_TABLE[(crc ^ data[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// ---------------------------------------------------------------------------
// Central directory parsing (EOCD / ZIP64)
// ---------------------------------------------------------------------------

export interface CentralDirectoryEntry {
  name: string;
  method: number;
  flags: number;
  crc: number;
  compressed: number;
  uncompressed: number;
  localOffset: number;
  /** True when any size/offset came from the ZIP64 extra field. */
  zip64: boolean;
}

export interface ParsedZip {
  entries: CentralDirectoryEntry[];
  /** Absolute offset where the central directory begins. */
  centralDirectoryOffset: number;
}

interface Eocd {
  entryCount: number;
  centralSize: number;
  centralOffset: number;
  /** Absolute offset of the EOCD record itself. */
  eocdOffset: number;
  /** ZIP64 layout anchors, when the archive uses ZIP64 EOCD + locator. */
  zip64: { eocdOffset: number; locatorOffset: number } | null;
}

function findEocd(bytes: Uint8Array, view: DataView): Eocd {
  if (bytes.length < 22) {
    throw new BackupArchiveError("文件太小，不是合法的 ZIP 文件");
  }
  const minOffset = Math.max(0, bytes.length - 22 - 0xffff);
  for (let offset = bytes.length - 22; offset >= minOffset; offset -= 1) {
    if (u32(view, offset) !== SIG_EOCD) continue;
    const commentLength = u16(view, offset + 20);
    // The comment must end exactly at EOF — this rejects trailing garbage.
    if (offset + 22 + commentLength !== bytes.length) continue;

    const diskNumber = u16(view, offset + 4);
    const centralDisk = u16(view, offset + 6);
    const entriesOnDisk = u16(view, offset + 8);
    let entryCount = u16(view, offset + 10);
    let centralSize = u32(view, offset + 12);
    let centralOffset = u32(view, offset + 16);
    let zip64: Eocd["zip64"] = null;

    if (
      entryCount === 0xffff ||
      entriesOnDisk === 0xffff ||
      centralSize === 0xffffffff ||
      centralOffset === 0xffffffff
    ) {
      // ZIP64: the locator sits immediately before the EOCD.
      if (offset < 20 || u32(view, offset - 20) !== SIG_ZIP64_LOCATOR) {
        throw new BackupArchiveError("ZIP64 归档缺少 EOCD 定位记录");
      }
      const locatorOffset = offset - 20;
      if (u32(view, locatorOffset + 4) !== 0 || u32(view, locatorOffset + 16) !== 1) {
        throw new BackupArchiveError("不支持多磁盘 ZIP64 归档");
      }
      const zip64Offset = u64(view, locatorOffset + 8);
      if (zip64Offset + 56 > bytes.length || u32(view, zip64Offset) !== SIG_ZIP64_EOCD) {
        throw new BackupArchiveError("ZIP64 EOCD 记录缺失或越界");
      }
      if (u64(view, zip64Offset + 4) !== 44) {
        throw new BackupArchiveError("ZIP64 EOCD 记录大小不合法");
      }
      if (u32(view, zip64Offset + 16) !== 0 || u32(view, zip64Offset + 20) !== 0) {
        throw new BackupArchiveError("不支持多磁盘 ZIP64 归档");
      }
      entryCount = u64(view, zip64Offset + 32);
      centralSize = u64(view, zip64Offset + 40);
      centralOffset = u64(view, zip64Offset + 48);
      zip64 = { eocdOffset: zip64Offset, locatorOffset };
    } else if (diskNumber !== 0 || centralDisk !== 0 || entriesOnDisk !== entryCount) {
      throw new BackupArchiveError("不支持多磁盘 ZIP 归档");
    }

    if (centralOffset + centralSize > bytes.length) {
      throw new BackupArchiveError("中央目录越界");
    }
    return { entryCount, centralSize, centralOffset, eocdOffset: offset, zip64 };
  }
  throw new BackupArchiveError("找不到 EOCD 记录，不是合法的 ZIP 文件");
}

function parseZip64Extra(
  view: DataView,
  extraOffset: number,
  extraLength: number,
  needed: { uncompressed: boolean; compressed: boolean; localOffset: boolean },
): { uncompressed?: number; compressed?: number; localOffset?: number } {
  let cursor = extraOffset;
  const end = extraOffset + extraLength;
  while (cursor + 4 <= end) {
    const tag = u16(view, cursor);
    const size = u16(view, cursor + 2);
    const body = cursor + 4;
    if (body + size > end) break;
    if (tag === 0x0001) {
      // Values appear only for fields whose 32-bit form is the sentinel,
      // in the fixed order: uncompressed, compressed, local offset, disk.
      const result: { uncompressed?: number; compressed?: number; localOffset?: number } = {};
      let p = body;
      if (p + 8 > end) break;
      if (needed.uncompressed) {
        result.uncompressed = u64(view, p);
        p += 8;
      }
      if (needed.compressed) {
        if (p + 8 > body + size) break;
        result.compressed = u64(view, p);
        p += 8;
      }
      if (needed.localOffset) {
        if (p + 8 > body + size) break;
        result.localOffset = u64(view, p);
      }
      return result;
    }
    cursor = body + size;
  }
  throw new BackupArchiveError("ZIP64 extra 字段缺失或不完整");
}

/**
 * Parses the EOCD/ZIP64 central directory into authoritative entry metadata.
 * Throws BackupArchiveError on any structural problem. When `maxEntries` is
 * given, an EOCD-declared entry count above the budget throws
 * BackupBudgetError BEFORE a single central record is parsed.
 */
export function parseZipCentralDirectory(bytes: Uint8Array, maxEntries?: number): ParsedZip {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const eocd = findEocd(bytes, view);

  if (maxEntries !== undefined && eocd.entryCount > maxEntries) {
    throw new BackupBudgetError(
      "maxEntries",
      `备份声明 ${eocd.entryCount} 个条目，超过预算 ${maxEntries}`,
    );
  }

  const entries: CentralDirectoryEntry[] = [];
  const seenNames = new Set<string>();
  let offset = eocd.centralOffset;

  for (let i = 0; i < eocd.entryCount; i += 1) {
    if (offset + 46 > bytes.length || u32(view, offset) !== SIG_CENTRAL) {
      throw new BackupArchiveError(`中央目录第 ${i + 1} 条记录损坏或越界`);
    }
    const flags = u16(view, offset + 8);
    const method = u16(view, offset + 10);
    const crc = u32(view, offset + 16);
    let compressed = u32(view, offset + 20);
    let uncompressed = u32(view, offset + 24);
    const nameLength = u16(view, offset + 28);
    const extraLength = u16(view, offset + 30);
    const commentLength = u16(view, offset + 32);
    const diskStart = u16(view, offset + 34);
    let localOffset = u32(view, offset + 42);
    if (diskStart !== 0 && diskStart !== 0xffff) {
      throw new BackupArchiveError(`条目 ${i + 1} 位于非零磁盘（多磁盘归档不受支持）`);
    }

    const zip64 =
      compressed === 0xffffffff || uncompressed === 0xffffffff || localOffset === 0xffffffff;
    if (zip64) {
      const patched = parseZip64Extra(view, offset + 46 + nameLength, extraLength, {
        uncompressed: uncompressed === 0xffffffff,
        compressed: compressed === 0xffffffff,
        localOffset: localOffset === 0xffffffff,
      });
      if (patched.uncompressed !== undefined) uncompressed = patched.uncompressed;
      if (patched.compressed !== undefined) compressed = patched.compressed;
      if (patched.localOffset !== undefined) localOffset = patched.localOffset;
    }

    const name = textDecoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
    if (name.length === 0 || name.includes("..") || name.startsWith("/")) {
      throw new BackupArchiveError(`条目名称不合法：${name || "(空)"}`);
    }
    if (seenNames.has(name)) {
      throw new BackupArchiveError(`中央目录包含重复条目：${name}`);
    }
    seenNames.add(name);
    if (flags & FLAG_ENCRYPTED) {
      throw new BackupArchiveError(`条目 ${name} 已加密，备份不支持加密归档`);
    }
    if (method !== METHOD_STORED && method !== METHOD_DEFLATE) {
      throw new BackupArchiveError(`条目 ${name} 使用了不支持的压缩方法 ${method}`);
    }

    entries.push({ name, method, flags, crc, compressed, uncompressed, localOffset, zip64 });
    offset += 46 + nameLength + extraLength + commentLength;
  }

  if (offset !== eocd.centralOffset + eocd.centralSize) {
    throw new BackupArchiveError("中央目录记录数与目录大小不一致");
  }

  // Layout adjacency (F-R3 quality item): nothing undeclared may sit between
  // the central directory and the EOCD — in ZIP64 layout the ZIP64 EOCD and
  // locator must tile the gap exactly (56 + 20 bytes), otherwise the EOCD
  // must start the byte after the central directory ends.
  const centralEnd = eocd.centralOffset + eocd.centralSize;
  if (eocd.zip64) {
    if (
      eocd.zip64.eocdOffset !== centralEnd ||
      eocd.zip64.locatorOffset !== centralEnd + 56 ||
      eocd.eocdOffset !== centralEnd + 76
    ) {
      throw new BackupArchiveError("中央目录与 EOCD 之间存在未声明的字节");
    }
  } else if (eocd.eocdOffset !== centralEnd) {
    throw new BackupArchiveError("中央目录与 EOCD 之间存在未声明的字节");
  }
  return { entries, centralDirectoryOffset: eocd.centralOffset };
}

// ---------------------------------------------------------------------------
// Local-header cross-check and physical-layout verification
// ---------------------------------------------------------------------------

interface LocalInfo {
  dataStart: number;
  dataEnd: number;
  /** Total bytes the entry occupies, including an optional data descriptor. */
  entryEnd: number;
}

/**
 * Verifies one central entry against its local header and returns the exact
 * byte range the entry occupies. Any local/central disagreement is rejected
 * (the single allowed asymmetry: with the data-descriptor flag the local
 * header may carry zero sizes, in which case the descriptor itself is
 * checked against the central metadata).
 */
function verifyLocalEntry(
  bytes: Uint8Array,
  view: DataView,
  entry: CentralDirectoryEntry,
): LocalInfo {
  const at = entry.localOffset;
  if (at + 30 > bytes.length || u32(view, at) !== SIG_LOCAL) {
    throw new BackupArchiveError(`条目 ${entry.name} 的本地文件头缺失或越界`);
  }
  const flags = u16(view, at + 6);
  const method = u16(view, at + 8);
  const crc = u32(view, at + 14);
  let compressed = u32(view, at + 18);
  let uncompressed = u32(view, at + 22);
  const nameLength = u16(view, at + 26);
  const extraLength = u16(view, at + 28);

  const localName = textDecoder.decode(bytes.subarray(at + 30, at + 30 + nameLength));
  if (localName !== entry.name) {
    throw new BackupArchiveError(`条目 ${entry.name} 的本地/中央文件名不一致`);
  }
  if (method !== entry.method || flags !== entry.flags) {
    throw new BackupArchiveError(`条目 ${entry.name} 的本地/中央方法与标志不一致`);
  }

  // ZIP64 local headers carry sentinel sizes plus a ZIP64 extra field with
  // the real values (uncompressed, then compressed).
  if (compressed === 0xffffffff || uncompressed === 0xffffffff) {
    const patched = parseZip64Extra(view, at + 30 + nameLength, extraLength, {
      uncompressed: uncompressed === 0xffffffff,
      compressed: compressed === 0xffffffff,
      localOffset: false,
    });
    if (patched.uncompressed !== undefined) uncompressed = patched.uncompressed;
    if (patched.compressed !== undefined) compressed = patched.compressed;
  }

  const dataStart = at + 30 + nameLength + extraLength;
  const dataEnd = dataStart + entry.compressed;
  if (dataEnd > bytes.length) {
    throw new BackupArchiveError(`条目 ${entry.name} 的数据越界`);
  }

  if (flags & FLAG_DATA_DESCRIPTOR) {
    // Local sizes are allowed to be zero when a descriptor follows; if they
    // are present they must still agree with the central directory.
    if (
      (compressed !== 0 || uncompressed !== 0 || crc !== 0) &&
      (compressed !== entry.compressed || uncompressed !== entry.uncompressed || crc !== entry.crc)
    ) {
      throw new BackupArchiveError(`条目 ${entry.name} 的本地/中央尺寸不一致`);
    }
    // The descriptor itself must restate the central values exactly.
    let cursor = dataEnd;
    if (cursor + 4 > bytes.length) {
      throw new BackupArchiveError(`条目 ${entry.name} 的数据描述符越界`);
    }
    if (u32(view, cursor) === SIG_DATA_DESCRIPTOR) cursor += 4;
    const descriptorSize = entry.zip64 ? 20 : 12;
    if (cursor + descriptorSize > bytes.length) {
      throw new BackupArchiveError(`条目 ${entry.name} 的数据描述符越界`);
    }
    const descCrc = u32(view, cursor);
    const descCompressed = entry.zip64 ? u64(view, cursor + 4) : u32(view, cursor + 4);
    const descUncompressed = entry.zip64 ? u64(view, cursor + 12) : u32(view, cursor + 8);
    if (
      descCrc !== entry.crc ||
      descCompressed !== entry.compressed ||
      descUncompressed !== entry.uncompressed
    ) {
      throw new BackupArchiveError(`条目 ${entry.name} 的数据描述符与中央目录不一致`);
    }
    return { dataStart, dataEnd, entryEnd: cursor + descriptorSize };
  }

  if (compressed !== entry.compressed || uncompressed !== entry.uncompressed || crc !== entry.crc) {
    throw new BackupArchiveError(`条目 ${entry.name} 的本地/中央元数据不一致`);
  }
  return { dataStart, dataEnd, entryEnd: dataEnd };
}

/**
 * Verifies the physical layout: entries must tile the file contiguously
 * from offset 0 up to the central directory, in their local-header order.
 * Gaps (hidden local entries), overlaps and misplaced data are rejected.
 */
function verifyLayout(
  entries: CentralDirectoryEntry[],
  locals: Map<string, LocalInfo>,
  centralDirectoryOffset: number,
): void {
  const sorted = [...entries].sort((a, b) => a.localOffset - b.localOffset);
  let expectedOffset = 0;
  for (const entry of sorted) {
    if (entry.localOffset !== expectedOffset) {
      throw new BackupArchiveError(
        `条目 ${entry.name} 之前存在未声明的数据（隐藏条目或重叠），归档不受信任`,
      );
    }
    expectedOffset = locals.get(entry.name)!.entryEnd;
  }
  if (entries.length === 0) return;
  if (expectedOffset !== centralDirectoryOffset) {
    throw new BackupArchiveError("本地数据区与中央目录之间存在未声明的数据");
  }
}

// ---------------------------------------------------------------------------
// Budgeted, counted inflation
// ---------------------------------------------------------------------------

/** Inflates one entry, counting actual output and verifying CRC-32. */
function inflateEntry(
  bytes: Uint8Array,
  entry: CentralDirectoryEntry,
  local: LocalInfo,
  budgets: BackupBudgets,
): Uint8Array {
  const data = bytes.subarray(local.dataStart, local.dataEnd);
  let output: Uint8Array;

  if (entry.method === METHOD_STORED) {
    // Stored: output IS the data; the slice length is the produced size and
    // must equal the declared uncompressed size.
    if (data.length !== entry.uncompressed) {
      throw new BackupArchiveError(`条目 ${entry.name} 的存储数据长度与中央目录不一致`);
    }
    output = data.slice();
  } else {
    const chunks: Uint8Array[] = [];
    let produced = 0;
    const inflater = new Inflate();
    inflater.ondata = (chunk: Uint8Array) => {
      produced += chunk.length;
      if (produced > entry.uncompressed || produced > budgets.maxEntryBytes) {
        // Fail closed the instant actual output exceeds the declared size.
        throw new BackupBudgetError(
          "maxEntryBytes",
          `条目 ${entry.name} 实际解压输出超过声明大小 ${entry.uncompressed} 字节`,
        );
      }
      chunks.push(chunk);
    };
    inflater.push(data, true);
    if (produced !== entry.uncompressed) {
      throw new BackupArchiveError(
        `条目 ${entry.name} 实际解压 ${produced} 字节，与中央目录声明的 ${entry.uncompressed} 字节不一致`,
      );
    }
    output = chunks.length === 1 ? chunks[0]! : concat(chunks, produced);
  }

  if (crc32(output) !== entry.crc) {
    throw new BackupArchiveError(`条目 ${entry.name} 的 CRC-32 校验失败`);
  }
  return output;
}

function concat(chunks: Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Reads a backup ZIP under hard resource budgets. Throws BackupBudgetError on
 * budget violations, BackupArchiveError on structural/integrity problems
 * (callers map these to structured inspection issues; nothing here ever
 * inflates an unchecked entry).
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

  // Authoritative metadata: EOCD/ZIP64 central directory only. The declared
  // entry count is budget-checked before a single central record is parsed.
  const parsed = parseZipCentralDirectory(bytes, budgets.maxEntries);
  const { entries } = parsed;

  if (entries.length > budgets.maxEntries) {
    throw new BackupBudgetError(
      "maxEntries",
      `备份包含 ${entries.length} 个条目，超过预算 ${budgets.maxEntries}`,
    );
  }

  let totalUncompressed = 0;
  for (const entry of entries) {
    if (entry.uncompressed > budgets.maxEntryBytes) {
      throw new BackupBudgetError(
        "maxEntryBytes",
        `条目 ${entry.name} 解压后 ${entry.uncompressed} 字节，超过单条目预算 ${budgets.maxEntryBytes} 字节`,
      );
    }
    totalUncompressed += entry.uncompressed;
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

  // Cross-check every entry's local header and the physical layout BEFORE
  // any inflation: attacker-tampered local metadata, hidden entries and
  // trailing garbage are all rejected here.
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const locals = new Map<string, LocalInfo>();
  for (const entry of entries) {
    locals.set(entry.name, verifyLocalEntry(bytes, view, entry));
  }
  verifyLayout(entries, locals, parsed.centralDirectoryOffset);

  // All budgets passed and metadata is consistent: inflate entry by entry,
  // still counting actual output and verifying CRC-32 per entry.
  const files: Record<string, Uint8Array> = {};
  let producedTotal = 0;
  for (const entry of entries) {
    const output = inflateEntry(bytes, entry, locals.get(entry.name)!, budgets);
    producedTotal += output.length;
    if (producedTotal > budgets.maxTotalUncompressedBytes) {
      throw new BackupBudgetError(
        "maxTotalUncompressedBytes",
        `备份实际解压输出超过累计预算 ${budgets.maxTotalUncompressedBytes} 字节`,
      );
    }
    files[entry.name] = output;
  }
  return files;
}
