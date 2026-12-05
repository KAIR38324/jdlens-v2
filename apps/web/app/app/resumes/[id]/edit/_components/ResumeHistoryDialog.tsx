"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ResumeVersion } from "@jdlens/contract-client/resume-history";
import { ResumeHistoryError, type BusinessGateway } from "@jdlens/local-data";
import { Dialog } from "../../../../_components/Dialog";
import { ResumeHistoryActivation } from "../../../../_components/ResumeHistoryActivation";
import type { ResumeAsset, ResumeAssetData } from "../../../_lib/resume-asset";
import { ResumePaperComparison } from "./ResumePaperComparison";

const versionTitle = (version: ResumeVersion) => version.label ?? "恢复前";
const versionTime = (version: ResumeVersion) => new Date(version.meta.createdAt).toLocaleString("zh-CN", { hour12: false });

export function ResumeHistoryDialog({ gateway, asset, settled, saveFailed, onSave, onReload, onRestored, onClose }: {
  gateway: BusinessGateway;
  asset: ResumeAsset;
  settled: boolean;
  saveFailed: boolean;
  onSave: () => void;
  onReload: () => Promise<ResumeAssetData>;
  onRestored: (resume: ResumeAssetData) => void;
  onClose: () => void;
}) {
  const { collection, entity } = asset;
  const owner = useMemo(() => ({ collection, id: entity.meta.id }), [collection, entity.meta.id]);
  const [library, setLibrary] = useState<Awaited<ReturnType<BusinessGateway["historyLibraryStatus"]>>>();
  const [versions, setVersions] = useState<ResumeVersion[]>([]);
  const [comparison, setComparison] = useState<{ version: ResumeVersion; current: ResumeAssetData } | null>(null);
  const [decision, setDecision] = useState<"restore" | "delete" | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [changed, setChanged] = useState(false);
  const comparisonTrigger = useRef<HTMLButtonElement>(null);
  const versionList = useRef<HTMLUListElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const comparisonHeading = useRef<HTMLParagraphElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  const returnListFocus = useRef(false);
  const busyRef = useRef(false);
  const nameId = useId();

  const refresh = useCallback(async () => {
    const status = await gateway.historyLibraryStatus();
    const latest = status.enabled ? await gateway.listResumeVersions(owner) : [];
    setLibrary(status);
    setVersions(latest);
    return latest;
  }, [gateway, owner]);

  useEffect(() => {
    const update = () => void refresh().catch(() => setError("读取版本历史失败。请重试或重新打开编辑器。"));
    update();
    return gateway.subscribeBroadcast(event => {
      if (event.kind === "history-enabled" || event.kind === "data-cleared" || event.kind === "resume-versions" && event.owner.collection === owner.collection && event.owner.id === owner.id) update();
    });
  }, [gateway, owner, refresh]);

  useEffect(() => { if (decision) confirmButton.current?.focus({ preventScroll: true }); }, [decision]);
  useEffect(() => { if (comparison) comparisonHeading.current?.focus({ preventScroll: true }); }, [comparison]);
  useLayoutEffect(() => {
    if (!returnListFocus.current || comparison || busy) return;
    returnListFocus.current = false;
    const trigger = comparisonTrigger.current;
    const target = trigger?.isConnected && !trigger.disabled ? trigger : versionList.current ?? nameInput.current;
    target?.focus({ preventScroll: true });
  }, [comparison, busy]);

  function goToList() {
    returnListFocus.current = true;
    setDecision(null); setComparison(null); setChanged(false); setError("");
  }

  async function reloadComparison() {
    const current = await onReload();
    const latest = await refresh();
    if (!comparison) {
      goToList();
      return;
    }
    const version = latest.find(item => item.meta.id === comparison.version.meta.id);
    if (!version) {
      goToList();
      setNotice("所选历史版本已被移除。请从列表选择另一版。");
      return;
    }
    setDecision(null);
    setChanged(false);
    setComparison({ current, version });
  }

  async function run(action: () => Promise<void>, fallback = "本次写入失败。请检查本机存储空间后重试。") {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true); setError(""); setNotice("");
    try { await action(); } catch (failure) {
      if (failure instanceof ResumeHistoryError && failure.code === "changed") {
        setChanged(true); setDecision(null);
        await refresh().catch(() => undefined);
      }
      setError(failure instanceof ResumeHistoryError ? failure.message : fallback);
    } finally { busyRef.current = false; setBusy(false); }
  }

  return (
    <Dialog open title="版本历史" wide={comparison ? "workspace" : true} dismissible={!busy} onClose={onClose}
      footer={decision ? <>
        <button type="button" className="jd-btn jd-btn--secondary" disabled={busy} onClick={() => setDecision(null)}>取消</button>
        <button ref={confirmButton} type="button" className="jd-btn jd-btn--primary" disabled={busy || decision === "restore" && !settled} onClick={() => {
          if (!comparison) return;
          void run(async () => {
            if (decision === "restore") {
              const restored = await gateway.restoreResumeVersion(owner, comparison.current, comparison.version);
              onRestored(restored);
            } else {
              await gateway.removeResumeVersion(owner, comparison.version);
              goToList(); await refresh(); setNotice("历史版本已删除。");
            }
          });
        }}>{decision === "restore" ? "确认恢复" : "确认删除版本"}</button>
      </> : comparison ? <>
        <button type="button" className="jd-btn jd-btn--secondary" disabled={busy} onClick={goToList}>返回版本列表</button>
        <button type="button" className="jd-btn jd-btn--secondary" disabled={busy || changed} onClick={() => setDecision("delete")}>删除此版本…</button>
        <button type="button" className="jd-btn jd-btn--primary" disabled={!settled || busy || changed} onClick={() => setDecision("restore")}>恢复此版本…</button>
      </> : <button type="button" className="jd-btn jd-btn--secondary" disabled={busy} onClick={onClose}>返回编辑器</button>}>
      {error ? <p role="alert" className="mb-3 rounded-md border border-hairline bg-paper p-2 text-[var(--danger)]">{error}</p> : null}
      {changed ? <button type="button" className="jd-btn jd-btn--secondary mb-3 self-start" disabled={!settled || busy}
        onClick={() => void run(reloadComparison, "无法载入最新稿。请重试。")}>
        {comparison ? "载入最新稿并重新比较" : "载入最新稿"}
      </button> : null}
      {notice ? <p role="status" className="mb-3 text-ink-soft">{notice}</p> : null}
      {!settled ? <p role="status" className="mb-3 text-ink-soft">{saveFailed ? "当前稿保存失败。请先重试，再保存或恢复历史版本。" : "正在保存当前稿…"}{saveFailed ? <button type="button" className="jd-btn jd-btn--secondary ml-2" onClick={onSave}>重试保存</button> : null}</p> : null}
      {!library && !error ? <p role="status">正在读取版本历史…</p> : null}
      {library && !library.enabled ? <ResumeHistoryActivation gateway={gateway} canActivate={library.canActivate} paused={!settled} onBusy={setBusy} onActivated={() => {
        void refresh().catch(() => setError("资料库已启用，读取版本历史失败。请重新打开。"));
      }} /> : null}
      {library?.enabled ? (
        <div className="space-y-4" hidden={!!comparison}>
          <form className="space-y-2 rounded-md border border-hairline bg-paper p-3" onSubmit={event => {
            event.preventDefault();
            if (!settled || busy || !name.trim()) return;
            void run(async () => {
              await gateway.saveNamedResumeVersion(owner, entity, name);
              setName(""); await refresh(); setNotice("当前稿已保存为命名版本。");
            });
          }}>
            <label htmlFor={nameId} className="font-semibold">版本名称</label>
            <div className="flex flex-wrap gap-2">
              <input ref={nameInput} id={nameId} className="min-w-[10rem] flex-1 rounded-md border border-hairline bg-surface px-3 py-2" value={name} maxLength={200} placeholder="例如：校招投递稿" onChange={event => setName(event.target.value)} />
              <button type="submit" className="jd-btn jd-btn--primary" disabled={!settled || busy || changed || !name.trim()}>保存当前版本</button>
            </div>
          </form>
          {versions.length ? <ul ref={versionList} tabIndex={-1} aria-label="历史版本列表" className="max-h-[42dvh] divide-y divide-[var(--hairline)] overflow-auto rounded-md border border-hairline">
            {versions.map(version => <li key={version.meta.id}>
              <button type="button" className="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-3 text-left hover:bg-paper" aria-label={`比较${versionTitle(version)} · ${versionTime(version)}`} disabled={!settled || busy || changed} onClick={event => {
                comparisonTrigger.current = event.currentTarget;
                setComparison({ version, current: entity }); setNotice(""); setError("");
              }}>
                <span className="min-w-0 break-words font-medium">{versionTitle(version)}</span>
                <span className="text-xs text-ink-soft">{versionTime(version)} · {version.snapshot.presentation.paper === "unknown" ? "默认纸型" : version.snapshot.presentation.paper}</span>
              </button>
            </li>)}
          </ul> : <p className="text-ink-soft">还没有历史版本。为现在的稿件保存一个名字，之后可以比较和恢复。</p>}
        </div>
      ) : null}
      {comparison ? <>
        <p ref={comparisonHeading} tabIndex={-1} className="mb-2 text-xs text-ink-soft">{versionTitle(comparison.version)} · {versionTime(comparison.version)}</p>
        {decision ? <p role="status" className="mb-3 rounded-md border border-hairline bg-paper p-2">
          {decision === "restore" ? "将用所选版本的正文和版式更新当前稿。当前稿会自动保存为一条「恢复前」版本。" : "将删除所选历史版本。当前稿仍可继续编辑。"}
        </p> : null}
        <ResumePaperComparison left={{ label: "当前稿", snapshot: comparison.current }} right={{ label: versionTitle(comparison.version), snapshot: comparison.version.snapshot }} />
      </> : null}
    </Dialog>
  );
}
