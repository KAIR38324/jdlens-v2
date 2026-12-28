"use client";

import { SelectField } from "../../../../_components/fields/SelectField";
import { PageSkeleton } from "../../../../_components/PageSkeleton";
import { WorkIcon } from "../../../../_components/WorkIcon";

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { isApplicationViewType } from "../../../../applications/_lib/view-config";
import { returnFromApplicationPreview } from "../../../../applications/_lib/preview-return";
import { summarizeLayoutIssues } from "@jdlens/domain";
import { affectsResumeAsset, loadResumeAsset, recordResumeAssetExport, sameResumePreviewSource, type ResumeAsset, type ResumeAssetData } from "../../../_lib/resume-asset";
import { contentProofIssues, paginatedProofIssues, proofEditorHref, proofPaperTarget, proofRecheckInHistory, readProofRecheck, rememberProofRecheck, repairForIssue, type ProofIssue, type ProofPreviewOverrides } from "../../../_lib/proof-issues";
import { getBusinessGateway } from "../../../../_lib/runtime";
import {
  TEMPLATES,
  atsRiskNotice,
  getTemplate,
  resolveTemplateId,
  templateMetaLine,
} from "../../../../_lib/templates";
import { buildRenderModel } from "../../../../_lib/render/model";
import { preferredScrollBehavior } from "../../../../_lib/motion";
import {
  defaultExportFileName,
  finalizeExportFileName,
} from "../../../../_lib/pdf/filename";
import { isPaperLayoutReady, type DensityMode, type PaperLayoutInfo } from "../../../../_components/PaginatedPaper";
import { paperSizeInPixels, ZoomedSheets } from "../../../../_components/ZoomedSheets";
import { PdfExportDialog } from "../../../../_components/PdfExportDialog";
import { PdfProofText } from "../../../../_components/PdfProofText";
import { normalizeAppearance } from "../../../../_lib/render/appearance";
import { paperPageInViewport, paperTargets, revealInPane, type ResumeLocation } from "../../../../_lib/render/paper-location";
import { usePreviewPan } from "../../../../_components/usePreviewPan";
import { usePaperZoomAnchor } from "../../../../_components/usePaperZoomAnchor";

const SHEET_GAP_PX = 24;
const MOBILE_PREVIEW_QUERY = "(max-width: 767px)";

type Zoom = "fit" | "actual" | number;
type PdfOperation = "read" | "download";
type PdfJob = { inputKey: string; operation: PdfOperation };
type ProofPageReturn = { key: string; page: number; top: number; trigger: HTMLButtonElement };
type SourceNotice = "changed" | "loading" | "error";

/**
 * Preview & PDF export (F05). Same render model as the editor drives both
 * the DOM preview and the browser-side PDF generator (embedded local Noto
 * Sans SC subsets, zero network). RS1: the on-screen preview paginates into
 * real fixed A4/Letter sheets — page count, current page and overflow issues
 * all come from that single layout result, never from a separate estimate.
 * Export is gated by the layout checker: blocking issues disable export;
 * warnings are listed with reasons and the user may continue explicitly.
 */
