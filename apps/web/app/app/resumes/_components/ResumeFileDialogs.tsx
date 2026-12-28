"use client";

import { useEffect, useRef, useState } from "react";
import productPackage from "../../../../../../package.json";
import { emptyEntityCollection, type EntityCollection } from "@jdlens/domain";
import {
  DEFAULT_BACKUP_BUDGETS,
  RestorePlanExpiredError,
  type BusinessGateway,
  type ResumeFileCollection,
  type ResumeFileImportPlan,
} from "@jdlens/local-data";
import { Dialog } from "../../_components/Dialog";
import { ResumeThumbnail } from "../../_components/ResumeThumbnail";
import { useToast } from "../../_components/Toast";
import { getTemplate } from "../../_lib/templates";
import { sanitizeFilenamePart } from "../../_lib/pdf/filename";
import { inspectBackupInWorker, packBackupInWorker, readBackupFileBytes } from "../../data/_lib/backup-worker-client";
import type { ResumeAssetData } from "../_lib/resume-asset";

export interface ResumeFileRequest {
  collection: ResumeFileCollection;
  id: string;
  draft?: ResumeAssetData;
}

const ASSET_LABEL = { resumes: "简历母版", resumeVariants: "定向简历", customResumes: "自定义简历" };
const SOURCE_ACTION = { add: "导入", copy: "另存文件中的版本", reuse: "沿用相同的本地记录" };

