"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import productPackage from "../../../../../../package.json";
import {
  DEFAULT_BACKUP_BUDGETS,
  historyOwnerKey,
  planBackupConflicts,
  planBackupHistory,
  restoreBackupZip,
  RestorePlanExpiredError,
  RestoreIntegrityError,
  ResumeHistoryError,
  sha256Hex,
  type ApprovedConflict,
  type BackupInspection,
  type RestoreResult,
  type BusinessGateway,
} from "@jdlens/local-data";
import type { EntityCollectionKey } from "@jdlens/domain";
import { ENTITY_COLLECTION_KEYS } from "@jdlens/domain";
import type { MergeResolution } from "@jdlens/local-data";
import { getBusinessGateway } from "../../_lib/runtime";
import {
  BackupWorkerOperationalError,
  BackupWorkerTaskError,
  downloadBackup,
  inspectBackupInWorker,
  packBackupInWorker,
  readBackupFileBytes,
} from "../_lib/backup-worker-client";
import { pageReads, useInitialRead, type InitialRead } from "../../_components/NavigationReads";
import { CollectionHeader } from "../../_components/CollectionChrome";
import { ConfirmDialog } from "../../_components/ConfirmDialog";
import { useToast } from "../../_components/Toast";
import { ClearBusinessDataDialog } from "./ClearBusinessDataDialog";
import { Dialog } from "../../_components/Dialog";
import { ResumeHistoryActivation } from "../../_components/ResumeHistoryActivation";

const COLLECTION_LABEL: Record<EntityCollectionKey, string> = {
  resumes: "简历",
  resumeVariants: "定制版本",
  customResumes: "自定义简历",
  jds: "JD",
  applications: "投递",
  applicationEvents: "投递事件",
  questions: "问答题库",
  selfIntroDrafts: "自我介绍",
  mockInterviewSessions: "模拟面试",
  activities: "活动记录",
  viewConfigs: "视图配置",
};

/** IndexedDB/Dexie quota failures surface as DOMException "QuotaExceededError". */
function isQuotaError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { name?: string }).name === "QuotaExceededError"
  );
}

/**
 * One indivisible backup-file selection (F-R2-B03). name/bytes/digest/
 * inspection can never drift apart — a stale worker or conflict-plan result
 * is discarded via the monotonically increasing selectionId, so "inspect A
 * but restore B" is impossible by construction.
 */
interface BackupSelection {
  selectionId: number;
  name: string;
  /** null only when the file was rejected before any read (oversized). */
  bytes: Uint8Array | null;
  /** SHA-256 of `bytes`, computed at selection time and re-checked at restore. */
  digest: string | null;
  inspection: BackupInspection | null;
}

async function reviewBackup(bytes: Uint8Array, gateway?: BusinessGateway): Promise<BackupInspection> {
  const base = await inspectBackupInWorker(bytes);
  if (!gateway || !base.valid || !base.manifest) return { ...base, conflicts: [], additions: 0 };
  const plan = await planBackupConflicts(gateway, base.manifest);
  return { ...base, ...plan, history: await planBackupHistory(gateway, base.manifest, plan.conflicts) };
}

/**
 * Local backup & restore (F13 / M1 backup scope).
 * - Export: manifest ZIP with per-file SHA-256 and the frozen exclusion list.
 * - Inspect: strictly zero-write — read, hash, schema, dependency graph,
 *   conflict plan — before any restore button becomes available.
 * - Merge requires an explicit per-collection decision for every conflicted
 *   collection; replace re-validates fully and keeps old data on failure.
 */
