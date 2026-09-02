// @vitest-environment jsdom
/**
 * Backup worker client failure taxonomy (F-R3 quality item 2).
 *
 * - Operational failures (worker constructor throws, global onerror crash,
 *   postMessage throws) mean the task never ran — in-process fallback runs
 *   and produces the REAL result.
 * - Task-level failures ({ ok: false }) mean the worker ran the task and it
 *   failed — re-running the same pure function on the same bytes would fail
 *   identically, so fallback is forbidden: inspect returns a bounded invalid
 *   result, pack rethrows.
 *
 * Each test resets modules so the client's module-level worker singleton
 * starts clean, and stubs a fake Worker before any call.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { ENTITY_COLLECTION_KEYS, type EntityCollection } from "@jdlens/domain";
import { packBackupPackage } from "@jdlens/local-data";

function emptyEntities(): EntityCollection {
  const out: Record<string, unknown[]> = {};
  for (const key of ENTITY_COLLECTION_KEYS) out[key] = [];
  return out as unknown as EntityCollection;
}

async function freshModule() {
  vi.resetModules();
  return import("../_lib/backup-worker-client");
}

function executionMode(): string | undefined {
  return (window as unknown as { __backupWorkerMode?: string }).__backupWorkerMode;
}

type FakeMessage = { data: { id: number; ok: boolean; result?: unknown; error?: string } };

class FakeWorkerBase {
  onmessage: ((event: FakeMessage) => void) | null = null;
  onerror: ((event: { message?: string }) => void) | null = null;
  terminate(): void {}
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("backup-worker-client 错误分型（F-R3 质量项2）", () => {
  it("任务级失败 { ok: false } → bounded invalid，绝不降级重跑", async () => {
    class TaskErrorWorker extends FakeWorkerBase {
      postMessage(data: { id: number }): void {
        setTimeout(() => {
          this.onmessage?.({ data: { id: data.id, ok: false, error: "task blew up" } });
        }, 0);
      }
    }
    vi.stubGlobal("Worker", TaskErrorWorker);
    const mod = await freshModule();

    // 一个本可 valid 的包：若发生主线程降级重跑，结果会是 valid —— 反证未降级
    const { bytes } = await packBackupPackage(emptyEntities(), { appVersion: "2.0.0" });
    const result = await mod.inspectBackupInWorker(bytes);
    expect(result.valid).toBe(false);
    expect(result.manifest).toBeNull();
    expect(result.issues.join(" ")).toContain("备份检查失败");
    expect(executionMode()).toBe("worker");
  });

  it("Worker 构造抛错 → operational → 降级主线程得到真实结果", async () => {
    vi.stubGlobal(
      "Worker",
      class {
        constructor() {
          throw new Error("workers not allowed");
        }
      },
    );
    const mod = await freshModule();
    const { bytes } = await packBackupPackage(emptyEntities(), { appVersion: "2.0.0" });
    const result = await mod.inspectBackupInWorker(bytes);
    expect(result.valid).toBe(true);
    expect(result.manifest).not.toBeNull();
    expect(executionMode()).toBe("fallback");
  });

  it("Worker 全局 onerror 崩溃 → operational → 降级主线程得到真实结果", async () => {
    class CrashWorker extends FakeWorkerBase {
      postMessage(): void {
        setTimeout(() => {
          this.onerror?.({ message: "boom" });
        }, 0);
      }
    }
    vi.stubGlobal("Worker", CrashWorker);
    const mod = await freshModule();
    const { bytes } = await packBackupPackage(emptyEntities(), { appVersion: "2.0.0" });
    const result = await mod.inspectBackupInWorker(bytes);
    expect(result.valid).toBe(true);
    expect(executionMode()).toBe("fallback");
  });

  it("postMessage 抛错 → operational → 降级主线程得到真实结果", async () => {
    class ThrowingWorker extends FakeWorkerBase {
      postMessage(): never {
        throw new Error("postMessage failed");
      }
    }
    vi.stubGlobal("Worker", ThrowingWorker);
    const mod = await freshModule();
    const { bytes } = await packBackupPackage(emptyEntities(), { appVersion: "2.0.0" });
    const result = await mod.inspectBackupInWorker(bytes);
    expect(result.valid).toBe(true);
    expect(executionMode()).toBe("fallback");
  });

  it("pack 任务级失败 → reject BackupWorkerTaskError，不降级", async () => {
    class PackTaskErrorWorker extends FakeWorkerBase {
      postMessage(data: { id: number }): void {
        setTimeout(() => {
          this.onmessage?.({ data: { id: data.id, ok: false, error: "pack blew up" } });
        }, 0);
      }
    }
    vi.stubGlobal("Worker", PackTaskErrorWorker);
    const mod = await freshModule();
    // 空实体集在主线程能成功 pack —— 若被降级，这里会 resolve 而不是 reject
    await expect(mod.packBackupInWorker(emptyEntities(), "2.0.0")).rejects.toBeInstanceOf(
      mod.BackupWorkerTaskError,
    );
    expect(executionMode()).toBe("worker");
  });

  it("pack operational 失败（postMessage 抛错）→ 降级主线程成功打包", async () => {
    class ThrowingWorker extends FakeWorkerBase {
      postMessage(): never {
        throw new Error("postMessage failed");
      }
    }
    vi.stubGlobal("Worker", ThrowingWorker);
    const mod = await freshModule();
    const result = await mod.packBackupInWorker(emptyEntities(), "2.0.0");
    expect(result.bytes.length).toBeGreaterThan(0);
    expect(result.manifest.appVersion).toBe("2.0.0");
    expect(executionMode()).toBe("fallback");
  });
});
