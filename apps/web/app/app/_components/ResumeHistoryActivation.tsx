"use client";

import { useRef, useState } from "react";
import productPackage from "../../../../../package.json";
import { DEFAULT_BACKUP_BUDGETS, HistoryLibraryError, type BusinessGateway } from "@jdlens/local-data";
import { downloadBackup, inspectBackupInWorker, packBackupInWorker, readBackupFileBytes } from "../data/_lib/backup-worker-client";

export function ResumeHistoryActivation({ gateway, canActivate, paused, onActivated, onBusy }: {
  gateway: BusinessGateway;
  canActivate: boolean;
  paused?: boolean;
  onActivated: () => void;
  onBusy: (busy: boolean) => void;
}) {
  const [downloaded, setDownloaded] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState<"export" | "activate" | null>(null);
  const [notice, setNotice] = useState("");
  const picker = useRef<HTMLInputElement>(null);

  async function download() {
    setPending("export"); onBusy(true); setNotice("");
    setDownloaded(false); setFile(null);
    try {
      const { bytes, manifest } = await packBackupInWorker(await gateway.exportEntities(), productPackage.version);
      const reviewed = await inspectBackupInWorker(bytes);
      if (!reviewed.valid) throw new Error("兼容备份未通过校验。请检查本地资料或容量后重试。");
      downloadBackup(bytes, `jdlens-compatible-2.1-${manifest.exportedAt.slice(0, 10)}.zip`);
      setDownloaded(true);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "导出兼容备份失败。请重试。");
    } finally { setPending(null); onBusy(false); }
  }

  async function activate() {
    if (!file || !downloaded || pending || paused) return;
    setPending("activate"); onBusy(true); setNotice("");
    try {
      if (file.size > DEFAULT_BACKUP_BUDGETS.maxCompressedBytes) throw new Error("文件超过 64 MB，请重新选择兼容备份。");
      await gateway.activateResumeHistory(await readBackupFileBytes(file));
      onActivated();
    } catch (error) {
      if (error instanceof HistoryLibraryError && error.code === "backup-changed") {
        setDownloaded(false);
        setFile(null);
      }
      setNotice(error instanceof Error ? error.message : "启用失败，请保留备份后重试。");
    } finally { setPending(null); onBusy(false); }
  }

  if (!canActivate) return <p role="status">此浏览器无法安全切换资料库。可在支持 Web Locks 的新版客户端启用版本历史。</p>;
  return (
    <section aria-label="启用新版资料库" className="space-y-3 rounded-md border border-hairline bg-paper p-3 sm:p-4">
      <p className="font-semibold">启用版本历史</p>
      <p>新版会迁移简历、投递等本地资料。请先下载兼容备份，再选择刚保存的 ZIP 核验。</p>
      <p className="text-ink-soft">切换后旧版会显示空资料库。回退时在新版「本地数据与备份」下载最新的 2.1 兼容包，再到旧版恢复。未完成的任务草稿留在新版资料库。</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="jd-btn jd-btn--secondary" disabled={!!pending || paused} onClick={() => void download()}>
          {pending === "export" ? "正在核验兼容备份…" : "下载 2.1 兼容备份"}
        </button>
        {downloaded ? <button type="button" className="jd-btn jd-btn--secondary" disabled={!!pending || paused} onClick={() => picker.current?.click()}>选择已保存的兼容备份</button> : null}
        <input ref={picker} type="file" accept=".zip,application/zip" hidden aria-label="选择已保存的兼容备份 ZIP" onChange={event => {
          setFile(event.target.files?.[0] ?? null);
          event.target.value = "";
        }} />
      </div>
      {file ? <p className="break-all text-ink-soft">已选择 {file.name}</p> : null}
      {notice ? <p role="alert" className="text-[var(--danger)]">{notice}</p> : null}
      {file ? <button type="button" className="jd-btn jd-btn--primary" disabled={!!pending || paused} onClick={() => void activate()}>
        {pending === "activate" ? "正在核验并切换…" : "核验备份并启用"}
      </button> : null}
    </section>
  );
}
