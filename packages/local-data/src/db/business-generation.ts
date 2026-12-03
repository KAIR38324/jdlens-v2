import Dexie from "dexie";
import { canonicalStringify } from "@jdlens/domain";
import { BUSINESS_SCHEMA_V2, BusinessDatabase, GENERATION_CONTROL_STORE, type BusinessDatabaseOptions } from "./business.js";
import { sha256Hex } from "../sha256.js";

const BUSINESS_STORES = Object.keys(BUSINESS_SCHEMA_V2);
const CONTROL = GENERATION_CONTROL_STORE;
const READINESS = "copy";
const POINTER = "active";
const HISTORY_STORE = "resumeVersions";
type BusinessRows = Record<string, unknown[]>;
type GenerationPointer = { key: typeof POINTER; target: string; hash: string; state: "active" | "erasing" };

export class HistoryLibraryError extends Error {
  constructor(readonly code: "unsupported" | "backup-changed" | "storage", message: string) {
    super(message);
    this.name = "HistoryLibraryError";
  }
}

function request<T>(operation: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    operation.onsuccess = () => resolve(operation.result);
    operation.onerror = () => reject(operation.error);
  });
}

async function sourceTransaction<T>(db: IDBDatabase, stores: string[], mode: IDBTransactionMode, action: (tx: IDBTransaction) => Promise<T>): Promise<T> {
  const tx = db.transaction(stores, mode, mode === "readwrite" ? { durability: "strict" } : undefined);
  const done = new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new DOMException("IndexedDB transaction was aborted", "AbortError"));
  });
  // An async operation may reject concurrently with its transaction.
  void done.catch(() => undefined);
  try {
    const result = await action(tx);
    await done;
    return result;
  } catch (error) {
    try { tx.abort(); } catch { /* transaction may already be aborted */ }
    await done.catch(() => undefined);
    throw error;
  }
}

async function sourceRows(tx: IDBTransaction): Promise<BusinessRows> {
  return Object.fromEntries(await Promise.all(BUSINESS_STORES.map(async name => [name, await request(tx.objectStore(name).getAll())])));
}

async function clearStores(tx: IDBTransaction): Promise<void> {
  await Promise.all(BUSINESS_STORES.map(name => request(tx.objectStore(name).clear())));
}

/** The prior client clears its known 14 stores. Keep the durable pointer in a separate store. */
export class BusinessGeneration {
  readonly legacy: BusinessDatabase;
  readonly target: BusinessDatabase;
  private readonly lockName: string;
  private legacyOpening?: Promise<IDBDatabase>;
  private targetOpening?: PromiseLike<Dexie>;
  private closed = false;

  constructor(options: BusinessDatabaseOptions, private readonly locks: Pick<LockManager, "request"> | undefined) {
    this.legacy = new BusinessDatabase(options);
    this.target = new BusinessDatabase({ ...options, name: `${this.legacy.name}-h22` }, true);
    this.lockName = `${this.legacy.name}:history-cutover`;
  }

  get canActivate(): boolean { return !!this.locks; }

  private async legacyHandle(): Promise<IDBDatabase> {
    if (this.closed) throw new HistoryLibraryError("storage", "本地资料库已关闭。请重新打开工作台。");
    if (this.legacy.isOpen()) return this.legacy.backendDB();
    this.legacyOpening ??= Promise.resolve(this.legacy.open()).then(() => this.legacy.backendDB()).finally(() => { this.legacyOpening = undefined; });
    return this.legacyOpening;
  }

  private async pointer(db: IDBDatabase): Promise<GenerationPointer | undefined> {
    if (!db.objectStoreNames.contains(CONTROL)) return undefined;
    const marker: unknown = await request(db.transaction(CONTROL).objectStore(CONTROL).get(POINTER));
    if (!marker) return undefined;
    const value = marker as GenerationPointer;
    if (!this.locks || value.target !== this.target.name || (value.state !== "active" && value.state !== "erasing") || !/^[a-f0-9]{64}$/.test(value.hash)) {
      throw new HistoryLibraryError("storage", "无法确认新版资料库。请在支持的客户端重新打开，或使用已保存的备份。");
    }
    return value;
  }

  private async targetCopy(marker: GenerationPointer): Promise<BusinessDatabase> {
    if (!this.target.isOpen()) {
      this.targetOpening ??= (async () => {
        try {
          if (!await Dexie.exists(this.target.name)) throw new HistoryLibraryError("storage", "新版资料库无法打开。请保留现有备份。");
          return await this.target.open();
        } finally { this.targetOpening = undefined; }
      })();
      await this.targetOpening;
    }
    const copy = await this.target.table(CONTROL).get(READINESS);
    if (copy?.hash !== marker.hash) throw new HistoryLibraryError("storage", "无法核对新版资料库。请保留现有备份。");
    return this.target;
  }

  async run<T>(action: (db: BusinessDatabase) => Promise<T>): Promise<T> {
    const recover = Symbol();
    const operation = async () => {
      const marker = await this.pointer(await this.legacyHandle());
      if (marker?.state === "erasing") return recover;
      return action(marker ? await this.targetCopy(marker) : this.legacy);
    };
    const result = this.locks ? await this.locks.request(this.lockName, { mode: "shared" }, operation) : await operation();
    if (result !== recover) return result as T;
    await this.exclusive(async () => {
      const source = await this.legacyHandle();
      const marker = await this.pointer(source);
      if (marker?.state === "erasing") await this.finishClear(source, marker);
    });
    return this.run(action);
  }

