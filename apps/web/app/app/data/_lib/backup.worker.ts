/**
 * Backup Web Worker (B-04; TRD §1.2): CPU-heavy backup work — ZIP
 * inflate/deflate, SHA-256, JSON parse and frozen-schema validation — runs
 * here, off the UI main thread, under the resource budgets enforced by
 * readBackupArchive. Database access stays on the main thread (the gateways
 * are async and non-blocking there).
 */
import {
  inspectBackupPackage,
  packBackupPackage,
} from "@jdlens/local-data";
import type { EntityCollection } from "@jdlens/domain";

export type BackupWorkerRequest =
  | { id: number; kind: "inspect"; bytes: Uint8Array }
  | { id: number; kind: "pack"; entities: EntityCollection; appVersion: string };

export type BackupWorkerResponse =
  | { id: number; ok: true; result: unknown }
  | { id: number; ok: false; error: string };

const scope = self as unknown as {
  onmessage: (event: MessageEvent<BackupWorkerRequest>) => void;
  postMessage: (message: BackupWorkerResponse, transfer?: Transferable[]) => void;
};

scope.onmessage = (event) => {
  const request = event.data;
  void (async () => {
    try {
      if (request.kind === "inspect") {
        const result = await inspectBackupPackage(request.bytes);
        scope.postMessage({ id: request.id, ok: true, result });
      } else {
        const result = await packBackupPackage(request.entities, {
          appVersion: request.appVersion,
        });
        // Transfer the zip bytes instead of copying them.
        scope.postMessage({ id: request.id, ok: true, result }, [result.bytes.buffer as ArrayBuffer]);
      }
    } catch (error) {
      scope.postMessage({
        id: request.id,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  })();
};
