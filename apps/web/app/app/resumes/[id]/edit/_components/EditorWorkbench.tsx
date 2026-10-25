"use client";

import type { ResumeAsset, ResumeAssetData } from "../../../_lib/resume-asset";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import type { LayoutIssue, ResumePresentation } from "@jdlens/contract-client/generated";
import { analyzeLayout, createFieldUpdateCommand, summarizeLayoutIssues } from "@jdlens/domain";
import type { RevisionConflict } from "@jdlens/local-data";
import { atsRiskNotice, getTemplate, templateMetaLine } from "../../../../_lib/templates";
import { buildRenderModel } from "../../../../_lib/render/model";
import { preferredScrollBehavior } from "../../../../_lib/motion";
import { type DensityMode, type PaperLayoutInfo } from "../../../../_components/PaginatedPaper";
import { ZoomedSheets } from "../../../../_components/ZoomedSheets";
import { Dialog } from "../../../../_components/Dialog";
import { BasicsEditor } from "./BasicsEditor";
import type { EditorActions } from "./EntryListEditor";
import { OutlinePanel } from "./OutlinePanel";
import { PreviewErrorBoundary } from "./PreviewErrorBoundary";
import { SectionPanelsRS2 } from "./SectionPanelsRS2";
import { sectionIdForFieldPath } from "../_lib/section-meta";
import { useWorkspaceSplit, WorkspaceSeparator } from "./WorkspaceSeparator";
import { StyleInspector } from "./StyleInspector";
import { AssetIdentity } from "./AssetIdentity";
import { normalizeAppearance } from "../../../../_lib/render/appearance";
import { usePreviewPan } from "../../../../_components/usePreviewPan";

type SaveState = "saving" | "saved" | "failed";
type Zoom = "fit" | "actual" | number;

const MM_TO_PX = 96 / 25.4;
const PAPER_WIDTH_MM = { A4: 210, Letter: 215.9 } as const;
const PAPER_HEIGHT_MM = { A4: 297, Letter: 279.4 } as const;
const SHEET_GAP_PX = 24;
const CONTENT_ISSUE_TYPES = new Set(["missing-contact", "long-link", "low-contrast"]);