export function PreviewClient() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const searchParams = useSearchParams();
  const applicationIds = searchParams.getAll("fromApplication");
  const views = searchParams.getAll("fromView");
  const fromApplication = applicationIds.length === 1 && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(applicationIds[0]!) && views.length === 1 && isApplicationViewType(views[0] ?? null) ? { id: applicationIds[0]!, view: views[0]! } : null;
  const gatewayRef = useRef(getBusinessGateway());

  const assetRef = useRef<ResumeAsset | null>(null);
  const [exportRecordError, setExportRecordError] = useState<string | null>(null);
  const [resume, setResume] = useState<ResumeAssetData | null>(null);
  const [applicationJdId, setApplicationJdId] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "not-found" | "error">("loading");
  const [sourceNotice, setSourceNotice] = useState<SourceNotice | null>(null);
  const [zoom, setZoom] = useState<Zoom>("fit");
  const [previewDensity, setPreviewDensity] = useState<DensityMode | null>(null);
  const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(null);
  const [previewPaper, setPreviewPaper] = useState<"A4" | "Letter" | null>(null);
  const [layout, setLayout] = useState<PaperLayoutInfo | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const optionsId = useId();
  const optionsButtonRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pan = usePreviewPan(scrollRef);
  const [checksOpen, setChecksOpen] = useState(false);
  const [checksView, setChecksView] = useState<"issues" | "text">("issues");
  const checksRef = useRef<HTMLElement>(null);
  const [proofPageReturn, setProofPageReturn] = useState<ProofPageReturn | null>(null);
  const [selectedProof, setSelectedProof] = useState<{ issueId: string; modelKey: string | null } | null>(null);
  const revealTarget = useRef(false);
  const [recheckLocation, setRecheckLocation] = useState<ResumeLocation | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(1);

  // ---- export state ----
  const [exportOpen, setExportOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [exportError, setExportError] = useState<string | null>(null);
  const [readError, setReadError] = useState<{ inputKey: string; message: string } | null>(null);
  const [inspected, setInspected] = useState<{ key: string; bytes: Uint8Array; pages: string[] } | null>(null);
  const [pdfJob, setPdfJob] = useState<PdfJob | null>(null);
  const pdfJobRef = useRef<PdfJob | null>(null);

  useEffect(() => {
    let cancelled = false;
    const { hash } = window.location;
    const incoming = readProofRecheck(hash);
    const recheck = incoming ?? readProofRecheck(proofRecheckInHistory());
    if (incoming) rememberProofRecheck(hash);
    assetRef.current = null;
    pdfJobRef.current = null;
    setPdfJob(null);
    setExportOpen(false);
    setExportError(null);
    setReadError(null);
    setInspected(null);
    setResume(null);
    setApplicationJdId(null);
    setLoadState("loading");
    setSourceNotice(null);
    setPreviewTemplateId(recheck?.templateId ?? null);
    setPreviewPaper(recheck?.paper ?? null);
    setPreviewDensity(recheck?.density ?? null);
    setExportRecordError(null);
    setOptionsOpen(false);
    setChecksOpen(!!recheck && !window.matchMedia?.(MOBILE_PREVIEW_QUERY).matches);
    setChecksView("issues");
    setProofPageReturn(null);
    setSelectedProof(null);
    setRecheckLocation(recheck?.location ?? null);
    revealTarget.current = !!recheck?.location;
    // All three collections share the same render model and PDF path.
    void (async () => {
      try {
        const entity = await loadResumeAsset(gatewayRef.current, id);
        if (cancelled) return;
        if (!entity) setLoadState("not-found");
        else {
          assetRef.current = entity;
          setResume(entity.entity);
          setLoadState("ready");
          if (entity.kind === "variant" && entity.entity.meta.archivedAt === null && entity.entity.targetJdId) {
            const target = await gatewayRef.current.get("jds", entity.entity.targetJdId).catch(() => null);
            if (!cancelled && assetRef.current === entity && target && target.meta.archivedAt === null) setApplicationJdId(target.meta.id);
          }
        }
      } catch {
        if (!cancelled) setLoadState("error");
      }
    })();
    return () => {
      cancelled = true;
      pdfJobRef.current = null;
      assetRef.current = null;
    };
  }, [id]);

  const confirmPreviewSource = useCallback(async (asset: ResumeAsset) => {
    const stored = await loadResumeAsset(gatewayRef.current, asset.entity.meta.id).catch(() => {
      throw new Error("无法核对本地稿件，请重试。");
    });
    if (assetRef.current !== asset) return false;
    if (stored && sameResumePreviewSource(asset, stored)) return true;

    pdfJobRef.current = null;
    setPdfJob(null);
    setInspected(null);
    setReadError(null);
    setExportError(null);
    setProofPageReturn(null);
    setSelectedProof(null);
    setRecheckLocation(null);
    revealTarget.current = false;
    setExportOpen(false);
    if (stored) {
      setSourceNotice(previous => previous ?? "changed");
    } else {
      assetRef.current = null;
      setResume(null);
      setLoadState("not-found");
    }
    return false;
  }, []);

  useEffect(() => {
    const off = gatewayRef.current.subscribeBroadcast(message => {
      const asset = assetRef.current;
      if (asset && affectsResumeAsset(message, asset)) {
        void confirmPreviewSource(asset).catch(() => {});
      }
    });
    const checkOnReturn = () => {
      const asset = assetRef.current;
      if (asset && document.visibilityState === "visible") {
        void confirmPreviewSource(asset).catch(() => {});
      }
    };
    window.addEventListener("focus", checkOnReturn);
    document.addEventListener("visibilitychange", checkOnReturn);
    return () => {
      off();
      window.removeEventListener("focus", checkOnReturn);
      document.removeEventListener("visibilitychange", checkOnReturn);
    };
  }, [confirmPreviewSource]);

  const reloadPreviewSource = async () => {
    const asset = assetRef.current;
    if (!asset || sourceNotice === "loading") return;
    setSourceNotice("loading");
    try {
      const stored = await loadResumeAsset(gatewayRef.current, asset.entity.meta.id);
      if (assetRef.current !== asset) return;
      if (!stored) {
        assetRef.current = null;
        setResume(null);
        setLoadState("not-found");
        return;
      }
      assetRef.current = stored;
      setResume(stored.entity);
      setExportRecordError(null);
      setSourceNotice(null);
      requestAnimationFrame(() => {
        if (assetRef.current !== stored) return;
        const overlay = window.matchMedia?.(MOBILE_PREVIEW_QUERY).matches ? checksRef.current : null;
        const target = overlay && !overlay.hidden ? overlay : scrollRef.current;
        target?.focus({ preventScroll: true });
      });
    } catch {
      if (assetRef.current === asset) setSourceNotice("error");
    }
  };

  const densityMode = previewDensity ?? normalizeAppearance(resume?.presentation.appearance).density;
  const presentation = useMemo<ResumeAssetData["presentation"] | null>(() => {
    if (!resume) return null;
    const templateId = previewTemplateId ?? resume.presentation.templateId;
    const template = getTemplate(templateId);
    const requestedPaper = previewPaper ?? resume.presentation.paper;
    const paper = template && !template.supportedPaper.includes(requestedPaper as "A4" | "Letter")
      ? template.supportedPaper[0]
      : requestedPaper;
    const savedAppearance = resume.presentation.appearance;
    const appearance = densityMode === normalizeAppearance(savedAppearance).density
      ? savedAppearance
      : { ...savedAppearance, density: densityMode };
    return { ...resume.presentation, templateId, paper, appearance };
  }, [resume, previewTemplateId, previewPaper, densityMode]);

  const model = useMemo(
    () => (resume && presentation ? buildRenderModel(resume.content, presentation) : null),
    [resume, presentation],
  );
  const modelKey = useMemo(() => model ? JSON.stringify(model) : null, [model]);
  const currentLayout = layout?.modelKey === modelKey ? layout : null;
  const paperReady = isPaperLayoutReady(currentLayout);

  // 内容级提示（与分页无关的静态规则）；分页事实（页数/溢出）来自 PaginatedPaper 的同一次布局。
  const issues = useMemo(() => resume && presentation ? contentProofIssues(resume.content, presentation) : [], [resume, presentation]);
  const paginationIssues = useMemo(() => paginatedProofIssues(currentLayout), [currentLayout]);

  const allIssues = useMemo(
    () => [...paginationIssues.filter(issue => issue.severity === "blocking"), ...issues,
      ...paginationIssues.filter(issue => issue.severity !== "blocking")],
    [issues, paginationIssues],
  );
  const issueSummary = useMemo(() => summarizeLayoutIssues(allIssues), [allIssues]);
  const pdfInputKey = modelKey === null ? null : `${id}|${densityMode}|${modelKey}`;
  const pdfKey = paperReady && currentLayout && !currentLayout.settlingDensity && pdfInputKey && !issueSummary.hasBlocking && sourceNotice === null
    ? `${currentLayout.resolvedDensity}|${currentLayout.pageCount}|${pdfInputKey}`
    : null;
  const livePdf = useRef({ input: pdfInputKey, key: pdfKey });
  livePdf.current = { input: pdfInputKey, key: pdfKey };
  const proof = inspected?.key === pdfKey ? inspected : null;
  const viewingTextPaper = !checksOpen && proofPageReturn?.key === proof?.key ? proofPageReturn : null;
  const reading = pdfJob?.operation === "read" && pdfJob.inputKey === pdfInputKey;
  const exporting = pdfJob?.operation === "download";
  const selectedIssue = selectedProof?.modelKey === modelKey
    ? allIssues.find(issue => issue.issueId === selectedProof.issueId)
    : undefined;
  const pageCount = Math.max(1, layout?.pageCount ?? 1);

  const template = presentation ? getTemplate(presentation.templateId) : undefined;
  const templateNotice = template ? atsRiskNotice(template) : null;
  const requestedPaperUnsupported =
    resume && presentation && (previewPaper ?? resume.presentation.paper) !== presentation.paper;

  const { width: paperWidth, height: paperHeight } = paperSizeInPixels(model?.paper ?? "A4");
  const scale = zoom === "fit" ? fitScale : zoom === "actual" ? 1 : zoom;
  const sheetHeightPx = (paperHeight + SHEET_GAP_PX) * scale;
  const rememberZoomPoint = usePaperZoomAnchor(scrollRef, scale, sheetHeightPx, paperReady && currentLayout && pdfInputKey
    ? `${pdfInputKey}|${currentLayout.resolvedDensity}|${currentLayout.pageCount}|${viewingTextPaper?.page ?? ""}`
    : null);
  const fitToStage = useCallback((stage: HTMLElement) => {
    const widthScale = (stage.clientWidth - 40) / paperWidth;
    const heightScale = window.matchMedia?.(MOBILE_PREVIEW_QUERY).matches
      ? (stage.clientHeight - 32) / paperHeight : 1;
    return Math.min(1, Math.max(.1, Math.min(widthScale, heightScale)));
  }, [paperWidth, paperHeight]);
  useLayoutEffect(() => {
    if (zoom !== "fit") return;
    const stage = scrollRef.current;
    if (!stage) return;
    const update = () => setFitScale(fitToStage(stage));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [loadState, zoom, fitToStage, viewingTextPaper]);
  const changeZoom = (next: Zoom) => {
    const stage = scrollRef.current;
    const fittedScale = next === "fit" && stage ? fitToStage(stage) : fitScale;
    rememberZoomPoint(next === "fit" ? fittedScale : next === "actual" ? 1 : next);
    if (next === "fit") setFitScale(fittedScale);
    setZoom(next);
  };

  useLayoutEffect(() => {
    if (!viewingTextPaper) return;
    const frame = requestAnimationFrame(() => {
      const pane = scrollRef.current;
      const sheet = pane?.querySelector<HTMLElement>(`.pp-sheets [data-page="${viewingTextPaper.page}"]`);
      if (!pane || !sheet) return;
      revealInPane(pane, sheet, true);
      setCurrentPage(viewingTextPaper.page);
      pane.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [viewingTextPaper]);

  useLayoutEffect(() => {
    if (!checksOpen || !proofPageReturn) return;
    const { key, trigger, top } = proofPageReturn;
    if (proof?.key === key && checksRef.current && trigger.isConnected) {
      checksRef.current.scrollTop = top;
      trigger.focus({ preventScroll: true });
    }
    setProofPageReturn(null);
  }, [checksOpen, proof?.key, proofPageReturn]);

  useLayoutEffect(() => {
    const pane = scrollRef.current;
    if (!pane) return;
    pane.querySelectorAll("[data-paper-proof], [data-paper-current]").forEach(node => {
      node.removeAttribute("data-paper-proof");
      node.removeAttribute("data-paper-current");
    });
    if (!paperReady) return;
    const target = selectedIssue ? proofPaperTarget(pane, selectedIssue)
      : recheckLocation ? paperTargets(pane, recheckLocation)[0] : null;
    if (!target) return;
    target.setAttribute(selectedIssue ? "data-paper-proof" : "data-paper-current", "");
    if (!revealTarget.current) return;
    revealTarget.current = false;
    revealInPane(pane, target, true);
    const page = selectedIssue?.page ?? Number(target.closest<HTMLElement>("[data-page]")?.dataset.page);
    if (page > 0) setCurrentPage(page);
    if (!selectedIssue || !checksOpen) pane.focus({ preventScroll: true });
  }, [checksOpen, currentLayout, paperReady, recheckLocation, scale, selectedIssue, selectedProof]);

  const locateIssue = (issue: ProofIssue) => {
    revealTarget.current = true;
    setRecheckLocation(null);
    setSelectedProof({ issueId: issue.issueId, modelKey });
    if (window.matchMedia?.(MOBILE_PREVIEW_QUERY).matches) setChecksOpen(false);
  };

  const handleScroll = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    const page = paperPageInViewport(container, sheetHeightPx, pageCount);
    if (page !== null) setCurrentPage(page);
  }, [sheetHeightPx, pageCount]);

  const goToPage = (page: number) => {
    const container = scrollRef.current;
    if (!container) return;
    setOptionsOpen(false);
    const target = Math.min(Math.max(1, page), pageCount);
    setCurrentPage(target);
    container.scrollTo({ top: (target - 1) * sheetHeightPx, behavior: preferredScrollBehavior() });
  };

  const locateTextPage = (page: number, trigger: HTMLButtonElement) => {
    const pane = scrollRef.current;
    const sheet = pane?.querySelector<HTMLElement>(`.pp-sheets [data-page="${page}"]`);
    if (!pane || !sheet) return;
    if (proof && window.matchMedia?.(MOBILE_PREVIEW_QUERY).matches) {
      setProofPageReturn({ key: proof.key, page, trigger, top: checksRef.current?.scrollTop ?? 0 });
      setChecksOpen(false);
      return;
    }
    revealInPane(pane, sheet, true);
    setCurrentPage(page);
  };

  const switchChecksView = (view: "issues" | "text") => {
    setChecksView(view);
    if (view !== checksView) checksRef.current?.scrollTo({ top: 0 });
  };

  const handleLayout = useCallback((info: PaperLayoutInfo) => {
    setLayout(info);
    setCurrentPage((page) => Math.min(Math.max(1, page), Math.max(1, info.pageCount)));
  }, []);

  // 打开导出对话框：预填安全默认文件名（定向变体尽力取 JD 公司名）。
  const openExport = () => {
    const asset = assetRef.current;
    if (!resume || !asset) return;
    setOptionsOpen(false);
    setExportError(null);
    const base = {
      fullName: resume.content.basics.fullName,
      targetRole: asset.kind === "master" ? asset.entity.targetRoles[0] : asset.kind === "custom" ? asset.entity.direction?.role : undefined,
    };
    setFileName(defaultExportFileName(base));
    setExportOpen(true);
    const targetJdId = asset.kind === "variant" ? asset.entity.targetJdId : undefined;
    if (targetJdId) {
      void gatewayRef.current
        .get("jds", targetJdId)
        .then((jd) => {
          if (assetRef.current !== asset) return;
          const company = jd?.company;
          if (company) {
            setFileName((current) =>
              current === defaultExportFileName(base)
                ? defaultExportFileName({ ...base, targetRole: jd?.title, company })
                : current,
            );
          }
        })
        .catch(() => {});
    }
  };

  const runPdf = async (operation: PdfOperation) => {
    const asset = assetRef.current;
    const stage = stageRef.current;
    const previous = pdfJobRef.current;
    if (!resume || !model || !presentation || !asset || !stage || !pdfKey || !pdfInputKey ||
        previous?.operation === "download" || previous?.inputKey === pdfInputKey) return;
    const job = { inputKey: pdfInputKey, operation };
    pdfJobRef.current = job;
    setPdfJob(job);
    const isCurrent = () => pdfJobRef.current === job && assetRef.current === asset &&
      livePdf.current.input === job.inputKey && livePdf.current.key === pdfKey && stage.isConnected;
    const snapshotModel = structuredClone(model);
    const snapshotFileName = finalizeExportFileName(fileName, resume.name || "resume");
    if (operation === "read") setReadError(null);
    else {
      setExportRecordError(null);
      setExportError(null);
    }
    try {
      if (!(await confirmPreviewSource(asset)) || !isCurrent()) return;
      const { generateResumePdf, downloadPdf } = await import("../../../../_lib/pdf/export");
      const accent = presentation.appearance["accentColor"];
      const checked = proof?.key === livePdf.current.key ? proof : null;
      const bytes = checked?.bytes ?? await generateResumePdf(snapshotModel, {
        accentColor: typeof accent === "string" ? accent : null,
        preview: { root: stage, isCurrent },
      });
      const textReader = operation === "read" ? await import("../../../../_lib/pdf/read-generated-text") : null;
      if (!(await confirmPreviewSource(asset))) return;
      const settledKey = livePdf.current.key;
      if (!isCurrent() || !settledKey) throw new Error("当前纸面已变化，请重新检查后再试。");
      if (textReader) {
        setInspected({ key: settledKey, bytes, pages: textReader.readGeneratedPdfText(bytes) });
        return;
      }
      downloadPdf(bytes, snapshotFileName);
      setExportOpen(false);
      try {
        const recorded = await recordResumeAssetExport(gatewayRef.current, asset, new Date().toISOString());
        if (assetRef.current === asset && recorded && recorded.status !== "ok") {
          setExportRecordError("PDF 已下载，导出记录未保存。请重新核对本地稿件。");
          await confirmPreviewSource(asset).catch(() => {});
        } else if (assetRef.current === asset && recorded?.status === "ok") {
          assetRef.current = recorded.asset;
          setResume(recorded.entity);
        }
      } catch {
        if (assetRef.current === asset) setExportRecordError("PDF 已下载，但导出记录保存失败。简历内容仍保留，请稍后重试。");
      }
    } catch (cause) {
      if (pdfJobRef.current === job && assetRef.current === asset) {
        const message = cause instanceof Error ? cause.message : "PDF 生成失败，请重试。";
        if (operation === "download") setExportError(message);
        else if (livePdf.current.input === job.inputKey) setReadError({ inputKey: job.inputKey, message });
      }
    } finally {
      if (pdfJobRef.current === job) {
        pdfJobRef.current = null;
        setPdfJob(null);
      }
    }
  };

  if (loadState === "loading") {
    return <PageSkeleton kind="preview" />;
  }

  if (loadState !== "ready" || !resume || !model || !presentation) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-16">
        <div className="jd-alert" data-tone={loadState === "error" ? "danger" : "warning"} role="alert">
          <span className="jd-alert__label">{loadState === "error" ? "读取失败" : "未找到这份简历"}</span>
          <p className="mt-1 text-sm">
            {loadState === "error" ? "本地数据读取失败，请重试。" : "它可能已被删除。"}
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

  const temporarySettings = [
    presentation.templateId !== resume.presentation.templateId ? `模板 ${template?.name ?? model.templateId}` : null,
    presentation.paper !== resume.presentation.paper ? `纸张 ${presentation.paper}` : null,
    densityMode !== normalizeAppearance(resume.presentation.appearance).density ? `密度 ${densityLabel(densityMode)}` : null,
  ].filter(Boolean);
  const overrides: ProofPreviewOverrides = {
    templateId: previewTemplateId ?? undefined,
    paper: previewPaper ?? undefined,
    density: densityMode === normalizeAppearance(resume.presentation.appearance).density ? undefined : densityMode,
  };
  const selectedRepair = selectedIssue ? repairForIssue(selectedIssue) : null;

  return (
    <div className="resume-preview-shell flex flex-col" data-proof-paper={!!viewingTextPaper || undefined}
      data-options-open={optionsOpen || undefined}
      onKeyDown={event => {
        if (exportOpen || event.defaultPrevented || event.key !== "Escape") return;
        if (optionsOpen && window.matchMedia?.(MOBILE_PREVIEW_QUERY).matches) {
          event.preventDefault();
          setOptionsOpen(false);
          optionsButtonRef.current?.focus({ preventScroll: true });
          return;
        }
        if (!viewingTextPaper) return;
        event.preventDefault();
        setChecksOpen(true);
      }}>
      {/* 动态 @page：纸张跟随预览设置；打印内容只有简历正文 */}
      <style>{`@page { size: ${presentation.paper}; margin: 0; }`}</style>

      <header className="resume-preview-header no-print border-b border-hairline">
        <div className="resume-preview-heading">
          <Link href={fromApplication ? `/app/applications?view=${fromApplication.view}&id=${encodeURIComponent(fromApplication.id)}` : `/app/resumes/${id}/edit`} onNavigate={() => { if (fromApplication) returnFromApplicationPreview(fromApplication.id, id); }} className={fromApplication ? "jd-work-button whitespace-nowrap" : "jd-work-button jd-work-icon-button"} aria-label={fromApplication ? "返回投递详情" : "返回编辑"} title={fromApplication ? "返回投递详情" : "返回编辑"}>
            <WorkIcon name="back" />
            {fromApplication && <span>投递详情</span>}
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-base font-semibold tracking-tight sm:text-lg" title={resume.name}>
              {resume.name} · 预览
            </h1>
            <p className="resume-preview-compact-paper truncate">
              {presentation.paper} · {temporarySettings.length ? "临时预览" : (template?.name ?? "当前版式")}
            </p>
          </div>
          {fromApplication && <Link href={`/app/resumes/${id}/edit`} className="jd-work-button jd-work-icon-button" aria-label="编辑此稿" title="编辑此稿"><WorkIcon name="edit" /></Link>}
          <button
            type="button"
            className="jd-btn jd-btn--primary whitespace-nowrap px-3 py-1.5"
            onClick={openExport}
            aria-label="导出 PDF"
            disabled={!pdfKey || reading}
            title={
              issueSummary.hasBlocking
                ? `存在 ${issueSummary.blocking} 项阻断问题，请先在编辑器处理后再导出`
                : "导出可选中文字的 PDF"
            }
          >
            <WorkIcon name="download" /><span>{currentLayout?.settlingDensity ? "正在调整自动密度" : "导出 PDF"}</span>
          </button>
        </div>
        <div className="resume-preview-tools text-xs">
          {applicationJdId ? <Link href={`/app/applications?fromJd=${encodeURIComponent(applicationJdId)}&fromVariant=${encodeURIComponent(id)}`} className="jd-btn jd-btn--secondary"><WorkIcon name="plus" />记录投递</Link> : null}
          <button
            ref={optionsButtonRef}
            type="button"
            className="resume-preview-options-button jd-btn jd-btn--secondary"
            aria-label="纸面设置"
            aria-description={templateNotice ? "含 ATS 提示" : undefined}
            aria-expanded={optionsOpen}
            aria-controls={optionsId}
            onClick={() => {
              if (!optionsOpen) setChecksOpen(false);
              setOptionsOpen(!optionsOpen);
            }}
          >
            <WorkIcon name="settings" /><span>设置</span>
            {templateNotice ? <span className="resume-preview-ats-label" aria-hidden="true">ATS</span> : null}
          </button>
          <div className="resume-preview-options" id={optionsId}>
            <div className="resume-preview-settings" role="group" aria-label="纸面设置">
              <label>
                模板预览
                <SelectField
                  aria-label="模板预览"
                  className="rounded-[var(--radius-sm)] border border-hairline bg-surface px-1.5 py-1"
                  value={resolveTemplateId(presentation.templateId)}
                  onChange={event => { setProofPageReturn(null); setPreviewTemplateId(event.target.value); }}
                >
                  {TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </SelectField>
              </label>
              <label>
                纸张
                <SelectField
                  className="rounded-[var(--radius-sm)] border border-hairline bg-surface px-1.5 py-1"
                  value={previewPaper ?? resume.presentation.paper}
                  onChange={event => { setProofPageReturn(null); setPreviewPaper(event.target.value as "A4" | "Letter"); }}
                >
                  {(["A4", "Letter"] as const).map((paper) => (
                    <option
                      key={paper}
                      value={paper}
                      disabled={template ? !template.supportedPaper.includes(paper) : false}
                    >
                      {paper}
                      {template && !template.supportedPaper.includes(paper) ? "（不支持）" : ""}
                    </option>
                  ))}
                </SelectField>
              </label>
              <label title="密度只在模板安全范围内调整字号与页边距">
                密度
                <SelectField
                  aria-label="密度"
                  className="rounded-[var(--radius-sm)] border border-hairline bg-surface px-1.5 py-1"
                  value={densityMode}
                  onChange={event => { setProofPageReturn(null); setPreviewDensity(event.target.value as DensityMode); }}
                >
                  <option value="auto">自动{currentLayout ? `（当前：${densityLabel(currentLayout.resolvedDensity)}）` : ""}</option>
                  <option value="relaxed">舒展</option>
                  <option value="standard">标准</option>
                  <option value="compact">紧凑</option>
                </SelectField>
              </label>
            </div>
            <div className="resume-preview-observation" role="group" aria-label="观察纸面">
              <div role="group" aria-label="缩放" className="flex gap-1">
                {(
                  [
                    ["fit", viewingTextPaper ? "适合整页" : "适宽"],
                    ["actual", "实际大小"],
                    [0.75, "75%"],
                    [1.5, "150%"],
                  ] as [Zoom, string][]
                ).map(([value, label]) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={zoom === value}
                    className={`rounded-[var(--radius-sm)] border px-2 py-1 ${
                      zoom === value ? "border-accent font-semibold" : "border-hairline text-ink-soft"
                    }`}
                    onClick={() => changeZoom(value)}
                  >
                    {value === "fit" ? <>
                      <span className="resume-preview-wide-fit-label">{label}</span>
                      <span className="resume-preview-compact-fit-label">适合整页</span>
                    </> : label}
                  </button>
                ))}
              </div>
              <button type="button" className="jd-btn jd-btn--secondary" aria-pressed={pan.hand} onClick={() => pan.setHand(!pan.hand)}>手形平移</button>
              <button type="button" className="jd-btn jd-btn--secondary" onClick={() => { pan.setHand(false); setZoom("fit"); scrollRef.current?.scrollTo({ top: 0, left: 0 }); }}>重置视图</button>
            </div>
            <div className="resume-preview-option-notes">
              {temporarySettings.length ? (
                <p className="bg-surface px-6 py-2 text-xs text-ink-soft">
                  临时预览 · {temporarySettings.join(" · ")}。要应用这些样式，请返回编辑器。
                </p>
              ) : null}
              {template ? (
                <details className="resume-preview-template-details border-t border-hairline py-1.5 text-xs text-ink-soft">
                  <summary className="cursor-pointer">版式说明</summary>
                  <p className="mt-1 mb-0.5" data-testid="template-meta">{templateMetaLine(template)} — {template.fitNote}</p>
                </details>
              ) : null}
              {templateNotice ? (
                <p className="border-t border-hairline px-6 py-2 text-xs text-[var(--warning)]" role="status">
                  ATS 提示：{templateNotice}
                </p>
              ) : null}
            </div>
          </div>
          <div className="resume-preview-paging">
            <div className="flex items-center gap-1" role="group" aria-label="页面导航">
              <button
                type="button"
                className="resume-preview-page-button rounded-[var(--radius-sm)] border border-hairline px-2 py-1"
                aria-label="上一页"
                disabled={currentPage <= 1}
                onClick={() => goToPage(currentPage - 1)}
              >
                <span className="resume-preview-page-word" aria-hidden="true">上一页</span>
                <span className="resume-preview-page-arrow"><WorkIcon name="left" /></span>
              </button>
              <span className="tabular-nums" data-testid="page-indicator">
                <span className="resume-preview-page-unit">第 </span>{currentPage} / {pageCount}<span className="resume-preview-page-unit"> 页</span>
              </span>
              <button
                type="button"
                className="resume-preview-page-button rounded-[var(--radius-sm)] border border-hairline px-2 py-1"
                aria-label="下一页"
                disabled={currentPage >= pageCount}
                onClick={() => goToPage(currentPage + 1)}
              >
                <span className="resume-preview-page-word" aria-hidden="true">下一页</span>
                <span className="resume-preview-page-arrow"><WorkIcon name="right" /></span>
              </button>
            </div>
            <button type="button" className="jd-btn jd-btn--secondary" aria-expanded={checksOpen} onClick={() => { setOptionsOpen(false); setChecksOpen(value => !value); }}>
              {viewingTextPaper ? "返回 PDF 文字" : "版式检查"}
            </button>
          </div>
        </div>
        {!sourceNotice && issueSummary.hasBlocking ? (
          <p className="text-xs text-[var(--danger)]" role="status">
            {issueSummary.blocking} 项阻断问题待处理，暂不可导出
          </p>
        ) : null}
      </header>

      {sourceNotice && (
        <div className="resume-preview-proof-selection no-print" role="group" aria-label="预览更新">
          <span role="alert">{sourceNotice === "error"
            ? "无法载入最新稿，请重试。"
            : "本地稿件已更新。载入最新稿后可继续校样或下载。"}</span>
          <button type="button" className="jd-btn jd-btn--secondary" disabled={sourceNotice === "loading"} onClick={() => void reloadPreviewSource()}>
            {sourceNotice === "loading" ? "正在载入…" : "载入最新稿"}
          </button>
        </div>
      )}
      {requestedPaperUnsupported && template ? (
        <p className="no-print border-b border-hairline px-6 py-2 text-xs text-[var(--warning)]">
          {template.name} 仅支持 {template.supportedPaper.join("/")}，已按 {presentation.paper} 渲染。
        </p>
      ) : null}
      {selectedIssue && !checksOpen ? (
        <div className="resume-preview-proof-selection no-print">
          <span role="status">{selectedIssue.page ? `第 ${selectedIssue.page} 页 · ` : ""}{selectedIssue.message}</span>
          <Link href={proofEditorHref(resume.meta, selectedRepair, overrides)} className="jd-btn jd-btn--secondary">
            {selectedRepair ? "到编辑器处理" : "返回编辑器"}
          </Link>
        </div>
      ) : null}

      <div className="resume-preview-body" data-checks-open={checksOpen} data-checks-view={checksOpen ? checksView : undefined}
        onPointerDown={optionsOpen ? () => setOptionsOpen(false) : undefined}>
        <div
          ref={scrollRef}
          {...pan.handlers}
          data-hand={pan.hand}
          data-panning={pan.panning}
          onScroll={handleScroll}
          className="rs2-preview-stage resume-preview-scroll bg-[var(--paper)] print-area"
          role="region"
          aria-label="预览滚动区"
          tabIndex={0}
        >
          <div ref={stageRef} className="rs2-paper-canvas">
            <ZoomedSheets model={model} scale={scale} measurementScale={1} densityMode={densityMode} onLayout={handleLayout} />
          </div>
        </div>

        {checksOpen || proofPageReturn ? <aside ref={checksRef} hidden={!checksOpen} tabIndex={-1} className="resume-preview-checks no-print border-t border-hairline px-4 py-4 lg:border-t-0 lg:border-l" aria-label="布局检查">
          <div className="resume-preview-check-views" role="group" aria-label="校样视图">
            <button type="button" className="jd-btn jd-btn--secondary" aria-pressed={checksView === "issues"} onClick={() => switchChecksView("issues")}>版式问题</button>
            <button type="button" className="jd-btn jd-btn--secondary" aria-pressed={checksView === "text"} onClick={() => switchChecksView("text")}>PDF 文字</button>
          </div>
          {checksView === "text" ? (
            <PdfProofText pages={proof?.pages ?? null} ready={!!pdfKey && !exporting} pending={reading}
              error={readError?.inputKey === pdfInputKey ? readError.message : null} onRead={() => void runPdf("read")} onLocatePage={locateTextPage} />
          ) : sourceNotice ? null : allIssues.length === 0 ? (
            <p className="mt-2 text-xs text-ink-soft" role="status">{currentLayout?.error ?? (paperReady ? "未发现问题。" : "正在检查当前纸面…")}</p>
          ) : (
            <ul className="rs2-proof-list mt-2">
              {allIssues.map(issue => {
                const repair = repairForIssue(issue);
                return (
                  <li key={issue.issueId} data-active={issue === selectedIssue || undefined}>
                    <span className="rs2-proof-severity" data-blocking={issue.severity === "blocking" || undefined}>{issue.severity === "blocking" ? "阻断" : "提示"}</span>
                    {issue.page ? <span className="rs2-proof-page">第 {issue.page} 页</span> : null}
                    <p>{issue.message}</p>
                    <div className="rs2-proof-actions">
                      <button type="button" className="jd-btn jd-btn--secondary" disabled={!paperReady} aria-pressed={issue === selectedIssue} onClick={() => locateIssue(issue)}>定位到纸面</button>
                      <Link href={proofEditorHref(resume.meta, repair, overrides)} className="jd-btn jd-btn--secondary">
                        {repair ? "到编辑器处理" : "返回编辑器"}
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside> : null}
      </div>

      {exportRecordError ? <p className="jd-alert" data-tone="warning" role="status">{exportRecordError}</p> : null}

      <PdfExportDialog
        open={exportOpen}
        ready={!!pdfKey && !reading}
        pending={exporting}
        error={exportError ?? currentLayout?.error ?? null}
        fileName={fileName}
        paper={pdfKey && currentLayout ? { template: template?.name ?? model.templateId, size: model.paper, pages: currentLayout.pageCount } : undefined}
        warnings={allIssues.filter(issue => issue.severity !== "blocking")}
        onFileName={setFileName}
        onConfirm={() => void runPdf("download")}
        onClose={() => { if (!exporting) setExportOpen(false); }}
      />
    </div>
  );
}

function densityLabel(density: DensityMode): string {
  if (density === "auto") return "自动";
  return density === "relaxed" ? "舒展" : density === "compact" ? "紧凑" : "标准";
}