  private async exclusive<T>(action: () => Promise<T>): Promise<T> {
    if (!this.locks) throw new HistoryLibraryError("unsupported", "此浏览器无法安全切换新版资料库。请使用最新版 JDLens 桌面端或支持 Web Locks 的浏览器。");
    return this.locks.request(this.lockName, { mode: "exclusive" }, action);
  }

  private async ensureControlStore(): Promise<IDBDatabase> {
    const current = await this.legacyHandle();
    if (current.objectStoreNames.contains(CONTROL)) return current;
    const version = current.version + 1;
    this.legacy.close({ disableAutoOpen: false });
    const upgrade = Dexie.dependencies.indexedDB.open(this.legacy.name, version);
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      let blocked = false;
      upgrade.onblocked = () => {
        blocked = true;
        reject(new HistoryLibraryError("storage", "有旧版窗口正在使用资料库。请关闭旧版窗口后重试。"));
      };
      upgrade.onupgradeneeded = () => {
        if (blocked) { upgrade.transaction!.abort(); return; }
        upgrade.result.createObjectStore(CONTROL, { keyPath: "key" });
      };
      upgrade.onsuccess = () => {
        if (blocked) upgrade.result.close();
        else resolve(upgrade.result);
      };
      upgrade.onerror = () => reject(upgrade.error);
    });
    db.close();
    return this.legacyHandle();
  }

  async activate(verifyBackup: (rows: BusinessRows) => void): Promise<boolean> {
    return this.exclusive(async () => {
      let source = await this.legacyHandle();
      const marker = await this.pointer(source);
      if (marker) {
        if (marker.state === "erasing") await this.finishClear(source, marker);
        await this.targetCopy(marker);
        return false;
      }
      const snapshot = await sourceTransaction(source, BUSINESS_STORES, "readonly", sourceRows);
      verifyBackup(snapshot);
      const expected = canonicalStringify(snapshot);
      const hash = await sha256Hex(expected);
      await this.target.open();
      await sourceTransaction(this.target.backendDB(), [...BUSINESS_STORES, CONTROL, HISTORY_STORE], "readwrite", async tx => {
        await clearStores(tx);
        for (const name of BUSINESS_STORES) {
          const table = tx.objectStore(name);
          for (const row of snapshot[name]!) await request(table.add(row));
        }
        await request(tx.objectStore(HISTORY_STORE).clear());
        const copied = await sourceRows(tx);
        if (canonicalStringify(copied) !== expected) throw new HistoryLibraryError("storage", "新版资料库复制校验失败。原资料仍可继续使用。");
        await request(tx.objectStore(CONTROL).put({ key: READINESS, hash }));
      });

      source = await this.ensureControlStore();
      await sourceTransaction(source, [...BUSINESS_STORES, CONTROL], "readwrite", async tx => {
        const control = tx.objectStore(CONTROL);
        if (await request(control.get(POINTER)) || canonicalStringify(await sourceRows(tx)) !== expected) {
          throw new HistoryLibraryError("backup-changed", "切换期间本机资料有变动。请重新下载兼容备份后再试。");
        }
        await clearStores(tx);
        await request(control.add({ key: POINTER, target: this.target.name, hash, state: "active" } satisfies GenerationPointer));
      });
      return true;
    });
  }

  async priorLibraryCount(): Promise<number> {
    const db = await this.legacyHandle();
    if (!await this.pointer(db)) return 0;
    // The old runtime may repopulate the old library after a rollback.
    const stores = BUSINESS_STORES.filter(name => name !== "meta" && name !== "searchDocuments");
    return sourceTransaction(db, stores, "readonly", async tx => {
      const counts = await Promise.all(stores.map(name => request(tx.objectStore(name).count())));
      return counts.reduce((total, count) => total + count, 0);
    });
  }

  async clear(): Promise<void> {
    const action = async () => {
      const source = await this.legacyHandle();
      const marker = await this.pointer(source);
      if (marker) {
        await sourceTransaction(source, [CONTROL], "readwrite", async tx => {
          await request(tx.objectStore(CONTROL).put({ ...marker, state: "erasing" }));
        });
        await this.finishClear(source, { ...marker, state: "erasing" });
      } else {
        // A failed/cancelled retirement may leave a staged copy of the source.
        if (await Dexie.exists(this.target.name)) {
          this.target.close({ disableAutoOpen: false });
          await this.target.delete({ disableAutoOpen: false });
        }
        await sourceTransaction(source, BUSINESS_STORES, "readwrite", clearStores);
      }
    };
    if (this.locks) await this.exclusive(action);
    else await action();
  }

  private async finishClear(source: IDBDatabase, marker: GenerationPointer): Promise<void> {
    const target = await this.targetCopy(marker);
    await sourceTransaction(target.backendDB(), [...BUSINESS_STORES, HISTORY_STORE], "readwrite", async tx => {
      await clearStores(tx);
      await request(tx.objectStore(HISTORY_STORE).clear());
    });
    await sourceTransaction(source, [...BUSINESS_STORES, CONTROL], "readwrite", async tx => {
      await clearStores(tx);
      await request(tx.objectStore(CONTROL).put({ ...marker, state: "active" }));
    });
  }

  close(): void {
    this.closed = true;
    this.legacy.close();
    this.target.close();
  }
}
