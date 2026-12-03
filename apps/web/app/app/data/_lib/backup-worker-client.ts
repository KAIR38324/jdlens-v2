/**
 * Main-thread client for the backup Web Worker (B-04).
 *
 * The worker carries the CPU-heavy stages (budgeted unzip, SHA-256, JSON
 * parse, schema validation, zip packing). When Web Workers are unavailable
 * (jsdom tests, very old browsers) the same pure functions run in-process as
 * a fallback — behavior is identical, only scheduling differs.
 *
 * Failure taxonomy (F-R3 quality item):
 * - BackupWorkerOperationalError: the worker INFRASTRUCTURE broke (global
 *   onerror crash, constructor failure, postMessage throwing). The task
 *   itself never ran (or its result was lost), so falling back to in-process
 *   re-execution is safe;
 * - BackupWorkerTaskError: the worker ran the task and reported failure
 *   ({ ok: false }). Re-running the SAME pure function on the SAME bytes
 *   in-process would produce the same failure — fallback is forbidden here.
 */
import {
  inspectBackupPackage,
  packBackupPackage,
  packHistoryBackupPackage,
} from "@jdlens/local-data";
import type { BackupManifest, BackupPackageInspection, ExportedBackup } from "@jdlens/local-data";
import type { EntityCollection } from "@jdlens/domain";
import type { ResumeVersion } from "@jdlens/contract-client/resume-history";
import type { BackupWorkerRequest, BackupWorkerResponse } from "./backup.worker";

/** Worker infrastructure failure — main-thread fallback IS allowed. */
export class BackupWorkerOperationalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackupWorkerOperationalError";
  }
}

/** Task-level failure reported by the worker ({ ok: false }) — NO fallback. */
export class BackupWorkerTaskError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BackupWorkerTaskError";
  }
}

export async function readBackupFileBytes(file: File): Promise<Uint8Array> {
  if (typeof file.arrayBuffer === "function") return new Uint8Array(await file.arrayBuffer());
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();

function getWorker(): Worker | null {
  if (typeof Worker === "undefined") return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL("./backup.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<BackupWorkerResponse>) => {
      const response = event.data;
      const entry = pending.get(response.id);
      if (!entry) return;
      pending.delete(response.id);
      if (response.ok) entry.resolve(response.result);
      // The task ran and failed — classified so callers never fall back and
      // silently re-run an identical failure (or double-apply side effects).
      else entry.reject(new BackupWorkerTaskError(response.error));
    };
    worker.onerror = (event) => {
      // A broken worker must not hang the UI: reject everything pending as
      // OPERATIONAL (fallback allowed) and run in-process for later calls.
      const error = new BackupWorkerOperationalError(event.message || "备份 Worker 执行失败");
      for (const entry of pending.values()) entry.reject(error);
      pending.clear();
      worker?.terminate();
      worker = null;
    };
    return worker;
  } catch {
    return null;
  }
}

function callInWorker<T>(request: DistributiveOmit<BackupWorkerRequest, "id">, transfer: Transferable[] = []): Promise<T> {
  const instance = getWorker();
  if (!instance) return Promise.reject(new BackupWorkerOperationalError("worker unavailable"));
  const id = nextId++;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (value: unknown) => void, reject });
    try {
      instance.postMessage({ ...request, id }, transfer);
    } catch (error) {
      // The task never reached the worker — operational, fallback allowed.
      pending.delete(id);
      reject(
        new BackupWorkerOperationalError(
          error instanceof Error ? error.message : "备份 Worker 通信失败",
        ),
      );
    }
  });
}

/**
 * Test instrumentation (E2E heartbeat, B-04): records whether the last
 * inspect/pack ran in the Web Worker or fell back to in-process execution.
 * Mirrors the existing `__printCalled` test hook pattern.
 */
function markBackupExecutionMode(mode: "worker" | "fallback"): void {
  if (typeof window !== "undefined") {
    (window as unknown as { __backupWorkerMode?: string }).__backupWorkerMode = mode;
  }
}

/** Budgeted unzip + hash + schema validation, off the main thread. */
export async function inspectBackupInWorker(bytes: Uint8Array): Promise<BackupPackageInspection> {
  const instance = getWorker();
  if (!instance) {
    markBackupExecutionMode("fallback");
    return inspectBackupPackage(bytes);
  }
  try {
    // WR-01: hand the worker its own bounded copy via transferable — the
    // archive reader rejects >64MB compressed before inflation, so the copy
    // is bounded; the caller's `bytes` stay owned by the main thread for the
    // subsequent restore.
    const workerCopy = bytes.slice(0);
    const result = await callInWorker<BackupPackageInspection>(
      { kind: "inspect", bytes: workerCopy },
      [workerCopy.buffer],
    );
    markBackupExecutionMode("worker");
    return result;
  } catch (error) {
    if (error instanceof BackupWorkerTaskError) {
      // Task-level failure: re-running in-process would fail identically.
      // Report a bounded invalid inspection instead of falling back — the
      // "worker" mode marker stays, since the worker DID run the task.
      markBackupExecutionMode("worker");
      return {
        valid: false,
        issues: [`备份检查失败：${error.message}`],
        manifest: null,
        ignoredEntries: [],
      };
    }
    // Operational failure (crash / transport): the task never completed, so
    // fall back in-process and the user is never stuck.
    markBackupExecutionMode("fallback");
    return inspectBackupPackage(bytes);
  }
}

/** Manifest build + hashing + zip packing, off the main thread. */
export function packBackupInWorker(entities: EntityCollection, appVersion: string): Promise<ExportedBackup>;
export function packBackupInWorker(entities: EntityCollection, appVersion: string, versions: ResumeVersion[] | undefined): Promise<{ bytes: Uint8Array; manifest: BackupManifest }>;
export async function packBackupInWorker(
  entities: EntityCollection,
  appVersion: string,
  versions?: ResumeVersion[],
): Promise<{ bytes: Uint8Array; manifest: BackupManifest }> {
  const pack = () => versions ? packHistoryBackupPackage(entities, versions, { appVersion }) : packBackupPackage(entities, { appVersion });
  const instance = getWorker();
  if (!instance) {
    markBackupExecutionMode("fallback");
    return pack();
  }
  try {
    const result = await callInWorker<{ bytes: Uint8Array; manifest: BackupManifest }>({ kind: "pack", entities, appVersion, versions });
    markBackupExecutionMode("worker");
    return result;
  } catch (error) {
    if (error instanceof BackupWorkerTaskError) {
      // Task-level failure: no fallback — the same pack would fail the same
      // way, and silently re-running could mask a real data problem.
      markBackupExecutionMode("worker");
      throw error;
    }
    markBackupExecutionMode("fallback");
    return pack();
  }
}

export function downloadBackup(bytes: Uint8Array, name: string): void {
  const blob = new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}