export function BackupPanel() {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [exporting, setExporting] = useState(false);
  const [lastExport, setLastExport] = useState<{ at: string; counts: Record<string, number> } | null>(null);
  const [lastBackup, setLastBackup] = useState<string | null | undefined>(undefined);
  const [backupStatusFailed, setBackupStatusFailed] = useState(false);
  const backupRecordRevision = useRef(0);

  const [selection, setSelection] = useState<BackupSelection | null>(null);
  const selectionGenerationRef = useRef(0);
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const [resolutions, setResolutions] = useState<Partial<Record<EntityCollectionKey, MergeResolution>>>({});
  const [confirming, setConfirming] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [restoreResult, setRestoreResult] = useState<RestoreResult | null>(null);

  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [library, setLibrary] = useState<Awaited<ReturnType<BusinessGateway["historyLibraryStatus"]>>>();
  const [activating, setActivating] = useState(false);
  const [activationBusy, setActivationBusy] = useState(false);

  const readLastBackup = useCallback(async (initial?: InitialRead<"/app/data">) => {
    const recordRevision = backupRecordRevision.current;
    try {
      if (initial && "error" in initial) throw initial.error;
      const value = initial && "value" in initial ? initial.value : await (initial?.pending ?? pageReads["/app/data"](getBusinessGateway()));
      if (recordRevision === backupRecordRevision.current) setLastBackup(typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null);
    } catch {
      if (recordRevision === backupRecordRevision.current) setBackupStatusFailed(true);
    }
  }, []);
  useInitialRead("/app/data", readLastBackup);

  useEffect(() => {
    let mounted = true;
    const gateway = getBusinessGateway();
    const refresh = () => void gateway.historyLibraryStatus().then(status => {
      if (mounted) setLibrary(status);
    }).catch(() => { if (mounted) setLibrary(undefined); });
    refresh();
    const unsubscribe = gateway.subscribeBroadcast(message => {
      if (message.kind === "history-enabled" || message.kind === "data-cleared") refresh();
    });
    return () => { mounted = false; unsubscribe(); };
  }, []);

  const inspection = selection?.inspection ?? null;
  const inspecting = selection !== null && selection.inspection === null;

  // ------------------------------------------------------------------
  // Export
  // ------------------------------------------------------------------

  const doExport = async (kind: "current" | "compatible" | "old" = "current") => {
    setExporting(true);
    try {
      // Entity reads are async gateway calls; the CPU-heavy pack stage
      // (canonicalize, SHA-256 every file, zip) runs in the Web Worker.
      const gateway = getBusinessGateway();
      const data = kind === "old"
        ? { entities: await gateway.exportPriorLibraryEntities(), historyEnabled: false, versions: [] }
        : await gateway.exportLibrarySnapshot();
      const withHistory = kind === "current" && data.historyEnabled;
      const { bytes, manifest } = await packBackupInWorker(data.entities, productPackage.version, withHistory ? data.versions : undefined);
      const baseName = kind === "compatible" ? "compatible-2.1" : kind === "old" ? "old-library-2.1" : withHistory ? "backup-2.2" : "backup";
      await gateway.setMeta("lastBackupAt", manifest.exportedAt);
      backupRecordRevision.current++;
      setLastBackup(manifest.exportedAt);
      setBackupStatusFailed(false);
      downloadBackup(bytes, `jdlens-${baseName}-${manifest.exportedAt.slice(0, 10)}.zip`);
      const counts: Record<string, number> = {};
      for (const key of ENTITY_COLLECTION_KEYS) {
        counts[key] = (manifest.entities[key] ?? []).length;
      }
      if (withHistory) counts.resumeVersions = data.versions.length;
      setLastExport({ at: manifest.exportedAt, counts });
      toast({ message: "备份已导出（密钥与原始上传文件不在备份内）", tone: "success" });
    } catch (error) {
      toast({
        message: isQuotaError(error)
          ? "导出失败：浏览器本地存储空间不足（配额已满）。数据未改动；请清理浏览器存储后重试。"
          : error instanceof BackupWorkerTaskError ? `导出失败：${error.message}` : "导出失败，本地数据未改动",
        tone: "danger",
      });
    } finally {
      setExporting(false);
    }
  };

  // ------------------------------------------------------------------
  // Inspect (zero writes)
  // ------------------------------------------------------------------

  const onFileChosen = async (file: File) => {
    // New generation: any in-flight worker inspection or conflict plan from
    // a previous selection becomes stale and its result will be discarded.
    const generation = ++selectionGenerationRef.current;
    setRestoreResult(null);
    setResolutions({});

    // WR-01: reject oversized archives from File.size BEFORE reading a
    // single byte into memory (budget = the same maxCompressedBytes the
    // archive reader enforces).
    if (file.size > DEFAULT_BACKUP_BUDGETS.maxCompressedBytes) {
      setSelection({
        selectionId: generation,
        name: file.name,
        bytes: null,
        digest: null,
        inspection: {
          valid: false,
          issues: [
            `超出备份资源预算：压缩包大小 ${file.size} 字节，上限 ${DEFAULT_BACKUP_BUDGETS.maxCompressedBytes} 字节`,
          ],
          manifest: null,
          conflicts: [],
          additions: 0,
          ignoredEntries: [],
        },
      });
      return;
    }

    setSelection({ selectionId: generation, name: file.name, bytes: null, digest: null, inspection: null });

    // Stage 1: read the file bytes. A failure here means the browser could
    // not read the picked file at all (permissions, vanished file, …).
    let bytes: Uint8Array;
    try {
      bytes = await readBackupFileBytes(file);
    } catch {
      if (selectionGenerationRef.current !== generation) return;
      toast({
        message: "读取文件失败：浏览器无法读取所选文件。本地数据未改动，请重新选择文件。",
        tone: "danger",
      });
      setSelection(null);
      return;
    }

    // Stage 2: hash + worker inspection + conflict plan. Classify failures
    // via the worker client's Operational/Task taxonomy instead of one
    // generic "读取文件失败" (F-R3 quality item).
    try {
      const digest = await sha256Hex(bytes);
      if (selectionGenerationRef.current !== generation) return; // stale
      setSelection({ selectionId: generation, name: file.name, bytes, digest, inspection: null });
      // Budgeted unzip/hash/schema validation runs in the Web Worker; only
      // the async conflict plan runs on the main thread (B-04).
      const review = await reviewBackup(bytes, getBusinessGateway());
      if (selectionGenerationRef.current !== generation) return; // stale
      setSelection((prev) =>
        prev && prev.selectionId === generation
          ? { ...prev, inspection: review }
          : prev,
      );
    } catch (error) {
      if (selectionGenerationRef.current !== generation) return;
      if (error instanceof BackupWorkerTaskError) {
        // The inspection task ran and failed — no fallback was attempted.
        toast({
          message: `备份校验失败：${error.message}。本地数据未改动；请确认备份文件完整后重试。`,
          tone: "danger",
        });
      } else if (error instanceof BackupWorkerOperationalError) {
        // Worker infrastructure broke; the in-process fallback also failed.
        toast({
          message: "备份检查组件异常，本次检查已中止。本地数据未改动，请重试。",
          tone: "danger",
        });
      } else {
        toast({
          message: "备份检查失败：无法完成校验。本地数据未改动，请重新选择文件。",
          tone: "danger",
        });
      }
      setSelection(null);
    }
  };

  const conflictCollections = [
    ...new Set((inspection?.conflicts ?? []).map((c) => c.collection)),
  ];
  const undecided = conflictCollections.filter((c) => !resolutions[c]);
  const history = inspection?.history;
  const needsActivation = (history?.incoming ?? 0) > 0 && !library?.enabled;
  const collidingHistory = mode === "merge" && (history?.collisions ?? 0) > 0;

  // ------------------------------------------------------------------
  // Restore
  // ------------------------------------------------------------------

  const doRestore = async () => {
    const current = selection;
    if (!current?.bytes || !current.digest || !current.inspection?.valid || needsActivation || collidingHistory) return;
    setConfirming(false);
    // F-R2-B03: before any write, prove the bytes about to be restored are
    // exactly the selection the user reviewed — same generation, same digest.
    const digestNow = await sha256Hex(current.bytes);
    if (digestNow !== current.digest || selectionGenerationRef.current !== current.selectionId) {
      toast({ message: "所选文件已变化，请重新检查后再恢复", tone: "danger" });
      setSelection(null);
      return;
    }
    setRestoring(true);
    try {
      // Keep the entity fingerprints from the inspection the user saw.
      const approvedConflicts: ApprovedConflict[] = current.inspection.conflicts.map((conflict) => ({
        ...conflict,
        resolution: resolutions[conflict.collection]!,
      }));
      const result = await restoreBackupZip(getBusinessGateway(), current.bytes, {
        mode,
        approvedConflicts,
        expectedHistoryFingerprint: current.inspection.history?.fingerprint,
        // Pre-write re-inspection also runs through the Worker (B-04).
        inspector: (bytes, { gateway }) => reviewBackup(bytes, gateway),
      });
      setRestoreResult(result);
      setSelection(null);
      toast({ message: "恢复完成，搜索索引已重建并通过完整性复核", tone: "success" });
    } catch (error) {
      if (error instanceof RestorePlanExpiredError) {
        // The conflict set changed after the user confirmed (e.g. another
        // tab/window edited local data): zero writes happened. Re-check with
        // the bytes already in hand so the user sees the CURRENT conflicts.
        toast({
          message: "冲突计划已过期：本地数据在你确认后发生变化。已重新检查，请确认最新冲突后再次恢复。",
          tone: "danger",
        });
        const generation = current.selectionId;
        try {
          const updated = await reviewBackup(current.bytes, getBusinessGateway());
          if (selectionGenerationRef.current === generation) {
            setSelection((prev) =>
              prev && prev.selectionId === generation
                ? { ...prev, inspection: updated }
                : prev,
            );
            setResolutions({});
          }
        } catch {
          // Re-inspection failure only delays the refresh; the toast above
          // already told the user the plan expired and nothing was written.
        }
      } else if (error instanceof ResumeHistoryError || error instanceof RestoreIntegrityError && error.issues.some(issue => issue.includes("历史版本"))) {
        toast({ message: error instanceof RestoreIntegrityError ? "同一历史版本 ID 对应不同内容，整次合并已取消。" : error.message, tone: "danger" });
      } else if (isQuotaError(error)) {
        toast({
          message:
            "恢复失败：本地存储空间不足（配额已满）。原有数据未改动（写入已整体回滚）；请清理浏览器存储后重试。",
          tone: "danger",
        });
      } else {
        toast({
          message:
            mode === "replace"
              ? "恢复失败：写入未完成，原有数据未改动（替换模式验证或写入失败时保留旧数据）。请重试。"
              : "恢复失败：写入未完成，事务已回滚，本地数据未被部分修改。请重试或重新检查备份文件。",
          tone: "danger",
        });
      }
    } finally {
      setRestoring(false);
    }
  };

  const doClearAll = async () => {
    setConfirmClear(false);
    setClearing(true);
    try {
      const gateway = getBusinessGateway();
      await gateway.clearAll();
      toast({ message: "本设备上的业务数据已清除", tone: "success" });
      setLastExport(null);
      const recordRevision = ++backupRecordRevision.current;
      setLastBackup(undefined);
      setBackupStatusFailed(false);
      void gateway.getMeta("lastBackupAt").then(value => {
        if (recordRevision === backupRecordRevision.current) setLastBackup(typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null);
      }).catch(() => { if (recordRevision === backupRecordRevision.current) setBackupStatusFailed(true); });
      setSelection(null);
      selectionGenerationRef.current += 1; // invalidate in-flight inspections
      setRestoreResult(null);
    } catch {
      toast({ message: "清除失败", tone: "danger" });
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="jd-collection jd-workflow jd-backup space-y-5">
      <CollectionHeader title="本地数据与备份" detail={backupStatusFailed ? "最近导出的本机记录暂不可读取。" : lastBackup === undefined ? "正在读取本机备份记录…" : lastBackup ? `最近导出（本机记录）：${new Date(lastBackup).toLocaleString("zh-CN")}` : "此设备没有最近导出的记录。"} />

      <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">
      {/* 导出 */}
      <section aria-label="导出备份" className="min-w-0 rounded-[var(--radius)] border border-hairline bg-surface p-4 sm:p-6">
        <h2 className="text-base font-semibold">导出备份</h2>
        <p className="mt-1 text-sm text-ink-soft">{library?.enabled ? "完整备份会保留当前稿件、命名版本与恢复前的版本。" : "导出当前设备上的全部业务实体为一个 ZIP 文件。"}</p>
        <p className="mt-2 text-xs leading-relaxed text-ink-soft">ZIP 包含版本、计数及校验信息；API Key、原始上传文件、缓存与 AI 临时响应不包含在内。</p>
        <button
          type="button"
          className="jd-btn jd-btn--primary mt-4"
          onClick={() => void doExport()}
          disabled={exporting}
        >
          {exporting ? "正在导出…" : "导出备份 ZIP"}
        </button>
        {library?.enabled ? (
          <details className="mt-4 border-t border-hairline pt-3 text-sm">
            <summary className="cursor-pointer font-medium">返回旧版与兼容备份</summary>
            <p className="my-2 text-ink-soft">先保留完整备份，再下载最新的 2.1 兼容包。旧版恢复兼容包后可继续编辑当前稿件。历史版本和本机任务草稿留在新版资料库。</p>
            <button type="button" className="jd-btn jd-btn--secondary" disabled={exporting} onClick={() => void doExport("compatible")}>下载最新 2.1 兼容包</button>
            {library.oldEntries > 0 ? <div className="mt-3 rounded-md border border-hairline p-3">
              <p>旧版资料库已有 {library.oldEntries} 条资料或任务。可导出已保存的业务资料，在这里检查并合并。</p>
              <button type="button" className="jd-btn jd-btn--secondary mt-2" disabled={exporting} onClick={() => void doExport("old")}>导出旧版资料库</button>
            </div> : null}
          </details>
        ) : null}
        {lastExport ? (
          <p className="mt-3 text-xs text-ink-soft" role="status">
            上次导出：{new Date(lastExport.at).toLocaleString("zh-CN")}（
            {ENTITY_COLLECTION_KEYS.map((k) => `${COLLECTION_LABEL[k]} ${lastExport.counts[k] ?? 0}`).join(" · ")}
            {lastExport.counts.resumeVersions !== undefined ? ` · 历史版本 ${lastExport.counts.resumeVersions}` : ""}）
          </p>
        ) : null}
      </section>

      {/* 检查 + 恢复 */}
      <section aria-label="恢复备份" className="min-w-0 rounded-[var(--radius)] border border-hairline bg-surface p-4 sm:p-6">
        <h2 className="text-base font-semibold">从备份恢复</h2>
        <p className="mt-1 text-sm text-ink-soft">
          选择 ZIP 后先检查，核对结果和恢复方式，再确认恢复。检查不会写入数据。
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".zip,application/zip"
          className="mt-4 block w-full min-w-0 max-w-full text-sm file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-hairline file:bg-surface file:px-3 file:py-2 file:font-medium file:text-ink"
          aria-label="选择备份 ZIP 文件"
          disabled={inspecting || restoring}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void onFileChosen(file);
          }}
        />
        {inspecting ? (
          <p className="mt-3 text-sm text-ink-soft" role="status">
            正在检查 {selection?.name}（不会写入任何数据）…
          </p>
        ) : null}

        {inspection ? (
          <div className="mt-4 space-y-4" aria-live="polite">
            <div className="jd-alert" data-tone={inspection.valid ? "info" : "danger"} role={inspection.valid ? "status" : "alert"}>
              <span className="jd-alert__label">{inspection.valid ? "检查通过" : "检查未通过"}</span>
              <div className="mt-1 text-sm">
                {inspection.valid && inspection.manifest ? (
                  <p>
                    备份导出于 {new Date(inspection.manifest.exportedAt).toLocaleString("zh-CN")}，应用版本{" "}
                    {inspection.manifest.appVersion}；新增 {inspection.additions} 条，冲突{" "}
                    {inspection.conflicts.length} 条。
                  </p>
                ) : null}
                {!inspection.valid ? (
                  <p className="font-medium">
                    备份包无效，无法规划合并冲突；不会写入任何数据。
                  </p>
                ) : null}
                {history && (history.incoming > 0 || history.existing > 0) ? <p className="mt-2">
                  {mode === "replace" ? `将替换本机的 ${history.existing} 条历史版本，写入备份中的 ${history.incoming} 条。`
                    : `备份含 ${history.incoming} 条历史版本，其中 ${history.unchanged} 条已存在，${history.additions} 条可直接合并。`}
                </p> : null}
                {selection?.digest ? (
                  <p className="mt-1 break-all text-xs text-ink-soft">
                    文件 {selection.name} · SHA-256 <code>{selection.digest.slice(0, 16)}…</code>
                  </p>
                ) : null}
                {(inspection.ignoredEntries ?? []).length > 0 ? (
                  <p className="mt-1 text-xs text-ink-soft">
                    已忽略 {inspection.ignoredEntries.length} 个系统杂项条目（
                    {inspection.ignoredEntries.slice(0, 3).join("、")}
                    {inspection.ignoredEntries.length > 3 ? " 等" : ""}
                    ），未导入。
                  </p>
                ) : null}
                {inspection.issues.length > 0 ? (
                  inspection.valid ? (
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {inspection.issues.slice(0, 8).map((issue) => (
                        <li key={issue}>{issue}</li>
                      ))}
                    </ul>
                  ) : (
                    <details className="mt-2">
                      <summary className="cursor-pointer">查看无效原因</summary>
                      <ul className="mt-2 list-disc space-y-1 pl-5">
                        {inspection.issues.slice(0, 8).map((issue) => (
                          <li key={issue}>{issue}</li>
                        ))}
                      </ul>
                    </details>
                  )
                ) : inspection.valid ? (
                  <p className="mt-1">文件哈希、Schema、依赖图与校验和全部通过。</p>
                ) : null}
              </div>
            </div>

            {inspection.valid ? (
              <>
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">恢复模式</legend>
                  <label className="flex items-start gap-2 text-sm">
                    <input type="radio" name="restore-mode" checked={mode === "merge"} onChange={() => setMode("merge")} />
                    <span>
                      <b>合并</b>：保留现有数据，备份中新增的条目写入；冲突条目按你的选择处理。
                    </span>
                  </label>
                  <label className="flex items-start gap-2 text-sm">
                    <input type="radio" name="restore-mode" checked={mode === "replace"} onChange={() => setMode("replace")} />
                    <span>
                      <b>替换</b>：先完整验证备份，再用备份整体替换当前数据；验证或写入失败时原有数据保留。
                    </span>
                  </label>
                </fieldset>

                {mode === "merge" && conflictCollections.length > 0 ? (
                  <fieldset className="space-y-3">
                    <legend className="text-sm font-medium">冲突处理（按实体类别逐一决定）</legend>
                    {conflictCollections.map((collection) => {
                      const count = inspection.conflicts.filter((c) => c.collection === collection).length;
                      const versionCount = inspection.conflicts.filter(conflict => conflict.collection === collection).reduce((sum, conflict) =>
                        sum + (history?.byConflict[historyOwnerKey({ collection, id: conflict.entityId })] ?? 0), 0);
                      return (
                        <div key={collection} className="rounded-[var(--radius-sm)] border border-hairline p-3">
                          <p className="text-sm">
                            {COLLECTION_LABEL[collection]}：{count} 条冲突
                          </p>
                          {versionCount > 0 ? <p className="mt-1 text-xs text-ink-soft">
                            {resolutions[collection] === "keep-existing" ? `${versionCount} 条备份历史将留在 ZIP 中。`
                              : `使用备份版本时会同时导入 ${versionCount} 条历史。`}
                          </p> : null}
                          <div className="mt-2 flex gap-4 text-sm">
                            <label className="flex items-center gap-1.5">
                              <input
                                type="radio"
                                name={`resolution-${collection}`}
                                checked={resolutions[collection] === "keep-existing"}
                                onChange={() => setResolutions((r) => ({ ...r, [collection]: "keep-existing" }))}
                              />
                              保留现有
                            </label>
                            <label className="flex items-center gap-1.5">
                              <input
                                type="radio"
                                name={`resolution-${collection}`}
                                checked={resolutions[collection] === "use-incoming"}
                                onChange={() => setResolutions((r) => ({ ...r, [collection]: "use-incoming" }))}
                              />
                              使用备份版本
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </fieldset>
                ) : null}

                {collidingHistory ? <p role="alert" className="text-sm text-[var(--danger)]">检测到 {history?.collisions} 条同 ID 的历史记录内容不同，合并已暂停。请保留两边的备份。</p> : null}
                {needsActivation ? <button type="button" className="jd-btn jd-btn--secondary" disabled={!library?.canActivate || restoring} onClick={() => setActivating(true)}>
                  启用新版资料库以恢复历史
                </button> : null}

                <button
                  type="button"
                  className="jd-btn jd-btn--primary"
                  disabled={restoring || needsActivation || collidingHistory || (mode === "merge" && undecided.length > 0)}
                  onClick={() => setConfirming(true)}
                >
                  {restoring ? "正在恢复…" : "确认恢复"}
                </button>
                {mode === "merge" && undecided.length > 0 ? (
                  <p className="mt-2 text-xs text-ink-soft">请先为每个冲突集合选择处理方式。</p>
                ) : null}
              </>
            ) : null}
          </div>
        ) : null}

        {restoreResult ? (
          <div className="jd-alert mt-4" data-tone={restoreResult.integrity.valid ? "info" : "danger"} role="status">
            <span className="jd-alert__label">恢复报告</span>
            <div className="mt-1 text-sm">
              <p>
                写入：新增 {restoreResult.report.inserted} · 覆盖 {restoreResult.report.overwritten} · 跳过{" "}
                {restoreResult.report.skipped}
                {restoreResult.report.cleared ? "（替换模式，已先清空旧数据）" : ""}
              </p>
              {restoreResult.report.history ? <p className="mt-1">历史版本新增 {restoreResult.report.history.inserted} · 跳过 {restoreResult.report.history.skipped} · 替换前移除 {restoreResult.report.history.removed}</p> : null}
              <p className="mt-1">
                完整性复核：{restoreResult.integrity.valid ? "通过（依赖图与计数一致，搜索索引已重建）" : restoreResult.integrity.issues.join("；")}
              </p>
            </div>
          </div>
        ) : null}
      </section>
      </div>

      {/* 危险区 */}
      <section aria-label="清除数据" className="rounded-[var(--radius)] border border-[var(--danger)] bg-surface p-6">
        <h2 className="text-base font-semibold text-[var(--danger)]">清除本设备数据</h2>
        <p className="mt-1 text-sm text-ink-soft">
          删除本设备上的全部简历、JD、投递与面试数据及任务状态{library?.enabled ? "，含两代资料库和简历历史" : ""}。此操作不可撤销，建议先导出备份。
        </p>
        <button
          type="button"
          className="jd-btn jd-btn--secondary mt-4 text-[var(--danger)]"
          onClick={() => setConfirmClear(true)}
          disabled={clearing}
        >
          清除全部业务数据…
        </button>
      </section>

      <ConfirmDialog
        open={confirming}
        title="确认恢复备份"
        body={
          <p className="break-all text-sm">
            将以<b>{mode === "merge" ? "合并" : "替换"}</b>模式恢复 {selection?.name}
            {selection?.digest ? (
              <>
                （SHA-256 <code className="text-xs">{selection.digest.slice(0, 16)}…</code>）
              </>
            ) : null}
            。
            {mode === "replace" ? "当前设备上的现有数据将被备份内容整体替换（验证失败时保留）。" : "冲突条目将按你的选择处理。"}
          </p>
        }
        confirmLabel="开始恢复"
        destructive={mode === "replace"}
        busy={restoring}
        onConfirm={() => void doRestore()}
        onCancel={() => setConfirming(false)}
      />

      {activating ? <Dialog open title="启用新版资料库" dismissible={!activationBusy} onClose={() => setActivating(false)}
        footer={<button type="button" className="jd-btn jd-btn--secondary" disabled={activationBusy} onClick={() => setActivating(false)}>返回备份检查</button>}>
        <ResumeHistoryActivation gateway={getBusinessGateway()} canActivate={!!library?.canActivate} onBusy={setActivationBusy} onActivated={() => {
          setActivating(false);
          setLibrary(current => current ? { ...current, enabled: true } : current);
          setResolutions({});
          toast({ message: "新版资料库已启用，可以继续核对并恢复历史。", tone: "success" });
        }} />
      </Dialog> : null}

      {confirmClear ? (
        <ClearBusinessDataDialog
          onConfirm={() => void doClearAll()}
          onCancel={() => setConfirmClear(false)}
        />
      ) : null}
    </div>
  );
}
