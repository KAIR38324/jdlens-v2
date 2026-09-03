/**
 * Regression tests for integration review B-04 and rework F-R2-B01.
 *
 * Budgets (compressed size, entry count, per-entry size, cumulative
 * uncompressed size, compression ratio) are enforced from the EOCD/ZIP64
 * central directory BEFORE inflation, local/central metadata must agree,
 * the physical layout must be contiguous, and actual output is counted
 * during inflation. The mutation matrix below crafts attacker-controlled
 * archives (understated local headers, data descriptors, hidden local
 * entries, duplicates, ZIP64, trailing garbage, output larger than
 * declared) and proves every one is rejected.
 */
import { describe, expect, it } from "vitest";
import { strFromU8, strToU8, zipSync } from "fflate";
import {
  BackupArchiveError,
  BackupBudgetError,
  DEFAULT_BACKUP_BUDGETS,
  parseZipCentralDirectory,
  readBackupArchive,
  type BackupBudgets,
} from "../backup-archive.js";
import { inspectBackupZip } from "../backup.js";

const SMALL = { "manifest.json": strToU8("{}") };

function budgets(overrides: Partial<BackupBudgets>): BackupBudgets {
  return { ...DEFAULT_BACKUP_BUDGETS, ...overrides };
}

// ---------------------------------------------------------------------------
// Mutation helpers (hand-rolled byte patches over real zipSync output)
// ---------------------------------------------------------------------------

function viewOf(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}

/** Offset of the first central-directory header (signature PK\x01\x02). */
function firstCentralOffset(bytes: Uint8Array): number {
  const view = viewOf(bytes);
  for (let i = bytes.length - 22; i >= 0; i -= 1) {
    if (view.getUint32(i, true) === 0x06054b50) return view.getUint32(i + 16, true);
  }
  throw new Error("test helper: no EOCD");
}

/** Local-header field offsets (signature PK\x03\x04 at `at`). */
const LOCAL = { crc: 14, compressed: 18, uncompressed: 22 } as const;
/** Central-header field offsets relative to the central header start. */
const CENTRAL = { crc: 16, compressed: 20, uncompressed: 24, localOffset: 42 } as const;