function FileContents({ entities, collection, plan }: {
  entities: EntityCollection;
  collection: ResumeFileCollection;
  plan?: ResumeFileImportPlan;
}) {
  // The gateway or the backup worker has already validated the frozen entity.
  const asset = entities[collection][0] as ResumeAssetData;
  const [parent] = entities.resumes;
  const [jd] = entities.jds;
  const template = getTemplate(asset.presentation.templateId);
  return (
    <div className="desk-dialog-group mt-4 overflow-hidden">
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 p-3">
        <div aria-hidden="true" className="flex min-h-24 items-center justify-center overflow-hidden rounded-[var(--desk-r-control)] bg-surface">
          <ResumeThumbnail content={asset.content} presentation={asset.presentation} scale={0.105} />
        </div>
        <div>
          <p className="text-xs font-medium text-ink-soft">{ASSET_LABEL[collection]}{asset.meta.archivedAt ? " · 已归档" : ""}</p>
          <p className="mt-1 break-words text-base font-semibold">{asset.name}</p>
          <p className="mt-1 break-words text-xs text-ink-soft">{asset.content.basics.fullName} · {template?.name ?? asset.presentation.templateId} · {asset.presentation.paper}</p>
        </div>
      </div>
      {collection !== "resumes" || jd ? (
        <ul aria-label="简历来源" className="mx-3 mb-3 space-y-2 rounded-[var(--desk-r-control)] bg-surface px-3 py-2.5 text-xs">
          {collection !== "resumes" && parent ? (
            <li className="break-words"><strong>来源母版</strong>　{parent.name}
              <span className="block text-ink-soft">{plan?.parent ? SOURCE_ACTION[plan.parent] : "包含这份母版的全部正文和版式"}</span>
            </li>
          ) : null}
          {jd ? (
            <li className="break-words"><strong>关联岗位</strong>　{jd.title} · {jd.company}
              <span className="block text-ink-soft">{plan?.jd ? SOURCE_ACTION[plan.jd] : "包含岗位原文和已保存的分析"}</span>
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

export function ResumeFileExportDialog({ gateway, request, onClose }: {
  gateway: BusinessGateway;
  request: ResumeFileRequest;
  onClose: () => void;
}) {
  const toast = useToast();
  const [entities, setEntities] = useState<EntityCollection | null>(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void gateway.collectResumeFile(request.collection, request.id, request.draft).then(
      result => { if (!cancelled) setEntities(result); },
      failure => {
        if (!cancelled) setError(failure instanceof Error ? failure.message : "读取简历失败，请重新打开导出。");
      },
    );
    return () => { cancelled = true; };
  }, [gateway, request]);

  async function download() {
    if (!entities || downloading) return;
    setError("");
    setDownloading(true);
    try {
      const { bytes } = await packBackupInWorker(entities, productPackage.version);
      const blob = new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "application/zip" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      const name = sanitizeFilenamePart(entities[request.collection][0]?.name ?? "");
      link.href = url;
      link.download = `JDLens-${name || "简历"}.zip`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast({ tone: "success", message: "已下载可编辑文件" });
      onClose();
    } catch {
      setError("生成文件失败，请重试。");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Dialog open title="导出可编辑文件" onClose={onClose} dismissible={!downloading} footer={<>
      <button type="button" className="jd-btn jd-btn--secondary" onClick={onClose} disabled={downloading}>取消</button>
      <button type="button" className="jd-btn jd-btn--primary" onClick={() => void download()} disabled={!entities || downloading}>
        {downloading ? "正在生成…" : "下载可编辑文件"}
      </button>
    </>}>
      <p>下载为 JDLens ZIP，可在另一台设备的简历资产库中导入并继续编辑。</p>
      {entities ? <>
        <FileContents entities={entities} collection={request.collection} />
        <p className="mt-3 text-xs text-ink-soft">文件包含联系方式、隐藏内容和已应用的版式，请妥善保管。</p>
      </> : !error ? <p className="mt-4 text-ink-soft" role="status">正在读取简历…</p> : null}
      {error ? <p className="jd-alert mt-3 break-words" data-tone="danger" role="alert">{error}</p> : null}
    </Dialog>
  );
}

type ReviewedFile = { name: string; entities: EntityCollection; plan: ResumeFileImportPlan };

export function ResumeFileImportDialog({ gateway, onClose, onImported }: {
  gateway: BusinessGateway;
  onClose: () => void;
  onImported: () => void;
}) {
  const picker = useRef<HTMLInputElement>(null);
  const openEditor = useRef<HTMLAnchorElement>(null);
  const selection = useRef(0);
  const [reviewed, setReviewed] = useState<ReviewedFile | null>(null);
  const [status, setStatus] = useState<"idle" | "checking" | "importing">("idle");
  const [error, setError] = useState("");
  const [importedId, setImportedId] = useState("");
  const importing = status === "importing";

  useEffect(() => () => { selection.current += 1; }, []);
  useEffect(() => {
    if (importedId) openEditor.current?.focus();
  }, [importedId]);

  async function inspect(file: File) {
    const generation = ++selection.current;
    setError("");
    setReviewed(null);
    if (file.size > DEFAULT_BACKUP_BUDGETS.maxCompressedBytes) {
      setError("文件超过 64 MB，请重新选择单份简历 ZIP。");
      setStatus("idle");
      return;
    }
    setStatus("checking");
    try {
      const archive = await inspectBackupInWorker(await readBackupFileBytes(file));
      if (selection.current !== generation) return;
      if (!archive.valid || !archive.manifest) {
        setError("文件校验失败。请重新导出一份完整的 JDLens 简历 ZIP。");
        return;
      }
      if (archive.manifest.schemaVersion === "2.2.0") {
        setError("这是带历史的整库备份。请在「本地数据与备份」检查并恢复。");
        return;
      }
      const entities = { ...emptyEntityCollection(), ...archive.manifest.entities };
      const plan = await gateway.planResumeFileImport(entities);
      if (selection.current === generation) setReviewed({ name: file.name, entities, plan });
    } catch (failure) {
      if (selection.current === generation) {
        setError(failure instanceof Error ? failure.message : "检查文件失败，请重新选择。");
      }
    } finally {
      if (selection.current === generation) setStatus("idle");
    }
  }

  async function save() {
    if (!reviewed || importing) return;
    setStatus("importing");
    setError("");
    try {
      const id = await gateway.importResumeFile(reviewed.entities, reviewed.plan);
      setImportedId(id);
      onImported();
    } catch (failure) {
      if (failure instanceof RestorePlanExpiredError) {
        try {
          const plan = await gateway.planResumeFileImport(reviewed.entities);
          setReviewed({ ...reviewed, plan });
          setError("本地资料刚刚有更新。请核对新的导入计划，再确认一次。");
        } catch {
          setReviewed(null);
          setError("无法更新导入计划，请重新选择文件。");
        }
      } else {
        setError("无法保存这份简历。请检查本地存储后重试。");
      }
    } finally {
      setStatus("idle");
    }
  }

  return (
    <Dialog open title="导入可编辑文件" onClose={onClose} dismissible={!importing} footer={importedId ? <>
      <button type="button" className="jd-btn jd-btn--secondary" onClick={onClose}>返回资产库</button>
      {/* A fresh document retries editor assets that could have failed to load offline. */}
      <a ref={openEditor} href={`/app/resumes/${importedId}/edit`} className="jd-btn jd-btn--primary">打开编辑器</a>
    </> : <>
      <button type="button" className="jd-btn jd-btn--secondary" onClick={onClose} disabled={importing}>取消</button>
      {reviewed ? (
        <button type="button" className="jd-btn jd-btn--primary" disabled={importing} onClick={() => void save()}>
          {importing ? "正在导入…" : reviewed.plan.primary === "copy" ? "另存为新副本" : "导入到资产库"}
        </button>
      ) : null}
    </>}>
      {importedId ? <p role="status">简历已保存到资产库，可以继续编辑。</p> : <>
        <p>选择从 JDLens 导出的单份简历 ZIP。文件在本机读取和检查。</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className="jd-btn jd-btn--secondary" onClick={() => picker.current?.click()} disabled={importing}>
            {reviewed ? "更换文件" : "选择 ZIP 文件"}
          </button>
          <input ref={picker} type="file" hidden accept=".zip,application/zip" aria-label="选择可编辑简历 ZIP" disabled={importing} onChange={event => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) void inspect(file);
          }} />
          {reviewed ? <span className="min-w-0 break-all text-xs text-ink-soft">{reviewed.name}</span> : null}
        </div>
        {status === "checking" ? <p className="mt-3" role="status">正在检查文件…</p> : null}
        {reviewed ? <>
          <FileContents entities={reviewed.entities} collection={reviewed.plan.collection} plan={reviewed.plan} />
          <p className="mt-3 text-xs text-ink-soft">{reviewed.plan.primary === "copy" ? "本地已有对应简历。另存会保留本地版本，并创建一份可独立编辑的副本。" : "确认后会把这份简历和所列来源加入资产库。"}</p>
        </> : null}
        {error ? <p role="alert" className="jd-alert mt-3 break-words" data-tone="danger">{error}</p> : null}
      </>}
    </Dialog>
  );
}