export function EditorWorkbench({
  id,
  asset,
  draft,
  saveState,
  actions,
  onRetrySave,
  canUndo,
  canRedo,
  undoLabel,
  redoLabel,
  onUndo,
  onRedo,
  conflict,
  showDiff,
  onToggleDiff,
  diffLines,
  onKeepCopy,
  onReloadStored,
}: {
  id: string;
  asset?: ResumeAsset;
  draft: ResumeAssetData;
  saveState: SaveState;
  actions: EditorActions;
  onRetrySave: () => void;
  canUndo: boolean;
  canRedo: boolean;
  undoLabel?: string;
  redoLabel?: string;
  onUndo: () => void;
  onRedo: () => void;
  conflict: { conflict: RevisionConflict; stored: ResumeAssetData } | null;
  showDiff: boolean;
  onToggleDiff: () => void;
  diffLines: string[];
  onKeepCopy: () => void;
  onReloadStored: () => void;
}) {
  const [outlineCollapsed, setOutlineCollapsed] = useState(false);
  const workspaceRef = useRef<HTMLElement>(null);
  const { ratio, setRatio, resetSplit } = useWorkspaceSplit();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<"edit" | "preview">("edit");
  const [collapsedCards, setCollapsedCards] = useState<Set<string>>(() => new Set());
  const [focusedSectionId, setFocusedSectionId] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<"templates" | "style">("templates");
  const [candidate, setCandidate] = useState<ResumePresentation | null>(null);
  const [focusPreview, setFocusPreview] = useState(false);
  const presentation = useMemo(() => candidate ? { ...draft.presentation, templateId: candidate.templateId, paper: candidate.paper, appearance: candidate.appearance } : draft.presentation, [candidate, draft.presentation]);
  const trying = candidate !== null && JSON.stringify(presentation) !== JSON.stringify(draft.presentation);
  const densityMode: DensityMode = normalizeAppearance(presentation.appearance).density;
  const [zoom, setZoom] = useState<Zoom>("fit");
  const [fitScale, setFitScale] = useState(0.72);
  const [layout, setLayout] = useState<PaperLayoutInfo | null>(null);
  const resumeNameBeforeEdit = useRef(draft.name);
  const [currentPage, setCurrentPage] = useState(1);
  const editorScrollRef = useRef<HTMLDivElement>(null);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const pan = usePreviewPan(previewScrollRef);
  const previewStageRef = useRef<HTMLDivElement>(null);
  const preferenceLoaded = useRef(false);
  useEffect(() => { if (conflict) { setCandidate(null); setInspectorOpen(false); } }, [conflict]);

  useLayoutEffect(() => {
    try {
      const storage = window.localStorage as Partial<Storage>;
      if (typeof storage.getItem === "function") {
        setOutlineCollapsed(storage.getItem("jdlens:rs2:outline-collapsed") === "true");
      }
    } catch { /* UI storage is optional. */ } finally {
      preferenceLoaded.current = true;
    }
  }, []);

  useEffect(() => {
    if (!preferenceLoaded.current) return;
    try {
      const storage = window.localStorage as Partial<Storage>;
      if (typeof storage.setItem === "function") storage.setItem("jdlens:rs2:outline-collapsed", String(outlineCollapsed));
    } catch { /* Keep the layout usable when storage is denied. */ }
  }, [outlineCollapsed]);

  const model = useMemo(() => buildRenderModel(draft.content, presentation), [draft.content, presentation]);
  const template = getTemplate(presentation.templateId);
  const paperUnsupported = template && !template.supportedPaper.includes(presentation.paper as "A4" | "Letter");
  const templateNotice = template ? atsRiskNotice(template) : null;
  const contentIssues = useMemo<LayoutIssue[]>(() => analyzeLayout(draft.content, presentation)
    .filter((issue) => CONTENT_ISSUE_TYPES.has(issue.type))
    .map((issue) => ({ ...issue, message: issue.message })), [draft.content, presentation]);
  const paginationIssues = useMemo<LayoutIssue[]>(() => (layout?.issues ?? []).map((issue) => ({
    issueId: `editor-page-${issue.page}-${issue.fieldPath}`,
    type: issue.type,
    severity: issue.severity,
    fieldPath: issue.fieldPath,
    message: `${issue.message}（第 ${issue.page} 页）`,
  })), [layout]);
  const allIssues = useMemo(() => [...contentIssues, ...paginationIssues], [contentIssues, paginationIssues]);
  const issueSummary = useMemo(() => summarizeLayoutIssues(allIssues), [allIssues]);
  const pageCount = layout?.pageCount ?? 1;
  const scale = zoom === "fit" ? fitScale : zoom === "actual" ? 1 : zoom;

  useLayoutEffect(() => {
    const stage = previewScrollRef.current;
    if (!stage || zoom !== "fit") return;
    const update = () => setFitScale(Math.min(1, Math.max(0.1, (stage.clientWidth - 40) / (PAPER_WIDTH_MM[model.paper] * MM_TO_PX))));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [model.paper, zoom, activePanel, outlineCollapsed]);

  const locate = useCallback((sectionId: string) => {
    setActivePanel("edit");
    setFocusPreview(false);
    setDrawerOpen(false);
    const cardId = sectionId === "summary" ? "basics" : sectionId;
    setCollapsedCards((previous) => {
      if (!previous.has(cardId)) return previous;
      const next = new Set(previous);
      next.delete(cardId);
      return next;
    });
    setFocusedSectionId(cardId);
    window.setTimeout(() => {
      const target = sectionId === "summary"
        ? document.querySelector<HTMLElement>('[data-editor-path="/content/basics/summary"]')
        : document.getElementById(`editor-section-${cardId}`);
      const container = editorScrollRef.current;
      if (target && container) container.scrollTo({ top: container.scrollTop + target.getBoundingClientRect().top - container.getBoundingClientRect().top - 40, behavior: preferredScrollBehavior() });
      if (sectionId === "summary") target?.focus({ preventScroll: true });
    }, 40);
    window.setTimeout(() => setFocusedSectionId(null), 1450);
  }, []);

  const handleIssue = useCallback((issue: LayoutIssue) => {
    locate(sectionIdForFieldPath(issue.fieldPath) ?? "basics");
  }, [locate]);

  const issueForSection = useCallback((sectionId: string) => allIssues.find((issue) => sectionIdForFieldPath(issue.fieldPath) === sectionId), [allIssues]);
  const toggleCard = (sectionId: string) => setCollapsedCards((previous) => {
    const next = new Set(previous);
    if (next.has(sectionId)) {
      next.delete(sectionId);
    } else {
      next.add(sectionId);
    }
    return next;
  });
  const sheetHeight = (PAPER_HEIGHT_MM[model.paper] * MM_TO_PX + SHEET_GAP_PX) * scale;
  const goToPage = (page: number) => {
    const target = Math.min(Math.max(1, page), pageCount);
    setCurrentPage(target);
    previewScrollRef.current?.scrollTo({ top: (target - 1) * sheetHeight, behavior: preferredScrollBehavior() });
  };
  const handlePreviewScroll = () => {
    const scroll = previewScrollRef.current;
    if (!scroll) return;
    setCurrentPage(Math.min(pageCount, Math.max(1, Math.round(scroll.scrollTop / sheetHeight) + 1)));
  };
  const adjustZoom = (delta: number) => {
    const initial = zoom === "fit" ? fitScale : zoom === "actual" ? 1 : zoom;
    setZoom(Math.min(1.5, Math.max(0.5, Math.round((initial + delta) * 100) / 100)));
  };

  return (
    <div className="rs2-shell" data-focus-preview={focusPreview}>
      <header className="rs2-toolbar">
        <div className="rs2-toolbar__identity">
          <Link href="/app/resumes" className="jd-btn jd-btn--secondary px-2 py-1 text-xs">← 返回资产库</Link>
          <div className="min-w-0"><AssetIdentity asset={asset} /><input aria-label="简历名称" className="rs2-resume-name" value={draft.name} onFocus={() => { resumeNameBeforeEdit.current = draft.name; }} onChange={(event) => actions.editField("/name", event.target.value)} onBlur={(event) => {
            if (event.target.value !== resumeNameBeforeEdit.current) {
              actions.commitField("/name", resumeNameBeforeEdit.current, event.target.value);
            }
          }} /></div>
          <span role="status" aria-live="polite" className={`rs2-save-state rs2-save-state--${saveState}`}>
            {saveState === "saving" ? "保存中" : saveState === "failed" ? "保存失败（草稿未丢失）" : "已保存"}
          </span>
          {saveState === "failed" ? <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={onRetrySave}>重试保存</button> : null}
        </div>
        <div className="rs2-toolbar__actions">
          <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" disabled={!canUndo} aria-label={`撤销${undoLabel ? `：${undoLabel}` : ""}`} onClick={onUndo}>撤销</button>
          <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" disabled={!canRedo} aria-label={`重做${redoLabel ? `：${redoLabel}` : ""}`} onClick={onRedo}>重做</button>
          <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" aria-expanded={inspectorOpen && inspectorTab === "templates"} onClick={() => { setInspectorTab("templates"); setInspectorOpen(true); }}>模板</button>
          <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" aria-pressed={focusPreview} onClick={() => { setFocusPreview(value => !value); setActivePanel("preview"); }}>专注预览</button>
          <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" aria-expanded={inspectorOpen && inspectorTab === "style"} onClick={() => { setInspectorTab("style"); setInspectorOpen(true); }}>样式</button>
          <button type="button" className="rs2-tablet-control" aria-label="打开结构与校样台" onClick={() => setDrawerOpen(true)}>结构</button>
          <button type="button" className="rs2-tablet-control" aria-pressed={activePanel === "edit"} onClick={() => { setFocusPreview(false); setActivePanel("edit"); }}>编辑</button>
          <button type="button" className="rs2-tablet-control" aria-pressed={activePanel === "preview"} onClick={() => setActivePanel("preview")}>预览</button>
          <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={resetSplit}>重置布局</button>
          <Link href={`/app/resumes/${id}/preview`} aria-disabled={trying} onClick={event => { if (trying) event.preventDefault(); }} className="jd-btn jd-btn--primary px-3 py-1.5 text-xs">导出 PDF</Link>
        </div>
      </header>

      {template ? <p className="rs2-template-note" data-testid="template-meta">{templateMetaLine(template)} — {template.fitNote}</p> : null}
      {paperUnsupported ? <p className="rs2-inline-alert" role="status">纸张说明：{template?.name} 仅支持 {template?.supportedPaper.join("/")}；预览与导出将使用 {template?.supportedPaper[0]}。</p> : null}
      {templateNotice ? <p className="rs2-inline-alert" role="status">ATS 提示：{templateNotice}</p> : null}
      {trying ? <p className="rs2-inline-alert" role="status">正在试穿：{template?.name}，尚未保存。应用或取消后可进入独立预览与导出。</p> : null}

      <div className="rs2-workbench-body">
      <main ref={workspaceRef} className="rs2-workspace" data-active-panel={activePanel} style={{ "--rs2-edit-ratio": `${ratio}fr`, "--rs2-preview-ratio": `${100 - ratio}fr` } as CSSProperties}>
        <div className={`rs2-outline-layer ${drawerOpen ? "rs2-outline-layer--open" : ""}`}>
          <button type="button" className="rs2-drawer-scrim" aria-label="关闭结构抽屉" onClick={() => setDrawerOpen(false)} />
          <OutlinePanel draft={draft} actions={actions} collapsed={outlineCollapsed} onToggleCollapsed={() => setOutlineCollapsed((value) => !value)} onLocate={locate} onIssue={handleIssue} issues={allIssues} />
        </div>

        <section ref={editorScrollRef} className="rs2-editor-column" aria-label="内容编辑区">
          <div className="rs2-editor-column__inner" role="group" aria-label="简历内容编辑">
            <section id="editor-section-basics" className={`rs2-editor-card ${collapsedCards.has("basics") ? "rs2-editor-card--collapsed" : ""} ${focusedSectionId === "basics" ? "rs2-focus-card" : ""}`} aria-label="基本信息">
              <header className="rs2-editor-card__header"><div><h2 className="text-base font-semibold">基本信息与个人总结</h2><p className="mt-1 text-xs text-ink-soft">联系人信息与开场表达会实时进入右侧纸张。</p></div><button type="button" className="rs2-icon-button rs2-icon-button--small" aria-label={`${collapsedCards.has("basics") ? "展开" : "折叠"}基本信息编辑卡片`} aria-expanded={!collapsedCards.has("basics")} onClick={() => toggleCard("basics")}>{collapsedCards.has("basics") ? "⌄" : "⌃"}</button></header>
              {!collapsedCards.has("basics") ? <div className="rs2-editor-card__body"><BasicsEditor draft={draft} actions={actions} /></div> : null}
            </section>
            <SectionPanelsRS2 draft={draft} actions={actions} collapsedSectionIds={collapsedCards} onToggleCollapsed={toggleCard} focusedSectionId={focusedSectionId} issueForSection={issueForSection} />
          </div>
        </section>

        <WorkspaceSeparator workspaceRef={workspaceRef} ratio={ratio} onChange={setRatio} onReset={resetSplit} />
        <section className="rs2-preview-column" aria-label="完整纸张预览">
          <div className="rs2-preview-toolbar">
            <div><p className="jd-eyebrow">完整纸张预览</p><p className="text-xs text-ink-soft">{template?.name ?? draft.presentation.templateId} · {model.paper}</p></div>
            <div className="rs2-preview-controls">
              <button type="button" aria-pressed={zoom === "fit"} onClick={() => setZoom("fit")}>适应区域</button>
              <button type="button" aria-pressed={zoom === "actual"} onClick={() => setZoom("actual")}>实际大小</button>
              <button type="button" aria-label="缩小预览" onClick={() => adjustZoom(-0.1)}>−</button><button type="button" aria-label="放大预览" onClick={() => adjustZoom(0.1)}>＋</button>
              <span aria-label="观察缩放">{Math.round(scale * 100)}%</span>
              <button type="button" aria-pressed={pan.hand} onClick={() => pan.setHand(!pan.hand)} title="默认可选择正文；手形模式拖动纸张视口，Escape 返回文字选择">手形平移</button>
              <button type="button" onClick={() => { pan.setHand(false); setZoom("fit"); previewScrollRef.current?.scrollTo({ left: 0, top: 0 }); }}>重置视图</button>
            </div>
          </div>
          <div ref={previewScrollRef} {...pan.handlers} data-hand={pan.hand} data-panning={pan.panning} onScroll={handlePreviewScroll} className="rs2-preview-stage" role="region" aria-label="实时预览滚动区" tabIndex={0}>
            <div ref={previewStageRef} className="rs2-paper-canvas">
              <PreviewErrorBoundary resetKey={`${draft.meta.revision}-${JSON.stringify(presentation)}-${JSON.stringify(draft.content)}`}>
                <ZoomedSheets model={model} scale={scale} measurementScale={1} densityMode={densityMode} onLayout={(info) => { setLayout(info); setCurrentPage((page) => Math.min(Math.max(1, page), Math.max(1, info.pageCount))); }} className="shadow-[var(--shadow-popover)]" />
              </PreviewErrorBoundary>
            </div>
          </div>
          <footer className="rs2-preview-footer">
            <span data-testid="editor-preview-pages" className={issueSummary.hasBlocking ? "text-[var(--danger)]" : "text-ink-soft"}>{pageCount > 1 ? `共 ${pageCount} 页 · ` : ""}{issueSummary.hasBlocking ? `${issueSummary.blocking} 项阻断问题，导出将被拦截` : issueSummary.warnings ? `${issueSummary.warnings} 项版式提示` : "纸张与导出使用同一布局语义"}</span>
            <div className="flex items-center gap-1" aria-label="页面导航"><button type="button" aria-label="上一页" disabled={currentPage <= 1} onClick={() => goToPage(currentPage - 1)}>‹</button><label className="sr-only" htmlFor="rs2-page-input">跳转页码</label><input id="rs2-page-input" aria-label="跳转页码" type="number" min={1} max={pageCount} value={currentPage} onChange={(event) => goToPage(Number(event.target.value))} /><span>/ {pageCount}</span><button type="button" aria-label="下一页" disabled={currentPage >= pageCount} onClick={() => goToPage(currentPage + 1)}>›</button></div>
          </footer>
          <p className="rs2-mobile-hint">手机上可快速预览；精细排版建议在桌面完成，内容仍可编辑并保存。</p>
        </section>
      </main>
      {inspectorOpen ? <StyleInspector content={draft.content} applied={draft.presentation} value={presentation} trying={trying} initialTab={inspectorTab} onChange={setCandidate} onCancel={() => setCandidate(null)} onApply={() => {
        if (trying && candidate) actions.runCommand(createFieldUpdateCommand<ResumeAssetData>("/presentation", presentation, "应用样式"));
        setCandidate(null);
      }} onClose={() => { setCandidate(null); setInspectorOpen(false); }} issues={allIssues} onIssue={issue => { handleIssue(issue); setInspectorOpen(false); setCandidate(null); }} /> : null}
      </div>

      <Dialog open={conflict !== null} title="保存冲突" dismissible={false} onClose={() => {}} footer={<><button type="button" className="jd-btn jd-btn--secondary" onClick={onToggleDiff}>{showDiff ? "收起差异" : "查看差异"}</button><button type="button" className="jd-btn jd-btn--secondary" onClick={onKeepCopy}>保留我的副本并载入存储版本</button><button type="button" className="jd-btn jd-btn--primary" onClick={onReloadStored}>放弃草稿，重新载入</button></>}>
        {conflict ? <><p>这份简历已在别处被修改（存储版本 rev {conflict.conflict.actualRevision}，你的编辑基于 rev {conflict.conflict.expectedRevision}）。自动保存已停止，以免覆盖对方内容。</p><p className="mt-2 text-ink-soft">你的内存草稿仍在，不会被清除。</p>{showDiff ? <ul className="mt-3 list-disc space-y-1 pl-5 text-sm" aria-label="差异摘要">{diffLines.map((line) => <li key={line}>{line}</li>)}</ul> : null}</> : null}
      </Dialog>
    </div>
  );
}