describe("readBackupArchive budgets (B-04)", () => {
  it("accepts a well-formed small archive", () => {
    const files = readBackupArchive(zipSync(SMALL));
    expect(Object.keys(files)).toContain("manifest.json");
  });

  it("accepts a well-formed multi-entry deflate archive and returns exact bytes", () => {
    const source = {
      "manifest.json": strToU8('{"version":"2.0.0"}'),
      "entities/resumes.json": strToU8('[{"name":"母版"}]'.repeat(200)),
    };
    const files = readBackupArchive(zipSync(source, { level: 9 }));
    expect(strFromU8(files["manifest.json"]!)).toBe('{"version":"2.0.0"}');
    expect(strFromU8(files["entities/resumes.json"]!)).toBe('[{"name":"母版"}]'.repeat(200));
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
    expect(() => readBackupArchive(strToU8("definitely not a zip"))).toThrow(BackupArchiveError);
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

describe("readBackupArchive mutation matrix (F-R2-B01)", () => {
  it("rejects understated local uncompressed size (review reproduction)", () => {
    // Central directory honestly declares 2 MiB; the local header claims 1.
    const bytes = zipSync(
      { "manifest.json": new Uint8Array(2 * 1024 * 1024).fill(65) },
      { level: 9 },
    );
    const view = viewOf(bytes);
    view.setUint32(LOCAL.uncompressed, 1, true); // local header at offset 0
    // Budgets are taken from the CENTRAL directory: 2 MiB exceeds a 1 KiB
    // budget even though the local header lies.
    expect(() =>
      readBackupArchive(
        bytes,
        budgets({ maxEntryBytes: 1024, maxTotalUncompressedBytes: 1024 }),
      ),
    ).toThrow(BackupBudgetError);
    // And with honest budgets the local/central mismatch is rejected (the
    // ratio budget is lifted so the consistency check is what fires).
    const honest = budgets({ maxCompressionRatio: 100000 });
    expect(() => readBackupArchive(bytes, honest)).toThrow(BackupArchiveError);
    expect(() => readBackupArchive(bytes, honest)).toThrow(/不一致/);
  });

  it("rejects understated local compressed size", () => {
    const bytes = zipSync({ "a.json": strToU8("x".repeat(4096)) }, { level: 9 });
    const view = viewOf(bytes);
    view.setUint32(LOCAL.compressed, 1, true);
    expect(() => readBackupArchive(bytes)).toThrow(BackupArchiveError);
  });

  it("rejects understated CENTRAL uncompressed size (actual output exceeds declared)", () => {
    const real = strToU8("actual content ".repeat(1000)); // 15 KB
    const bytes = zipSync({ "a.json": real }, { level: 9 });
    const central = firstCentralOffset(bytes);
    const view = viewOf(bytes);
    // Lie in BOTH headers so the consistency check passes; inflation must
    // still fail closed when actual output exceeds the declared 1 byte.
    view.setUint32(central + CENTRAL.uncompressed, 1, true);
    view.setUint32(LOCAL.uncompressed, 1, true);
    expect(() => readBackupArchive(bytes)).toThrow(BackupBudgetError);
  });

  it("rejects hidden local entries not declared in the central directory", () => {
    // An archive whose local region carries an extra entry that the central
    // directory does not list: physically valid zip, logically tampered.
    const visible = zipSync({ "b.json": strToU8("visible") }, { level: 0 });
    const hidden = zipSync({ "a.json": strToU8("hidden-payload") }, { level: 0 });
    const hiddenLocalLength = firstCentralOffset(hidden); // local part only
    // Splice: hidden local entry + visible archive, then fix the visible
    // archive's central local-offset and EOCD central-offset by the shift.
    const combined = new Uint8Array(visible.length + hiddenLocalLength);
    combined.set(hidden.subarray(0, hiddenLocalLength), 0);
    combined.set(visible, hiddenLocalLength);
    const view = viewOf(combined);
    const central = firstCentralOffset(visible) + hiddenLocalLength;
    view.setUint32(
      central + CENTRAL.localOffset,
      view.getUint32(central + CENTRAL.localOffset, true) + hiddenLocalLength,
      true,
    );
    // EOCD is the last 22 bytes; its central-offset field is at +16.
    const eocd = combined.length - 22;
    view.setUint32(eocd + 16, view.getUint32(eocd + 16, true) + hiddenLocalLength, true);
    expect(() => readBackupArchive(combined)).toThrow(BackupArchiveError);
    expect(() => readBackupArchive(combined)).toThrow(/未声明的数据/);
  });

  it("rejects duplicate entry names in the central directory", () => {
    // Patch the second CENTRAL record's name to equal the first; the
    // duplicate check in the central-directory parse must reject it.
    const bytes = zipSync(
      { "aa.json": strToU8("1"), "bb.json": strToU8("2") },
      { level: 0 },
    ).slice();
    const central = firstCentralOffset(bytes);
    const view = viewOf(bytes);
    const firstNameLength = view.getUint16(central + 28, true);
    const firstExtra = view.getUint16(central + 30, true);
    const firstComment = view.getUint16(central + 32, true);
    const secondCentral = central + 46 + firstNameLength + firstExtra + firstComment;
    bytes.set(strToU8("aa"), secondCentral + 46); // "bb.json" -> "aa.json"
    expect(() => readBackupArchive(bytes)).toThrow(/重复条目/);
  });

  it("rejects trailing garbage after the central directory", () => {
    const good = zipSync(SMALL);
    const poisoned = new Uint8Array(good.length + 4);
    poisoned.set(good, 0);
    poisoned.set([1, 2, 3, 4], good.length);
    expect(() => readBackupArchive(poisoned)).toThrow(BackupArchiveError);
  });

  it("rejects undeclared bytes between the central directory and the EOCD", () => {
    const good = zipSync(SMALL);
    // Splice 4 undeclared bytes in front of the EOCD record; the EOCD still
    // ends exactly at EOF, so only the adjacency check can catch this.
    const poisoned = new Uint8Array(good.length + 4);
    poisoned.set(good.subarray(0, good.length - 22), 0);
    poisoned.set([1, 2, 3, 4], good.length - 22);
    poisoned.set(good.subarray(good.length - 22), good.length - 18);
    expect(() => readBackupArchive(poisoned)).toThrow(/未声明的字节/);
  });

  it("enforces the maxEntries budget from the EOCD BEFORE parsing central records", () => {
    const bytes = zipSync(SMALL).slice();
    const view = viewOf(bytes);
    const eocd = bytes.length - 22;
    // Inflate the declared entry count far beyond the real single entry.
    // (65535 is the ZIP64 sentinel and would take the ZIP64 path instead, so
    // the inflated count stays one below it.)
    view.setUint16(eocd + 8, 65534, true); // entriesOnDisk
    view.setUint16(eocd + 10, 65534, true); // entryCount
    // The budget error must fire BEFORE the entry loop — a post-loop check
    // would instead hit "中央目录第 2 条记录损坏或越界" (BackupArchiveError).
    expect(() => readBackupArchive(bytes)).toThrow(BackupBudgetError);
    expect(() => readBackupArchive(bytes)).toThrow(/65534 个条目/);
  });

  it("rejects corrupted entry data (CRC-32 mismatch)", () => {
    const bytes = zipSync({ "a.json": strToU8("z".repeat(2048)) }, { level: 9 });
    const view = viewOf(bytes);
    const nameLen = view.getUint16(26, true);
    const extraLen = view.getUint16(28, true);
    // Flip one byte inside the deflate stream.
    bytes[30 + nameLen + extraLen + 5]! ^= 0xff;
    expect(() => readBackupArchive(bytes)).toThrow(BackupArchiveError);
  });

  it("accepts a data-descriptor archive whose descriptor matches the central directory", () => {
    const descriptorZip = buildDataDescriptorZip("streamed.json", strToU8("descriptor content ok"));
    const files = readBackupArchive(descriptorZip);
    expect(strFromU8(files["streamed.json"]!)).toBe("descriptor content ok");
  });

  it("rejects a data descriptor that contradicts the central directory", () => {
    const descriptorZip = buildDataDescriptorZip("streamed.json", strToU8("descriptor content ok"));
    const view = viewOf(descriptorZip);
    const central = firstCentralOffset(descriptorZip);
    const uncompressed = view.getUint32(central + CENTRAL.uncompressed, true);
    // The descriptor (with signature) sits right after the data; its crc is
    // the first field. Corrupt the descriptor's uncompressed-size field.
    const localDataStart = 30 + "streamed.json".length;
    const compressed = view.getUint32(central + CENTRAL.compressed, true);
    const descriptor = localDataStart + compressed;
    expect(view.getUint32(descriptor, true)).toBe(0x08074b50);
    view.setUint32(descriptor + 8, uncompressed + 1, true);
    expect(() => readBackupArchive(descriptorZip)).toThrow(/数据描述符/);
  });

  it("accepts a ZIP64 archive (sentinel sizes + ZIP64 extra + ZIP64 EOCD)", () => {
    const zip64 = buildZip64Archive("big64.json", strToU8("zip64 payload"));
    const files = readBackupArchive(zip64);
    expect(strFromU8(files["big64.json"]!)).toBe("zip64 payload");
  });

  it("rejects a ZIP64 archive whose EOCD sentinel lacks a locator", () => {
    const zip64 = buildZip64Archive("big64.json", strToU8("zip64 payload"));
    // Strip the ZIP64 locator + EOCD (they sit between central dir and EOCD):
    // rebuild as [central..][EOCD] with sentinel fields intact.
    const view = viewOf(zip64);
    const eocd = zip64.length - 22;
    const locator = eocd - 20;
    const zip64Eocd = locator - 56;
    const stripped = new Uint8Array(zip64.length - 76);
    stripped.set(zip64.subarray(0, zip64Eocd), 0);
    stripped.set(zip64.subarray(eocd), zip64Eocd);
    expect(view.getUint32(locator, true)).toBe(0x07064b50);
    expect(() => readBackupArchive(stripped)).toThrow(/ZIP64/);
  });

  it("parseZipCentralDirectory reports authoritative central metadata", () => {
    const bytes = zipSync({ "a.json": strToU8("hello") }, { level: 0 });
    const parsed = parseZipCentralDirectory(bytes);
    expect(parsed.entries).toHaveLength(1);
    expect(parsed.entries[0]).toMatchObject({
      name: "a.json",
      method: 0,
      compressed: 5,
      uncompressed: 5,
      localOffset: 0,
    });
  });
});

// ---------------------------------------------------------------------------
// Hand-built archives for shapes zipSync cannot produce
// ---------------------------------------------------------------------------

/** Builds a stored-method ZIP whose entry uses the data-descriptor flag. */
function buildDataDescriptorZip(name: string, content: Uint8Array): Uint8Array {
  const nameBytes = strToU8(name);
  let crc = 0xffffffff;
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  for (const b of content) crc = table[(crc ^ b) & 0xff]! ^ (crc >>> 8);
  crc = (crc ^ 0xffffffff) >>> 0;

  const out = new Uint8Array(30 + nameBytes.length + content.length + 16 + 46 + nameBytes.length + 22);
  const view = viewOf(out);
  let p = 0;
  // Local header: descriptor flag set, sizes zeroed.
  view.setUint32(p, 0x04034b50, true);
  view.setUint16(p + 6, 0x0008, true); // flags: data descriptor
  view.setUint16(p + 8, 0, true); // method: stored
  view.setUint16(p + 26, nameBytes.length, true);
  out.set(nameBytes, p + 30);
  p += 30 + nameBytes.length;
  out.set(content, p);
  p += content.length;
  // Descriptor with signature.
  view.setUint32(p, 0x08074b50, true);
  view.setUint32(p + 4, crc, true);
  view.setUint32(p + 8, content.length, true);
  view.setUint32(p + 12, content.length, true);
  p += 16;
  // Central header.
  const central = p;
  view.setUint32(p, 0x02014b50, true);
  view.setUint16(p + 8, 0x0008, true);
  view.setUint16(p + 10, 0, true);
  view.setUint32(p + 16, crc, true);
  view.setUint32(p + 20, content.length, true);
  view.setUint32(p + 24, content.length, true);
  view.setUint16(p + 28, nameBytes.length, true);
  out.set(nameBytes, p + 46);
  p += 46 + nameBytes.length;
  // EOCD.
  view.setUint32(p, 0x06054b50, true);
  view.setUint16(p + 8, 1, true);
  view.setUint16(p + 10, 1, true);
  view.setUint32(p + 12, 46 + nameBytes.length, true);
  view.setUint32(p + 16, central, true);
  return out;
}

/** Builds a stored-method ZIP64 archive: sentinel 32-bit fields, ZIP64 extra. */
function buildZip64Archive(name: string, content: Uint8Array): Uint8Array {
  const nameBytes = strToU8(name);
  let crc = 0xffffffff;
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  for (const b of content) crc = table[(crc ^ b) & 0xff]! ^ (crc >>> 8);
  crc = (crc ^ 0xffffffff) >>> 0;

  const localExtra = 4 + 16; // tag+size + two u64 values
  const centralExtra = 4 + 24; // tag+size + three u64 values
  const localLength = 30 + nameBytes.length + localExtra;
  const centralLength = 46 + nameBytes.length + centralExtra;
  const total =
    localLength + content.length + centralLength + 56 + 20 + 22;
  const out = new Uint8Array(total);
  const view = viewOf(out);
  let p = 0;
  // Local header with sentinel sizes + ZIP64 extra.
  view.setUint32(p, 0x04034b50, true);
  view.setUint16(p + 8, 0, true); // stored
  view.setUint32(p + 14, crc, true);
  view.setUint32(p + 18, 0xffffffff, true);
  view.setUint32(p + 22, 0xffffffff, true);
  view.setUint16(p + 26, nameBytes.length, true);
  view.setUint16(p + 28, localExtra, true);
  out.set(nameBytes, p + 30);
  const lx = p + 30 + nameBytes.length;
  view.setUint16(lx, 0x0001, true);
  view.setUint16(lx + 2, 16, true);
  view.setBigUint64(lx + 4, BigInt(content.length), true);
  view.setBigUint64(lx + 12, BigInt(content.length), true);
  p += localLength;
  out.set(content, p);
  p += content.length;
  // Central header with sentinel sizes + sentinel offset + ZIP64 extra.
  const central = p;
  view.setUint32(p, 0x02014b50, true);
  view.setUint16(p + 8, 0, true);
  view.setUint16(p + 10, 0, true);
  view.setUint32(p + 16, crc, true);
  view.setUint32(p + 20, 0xffffffff, true);
  view.setUint32(p + 24, 0xffffffff, true);
  view.setUint16(p + 28, nameBytes.length, true);
  view.setUint16(p + 30, centralExtra, true);
  out.set(nameBytes, p + 46);
  const cx = p + 46 + nameBytes.length;
  view.setUint16(cx, 0x0001, true);
  view.setUint16(cx + 2, 24, true);
  view.setBigUint64(cx + 4, BigInt(content.length), true); // uncompressed
  view.setBigUint64(cx + 12, BigInt(content.length), true); // compressed
  view.setBigUint64(cx + 20, BigInt(0), true); // local offset
  p += centralLength;
  // ZIP64 EOCD.
  view.setUint32(p, 0x06064b50, true);
  view.setBigUint64(p + 4, BigInt(44), true); // record size after this field
  view.setBigUint64(p + 24, BigInt(1), true); // entries on disk
  view.setBigUint64(p + 32, BigInt(1), true); // total entries
  view.setBigUint64(p + 40, BigInt(centralLength), true);
  view.setBigUint64(p + 48, BigInt(central), true);
  p += 56;
  // ZIP64 locator.
  view.setUint32(p, 0x07064b50, true);
  view.setBigUint64(p + 8, BigInt(central + centralLength), true);
  view.setUint32(p + 16, 1, true);
  p += 20;
  // EOCD with sentinel count/offset/size.
  view.setUint32(p, 0x06054b50, true);
  view.setUint16(p + 8, 0xffff, true);
  view.setUint16(p + 10, 0xffff, true);
  view.setUint32(p + 12, 0xffffffff, true);
  view.setUint32(p + 16, 0xffffffff, true);
  return out;
}
