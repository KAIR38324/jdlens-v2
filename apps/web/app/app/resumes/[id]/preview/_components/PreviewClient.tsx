"use client";

import { PageSkeleton } from "../../../../_components/PageSkeleton";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { LayoutIssue } from "@jdlens/contract-client/generated";
import { analyzeLayout, summarizeLayoutIssues } from "@jdlens/domain";
import { loadResumeAsset, recordResumeAssetExport, type ResumeAsset, type ResumeAssetData } from "../../../_lib/resume-asset";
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
import { type DensityMode, type PaperLayoutInfo } from "../../../../_components/PaginatedPaper";
import { ZoomedSheets } from "../../../../_components/ZoomedSheets";
import { Dialog } from "../../../../_components/Dialog";
import { normalizeAppearance } from "../../../../_lib/render/appearance";
import { usePreviewPan } from "../../../../_components/usePreviewPan";

const MM_TO_PX = 96 / 25.4;
const PAPER_WIDTH_MM = { A4: 210, Letter: 215.9 } as const;
const PAPER_HEIGHT_MM = { A4: 297, Letter: 279.4 } as const;
const SHEET_GAP_PX = 24;

type Zoom = "fit" | "actual" | number;

/** 分页事实（页数/页码/溢出提示）与内容级版式问题共同构成展示与导出门禁。 */
const CONTENT_ISSUE_TYPES = new Set(["missing-contact", "long-link", "low-contrast"]);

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
  const gatewayRef = useRef(getBusinessGateway());

  const assetRef = useRef<ResumeAsset | null>(null);
  const [exportRecordError, setExportRecordError] = useState<string | null>(null);
  const [resume, setResume] = useState<ResumeAssetData | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "not-found" | "error">("loading");
  const [zoom, setZoom] = useState<Zoom>("fit");
  const [densityMode, setDensityMode] = useState<DensityMode>("auto");
  const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(null);
  const [previewPaper, setPreviewPaper] = useState<"A4" | "Letter" | null>(null);
  const [layout, setLayout] = useState<PaperLayoutInfo | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pan = usePreviewPan(scrollRef);
  const [checksOpen, setChecksOpen] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(1);

  // ---- export state ----
  const [exportOpen, setExportOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const exportAttemptRef = useRef(0);

  useEffect(() => {
    let cancelled = false;
    assetRef.current = null;
    exportAttemptRef.current += 1;
    setExporting(false);
    setExportOpen(false);
    setExportError(null);
    setResume(null);
    setLoadState("loading");
    setPreviewTemplateId(null);
    setPreviewPaper(null);
    setExportRecordError(null);
    // All three collections share the same render model and PDF path.
    void (async () => {
      try {
        const entity = await loadResumeAsset(gatewayRef.current, id);
        if (cancelled) return;
        if (!entity) setLoadState("not-found");
        else {
          assetRef.current = entity;
          setResume(entity.entity);
          setDensityMode(normalizeAppearance(entity.entity.presentation.appearance).density);
          setLoadState("ready");
        }
      } catch {
        if (!cancelled) setLoadState("error");
      }
    })();
    return () => {
      cancelled = true;
      exportAttemptRef.current += 1;
      assetRef.current = null;
    };
  }, [id]);

  const presentation = useMemo(() => {
    if (!resume) return null;
    const templateId = previewTemplateId ?? resume.presentation.templateId;
    const template = getTemplate(templateId);
    const requestedPaper = previewPaper ?? resume.presentation.paper;
    const paper = template && !template.supportedPaper.includes(requestedPaper as "A4" | "Letter")
      ? template.supportedPaper[0]
      : requestedPaper;
    return { ...resume.presentation, templateId, paper };
  }, [resume, previewTemplateId, previewPaper]);

  const model = useMemo(
    () => (resume && presentation ? buildRenderModel(resume.content, presentation) : null),
    [resume, presentation],
  );
  const currentPreviewRef = useRef({ model, densityMode });
  currentPreviewRef.current = { model, densityMode };

  // 内容级提示（与分页无关的静态规则）；分页事实（页数/溢出）来自 PaginatedPaper 的同一次布局。
  const issues = useMemo<LayoutIssue[]>(() => {
    if (!resume || !presentation) return [];
    const contentIssues = analyzeLayout(resume.content, presentation)
      .filter((issue) => CONTENT_ISSUE_TYPES.has(issue.type))
      .map((issue) => ({ ...issue, message: issue.message }));
    return contentIssues as LayoutIssue[];
  }, [resume, presentation]);

  const paginationIssues = useMemo(() => {
    return (layout?.issues ?? []).map((issue) => ({
      issueId: `pg-${issue.page}-${issue.fieldPath}`,
      type: issue.type,
      severity: issue.severity,
      fieldPath: issue.fieldPath,
      message: `${issue.message}（第 ${issue.page} 页）`,
    }));
  }, [layout]);

  const allIssues = useMemo(
    () => [...issues, ...paginationIssues],
    [issues, paginationIssues],
  );
  const issueSummary = useMemo(() => summarizeLayoutIssues(allIssues), [allIssues]);
  const pageCount = layout?.pageCount ?? 1;

  const template = presentation ? getTemplate(presentation.templateId) : undefined;
  const templateNotice = template ? atsRiskNotice(template) : null;
  const requestedPaperUnsupported =
    resume && presentation && (previewPaper ?? resume.presentation.paper) !== presentation.paper;

  // 适宽：跟随舞台宽度（缩放只改观察尺寸，不改排版与 PDF）。
  useEffect(() => {
    if (zoom !== "fit") return;
    const stage = scrollRef.current;
    if (!stage) return;
    const update = () => {
      setFitScale(Math.min(1, Math.max(.1, (stage.clientWidth - 40) / (PAPER_WIDTH_MM[model?.paper ?? "A4"] * MM_TO_PX))));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [zoom, model?.paper]);

  const scale = zoom === "fit" ? fitScale : zoom === "actual" ? 1 : zoom;
  const sheetHeightPx = (PAPER_HEIGHT_MM[model?.paper ?? "A4"] * MM_TO_PX + SHEET_GAP_PX) * scale;

  const handleScroll = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    const page = Math.round(container.scrollTop / sheetHeightPx) + 1;
    setCurrentPage(Math.min(Math.max(1, page), pageCount));
  }, [sheetHeightPx, pageCount]);

  const goToPage = (page: number) => {
    const container = scrollRef.current;
    if (!container) return;
    const target = Math.min(Math.max(1, page), pageCount);
    setCurrentPage(target);
    container.scrollTo({ top: (target - 1) * sheetHeightPx, behavior: preferredScrollBehavior() });
  };

  const handleLayout = useCallback((info: PaperLayoutInfo) => {
    setLayout(info);
    setCurrentPage((page) => Math.min(Math.max(1, page), Math.max(1, info.pageCount)));
  }, []);

  // 打开导出对话框：预填安全默认文件名（定向变体尽力取 JD 公司名）。
  const openExport = () => {
    const asset = assetRef.current;
    if (!resume || !asset) return;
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

  // 浏览器端生成真实 PDF：本地字体子集嵌入，导出失败不清空任何状态。
  const runExport = async () => {
    const asset = assetRef.current;
    const stage = stageRef.current;
    if (!resume || !model || !presentation || !asset || !stage || exporting) return;
    const attempt = ++exportAttemptRef.current;
    const isCurrent = () => exportAttemptRef.current === attempt && assetRef.current === asset &&
      currentPreviewRef.current.model === model && currentPreviewRef.current.densityMode === densityMode;
    const snapshotModel = structuredClone(model);
    const snapshotFileName = finalizeExportFileName(fileName, resume.name || "resume");
    setExporting(true);
    setExportRecordError(null);
    setExportError(null);
    try {
      const { generateResumePdf, downloadPdf } = await import("../../../../_lib/pdf/export");
      const accent = presentation.appearance["accentColor"];
      const bytes = await generateResumePdf(snapshotModel, {
        accentColor: typeof accent === "string" ? accent : null,
        preview: { root: stage, isCurrent },
      });
      if (!isCurrent()) throw new Error("导出期间简历或排版已改变，请重新导出。");
      downloadPdf(bytes, snapshotFileName);
      setExportOpen(false);
      try {
        const recorded = await recordResumeAssetExport(gatewayRef.current, asset, new Date().toISOString());
        if (assetRef.current === asset && recorded && recorded.status !== "ok") {
          setExportRecordError("PDF 已下载，但导出记录未保存。另一标签的内容不会被覆盖，请重新载入后重试导出。");
        } else if (assetRef.current === asset && recorded?.status === "ok") {
          setResume(recorded.entity);
        }
      } catch {
        if (assetRef.current === asset) setExportRecordError("PDF 已下载，但导出记录保存失败。简历内容仍保留，请稍后重试。");
      }
    } catch (cause) {
      if (exportAttemptRef.current === attempt && assetRef.current === asset) {
        setExportError(cause instanceof Error ? cause.message : "PDF 生成失败，请重试。");
      }
    } finally {
      if (exportAttemptRef.current === attempt) setExporting(false);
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

  return (
    <div className="resume-preview-shell flex flex-col">
      {/* 动态 @page：纸张跟随预览设置；打印内容只有简历正文 */}
      <style>{`@page { size: ${presentation.paper}; margin: 0; }`}</style>

      <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-6 py-3">
        <div className="flex items-center gap-3">
          <Link href={`/app/resumes/${id}/edit`} className="jd-btn jd-btn--secondary px-2 py-1 text-xs">
            ← 返回编辑
          </Link>
          <h1 className="font-display text-lg font-semibold tracking-tight">
            {resume.name} · 预览
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1">
            模板预览
            <select
              aria-label="模板预览"
              className="rounded-[var(--radius-sm)] border border-hairline bg-surface px-1.5 py-1"
              value={resolveTemplateId(presentation.templateId)}
              onChange={(event) => setPreviewTemplateId(event.target.value)}
            >
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-1">
            纸张
            <select
              className="rounded-[var(--radius-sm)] border border-hairline bg-surface px-1.5 py-1"
              value={previewPaper ?? resume.presentation.paper}
              onChange={(event) => setPreviewPaper(event.target.value as "A4" | "Letter")}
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
            </select>
          </label>
          <label className="flex items-center gap-1" title="密度只在模板安全范围内调整字号与页边距，不改动任何事实">
            密度
            <select
              aria-label="密度"
              className="rounded-[var(--radius-sm)] border border-hairline bg-surface px-1.5 py-1"
              value={densityMode}
              onChange={(event) => setDensityMode(event.target.value as DensityMode)}
            >
              <option value="auto">自动{layout ? `（当前：${densityLabel(layout.resolvedDensity)}）` : ""}</option>
              <option value="relaxed">舒展</option>
              <option value="standard">标准</option>
              <option value="compact">紧凑</option>
            </select>
          </label>
          <div role="group" aria-label="缩放" className="flex gap-1">
            {(
              [
                ["fit", "适宽"],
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
                onClick={() => setZoom(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="jd-btn jd-btn--secondary" aria-pressed={pan.hand} onClick={() => pan.setHand(!pan.hand)}>手形平移</button>
          <button type="button" className="jd-btn jd-btn--secondary" onClick={() => { pan.setHand(false); setZoom("fit"); scrollRef.current?.scrollTo({ top: 0, left: 0 }); }}>重置视图</button>
          <button type="button" className="jd-btn jd-btn--secondary" aria-expanded={checksOpen} onClick={() => setChecksOpen(value => !value)}>版式检查</button>
          <div className="flex items-center gap-1" aria-label="页面导航">
            <button
              type="button"
              className="rounded-[var(--radius-sm)] border border-hairline px-2 py-1"
              disabled={currentPage <= 1}
              onClick={() => goToPage(currentPage - 1)}
            >
              上一页
            </button>
            <span className="tabular-nums" data-testid="page-indicator">
              第 {currentPage} / {pageCount} 页
            </span>
            <button
              type="button"
              className="rounded-[var(--radius-sm)] border border-hairline px-2 py-1"
              disabled={currentPage >= pageCount}
              onClick={() => goToPage(currentPage + 1)}
            >
              下一页
            </button>
          </div>
          <button
            type="button"
            className="jd-btn jd-btn--primary px-3 py-1.5"
            onClick={openExport}
            disabled={issueSummary.hasBlocking || !!layout?.error}
            title={
              issueSummary.hasBlocking
                ? `存在 ${issueSummary.blocking} 项阻断问题，请先在编辑器处理后再导出`
                : "导出为 PDF（浏览器本地生成，文本可选择/可搜索）"
            }
          >
            导出 PDF
          </button>
          {issueSummary.hasBlocking ? (
            <span className="text-[var(--danger)]" role="status">
              {issueSummary.blocking} 项阻断问题待处理，暂不可导出
            </span>
          ) : null}
        </div>
      </div>

      {(previewTemplateId !== null && previewTemplateId !== resume.presentation.templateId) ||
      previewPaper !== null ||
      densityMode !== normalizeAppearance(resume.presentation.appearance).density ? (
        <p className="no-print border-b border-hairline bg-surface px-6 py-2 text-xs text-ink-soft">
          正在临时预览{previewTemplateId !== null ? "其他模板" : ""}
          {previewPaper !== null ? "其他纸张" : ""}
          {densityMode !== "auto" ? "手动密度" : ""}，正文未被修改；要保存模板/纸张请回到编辑器切换。
        </p>
      ) : null}
      {requestedPaperUnsupported && template ? (
        <p className="no-print border-b border-hairline px-6 py-2 text-xs text-[var(--warning)]">
          {template.name} 仅支持 {template.supportedPaper.join("/")}，已按 {presentation.paper} 渲染。
        </p>
      ) : null}
      {template ? (
        <p className="no-print border-b border-hairline px-6 py-2 text-xs text-ink-soft" data-testid="template-meta">
          {templateMetaLine(template)} — {template.fitNote}
        </p>
      ) : null}
      {templateNotice ? (
        <p className="no-print border-b border-hairline px-6 py-2 text-xs text-[var(--warning)]" role="status">
          ATS 提示：{templateNotice}
        </p>
      ) : null}

      <div className="resume-preview-body" data-checks-open={checksOpen}>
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

        {checksOpen ? <aside className="resume-preview-checks no-print border-t border-hairline px-4 py-4 lg:border-t-0 lg:border-l" aria-label="布局检查">
          <h2 className="text-sm font-semibold">布局检查</h2>
          {allIssues.length === 0 ? (
            <p className="mt-2 text-xs text-ink-soft">未发现问题。</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {allIssues.map((issue) => (
                <li key={issue.issueId} className="rounded-[var(--radius-sm)] border border-hairline p-2 text-xs">
                  <p>
                    <span
                      className={`mr-1 inline-block rounded-[var(--radius-sm)] border px-1 font-mono text-[10px] ${
                        issue.severity === "blocking"
                          ? "border-[var(--danger)] text-[var(--danger)]"
                          : "border-hairline text-ink-soft"
                      }`}
                    >
                      {issue.severity === "blocking" ? "阻断" : "提示"}
                    </span>
                    {issue.type}
                  </p>
                  <p className="mt-1 leading-relaxed">{issue.message}</p>
                  <p className="mt-1 font-mono text-[10px] text-ink-soft">{issue.fieldPath}</p>
                  <Link
                    href={`/app/resumes/${id}/edit`}
                    className="mt-1 inline-block text-[var(--info)] underline"
                  >
                    到编辑器处理
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside> : null}
      </div>

      {exportRecordError ? <p className="jd-alert" data-tone="warning" role="status">{exportRecordError}</p> : null}

      <Dialog
        open={exportOpen}
        title="导出 PDF"
        onClose={() => {
          if (!exporting) setExportOpen(false);
        }}
        footer={
          <>
            <button
              type="button"
              className="jd-btn jd-btn--secondary"
              onClick={() => setExportOpen(false)}
              disabled={exporting}
            >
              取消
            </button>
            <button
              type="button"
              className="jd-btn jd-btn--primary"
              onClick={() => void runExport()}
              disabled={exporting}
            >
              {exporting ? "正在生成…" : issueSummary.warnings > 0 ? "已知晓，继续导出" : "开始导出"}
            </button>
          </>
        }
      >
        <label className="block text-xs">
          文件名（可编辑）
          <input
            aria-label="导出文件名"
            className="mt-1 w-full rounded-[var(--radius-sm)] border border-hairline bg-surface px-2 py-1.5 text-sm"
            value={fileName}
            onChange={(event) => setFileName(event.target.value)}
            disabled={exporting}
          />
        </label>
        {issueSummary.warnings > 0 ? (
          <div className="mt-3" role="alert">
            <p className="text-xs font-semibold text-[var(--warning)]">
              布局检查发现 {issueSummary.warnings} 项提示（不阻止导出）：
            </p>
            <ul className="mt-1 max-h-40 space-y-1 overflow-auto text-xs text-ink-soft">
              {allIssues
                .filter((issue) => issue.severity !== "blocking")
                .map((issue) => (
                  <li key={issue.issueId}>
                    <span className="font-mono text-[10px]">{issue.type}</span> — {issue.message}
                  </li>
                ))}
            </ul>
          </div>
        ) : (
          <p className="mt-3 text-xs text-ink-soft">布局检查未发现问题。</p>
        )}
        <p className="mt-3 text-xs text-ink-soft">
          PDF 在浏览器本地生成：中文使用内嵌的本地字体子集，文本可选择、可搜索，不产生任何网络上传。
          PDF 使用当前预览的纸张、模板与密度；缩放只改变屏幕观察尺寸。
        </p>
        {exportError ? (
          <p className="mt-3 text-xs text-[var(--danger)]" role="alert">
            {exportError}
          </p>
        ) : null}
      </Dialog>
    </div>
  );
}

function densityLabel(density: "relaxed" | "standard" | "compact"): string {
  return density === "relaxed" ? "舒展" : density === "compact" ? "紧凑" : "标准";
}
