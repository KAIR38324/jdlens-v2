/**
 * IndexedDB capability detection (F01-AC05, TRD §5.1).
 *
 * The workbench persists everything in IndexedDB; when it is unavailable we
 * must say so honestly and stop, never pretend saves succeed. Detection does
 * a real open + read/write round trip, because some browsers expose the
 * `indexedDB` global but fail on actual use (private modes, quota policies).
 */
export interface StorageCapability {
  available: boolean;
  /** Human-readable reason when unavailable; undefined when available. */
  reason?: string;
}

const PROBE_DB_NAME = "jdlens-storage-probe";

export async function detectStorageCapability(): Promise<StorageCapability> {
  if (typeof indexedDB === "undefined") {
    return {
      available: false,
      reason: "当前浏览器没有提供 IndexedDB，本地数据无法保存。",
    };
  }
  try {
    await new Promise<void>((resolve, reject) => {
      const request = indexedDB.open(PROBE_DB_NAME, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("probe", { keyPath: "key" });
      };
      request.onerror = () => reject(request.error ?? new Error("open failed"));
      request.onsuccess = () => {
        const db = request.result;
        const tx = db.transaction("probe", "readwrite");
        tx.onerror = () => reject(tx.error ?? new Error("write failed"));
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.objectStore("probe").put({ key: "probe", value: 1 });
      };
    });
    // Best-effort cleanup; failure to delete the probe DB is harmless.
    try {
      indexedDB.deleteDatabase(PROBE_DB_NAME);
    } catch {
      /* ignore */
    }
    return { available: true };
  } catch {
    return {
      available: false,
      reason:
        "IndexedDB 存在但无法写入。常见原因：隐身/无痕模式、浏览器禁用了站点数据、磁盘配额已满。",
    };
  }
}
