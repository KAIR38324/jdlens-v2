"use client";

import type { ResumeAsset, ResumeAssetData } from "../../../_lib/resume-asset";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type MouseEvent } from "react";
import Link from "next/link";
import type { LayoutIssue, ResumePresentation } from "@jdlens/contract-client/generated";
import { createFieldUpdateCommand, hiddenResumeSectionIds, summarizeLayoutIssues } from "@jdlens/domain";
import { atsRiskNotice, getTemplate, templateMetaLine } from "../../../../_lib/templates";
import { buildRenderModel } from "../../../../_lib/render/model";
import { isPaperLayoutReady, type DensityMode, type PaperLayoutInfo } from "../../../../_components/PaginatedPaper";
import { ZoomedSheets } from "../../../../_components/ZoomedSheets";
import { PdfExportDialog } from "../../../../_components/PdfExportDialog";
import { WorkIcon } from "../../../../_components/WorkIcon";
import { SelectionMark } from "../../../../_components/SelectionMark";
import { claimLibraryEdit, returnToLibrary, type ResumeLibraryView } from "../../../_lib/library-view";
import { WorkMenu } from "../../../../_components/WorkMenu";
import { BasicsEditor } from "./BasicsEditor";
import { ResumeNameInput } from "./DraftField";
import type { EditorActions } from "./EntryListEditor";
import { OutlinePanel } from "./OutlinePanel";
import { PreviewErrorBoundary } from "./PreviewErrorBoundary";
import { SectionPanelsRS2, type SectionPanelsRS2Props } from "./SectionPanelsRS2";
import { capturePaperPoint, entryLocationKey, findPaperPoint, paperPageInViewport, paperTargets, readPaperLocation, revealInPane, type PaperPointAnchor, type ResumeLocation } from "../../../../_lib/render/paper-location";
import { resolveEditorSections, sectionIdForFieldPath, type EntryArrayKey } from "../_lib/section-meta";
import { useWorkbenchPdf } from "../_lib/useWorkbenchPdf";
import { useWorkspaceSplit, WorkspaceSeparator } from "./WorkspaceSeparator";
import { StyleInspector } from "./StyleInspector";
import { ProofInspector } from "./ProofInspector";
import { PaperEntryPicker } from "./PaperEntryPicker";
import { contentProofIssues, paginatedProofIssues, proofPaperTarget, proofRecheckFragment, proofRecheckInHistory, readProofRepair, rememberProofRecheck, repairForIssue, type ProofIssue, type ProofRepair } from "../../../_lib/proof-issues";
import { AssetIdentity } from "./AssetIdentity";
import { normalizeAppearance } from "../../../../_lib/render/appearance";
import { usePreviewPan } from "../../../../_components/usePreviewPan";
import { usePaperZoomAnchor } from "../../../../_components/usePaperZoomAnchor";

type SaveState = "saving" | "saved" | "failed";
type Zoom = "fit" | "actual" | number;
type FormDestination = ResumeLocation & { fieldPath?: string; focusText?: boolean };
type EntryLocation = ResumeLocation & { itemId: string };
type PaperEntrySource = { page?: string; point?: PaperPointAnchor | null };
type PaperJump = { page: number; modelKey: string } & (
  { from: "design" | "finish-proof" } | { from: "proof"; pages: string[] }
);
type EntryReturn = {
  location: EntryLocation;
  trigger: HTMLElement;
  editorTop: number;
  paper: (PaperEntrySource & { top: number; left: number }) | null;
  restorePreviewMode: boolean;
  returnToPaper: boolean;
};

const MM_TO_PX = 96 / 25.4;
const PAPER_WIDTH_MM = { A4: 210, Letter: 215.9 } as const;
const PAPER_HEIGHT_MM = { A4: 297, Letter: 279.4 } as const;
const SHEET_GAP_PX = 24;
const OUTLINE_PREFERENCE = "jdlens:editor-outline:v2";

function fittedPaperScale(stage: HTMLElement, paper: "A4" | "Letter", fullPage: boolean) {
  const widthScale = (stage.clientWidth - 40) / (PAPER_WIDTH_MM[paper] * MM_TO_PX);
  const heightScale = fullPage ? (stage.clientHeight - 40) / (PAPER_HEIGHT_MM[paper] * MM_TO_PX) : 1;
  return Math.min(1, Math.max(0.1, Math.min(widthScale, heightScale)));
}

function toggleCollapsed(previous: Set<string>, key: string) {
  const next = new Set(previous);
  if (!next.delete(key)) next.add(key);
  return next;
}

function expandCollapsed(previous: Set<string>, key: string) {
  if (!previous.has(key)) return previous;
  const next = new Set(previous);
  next.delete(key);
  return next;
}

function hasRepairLocation(draft: ResumeAssetData, { sectionId, itemId }: ResumeLocation): boolean {
  if (sectionId === "basics" || sectionId === "summary") return !itemId;
  if (hiddenResumeSectionIds(draft.content, draft.presentation.hiddenSections).has(sectionId)) return false;
  const section = resolveEditorSections(draft).find(candidate => candidate.id === sectionId);
  if (!section) return false;
  if (!itemId) return true;
  const items = section.builtIn ? draft.content[section.id as EntryArrayKey] : section.custom?.items;
  return items?.filter(item => item.itemId === itemId).length === 1;
}

