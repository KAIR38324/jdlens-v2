"use client";

import { SelectField } from "../../../../_components/fields/SelectField";
import { PageSkeleton } from "../../../../_components/PageSkeleton";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { affectsResumeAsset, appendResumeExportRecord, loadResumeAsset, saveResumeAsset, createResumeAssetCopy, sameResumePreviewSource, type ResumeAsset, type ResumeAssetData } from "../../../_lib/resume-asset";
import {
  CommandStack,
  canonicalStringify,
  computeCompleteness,
  createPaperCommand,
  createTemplateCommand,
  type EditorCommand,
} from "@jdlens/domain";
import { ResumeHistoryError, type RevisionConflict } from "@jdlens/local-data";
import { getBusinessGateway } from "../../../../_lib/runtime";
import {
  TEMPLATES,
  atsRiskNotice,
  getTemplate,
  resolveTemplateId,
  templateMetaLine,
} from "../../../../_lib/templates";
import { buildRenderModel } from "../../../../_lib/render/model";
import { ZoomedSheets } from "../../../../_components/ZoomedSheets";
import type { DensityMode } from "../../../../_components/PaginatedPaper";
import { useToast } from "../../../../_components/Toast";
import { createSetValueCommand, setAtPath } from "../_lib/paths";
import { createWritingCommand, type WritingSnapshot, type WritingTarget } from "../_lib/writing";
import { BasicsEditor } from "./BasicsEditor";
import { ResumeNameInput } from "./DraftField";
import { SectionPanels } from "./SectionPanels";
import { EditorWorkbench } from "./EditorWorkbench";
import { ResumeWritingDialog } from "./ResumeWritingDialog";
import { ResumeSaveConflictDialog } from "./ResumeSaveConflictDialog";
import { ResumeHistoryDialog } from "./ResumeHistoryDialog";
import { ResumeFileExportDialog, type ResumeFileRequest } from "../../../_components/ResumeFileDialogs";

type SaveState = "saving" | "saved" | "failed";
type LoadState = "loading" | "ready" | "not-found" | "error";
type SaveConflict = { conflict: RevisionConflict; stored: ResumeAsset; unavailable?: true; notice?: string };

const SAVE_LABEL: Record<SaveState, string> = {
  saving: "保存中",
  saved: "已保存",
  failed: "保存失败",
};

const AUTOSAVE_DEBOUNCE_MS = 650;

function withSavedRevision<T extends ResumeAssetData>(draft: T, entity: ResumeAssetData): T {
  const next = structuredClone(draft);
  next.meta.revision = entity.meta.revision;
  next.meta.updatedAt = entity.meta.updatedAt;
  return next;
}

/**
 * Resume editor (F05). Semantics implemented here:
 * - in-memory draft first; debounced (650ms) CAS save via gateway.update with
 *   baseRevision — conflicts NEVER silently overwrite;
 * - save state is exactly 保存中 / 已保存 / 保存失败;
 * - failed saves keep the draft; flush is attempted on pagehide/hidden;
 * - undo/redo through the domain CommandStack (Ctrl/Cmd+Z, Shift+Ctrl/Cmd+Z).
 */
export function EditorClient() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const previewPath = `/app/resumes/${id}/preview`;
  const router = useRouter();
  const toast = useToast();
  const gatewayRef = useRef(getBusinessGateway());
  const gateway = gatewayRef.current;

  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [saved, setSaved] = useState<ResumeAssetData | null>(null);
  const [draft, setDraft] = useState<ResumeAssetData | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [sourceState, setSourceState] = useState<"current" | "changed" | "loading" | "error">("current");
  const [previewAfterSave, setPreviewAfterSave] = useState<string | null>(null);
  const [conflict, setConflict] = useState<SaveConflict | null>(null);
  const [resolvingConflict, setResolvingConflict] = useState<"copy" | "reload" | null>(null);
  const [writingTarget, setWritingTarget] = useState<WritingTarget | null>(null);
  const [writingJobId, setWritingJobId] = useState("");
  const [editableFile, setEditableFile] = useState<ResumeFileRequest | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyRestoreCount, setHistoryRestoreCount] = useState(0);
  // RS1 纸张预览：密度（会话态）与适宽缩放；页数来自同一次真实分页布局。
  const [previewDensity, setPreviewDensity] = useState<DensityMode>("auto");
  const [previewFitScale, setPreviewFitScale] = useState(0.72);
  const [editorPageCount, setEditorPageCount] = useState(1);
  const previewStageRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef(new CommandStack<ResumeAssetData>());
  const assetRef = useRef<ResumeAsset | null>(null);
  const draftRef = useRef<ResumeAssetData | null>(null);
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const conflictPausedRef = useRef(false);
  const conflictResolutionRef = useRef<ResumeAsset | null>(null);
  const confirmedLinkRef = useRef(false);
  const [, forceRender] = useState(0);

  draftRef.current = draft;

  const rerender = useCallback(() => forceRender((n) => n + 1), []);

  const applySavedAsset = useCallback((asset: ResumeAsset) => {
    assetRef.current = asset;
    draftRef.current = asset.entity;
    dirtyRef.current = false;
    conflictPausedRef.current = false;
    stackRef.current.clear();
    setConflict(null);
    setSourceState("current");
    setWritingJobId(asset.kind === "variant" ? asset.entity.targetJdId : "");
    setSaved(asset.entity);
    setDraft(asset.entity);
    setSaveState("saved");
  }, []);

  const pauseForConflict = useCallback((asset: ResumeAsset, stored: ResumeAsset | null) => {
    const base = asset.entity.meta;
    const latest = stored?.entity.meta ?? base;
    conflictPausedRef.current = true;
    setWritingTarget(null);
    setConflict({
      conflict: {
        entityType: asset.collection, entityId: base.id, expectedRevision: base.revision, actualRevision: latest.revision,
        incomingUpdatedAt: base.updatedAt, localUpdatedAt: latest.updatedAt, resolution: "pending",
      },
      stored: stored ?? asset,
      ...(stored ? {} : { unavailable: true, notice: "存储版本已被移除。你可以另存草稿，继续编辑副本。" }),
    });
    setSaveState("failed");
  }, []);

  // 编辑器右栏适宽缩放：缩放只改观察尺寸，不改排版与导出。
  useEffect(() => {
    const stage = previewStageRef.current;
    if (!stage) return;
    const PAPER_WIDTH_PX = 210 * (96 / 25.4); // A4；Letter 略宽，取统一上限
    const update = () => setPreviewFitScale(Math.min(1, stage.clientWidth / PAPER_WIDTH_PX));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [loadState]);

  // Load
  useEffect(() => {
    let cancelled = false;
    assetRef.current = null;
    dirtyRef.current = false;
    conflictPausedRef.current = false;
    conflictResolutionRef.current = null;
    setResolvingConflict(null);
    setPreviewAfterSave(null);
    setSourceState("current");
    stackRef.current.clear();
    setConflict(null);
    setHistoryOpen(false);
    setWritingTarget(null);
    setWritingJobId("");
    setSaved(null);
    setDraft(null);
    setLoadState("loading");
    void loadResumeAsset(gateway, id)
      .then((entity) => {
        if (cancelled) return;
        if (!entity) {
          setLoadState("not-found");
          return;
        }
        applySavedAsset(entity);
        setLoadState("ready");
      })
      .catch(() => {
        if (!cancelled) setLoadState("error");
      });
    return () => {
      cancelled = true;
      assetRef.current = null;
    };
  }, [applySavedAsset, gateway, id]);

  const confirmPaperSource = useCallback(async () => {
    while (assetRef.current?.entity.meta.id === id && !conflictPausedRef.current) {
      const base = assetRef.current;
      const stored = await loadResumeAsset(gateway, id).catch(() => {
        throw new Error("无法核对本地稿件，请重试。");
      });
      // Our own autosave can advance the loaded base during the IndexedDB read.
      if (assetRef.current !== base) continue;
      if (conflictPausedRef.current) return false;
      if (stored && sameResumePreviewSource(base, stored)) return true;
      setSourceState(current => current === "current" ? "changed" : current);
      return false;
    }
    return false;
  }, [gateway, id]);

  useEffect(() => {
    const recheck = () => { void confirmPaperSource().catch(() => {}); };
    const off = gateway.subscribeBroadcast(message => {
      const asset = assetRef.current;
      if (asset && affectsResumeAsset(message, asset)) recheck();
    });
    const checkOnReturn = () => { if (document.visibilityState === "visible") recheck(); };
    window.addEventListener("focus", checkOnReturn);
    document.addEventListener("visibilitychange", checkOnReturn);
    return () => {
      off();
      window.removeEventListener("focus", checkOnReturn);
      document.removeEventListener("visibilitychange", checkOnReturn);
    };
  }, [confirmPaperSource, gateway]);

  async function reloadPaperSource() {
    const base = assetRef.current;
    if (!base || sourceState === "loading" || savingRef.current || conflictPausedRef.current) return;
    setSourceState("loading");
    try {
      const latest = await loadResumeAsset(gateway, id);
      if (assetRef.current !== base || savingRef.current || conflictPausedRef.current) {
        if (assetRef.current?.entity.meta.id === id) setSourceState(current => current === "loading" ? "changed" : current);
        return;
      }
      const stored = latest?.collection === base.collection ? latest : null;
      if (draftRef.current !== base.entity) {
        setSourceState("changed");
        pauseForConflict(base, stored);
      } else if (stored) {
        applySavedAsset(stored);
      } else {
        assetRef.current = null;
        setLoadState("not-found");
      }
    } catch {
      if (assetRef.current === base) setSourceState("error");
    }
  }

  const save = useCallback(
    async (target: ResumeAssetData) => {
      const asset = assetRef.current;
      if (!asset || target.meta.id !== asset.entity.meta.id || target.meta.revision !== asset.entity.meta.revision || savingRef.current || conflictPausedRef.current) return;
      savingRef.current = true;
      setSaveState("saving");
      try {
        const result = await saveResumeAsset(gateway, asset, target);
        if (assetRef.current !== asset) return;
        if (result.status === "ok") {
          const entity = result.entity;
          assetRef.current = result.asset;
          // If the draft moved on while saving, stay dirty and let the next
          // debounce cycle persist the newer state.
          if (draftRef.current === target) {
            setSaved(entity);
            setDraft(entity);
            dirtyRef.current = false;
            setSaveState("saved");
          } else {
            setSaved(entity);
            // Rebase only our successful CAS revision, preserving newer input.
            setDraft(current => current && current.meta.id === entity.meta.id && current.meta.revision === target.meta.revision
              ? withSavedRevision(current, entity) : current);
          }
        } else if (result.status === "conflict") {
          const stored = await loadResumeAsset(gateway, id);
          if (assetRef.current !== asset) return;
          pauseForConflict(asset, stored?.collection === asset.collection ? stored : null);
        } else {
          pauseForConflict(asset, null);
        }
      } catch {
        // 保存失败不得清空内存草稿 — draft state untouched.
        if (assetRef.current === asset) setSaveState("failed");
      } finally {
        savingRef.current = false;
      }
    },
    [gateway, id, pauseForConflict],
  );

  // Debounced autosave
  useEffect(() => {
    if (!draft || !saved || draft === saved || conflict) return;
    dirtyRef.current = true;
    setSaveState("saving");
    const timer = setTimeout(() => {
      const target = draftRef.current;
      if (target && dirtyRef.current) void save(target);
    }, AUTOSAVE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft, saved, save, conflict]);

  useEffect(() => {
    if (!previewAfterSave) return;
    if (conflict || saveState === "failed") {
      setPreviewAfterSave(null);
      return;
    }
    if (!draft || !saved || savingRef.current) return;
    if (draft === saved) {
      setPreviewAfterSave(null);
      router.push(previewAfterSave);
    } else {
      void save(draft);
    }
  }, [previewAfterSave, draft, saved, conflict, saveState, router, save]);

  const preparePreviewNavigation = (event: { preventDefault: () => void }, href = previewPath) => {
    const current = draftRef.current;
    if (current === saved && !savingRef.current && !conflict) return;
    event.preventDefault();
    if (!current || conflictPausedRef.current) return;
    setPreviewAfterSave(href);
    if (!savingRef.current) void save(current);
  };

  // Flush on hide/leave (best effort)
  useEffect(() => {
    const flush = () => {
      const target = draftRef.current;
      if (target && dirtyRef.current && !savingRef.current) void save(target);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [save]);

  // Native document navigation cannot be cancelled after pagehide. Ask first,
  // while the in-memory draft is still ahead of the persisted revision.
  useEffect(() => {
    const confirmDocumentLeave = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current || confirmedLinkRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", confirmDocumentLeave);
    return () => window.removeEventListener("beforeunload", confirmDocumentLeave);
  }, []);

  // Next Link transitions do not fire beforeunload. Capture same-window links
  // from both the editor and the shared app navigation before Next handles them.
  useEffect(() => {
    const confirmLinkLeave = (event: MouseEvent) => {
      if (!dirtyRef.current || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return;
      const destination = new URL(link.href);
      if (destination.origin !== window.location.origin) return;
      if (destination.pathname === window.location.pathname && destination.search === window.location.search) return;
      // This link's onNavigate waits for the current editor draft to be saved.
      if (destination.pathname === previewPath && link.hasAttribute("data-saved-draft-preview")) return;
      if (!window.confirm("尚有未保存的修改。确定离开编辑器吗？")) {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      setPreviewAfterSave(null);
      // A plain anchor may trigger beforeunload in the same click task. A Next
      // transition does not; reset the bypass before any later navigation.
      confirmedLinkRef.current = true;
      window.setTimeout(() => { confirmedLinkRef.current = false; }, 0);
      const target = draftRef.current;
      if (target && !savingRef.current) void save(target);
    };
    document.addEventListener("click", confirmLinkLeave, true);
    return () => document.removeEventListener("click", confirmLinkLeave, true);
  }, [save, previewPath]);

  const runCommand = useCallback((command: EditorCommand<ResumeAssetData>) => {
    setDraft((prev) => (prev ? stackRef.current.execute(prev, command) : prev));
    rerender();
  }, [rerender]);

  function applyWritingSuggestion(snapshot: WritingSnapshot, text: string) {
    const current = draftRef.current;
    if (!current || conflict || current.meta.id !== assetRef.current?.entity.meta.id) return false;
    const command = createWritingCommand(current, snapshot, text);
    if (!command) return false;
    runCommand(command);
    setWritingTarget(null);
    toast({ message: `已替换第 ${snapshot.bulletIndex + 1} 条要点，可在工具栏撤销`, tone: "success" });
    return true;
  }

  const getCommandState = useCallback((commandId: string) => stackRef.current.getCommandState(commandId), []);

  const editField = useCallback((path: string, value: unknown) => {
    setDraft((prev) => (prev ? setAtPath(prev, path, value) : prev));
  }, []);

  const commitField = useCallback(
    (path: string, previous: unknown, next: unknown) => {
      if (JSON.stringify(previous) === JSON.stringify(next)) return;
      const current = draftRef.current;
      if (!current) return;
      const command = createSetValueCommand<ResumeAssetData>(path, previous, next);
      // Draft already holds `next`; pushing the command records the edit for
      // undo without changing content.
      stackRef.current.execute(current, command);
      rerender();
    },
    [rerender],
  );

  // Keyboard undo/redo (skip native text editing contexts)
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (conflictPausedRef.current || historyOpen) return;
      const targetEl = event.target as HTMLElement | null;
      const inTextField =
        targetEl && (targetEl.tagName === "INPUT" || targetEl.tagName === "TEXTAREA" || targetEl.isContentEditable);
      const key = event.key.toLowerCase();
      if (!(event.ctrlKey || event.metaKey) || key !== "z") return;
      if (inTextField) return;
      event.preventDefault();
      const stack = stackRef.current;
      const current = draftRef.current;
      if (!current) return;
      if (event.shiftKey) {
        if (stack.canRedo) {
          setDraft(stack.redo(current).resume);
          rerender();
        }
      } else if (stack.canUndo) {
        setDraft(stack.undo(current).resume);
        rerender();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [historyOpen, rerender]);

  const actions = useMemo(
    () => ({ runCommand, editField, commitField }),
    [runCommand, editField, commitField],
  );

  // ------------------------------------------------------------------
  // Conflict resolution (F05: 查看差异 / 保留副本 / 重新载入; never silent)
  // ------------------------------------------------------------------

  const resolveConflict = async (keepCopy: boolean) => {
    const asset = assetRef.current;
    const current = draftRef.current;
    if (!conflict || !asset || !current || conflictResolutionRef.current) return;
    conflictResolutionRef.current = asset;
    setResolvingConflict(keepCopy ? "copy" : "reload");
    try {
      const latest = await loadResumeAsset(gateway, id);
      if (assetRef.current !== asset) return;
      const stored = latest?.collection === asset.collection ? latest : null;
      if (!stored && (!conflict.unavailable || !keepCopy)) {
        setConflict({ ...conflict, unavailable: true, notice: "存储版本已被移除。你可以另存草稿，继续编辑副本。" });
        return;
      }
      // The user is resolving the version they saw, including same-revision backup restores.
      if (stored && (conflict.unavailable || canonicalStringify(stored.entity) !== canonicalStringify(conflict.stored.entity))) {
        setConflict({
          conflict: { ...conflict.conflict, actualRevision: stored.entity.meta.revision, localUpdatedAt: stored.entity.meta.updatedAt },
          stored,
          notice: "存储版本刚刚又变了。对照已更新，请核对后再确认。",
        });
        return;
      }

      const copyId = keepCopy ? crypto.randomUUID() : null;
      if (copyId) {
        const result = await createResumeAssetCopy(gateway, asset, current, copyId);
        if (assetRef.current !== asset) return;
        if (result.status !== "created") throw new Error("Conflict copy was not created");
        toast({ message: "内存草稿已另存为冲突副本", tone: "success" });
      }
      dirtyRef.current = false;
      conflictPausedRef.current = false;
      stackRef.current.clear();
      setConflict(null);
      setSaveState("saved");
      if (!stored && copyId) {
        setLoadState("loading");
        router.push(`/app/resumes/${copyId}/edit`);
        return;
      }
      if (!stored) return;
      applySavedAsset(stored);
      if (!copyId) toast({ message: "已重新载入存储版本", tone: "info" });
    } catch {
      if (assetRef.current === asset) {
        setConflict({ ...conflict, notice: "这次处理未完成，草稿仍在。请重试。" });
      }
    } finally {
      if (conflictResolutionRef.current === asset) {
        conflictResolutionRef.current = null;
        setResolvingConflict(null);
      }
    }
  };

  // ------------------------------------------------------------------
  // Render
  // ------------------------------------------------------------------

  if (loadState === "loading") {
    return <PageSkeleton kind="editor" />;
  }

  if (loadState === "not-found" || loadState === "error") {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="jd-alert" data-tone={loadState === "error" ? "danger" : "warning"} role="alert">
          <span className="jd-alert__label">
            {loadState === "error" ? "读取失败" : "未找到这份简历"}
          </span>
          <p className="mt-1 text-sm">
            {loadState === "error"
              ? "本地数据读取失败，数据仍在设备上，请重试。"
              : "它可能已被删除。你的其他数据不受影响。"}
          </p>
        </div>
        <p className="mt-6">
          <Link href="/app/resumes" className="jd-btn jd-btn--secondary">
            返回资产库
          </Link>
        </p>
      </div>
    );
  }

  if (!draft) return null;

  const applyRestoredVersion = (restored: ResumeAssetData) => {
    const asset = assetRef.current;
    if (!asset || asset.entity.meta.id !== restored.meta.id) return;
    applySavedAsset({ ...asset, entity: restored } as ResumeAsset);
  };

  const conflictDialog = conflict && !editableFile ? (
    <ResumeSaveConflictDialog conflict={conflict.conflict} stored={conflict.stored.entity} draft={draft}
      unavailable={Boolean(conflict.unavailable)} notice={conflict.notice} pending={resolvingConflict}
      onResolve={keepCopy => void resolveConflict(keepCopy)} />
  ) : null;

  const template = getTemplate(draft.presentation.templateId);
  const paperUnsupported =
    template && !template.supportedPaper.includes(draft.presentation.paper as "A4" | "Letter");
  const templateNotice = template ? atsRiskNotice(template) : null;

  const renderLegacyEditor = Boolean((globalThis as { __JDLENS_LEGACY_EDITOR?: boolean }).__JDLENS_LEGACY_EDITOR);
  return renderLegacyEditor ? (
    <div className="mx-auto max-w-7xl px-6 py-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link href="/app/resumes" className="jd-btn jd-btn--secondary px-2 py-1 text-xs">
            ← 资产库
          </Link>
          <ResumeNameInput
            className="w-56 rounded-[var(--radius)] border border-transparent bg-transparent px-2 py-1 font-display text-xl font-semibold tracking-tight hover:border-hairline focus-visible:border-accent focus-visible:outline-none"
            value={draft.name}
            onEdit={editField}
            onCommit={commitField}
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            role="status"
            aria-live="polite"
            className={`text-xs ${saveState === "failed" ? "text-[var(--danger)]" : "text-ink-soft"}`}
          >
            {previewAfterSave ? "保存后打开预览…" : SAVE_LABEL[saveState]}
            {saveState === "failed" ? "（内容未丢失，可重试）" : ""}
          </span>
          {saveState === "failed" ? (
            <button
              type="button"
              className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
              onClick={() => draftRef.current && void save(draftRef.current)}
            >
              重试保存
            </button>
          ) : null}
          <button
            type="button"
            className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
            disabled={!stackRef.current.canUndo}
            onClick={() => {
              const current = draftRef.current;
              if (current && stackRef.current.canUndo) {
                setDraft(stackRef.current.undo(current).resume);
                rerender();
              }
            }}
            aria-label={`撤销${stackRef.current.undoLabel ? `：${stackRef.current.undoLabel}` : ""}`}
          >
            撤销
          </button>
          <button
            type="button"
            className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
            disabled={!stackRef.current.canRedo}
            onClick={() => {
              const current = draftRef.current;
              if (current && stackRef.current.canRedo) {
                setDraft(stackRef.current.redo(current).resume);
                rerender();
              }
            }}
            aria-label={`重做${stackRef.current.redoLabel ? `：${stackRef.current.redoLabel}` : ""}`}
          >
            重做
          </button>
          {/* 不用 <label> 包裹：Playwright 对 label 内 option 的状态断言会
              retarget 到 label.control（select 本身），单 option 的 disabled
              语义必须可被独立断言（F06 不支持纸张禁用态）。aria-label 提供可访问名。 */}
          <span className="flex items-center gap-1 text-xs">
            模板
            <SelectField
              aria-label="模板"
              className="rounded-[var(--radius-sm)] border border-hairline bg-surface px-1.5 py-1"
              value={resolveTemplateId(draft.presentation.templateId)}
              onChange={(event) => runCommand(createTemplateCommand(event.target.value))}
            >
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </SelectField>
          </span>
          <span className="flex items-center gap-1 text-xs">
            纸张
            <SelectField
              aria-label="纸张"
              className="rounded-[var(--radius-sm)] border border-hairline bg-surface px-1.5 py-1"
              value={draft.presentation.paper}
              onChange={(event) =>
                runCommand(createPaperCommand(event.target.value as "A4" | "Letter"))
              }
            >
              {(["A4", "Letter"] as const).map((paper) => (
                <option
                  key={paper}
                  value={paper}
                  disabled={template ? !template.supportedPaper.includes(paper) : false}
                >
                  {paper}
                  {template && !template.supportedPaper.includes(paper) ? "（当前模板不支持）" : ""}
                </option>
              ))}
            </SelectField>
          </span>
          <Link
            href={previewPath}
            data-saved-draft-preview=""
            onNavigate={preparePreviewNavigation}
            className="jd-btn jd-btn--primary px-3 py-1.5 text-xs"
          >
            预览与导出
          </Link>
        </div>
      </header>

      {template ? (
        <p className="mt-4 text-xs leading-relaxed text-ink-soft" data-testid="template-meta">
          {templateMetaLine(template)} — {template.fitNote}
        </p>
      ) : null}

      {paperUnsupported ? (
        <p className="jd-alert mt-4" data-tone="warning" role="status">
          <span className="jd-alert__label">纸张说明</span>
          <span className="ml-2 text-sm">
            {template.name} 仅支持 {template.supportedPaper.join("/")}；预览与导出将使用{" "}
            {template.supportedPaper[0]}。
          </span>
        </p>
      ) : null}

      {templateNotice ? (
        <p className="jd-alert mt-4" data-tone="warning" role="status">
          <span className="jd-alert__label">ATS 提示</span>
          <span className="ml-2 text-sm">{templateNotice}</span>
        </p>
      ) : null}

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div role="group" aria-label="简历内容编辑" className="space-y-8">
          <BasicsEditor draft={draft} actions={actions} />
          <SectionPanels draft={draft} actions={actions} />
        </div>
        <div className="hidden lg:block">
          <div className="sticky top-6">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="jd-eyebrow">实时预览（{template?.name ?? draft.presentation.templateId}）</p>
              <label className="flex items-center gap-1 text-[11px] text-ink-soft" title="密度只在模板安全范围内调整字号与页边距，不改动任何事实">
                密度
                <SelectField
                  aria-label="预览密度"
                  className="rounded-[var(--radius-sm)] border border-hairline bg-surface px-1 py-0.5"
                  value={previewDensity}
                  onChange={(event) => setPreviewDensity(event.target.value as DensityMode)}
                >
                  <option value="auto">自动</option>
                  <option value="relaxed">舒展</option>
                  <option value="standard">标准</option>
                  <option value="compact">紧凑</option>
                </SelectField>
              </label>
            </div>
            <div
              className="max-h-[80vh] overflow-auto rounded-[var(--radius)] border border-hairline bg-[var(--paper)] p-4"
              role="region"
              aria-label="实时预览滚动区"
              tabIndex={0}
            >
              <div ref={previewStageRef} className="flex justify-center">
                <ZoomedSheets
                  model={buildRenderModel(draft.content, draft.presentation)}
                  scale={previewFitScale}
                  densityMode={previewDensity}
                  onLayout={(info) => setEditorPageCount(Math.max(1, info.pageCount))}
                  className="shadow-[var(--shadow-popover)]"
                />
              </div>
            </div>
            <p className="mt-2 text-center text-[11px] text-ink-soft" data-testid="editor-preview-pages">
              {editorPageCount > 1 ? `共 ${editorPageCount} 页 · ` : ""}
              纸张始终完整显示 · 缩放与密度不影响导出
            </p>
          </div>
        </div>
      </div>

      {conflictDialog}
    </div>
  ) : (
    <>
      <EditorWorkbench
        id={id}
        asset={assetRef.current ?? undefined}
        draft={draft}
        saveState={saveState === "saved" && draft !== saved ? "saving" : saveState}
        previewAfterSave={previewAfterSave !== null}
        onPreviewNavigate={preparePreviewNavigation}
        actions={actions}
        getCommandState={getCommandState}
        onRetrySave={() => {
          if (draftRef.current) void save(draftRef.current);
        }}
        canUndo={stackRef.current.canUndo}
        canRedo={stackRef.current.canRedo}
        undoLabel={stackRef.current.undoLabel}
        redoLabel={stackRef.current.redoLabel}
        onUndo={() => {
          const current = draftRef.current;
          if (current && stackRef.current.canUndo) {
            setDraft(stackRef.current.undo(current).resume);
            rerender();
          }
        }}
        onRedo={() => {
          const current = draftRef.current;
          if (current && stackRef.current.canRedo) {
            setDraft(stackRef.current.redo(current).resume);
            rerender();
          }
        }}
        conflict={!editableFile && conflict !== null}
        sourceState={sourceState}
        onCheckSource={confirmPaperSource}
        onReloadSource={() => void reloadPaperSource()}
        hasUnsavedChanges={draft !== saved}
        onWritingAssist={setWritingTarget}
        onOpenHistory={() => {
          setHistoryOpen(true);
          if (draftRef.current && draftRef.current !== saved && !savingRef.current) void save(draftRef.current);
        }}
        historyRestoreCount={historyRestoreCount}
        onExportFile={() => {
          const asset = assetRef.current;
          const current = draftRef.current;
          if (!asset || !current || asset.entity.meta.id !== current.meta.id) return;
          const snapshot = asset.kind === "master" ? { ...current, completeness: computeCompleteness(current.content) } : current;
          setEditableFile({ collection: asset.collection, id, draft: snapshot });
        }}
        onExported={(exportedId, at) => {
          setDraft(current => current?.meta.id === exportedId ? appendResumeExportRecord(current, at) : current);
        }}
      />
      {conflictDialog}
      {historyOpen && assetRef.current && !conflict ? <ResumeHistoryDialog gateway={gateway} asset={assetRef.current}
        settled={draft === saved && saveState === "saved"} saveFailed={saveState === "failed"}
        onSave={() => draftRef.current && void save(draftRef.current)}
        onReload={async () => {
          const expected = assetRef.current;
          const current = await loadResumeAsset(gateway, id);
          if (!expected || !current || current.collection !== expected.collection) {
            throw new ResumeHistoryError("missing", "这份简历已被移除。请返回资产库确认。");
          }
          if (assetRef.current !== expected) {
            throw new ResumeHistoryError("changed", "当前稿已更新。请重新载入后继续比较。");
          }
          applyRestoredVersion(current.entity);
          return current.entity;
        }}
        onRestored={(result) => {
          applyRestoredVersion(result); setHistoryOpen(false);
          setHistoryRestoreCount(count => count + 1);
          toast({ message: "历史版本已恢复，恢复前的稿件已留存。", tone: "success" });
        }} onClose={() => setHistoryOpen(false)} /> : null}
      {editableFile ? <ResumeFileExportDialog gateway={gateway} request={editableFile} onClose={() => setEditableFile(null)} /> : null}
      {writingTarget && assetRef.current && !conflict ? (
        <ResumeWritingDialog
          draft={draft}
          kind={assetRef.current.kind}
          target={writingTarget}
          gateway={gateway}
          jobId={writingJobId}
          onJobChange={setWritingJobId}
          onClose={() => setWritingTarget(null)}
          onApply={applyWritingSuggestion}
        />
      ) : null}
    </>
  );
}