export function EditorWorkbench({
  id,
  asset,
  draft,
  saveState,
  previewAfterSave = false,
  onPreviewNavigate,
  actions,
  getCommandState,
  onRetrySave,
  canUndo,
  canRedo,
  undoLabel,
  redoLabel,
  onUndo,
  onRedo,
  conflict,
  sourceState = "current",
  hasUnsavedChanges = false,
  onCheckSource,
  onReloadSource,
  onExported,
  onExportFile,
  onOpenHistory,
  historyRestoreCount = 0,
  onWritingAssist,
}: {
  id: string;
  asset?: ResumeAsset;
  draft: ResumeAssetData;
  saveState: SaveState;
  previewAfterSave?: boolean;
  onPreviewNavigate?: (event: { preventDefault: () => void }, href?: string) => void;
  actions: EditorActions;
  getCommandState: SectionPanelsRS2Props["getCommandState"];
  onRetrySave: () => void;
  canUndo: boolean;
  canRedo: boolean;
  undoLabel?: string;
  redoLabel?: string;
  onUndo: () => void;
  onRedo: () => void;
  conflict: boolean;
  sourceState?: "current" | "changed" | "loading" | "error";
  hasUnsavedChanges?: boolean;
  onCheckSource?: () => Promise<boolean>;
  onReloadSource?: () => void;
  onExported?: (id: string, at: string) => void;
  onExportFile?: () => void;
  onOpenHistory?: () => void;
  historyRestoreCount?: number;
  onWritingAssist: SectionPanelsRS2Props["onWritingAssist"];
}) {
  const [outlineCollapsed, setOutlineCollapsed] = useState(true);
  const workspaceRef = useRef<HTMLElement>(null);
  const reloadSourceRef = useRef<HTMLButtonElement>(null);
  const proofButtonRef = useRef<HTMLButtonElement>(null);
  const reloadRequested = useRef(false);
  const { ratio, setRatio, resetSplit } = useWorkspaceSplit();
  const [appNavOpen, setAppNavOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const outlineLayer = useRef<HTMLDivElement>(null);
  const outlineButton = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (drawerOpen) outlineLayer.current?.querySelector<HTMLElement>(".rs2-outline__header button")?.focus({ preventScroll: true });
  }, [drawerOpen]);
  const [activePanel, setActivePanel] = useState<"edit" | "preview">("edit");
  const libraryReturnRef = useRef<{ id: string; view: ResumeLibraryView } | null>(null);
  useLayoutEffect(() => {
    const view = claimLibraryEdit(draft.meta.id);
    if (view) libraryReturnRef.current = { id: draft.meta.id, view };
    else if (libraryReturnRef.current?.id !== draft.meta.id) libraryReturnRef.current = null;
  }, [draft.meta.id]);
  const [collapsedCards, setCollapsedCards] = useState<Set<string>>(() => new Set());
  const [collapsedEntries, setCollapsedEntries] = useState<Set<string>>(() => new Set());
  const [selection, setSelection] = useState<ResumeLocation | null>(null);
  const [formDestination, setFormDestination] = useState<FormDestination | null>(null);
  const [entryFocus, setEntryFocus] = useState<EntryReturn | null>(null);
  const pendingEntryReturn = useRef<EntryReturn | null>(null);
  const paperSelection = useRef<{ location: ResumeLocation; source: PaperEntrySource } | null>(null);
  const revealPaper = useRef(false);
  const revealProof = useRef(false);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const [dock, setDock] = useState<"design" | "proof" | null>(null);
  const inspectorOpen = dock === "design";
  const proofOpen = dock === "proof";
  const [proofSelection, setProofSelection] = useState<{ issueId: string } | null>(null);
  const [staleProofLink, setStaleProofLink] = useState(false);
  const [recheckFragment, setRecheckFragment] = useState("");
  const recheckHref = recheckFragment ? `/app/resumes/${id}/preview${recheckFragment}` : null;
  const [designPaperExpanded, setDesignPaperExpanded] = useState(false);
  const [templateAutoExpanded, setTemplateAutoExpanded] = useState(false);
  const designPaperToggle = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    if (templateAutoExpanded && designPaperExpanded) designPaperToggle.current?.focus({ preventScroll: true });
  }, [templateAutoExpanded, designPaperExpanded]);
  const [proofPaperExpanded, setProofPaperExpanded] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<"templates" | "style">("templates");
  const [candidate, setCandidate] = useState<ResumePresentation | null>(null);
  const [focusPreview, setFocusPreview] = useState(false);
  const editing = !dock && activePanel === "edit" && !focusPreview;
  const previewing = !dock && (focusPreview || activePanel === "preview");
  const presentation = useMemo(() => candidate ? { ...draft.presentation, templateId: candidate.templateId, paper: candidate.paper, appearance: candidate.appearance } : draft.presentation, [candidate, draft.presentation]);
  const trying = candidate !== null && JSON.stringify(presentation) !== JSON.stringify(draft.presentation);
  const densityMode: DensityMode = normalizeAppearance(presentation.appearance).density;
  const [zoom, setZoom] = useState<Zoom>("fit");
  const [designZoom, setDesignZoom] = useState<Zoom>("fit");
  const normalPaperScroll = useRef<{ left: number; top: number } | null>(null);
  const [fitScale, setFitScale] = useState(0.72);
  const [paperSnapshot, setPaperSnapshot] = useState<{
    observed: PaperLayoutInfo | null;
    applied: PaperLayoutInfo | null;
    pageCount: number;
  }>({ observed: null, applied: null, pageCount: 0 });
  const { observed: layout } = paperSnapshot;
  const pageCount = Math.max(1, paperSnapshot.pageCount);
  const [paperJump, setPaperJump] = useState<PaperJump | null>(null);
  const lastRevealedPaperJump = useRef<PaperJump | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const editorScrollRef = useRef<HTMLDivElement>(null);
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const paperCanvasRef = useRef<HTMLDivElement>(null);
  const pan = usePreviewPan(previewScrollRef);
  const preferenceLoaded = useRef(false);
  useEffect(() => { if (conflict) { setCandidate(null); setDock(null); } }, [conflict]);
  useEffect(() => {
    if (!historyRestoreCount) return;
    setCandidate(null);
    setDock(null);
    setFocusPreview(false);
    setActivePanel("edit");
    setEntryFocus(null);
    setFormDestination(null);
    setSelection(null);
    setPaperJump(null);
    setProofPaperExpanded(false);
    setDrawerOpen(false);
    normalPaperScroll.current = null;
    pendingEntryReturn.current = null;
    paperSelection.current = null;
  }, [historyRestoreCount]);

  useLayoutEffect(() => {
    try {
      const storage = window.localStorage as Partial<Storage>;
      if (typeof storage.getItem === "function") {
        setOutlineCollapsed(storage.getItem(OUTLINE_PREFERENCE) !== "open");
      }
    } catch { /* UI storage is optional. */ } finally {
      preferenceLoaded.current = true;
    }
  }, []);

  useEffect(() => {
    if (!preferenceLoaded.current) return;
    try {
      const storage = window.localStorage as Partial<Storage>;
      if (typeof storage.setItem === "function") storage.setItem(OUTLINE_PREFERENCE, outlineCollapsed ? "closed" : "open");
    } catch { /* Keep the layout usable when storage is denied. */ }
  }, [outlineCollapsed]);

  const appliedModel = useMemo(() => buildRenderModel(draft.content, draft.presentation), [draft.content, draft.presentation]);
  const appliedModelKey = useMemo(() => JSON.stringify(appliedModel), [appliedModel]);
  const trialModel = useMemo(() => trying ? buildRenderModel(draft.content, presentation) : null, [trying, draft.content, presentation]);
  const model = trialModel ?? appliedModel;
  const modelKey = useMemo(() => trialModel ? JSON.stringify(trialModel) : appliedModelKey, [trialModel, appliedModelKey]);
  const template = getTemplate(presentation.templateId);
  const paperUnsupported = template && !template.supportedPaper.includes(presentation.paper as "A4" | "Letter");
  const templateNotice = template ? atsRiskNotice(template) : null;
  const contentIssues = useMemo(() => contentProofIssues(draft.content, presentation), [draft.content, presentation]);
  const currentLayout = layout?.modelKey === modelKey ? layout : null;
  const appliedLayout = !trying
    ? currentLayout
    : paperSnapshot.applied?.modelKey === appliedModelKey ? paperSnapshot.applied : null;
  const paperReady = isPaperLayoutReady(currentLayout);
  const paperError = currentLayout?.error ?? null;
  const sourceChanged = sourceState !== "current";
  const hasPageNavigation = paperSnapshot.pageCount > 0 && !paperError;
  const paperState = sourceChanged ? "updating" : paperError ? "failed" : paperReady ? "ready" : "updating";
  const paperStatusLabel = sourceChanged ? "纸面待更新" : paperError ? "纸面渲染失败"
    : currentLayout?.settlingDensity ? "正在调整自动密度"
    : paperReady ? trying ? "试穿纸面就绪" : "纸面已更新"
      : currentLayout?.waitingForFonts ? "正在准备字体" : "纸面更新中";
  const activePageStart = inspectorOpen && paperJump?.from === "design" && paperJump.modelKey === modelKey
    ? currentLayout?.pageStarts.find(start => start.page === paperJump.page)
    : null;
  const paginationIssues = useMemo(() => paginatedProofIssues(currentLayout), [currentLayout]);
  const allIssues = useMemo(() => [...contentIssues, ...paginationIssues], [contentIssues, paginationIssues]);
  const issueSummary = useMemo(() => summarizeLayoutIssues(allIssues), [allIssues]);
  const paperFooterLabel = issueSummary.hasBlocking ? `${issueSummary.blocking} 项阻断问题，导出将被拦截`
    : paperReady && issueSummary.warnings ? `${issueSummary.warnings} 项版式提示` : "";
  const proofIssue = proofOpen && !sourceChanged ? allIssues.find(issue => issue.issueId === proofSelection?.issueId) : null;
  const pdf = useWorkbenchPdf({
    asset, draft, model, modelKey, layout: currentLayout, previewRef: paperCanvasRef,
    allowed: !trying && !issueSummary.hasBlocking,
    blocked: sourceChanged || conflict,
    onCheckSource,
    onDownloaded: onExported ? at => onExported(id, at) : undefined,
  });
  useLayoutEffect(() => {
    if (sourceChanged && !conflict && (pdf.open || (proofOpen && document.activeElement === document.body))) {
      reloadSourceRef.current?.focus({ preventScroll: true });
    } else if (!sourceChanged && reloadRequested.current) {
      reloadRequested.current = false;
      proofButtonRef.current?.focus({ preventScroll: true });
    }
  }, [conflict, pdf.open, proofOpen, sourceChanged]);
  const activeProofJump = proofOpen && paperJump?.from === "proof" && paperJump.modelKey === modelKey && paperJump.pages === pdf.pages
    ? paperJump : null;
  const expandedProofPaper = !!activeProofJump && proofPaperExpanded;
  const readingProofText = proofOpen && !!pdf.pages && !proofIssue && !expandedProofPaper;
  const resumePaperJump = !dock && paperReady && paperJump?.from === "finish-proof" && paperJump.modelKey === modelKey ? paperJump : null;
  const activePaperJump = activePageStart ? paperJump : activeProofJump ?? resumePaperJump;
  const observationZoom = dock ? designZoom : zoom;
  const setObservationZoom = dock ? setDesignZoom : setZoom;
  const scale = observationZoom === "fit" ? fitScale : observationZoom === "actual" ? 1 : observationZoom;
  const sheetHeight = (PAPER_HEIGHT_MM[model.paper] * MM_TO_PX + SHEET_GAP_PX) * scale;
  const rememberZoomPoint = usePaperZoomAnchor(previewScrollRef, scale, sheetHeight, paperReady && currentLayout
    ? `${modelKey}|${currentLayout.resolvedDensity}|${currentLayout.pageCount}|${dock ?? "edit"}`
    : null);
  const selectedSection = model.sections.find(section => section.sectionId === selection?.sectionId);
  const selectedLabel = selection?.sectionId === "basics" ? "基本信息"
    : selection?.sectionId === "summary" ? "个人总结"
    : selectedSection?.entries.find(entry => entry.itemId === selection?.itemId)?.title || selectedSection?.title;
  const focusedSection = entryFocus ? resolveEditorSections(draft).find(section => section.id === entryFocus.location.sectionId) : null;
  const focusedItems = focusedSection?.builtIn
    ? draft.content[focusedSection.id as EntryArrayKey]
    : focusedSection?.custom?.items;
  const focusedIndex = focusedItems?.findIndex(item => item.itemId === entryFocus?.location.itemId) ?? -1;
  const focusedLocation = focusedIndex >= 0 && focusedSection && !hiddenResumeSectionIds(draft.content, draft.presentation.hiddenSections).has(focusedSection.id)
    ? entryFocus?.location
    : undefined;

  const acceptLayout = useCallback((info: PaperLayoutInfo) => {
    if (info.modelKey !== modelKey) return;
    const ready = isPaperLayoutReady(info);
    setPaperSnapshot(previous => ({
      observed: info,
      applied: ready && info.modelKey === appliedModelKey
        ? info
        : previous.observed?.modelKey === appliedModelKey && isPaperLayoutReady(previous.observed)
          ? previous.observed : previous.applied,
      pageCount: ready ? info.pageCount : previous.pageCount,
    }));
    if (ready) setCurrentPage(page => Math.min(page, info.pageCount));
  }, [appliedModelKey, modelKey]);

  useLayoutEffect(() => {
    const stage = previewScrollRef.current;
    if (!stage || observationZoom !== "fit") return;
    const update = () => setFitScale(fittedPaperScale(stage, model.paper, dock !== null));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [model.paper, observationZoom, activePanel, outlineCollapsed, dock, designPaperExpanded, expandedProofPaper]);

  const locateForm = useCallback((location: FormDestination, showPaper: boolean, focus: EntryReturn | null = null) => {
    const activeField = document.activeElement;
    if (activeField instanceof HTMLElement && activeField.matches("input, textarea, select") && editorScrollRef.current?.contains(activeField)) {
      activeField.blur();
    }
    pendingEntryReturn.current = null;
    if (!focus?.paper) paperSelection.current = null;
    setEntryFocus(focus);
    setActivePanel("edit");
    setFocusPreview(false);
    setDrawerOpen(false);
    const { sectionId, itemId } = location;
    const cardId = sectionId === "summary" ? "basics" : sectionId;
    if (!focus) {
      setCollapsedCards(previous => expandCollapsed(previous, cardId));
      if (itemId) setCollapsedEntries(previous => expandCollapsed(previous, entryLocationKey(sectionId, itemId)));
    }
    revealPaper.current = showPaper;
    setSelection(location);
    setFormDestination(location);
  }, []);

  const openEntry = (location: EntryLocation, trigger: HTMLElement, source?: PaperEntrySource) => {
    const stage = previewScrollRef.current;
    const paper = source && stage
      ? { ...source, top: stage.scrollTop, left: stage.scrollLeft, page: source.page ?? String(currentPage) }
      : null;
    locateForm(location, !paper, {
      location,
      trigger,
      paper,
      editorTop: entryFocus?.editorTop ?? editorScrollRef.current?.scrollTop ?? 0,
      restorePreviewMode: !!paper && focusPreview,
      returnToPaper: !!paper && (focusPreview || window.matchMedia("(max-width: 1279px)").matches),
    });
  };

  const returnFromEntry = useCallback(() => {
    if (!entryFocus) return;
    pendingEntryReturn.current = entryFocus;
    revealPaper.current = false;
    setEntryFocus(null);
    setActivePanel(entryFocus.paper ? "preview" : "edit");
    setFocusPreview(entryFocus.restorePreviewMode);
  }, [entryFocus]);

  useLayoutEffect(() => {
    if (entryFocus && !focusedLocation) {
      setSelection({ sectionId: entryFocus.location.sectionId });
      returnFromEntry();
    }
  }, [entryFocus, focusedLocation, returnFromEntry]);

  useLayoutEffect(() => {
    const destination = pendingEntryReturn.current;
    if (entryFocus || !destination) return;
    const editor = editorScrollRef.current;
    const stage = previewScrollRef.current;
    const saved = destination.paper;
    if (saved) {
      if (!stage || (!paperReady && !paperError)) return;
      if (observationZoom === "fit" && scale !== fittedPaperScale(stage, model.paper, dock !== null)) return;
    }
    pendingEntryReturn.current = null;
    if (editor) editor.scrollTop = destination.editorTop;
    if (stage && saved) {
      const point = saved.point ? findPaperPoint(stage, destination.location, saved.point) : null;
      const targets = paperTargets(stage, destination.location);
      const target = point ?? targets.find(node => node.closest<HTMLElement>("[data-page]")?.dataset.page === saved.page) ?? targets[0];
      const viewport = stage.getBoundingClientRect();
      let top = saved.top;
      if (point && saved.point) {
        const rect = point.getBoundingClientRect();
        const visible = Math.min(16, rect.height);
        const offset = Math.max(visible - rect.height, Math.min(saved.point.offset, stage.clientHeight - visible));
        top = stage.scrollTop + rect.top - viewport.top - offset;
      }
      stage.scrollTo({ top, left: saved.left, behavior: "instant" });
      const box = target?.getBoundingClientRect();
      if (target && box && (box.bottom <= viewport.top || box.top >= viewport.bottom || box.right <= viewport.left || box.left >= viewport.right)) {
        revealInPane(stage, target);
      }
    }
    const fallback = destination.paper ? stage : editor;
    const origin = destination.trigger;
    (origin.isConnected && !origin.matches(":disabled") && origin.getClientRects().length && getComputedStyle(origin).visibility !== "hidden" ? origin : fallback)?.focus({ preventScroll: true });
  }, [dock, entryFocus, model.paper, observationZoom, paperError, paperReady, scale]);

  useLayoutEffect(() => {
    const pane = editorScrollRef.current;
    if (!pane || !formDestination) return;
    const { sectionId, itemId } = formDestination;
    const cardId = sectionId === "summary" ? "basics" : sectionId;
    const card = document.getElementById(`editor-section-${cardId}`);
    const entry = itemId && Array.from(card?.querySelectorAll<HTMLElement>("[data-editor-entry]") ?? [])
      .find(node => node.dataset.editorEntry === itemId);
    const requestedField = formDestination.fieldPath
      ? Array.from(card?.querySelectorAll<HTMLElement>("[data-editor-path]") ?? [])
        .find(input => input.dataset.editorPath === formDestination.fieldPath)
      : null;
    const firstField = sectionId === "summary" || sectionId === "basics"
      ? card?.querySelector<HTMLElement>(`[data-editor-path="/content/basics/${sectionId === "summary" ? "summary" : "fullName"}"]`)
      : entry ? entry.querySelector<HTMLElement>("input, textarea") : null;
    const textField = formDestination.focusText && entry ? entry.querySelector<HTMLElement>("textarea") : null;
    const field = requestedField || textField || firstField;
    const target = (requestedField || textField || (sectionId === "summary" ? field : entry || card)) ?? null;
    if (target) {
      if (focusedLocation) pane.scrollTop = 0;
      else revealInPane(pane, target, true);
      (field ?? card)?.focus({ preventScroll: true });
    }
    setFormDestination(null);
  }, [focusedLocation, formDestination]);

  useLayoutEffect(() => {
    const pane = previewScrollRef.current;
    if (!pane) return;
    pane.querySelectorAll("[data-paper-current]").forEach(node => node.removeAttribute("data-paper-current"));
    pane.querySelectorAll("[data-paper-proof]").forEach(node => node.removeAttribute("data-paper-proof"));
    if (proofOpen) {
      if (!proofIssue) return;
      const target = proofPaperTarget(pane, proofIssue);
      if (target) {
        target.setAttribute("data-paper-proof", "");
        if (revealProof.current) {
          revealInPane(pane, target, true);
          revealProof.current = false;
        }
      }
      return;
    }
    if (!selection) return;
    const targets = paperTargets(pane, selection);
    targets.forEach(target => target.setAttribute("data-paper-current", ""));
    if (!revealPaper.current || getComputedStyle(pane).visibility === "hidden" || layout === null) return;
    const top = pane.getBoundingClientRect().top;
    const closest = targets.reduce<HTMLElement | null>((nearest, target) => {
      if (!nearest) return target;
      return Math.abs(target.getBoundingClientRect().top - top) < Math.abs(nearest.getBoundingClientRect().top - top) ? target : nearest;
    }, null);
    if (closest) {
      revealInPane(pane, closest);
      revealPaper.current = false;
    }
  }, [selection, layout, activePanel, scale, proofOpen, proofIssue, proofSelection]);

  useLayoutEffect(() => {
    const pane = previewScrollRef.current;
    if (!pane) return;
    pane.querySelectorAll("[data-paper-start]").forEach(node => node.removeAttribute("data-paper-start"));
    if (!activePaperJump) return;
    const sheet = pane.querySelector<HTMLElement>(`.pp-sheets [data-page="${activePaperJump.page}"]`);
    if (!sheet) return;
    if (activePageStart) {
      const targets = activePageStart.locations.flatMap(location => paperTargets(pane, location).filter(target => sheet.contains(target)));
      (targets.length ? targets : [sheet]).forEach(target => target.setAttribute("data-paper-start", ""));
    }
    if (lastRevealedPaperJump.current === activePaperJump) return;
    const frame = requestAnimationFrame(() => {
      if (!sheet.isConnected) return;
      // Changing the dock or expanding the paper can resize the fitted pages.
      if (observationZoom === "fit" && scale !== fittedPaperScale(pane, model.paper, dock !== null)) return;
      lastRevealedPaperJump.current = activePaperJump;
      revealInPane(pane, sheet, true);
      setCurrentPage(activePaperJump.page);
      if (activePaperJump.from === "finish-proof" || (designPaperExpanded || expandedProofPaper) && window.matchMedia("(max-width: 767px)").matches) {
        pane.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [activePageStart, activePaperJump, designPaperExpanded, dock, expandedProofPaper, model.paper, observationZoom, scale]);

  const followFormFocus = (event: FocusEvent<HTMLElement>) => {
    const field = event.target as HTMLElement;
    if (!field.matches("input, textarea, select")) return;
    const section = field.closest<HTMLElement>("[data-editor-section]");
    const cardId = section?.dataset.editorSection;
    if (!cardId) return;
    const sectionId = field.dataset.editorPath === "/content/basics/summary" ? "summary" : cardId;
    const itemId = field.closest<HTMLElement>("[data-editor-entry]")?.dataset.editorEntry;
    if (selection?.sectionId === sectionId && selection.itemId === itemId) return;
    paperSelection.current = null;
    revealPaper.current = true;
    setSelection({ sectionId, ...(itemId ? { itemId } : {}) });
  };

  const selectFromPaper = (event: MouseEvent<HTMLDivElement>) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start || dock || pan.hand || event.defaultPrevented || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 6) return;
    const target = event.target as HTMLElement;
    if (target.closest("a, button") || !target.closest(".pp-sheets")) return;
    const range = window.getSelection();
    if (range && !range.isCollapsed && event.currentTarget.contains(range.anchorNode)) return;
    const location = readPaperLocation(target);
    if (!location) return;
    const source = {
      page: target.closest<HTMLElement>("[data-page]")?.dataset.page,
      point: capturePaperPoint(event.currentTarget, location, target),
    };
    if (window.matchMedia("(max-width: 1279px)").matches) {
      revealPaper.current = false;
      paperSelection.current = { location, source };
      setSelection(location);
    } else if (location.itemId) {
      openEntry({ sectionId: location.sectionId, itemId: location.itemId }, event.currentTarget, source);
    } else {
      locateForm(location, false);
    }
  };

  const locate = useCallback((sectionId: string) => locateForm({ sectionId }, true), [locateForm]);

  const issueForSection = useCallback((sectionId: string) => allIssues.find(issue => (issue.location?.sectionId ?? sectionIdForFieldPath(issue.fieldPath)) === sectionId), [allIssues]);
  const toggleCard = (sectionId: string) => setCollapsedCards(previous => toggleCollapsed(previous, sectionId));
  const toggleEntry = (sectionId: string, itemId: string) => setCollapsedEntries(previous => toggleCollapsed(previous, entryLocationKey(sectionId, itemId)));
  const goToPage = (page: number) => {
    const target = Math.min(Math.max(1, page), pageCount);
    setCurrentPage(target);
    previewScrollRef.current?.scrollTo({
      top: (target - 1) * sheetHeight,
      // A page control is a discrete jump: intermediate smooth-scroll events
      // can otherwise overwrite the requested page before the next tap.
      behavior: "instant",
    });
  };
  const handlePreviewScroll = () => {
    const scroll = previewScrollRef.current;
    if (!scroll) return;
    const page = paperPageInViewport(scroll, sheetHeight, pageCount);
    if (page !== null) setCurrentPage(page);
  };
  const changeZoom = (next: Zoom) => {
    const stage = previewScrollRef.current;
    const fittedScale = next === "fit" && stage ? fittedPaperScale(stage, model.paper, dock !== null) : fitScale;
    rememberZoomPoint(next === "fit" ? fittedScale : next === "actual" ? 1 : next);
    if (next === "fit") setFitScale(fittedScale);
    setObservationZoom(next);
  };
  const adjustZoom = (delta: number) => {
    changeZoom(Math.min(1.5, Math.max(0.1, Math.round((scale + delta) * 100) / 100)));
  };
  const openDock = (next: "design" | "proof") => {
    setProofPaperExpanded(false);
    if (dock === next) return;
    if (!dock) {
      const stage = previewScrollRef.current;
      if (stage) {
        normalPaperScroll.current = { left: stage.scrollLeft, top: stage.scrollTop };
        stage.scrollTo?.({ left: 0, top: 0 });
      }
    }
    setDesignZoom("fit");
    setDesignPaperExpanded(false);
    setTemplateAutoExpanded(false);
    setPaperJump(null);
    setCandidate(null);
    setProofSelection(null);
    setDock(next);
  };
  const openInspector = (tab: "templates" | "style") => {
    setInspectorTab(tab);
    openDock("design");
  };
  const closeOutline = useCallback(() => {
    setDrawerOpen(false);
    outlineButton.current?.focus({ preventScroll: true });
  }, []);
  const closeDock = (restoreScroll = true) => {
    setCandidate(null);
    setPaperJump(null);
    setProofPaperExpanded(false);
    setDock(null);
    const position = normalPaperScroll.current;
    normalPaperScroll.current = null;
    if (restoreScroll && position) {
      requestAnimationFrame(() => previewScrollRef.current?.scrollTo?.(position));
    }
  };
  const locateIssue = (issue: LayoutIssue) => {
    openDock("proof");
    setPaperJump(null);
    revealProof.current = true;
    setProofSelection({ issueId: issue.issueId });
    setDrawerOpen(false);
  };
  const openRepair = (repair: ProofRepair) => {
    if (repair.kind === "style") {
      openInspector("style");
      return;
    }
    closeDock(false);
    if (repair.kind === "section") {
      locateForm({ ...repair.location, focusText: repair.focusText }, true);
    } else {
      locateForm({
        sectionId: "basics",
        fieldPath: repair.kind === "email" ? "/content/basics/email" : `/content/basics/links/${repair.index}/url`,
      }, true);
    }
  };
  const editIssue = (issue: ProofIssue) => {
    const repair = repairForIssue(issue);
    if (repair) {
      openRepair(repair);
      return;
    }
    closeDock(false);
    locateForm({ sectionId: sectionIdForFieldPath(issue.fieldPath) ?? "basics" }, true);
  };

  // Consume the edit instruction once and retain only the local return path.
  useEffect(() => {
    const { hash } = window.location;
    const repair = readProofRepair(hash, draft);
    if (!repair) {
      const remembered = proofRecheckInHistory();
      if (remembered !== recheckFragment) setRecheckFragment(remembered);
      return;
    }
    if (repair === "stale" || (repair.kind === "section" && !hasRepairLocation(draft, repair.location))) {
      rememberProofRecheck("");
      setStaleProofLink(true);
      return;
    }
    const fragment = proofRecheckFragment(repair, hash);
    rememberProofRecheck(fragment);
    setRecheckFragment(fragment);
    setStaleProofLink(false);
    openRepair(repair);
  });
  const openExport = () => {
    if (issueSummary.hasBlocking || currentLayout?.error) {
      const firstBlocking = allIssues.find(issue => issue.severity === "blocking");
      if (firstBlocking) locateIssue(firstBlocking);
      else openDock("proof");
      return;
    }
    pdf.openDialog();
  };
  const locatePageStart = (page: number) => {
    setPaperJump({ page, modelKey, from: "design" });
    if (window.matchMedia("(max-width: 767px)").matches) {
      setDesignZoom("fit");
      setDesignPaperExpanded(true);
    }
  };
  const locateProofPage = (page: number) => {
    if (!pdf.pages) return;
    setProofSelection(null);
    setPaperJump({ page, modelKey, from: "proof", pages: pdf.pages });
    if (window.matchMedia("(max-width: 767px)").matches) {
      setDesignZoom("fit");
      setProofPaperExpanded(true);
    }
  };
  const closeProof = () => {
    closeDock(!activeProofJump);
    if (!activeProofJump) return;
    setActivePanel("preview");
    setPaperJump({ page: expandedProofPaper ? currentPage : activeProofJump.page, modelKey, from: "finish-proof" });
  };

  return (
    <div className="rs2-shell" data-focus-preview={focusPreview || dock !== null} data-app-nav={appNavOpen ? "open" : "closed"}>
      <header className="rs2-toolbar">
        <div className="rs2-toolbar__identity">
          {recheckHref ? (
            <Link href={recheckHref} className="rs2-toolbar__return jd-work-button" aria-label="返回校样" title="返回校样"
              data-saved-draft-preview={onPreviewNavigate ? "" : undefined}
              onNavigate={event => onPreviewNavigate?.(event, recheckHref)}>
              <WorkIcon name="back" /><span>返回校样</span>
            </Link>
          ) : <Link href="/app/resumes" className="rs2-toolbar__return jd-work-button jd-work-icon-button" aria-label="返回资产库" title="返回资产库" onNavigate={() => {
            const origin = libraryReturnRef.current;
            if (origin?.id === draft.meta.id) returnToLibrary(origin.view);
          }}><WorkIcon name="back" /></Link>}
          <div className="rs2-document">
            <ResumeNameInput className="rs2-resume-name" value={draft.name} onEdit={actions.editField} onCommit={actions.commitField} />
            <div className="rs2-document-state" role="group" aria-label="简历状态">
              <AssetIdentity asset={asset} />
              <span role="status" aria-label="本地保存状态" className={`rs2-save-state rs2-save-state--${saveState}`}>
                {previewAfterSave ? "保存后打开预览…" : saveState === "saving" ? "保存中" : saveState === "failed" ? "保存失败，草稿仍在" : "已保存"}
              </span>
              <span role="status" aria-label="纸面状态" className="rs2-paper-state" data-state={paperState}>{paperStatusLabel}</span>
              {saveState === "failed" ? <button type="button" className="rs2-retry-save" onClick={onRetrySave}>重试保存</button> : null}
            </div>
          </div>
          <WorkMenu label="简历操作" className="rs2-document-menu">
            {onOpenHistory ? <button type="button" onClick={onOpenHistory}><WorkIcon name="history" />版本历史</button> : null}
            {onExportFile ? <button type="button" onClick={onExportFile}><WorkIcon name="archive" />导出可编辑文件</button> : null}
            <div className="jd-work-menu__divider" />
            <button type="button" className="rs2-compact-command" disabled={!canUndo} onClick={onUndo}><WorkIcon name="undo" />撤销{undoLabel ? `：${undoLabel}` : ""}</button>
            <button type="button" className="rs2-compact-command" disabled={!canRedo} onClick={onRedo}><WorkIcon name="redo" />重做{redoLabel ? `：${redoLabel}` : ""}</button>
            <button type="button" aria-expanded={appNavOpen} onClick={() => setAppNavOpen(open => !open)}><WorkIcon name="outline" />工作台导航</button>
            <button type="button" className="rs2-desktop-control" onClick={resetSplit}><WorkIcon name="reset" />重置布局</button>
          </WorkMenu>
        </div>
        <nav className="rs2-toolbar__views" aria-label="简历工作区视图">
          <button type="button" className="jd-work-button" aria-pressed={editing}
            onClick={() => { if (dock) closeDock(); setFocusPreview(false); setActivePanel("edit"); }}>
            <SelectionMark active={editing} /><WorkIcon name="edit" /><span>编辑</span>
          </button>
          <button type="button" className="jd-work-button" aria-pressed={previewing}
            onClick={() => {
              if (inspectorOpen && window.matchMedia("(max-width: 767px)").matches) {
                setDesignZoom("fit");
                setDesignPaperExpanded(true);
                return;
              }
              if (dock) closeDock();
              setFocusPreview(true);
              setActivePanel("preview");
            }}>
            <SelectionMark active={previewing} /><WorkIcon name="paper" /><span>预览</span>
          </button>
          <button type="button" className="jd-work-button" aria-pressed={inspectorOpen} onClick={() => openInspector(inspectorTab)}>
            <SelectionMark active={inspectorOpen} /><WorkIcon name="layout" /><span>排版</span>
          </button>
          <button ref={proofButtonRef} type="button" className="jd-work-button" aria-pressed={proofOpen} aria-expanded={proofOpen} aria-label="打开导出校样" onClick={() => openDock("proof")}>
            <SelectionMark active={proofOpen} /><WorkIcon name="proof" /><span>校样</span>{issueSummary.blocking && !sourceChanged ? <span className="rs2-toolbar__issue-count">{issueSummary.blocking}</span> : null}
          </button>
        </nav>
        <div className="rs2-toolbar__actions">
          <div className="rs2-toolbar__tools" role="group" aria-label="编辑工具">
            <button type="button" className="jd-work-button jd-work-icon-button" disabled={!canUndo} title={undoLabel || "撤销"} aria-label={`撤销${undoLabel ? `：${undoLabel}` : ""}`} onClick={onUndo}><WorkIcon name="undo" /></button>
            <button type="button" className="jd-work-button jd-work-icon-button" disabled={!canRedo} title={redoLabel || "重做"} aria-label={`重做${redoLabel ? `：${redoLabel}` : ""}`} onClick={onRedo}><WorkIcon name="redo" /></button>
          </div>
          <button type="button" className="rs2-toolbar__export jd-btn jd-btn--primary" aria-label="导出 PDF" disabled={trying || sourceChanged || conflict} onClick={openExport}><WorkIcon name="download" /><span>导出 PDF</span></button>
        </div>
      </header>

      {sourceChanged && !conflict ? <div className="rs2-inline-alert flex items-center justify-between gap-2" role="group" aria-label="稿件更新">
        <span role="alert">{sourceState === "error" ? "无法载入最新稿，请重试。" : hasUnsavedChanges
          ? "存储稿件已更新。当前草稿仍在，请先核对两份稿件。"
          : "本地稿件已变化。载入最新稿后可继续校样和下载。"}</span>
        <button ref={reloadSourceRef} type="button" className="jd-btn jd-btn--secondary shrink-0 px-2 py-1 text-xs"
          disabled={sourceState === "loading" || saveState === "saving"} onClick={() => { reloadRequested.current = true; onReloadSource?.(); }}>
          {sourceState === "loading" ? "正在载入…" : hasUnsavedChanges ? "处理草稿冲突" : "载入最新稿"}
        </button>
      </div> : null}
      {paperUnsupported ? <p className="rs2-inline-alert" role="status">纸张说明：{template?.name} 仅支持 {template?.supportedPaper.join("/")}；预览与导出将使用 {template?.supportedPaper[0]}。</p> : null}
      {staleProofLink ? <div className="rs2-inline-alert flex items-center justify-between gap-2">
        <span role="status">这处内容已变动，请检查当前稿。</span>
        <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-xs" onClick={() => { setStaleProofLink(false); openDock("proof"); }}>打开当前校样</button>
      </div> : null}

      <div className="rs2-workbench-body" data-inspecting={dock ? dock : undefined} data-paper-expanded={(inspectorOpen && designPaperExpanded) || undefined}
        data-proof-paper-expanded={expandedProofPaper || undefined} data-proof-text-view={readingProofText || undefined}>
      <main ref={workspaceRef} className="rs2-workspace" data-active-panel={dock || pdf.open ? "preview" : activePanel} style={{ "--rs2-edit-ratio": `${ratio}fr`, "--rs2-preview-ratio": `${100 - ratio}fr` } as CSSProperties}>
        <div ref={outlineLayer} className={`rs2-outline-layer ${drawerOpen ? "rs2-outline-layer--open" : ""}`}>
          <button type="button" className="rs2-drawer-scrim" aria-label="关闭结构抽屉" onClick={closeOutline} />
          <OutlinePanel draft={draft} actions={actions} collapsed={outlineCollapsed && !drawerOpen} onDismiss={drawerOpen ? closeOutline : undefined} onToggleCollapsed={() => drawerOpen ? closeOutline() : setOutlineCollapsed((value) => !value)} onLocate={locate} onIssue={locateIssue} issues={allIssues} selectedSectionId={selection?.sectionId ?? null} />
        </div>

        <section ref={editorScrollRef} onFocusCapture={followFormFocus} className="rs2-editor-column" aria-label="内容编辑区" tabIndex={-1} onKeyDown={event => {
          if (event.key !== "Escape" || event.defaultPrevented || !entryFocus || dock || pdf.open || conflict || drawerOpen) return;
          if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
          event.preventDefault();
          returnFromEntry();
        }}>
          {focusedLocation ? <header className="rs2-entry-focus">
            <div className="rs2-entry-focus__identity">
              <p>{focusedSection?.title} <span aria-hidden="true">/</span> 第 {focusedIndex + 1} 条</p>
              <h2>{focusedItems?.[focusedIndex]?.title || "未命名条目"}</h2>
            </div>
            <button type="button" className="jd-btn jd-btn--secondary rs2-entry-focus__back" onClick={event => {
              event.currentTarget.focus({ preventScroll: true });
              returnFromEntry();
            }}><WorkIcon name="back" />{entryFocus?.returnToPaper ? "返回纸面" : "返回全部内容"}</button>
          </header> : <header className="rs2-editor-heading">
            <h2>简历内容</h2>
            <button ref={outlineButton} type="button" className="rs2-editor-heading__outline jd-work-button" aria-label="打开结构与校样台" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}><WorkIcon name="outline" /><span>目录</span></button>
          </header>}
          <div className="rs2-editor-column__inner" role="group" aria-label="简历内容编辑">
            <section id="editor-section-basics" data-editor-section="basics" data-editor-current={(selection?.sectionId === "basics" || selection?.sectionId === "summary") || undefined} className={`rs2-editor-card ${collapsedCards.has("basics") ? "rs2-editor-card--collapsed" : ""}`} aria-label="基本信息" tabIndex={-1} hidden={!!focusedLocation}>
              <header className="rs2-editor-card__header"><h2 className="text-base font-semibold">基本信息与个人总结</h2><button type="button" className="rs2-icon-button rs2-icon-button--small" aria-label={`${collapsedCards.has("basics") ? "展开" : "折叠"}基本信息编辑卡片`} aria-expanded={!collapsedCards.has("basics")} onClick={() => toggleCard("basics")}><WorkIcon name={collapsedCards.has("basics") ? "down" : "up"} /></button></header>
              {!collapsedCards.has("basics") ? <div className="rs2-editor-card__body"><BasicsEditor draft={draft} actions={actions} /></div> : null}
            </section>
            <SectionPanelsRS2
              draft={draft}
              actions={actions}
              getCommandState={getCommandState}
              collapsedSectionIds={collapsedCards}
              onToggleCollapsed={toggleCard}
              collapsedEntries={collapsedEntries}
              onToggleEntry={toggleEntry}
              selection={selection}
              issueForSection={issueForSection}
              focusedLocation={focusedLocation}
              onFocusEntry={(sectionId, itemId, trigger) => openEntry({ sectionId, itemId }, trigger)}
              onWritingAssist={onWritingAssist}
              onSelectEntry={location => {
                revealPaper.current = !!location.itemId;
                setSelection(location);
              }}
            />
          </div>
        </section>

        <WorkspaceSeparator workspaceRef={workspaceRef} ratio={ratio} onChange={setRatio} onReset={resetSplit} />
        <section className="rs2-preview-column" aria-label="完整纸张预览">
          <div className="rs2-preview-toolbar">
            <div className="rs2-preview-identity">
              <div className="rs2-paper-caption"><WorkIcon name="paper" /><span>{template?.name ?? draft.presentation.templateId} · {model.paper}</span></div>
              {!dock && template ? <details className="rs2-preview-template-info" data-ats-warning={!!templateNotice || undefined}>
                <summary>{templateNotice ? "ATS 提示" : "版式说明"}</summary>
                <div><p data-testid="template-meta">{templateMetaLine(template)}</p><p>{template.fitNote}</p>{templateNotice ? <p>{templateNotice}</p> : null}</div>
              </details> : null}
            </div>
            <div className="rs2-preview-controls">
              <button type="button" aria-pressed={observationZoom === "fit"} onClick={() => changeZoom("fit")}>{dock ? "适合整页" : "适应区域"}</button>
              {inspectorOpen ? <button ref={designPaperToggle} type="button" className="rs2-mobile-design" aria-expanded={designPaperExpanded} onClick={() => { setDesignZoom("fit"); setTemplateAutoExpanded(false); setDesignPaperExpanded(expanded => !expanded); }}>{designPaperExpanded ? "收起纸面" : "展开纸面"}</button> : null}
              <button type="button" aria-label="缩小预览" title="缩小预览" onClick={() => adjustZoom(-0.1)}><WorkIcon name="minus" /></button><button type="button" aria-label="放大预览" title="放大预览" onClick={() => adjustZoom(0.1)}><WorkIcon name="plus" /></button>
              <span aria-label="观察缩放">{Math.round(scale * 100)}%</span>
              <WorkMenu label="纸面视图设置" icon="settings" className="rs2-canvas-menu">
                <button type="button" aria-pressed={observationZoom === "actual"} onClick={() => changeZoom("actual")}><WorkIcon name="expand" />实际大小</button>
                <button type="button" aria-pressed={pan.hand} onClick={() => pan.setHand(!pan.hand)} title="拖动纸张视口，按 Escape 返回文字选择"><WorkIcon name="paper" />手形平移</button>
                <button type="button" onClick={() => { pan.setHand(false); setObservationZoom("fit"); previewScrollRef.current?.scrollTo({ left: 0, top: 0 }); }}><WorkIcon name="reset" />重置视图</button>
              </WorkMenu>
              {!dock && !recheckHref ? (
                <Link className="rs2-standalone-preview" href={`/app/resumes/${id}/preview`}
                  data-saved-draft-preview={onPreviewNavigate ? "" : undefined} onNavigate={onPreviewNavigate}>
                  <span>独立预览</span><WorkIcon name="external" />
                </Link>
              ) : null}
            </div>
          </div>
          <div
            ref={previewScrollRef}
            {...pan.handlers}
            onPointerDown={event => {
              pointerStart.current = event.button === 0 && event.isPrimary !== false ? { x: event.clientX, y: event.clientY } : null;
              pan.handlers.onPointerDown(event);
            }}
            onPointerCancel={() => {
              pointerStart.current = null;
              pan.handlers.onPointerCancel();
            }}
            onClick={selectFromPaper}
            data-hand={pan.hand}
            data-panning={pan.panning}
            onScroll={handlePreviewScroll}
            className="rs2-preview-stage"
            role="region"
            aria-label="实时预览滚动区"
            tabIndex={0}
          >
            <div ref={paperCanvasRef} className="rs2-paper-canvas">
              <PreviewErrorBoundary resetKey={`${draft.meta.revision}-${modelKey}`} onError={() => acceptLayout({
                modelKey, pageCount: 0, issues: [], pageStarts: [], lastPageFill: 0,
                resolvedDensity: layout?.resolvedDensity ?? "standard", error: "当前纸面无法生成，请在预览区重试。",
              })}>
                <ZoomedSheets model={model} scale={scale} measurementScale={1} densityMode={densityMode} onLayout={acceptLayout} className="shadow-[var(--shadow-popover)]" />
              </PreviewErrorBoundary>
            </div>
          </div>
          <footer className="rs2-preview-footer">
            {!dock ? <PaperEntryPicker paneRef={previewScrollRef} page={currentPage} modelKey={modelKey}
              sections={model.sections} ready={paperReady} selection={selection} onEdit={openEntry} /> : null}
            {!dock && selection && selectedLabel ? <button type="button" className="rs2-paper-selection" onClick={event => {
              if (selection.itemId) {
                const picked = paperSelection.current;
                const source = picked?.location.sectionId === selection.sectionId && picked.location.itemId === selection.itemId ? picked.source : {};
                openEntry({ sectionId: selection.sectionId, itemId: selection.itemId }, event.currentTarget, source);
              } else locateForm(selection, false);
            }} aria-label={`编辑纸面所选：${selectedLabel}`}><span className="rs2-paper-selection__short">编辑所选</span><span className="rs2-paper-selection__detail">编辑：{selectedLabel}</span></button> : null}
            <span data-testid="editor-preview-pages" className={issueSummary.hasBlocking ? "text-[var(--danger)]" : "text-ink-soft"}>{paperReady && pageCount > 1 ? `共 ${pageCount} 页${paperFooterLabel ? " · " : ""}` : ""}{paperFooterLabel}</span>
            <div className="flex items-center gap-1" aria-label="页面导航">
              <button type="button" aria-label="上一页" disabled={!hasPageNavigation || currentPage <= 1} onClick={() => goToPage(currentPage - 1)}><WorkIcon name="left" /></button>
              <input aria-label="跳转页码" type="number" min={1} max={pageCount} value={hasPageNavigation ? currentPage : ""} disabled={!hasPageNavigation} onChange={event => goToPage(Number(event.target.value))} />
              <span>/ {hasPageNavigation ? pageCount : "—"}</span>
              <button type="button" aria-label="下一页" disabled={!hasPageNavigation || currentPage >= pageCount} onClick={() => goToPage(currentPage + 1)}><WorkIcon name="right" /></button>
            </div>
          </footer>
        </section>
      </main>
      {inspectorOpen ? <StyleInspector content={draft.content} applied={draft.presentation} appliedPaper={appliedModel.paper} appliedLayout={appliedLayout} value={presentation} model={model} layout={currentLayout} activePageStart={activePageStart?.page} onLocatePageStart={locatePageStart} trying={trying} initialTab={inspectorTab} onTabChange={setInspectorTab} onChange={setCandidate} autoExpanded={templateAutoExpanded} onTemplateSelected={() => {
        if (!window.matchMedia?.("(max-width: 767px)").matches) return;
        setDesignZoom("fit"); setTemplateAutoExpanded(true); setDesignPaperExpanded(true);
      }} onCancel={() => { setCandidate(null); if (templateAutoExpanded) { setDesignPaperExpanded(false); setTemplateAutoExpanded(false); } }} onApply={() => {
        if (trying && candidate && paperReady) actions.runCommand(createFieldUpdateCommand<ResumeAssetData>("/presentation", presentation, "应用样式"));
        setCandidate(null);
        if (templateAutoExpanded) { setDesignPaperExpanded(false); setTemplateAutoExpanded(false); }
      }} onClose={closeDock} issues={allIssues} onIssue={editIssue} /> : null}
      {proofOpen ? <ProofInspector
        issues={sourceChanged ? [] : allIssues}
        activeIssueId={proofIssue?.issueId ?? null}
        pages={pdf.pages}
        pdfPending={pdf.pending === "text"}
        pdfError={pdf.error?.operation === "text" ? pdf.error.message : null}
        layoutReady={paperReady}
        layoutError={paperError}
        pdfReady={pdf.ready}
        sourceChanged={sourceChanged}
        paperExpanded={expandedProofPaper}
        onReadPdf={() => {
          setProofSelection(null);
          void pdf.run("text");
        }}
        onLocate={locateIssue}
        onLocatePage={locateProofPage}
        onReturnToText={() => setProofPaperExpanded(false)}
        onEdit={editIssue}
        onClose={closeProof}
      /> : null}
      </div>

      <PdfExportDialog
        open={pdf.open && !sourceChanged && !conflict}
        ready={pdf.ready}
        pending={pdf.pending !== null}
        error={pdf.error?.operation === "download" ? pdf.error.message : paperError ?? (issueSummary.hasBlocking ? "当前纸面有阻断问题，请在校样中处理后再导出。" : null)}
        fileName={pdf.fileName}
        paper={pdf.ready && currentLayout ? { template: template?.name ?? model.templateId, size: model.paper, pages: currentLayout.pageCount } : undefined}
        warnings={allIssues.filter(issue => issue.severity !== "blocking")}
        onFileName={pdf.setFileName}
        onConfirm={() => void pdf.run("download")}
        onClose={pdf.closeDialog}
      />
    </div>
  );
}
