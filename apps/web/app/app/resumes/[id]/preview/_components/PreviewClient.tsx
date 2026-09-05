"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { Resume } from "@jdlens/contract-client/generated";
import { analyzeLayout, buildLayoutFlow, summarizeLayoutIssues } from "@jdlens/domain";
import { getBusinessGateway } from "../../../../_lib/runtime";
import {
  TEMPLATES,
  atsRiskNotice,
  getTemplate,
  templateMetaLine,
} from "../../../../_lib/templates";
import { buildRenderModel } from "../../../../_lib/render/model";
import {
  defaultExportFileName,
  finalizeExportFileName,
} from "../../../../_lib/pdf/filename";
import { ResumePaper } from "../../../../_components/ResumePaper";
import { Dialog } from "../../../../_components/Dialog";

const MM_TO_PX = 96 / 25.4;
const PAGE_HEIGHT_MM = { A4: 297, Letter: 279.4 } as const;

type Zoom = "fit" | "actual" | number;

/**
 * Preview & PDF export (F05). Same render model as the editor drives both
 * the DOM preview and the browser-side PDF generator (embedded local Noto
 * Sans SC subsets, zero network). Export is gated by the layout checker:
 * blocking issues disable export; warnings are listed with reasons and the
 * user may continue explicitly. Filename defaults to 姓名-目标岗位-公司-日期
 * and stays editable.
 */
export function PreviewClient() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const gatewayRef = useRef(getBusinessGateway());

  const [resume, setResume] = useState<Resume | null>(null);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "not-found" | "error">("loading");
  const [zoom, setZoom] = useState<Zoom>("fit");
  const [previewTemplateId, setPreviewTemplateId] = useState<string | null>(null);
  const [previewPaper, setPreviewPaper] = useState<"A4" | "Letter" | null>(null);
  const [pageCount, setPageCount] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const measureRef = useRef<HTMLDivElement>(null);

  // ---- export state ----
  const [exportOpen, setExportOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    // M3（F09）：预览同时服务母版与定向变体——两个集合共用同一渲染模型。
    void (async () => {
      try {
        const entity =
          (await gatewayRef.current.get("resumes", id)) ??
          (await gatewayRef.current.get("resumeVariants", id));
        if (cancelled) return;
        if (!entity) setLoadState("not-found");
        else {
          setResume(entity as unknown as Resume);
          setLoadState("ready");
        }
      } catch {
        if (!cancelled) setLoadState("error");
      }
    })();
    return () => {
      cancelled = true;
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

  // Estimated pagination from the domain layout flow (honest estimate; the
  // real page breaks are computed by the browser at print time).
  useEffect(() => {
    if (!resume || !presentation) return;
    const flow = buildLayoutFlow(resume.content, presentation);
    const basicsLines = 6; // header block estimate
    const total = flow.reduce((sum, node) => sum + node.lines, basicsLines);
    const perPage = presentation.paper === "Letter" ? 44 : 46;
    setPageCount(Math.max(1, Math.ceil(total / perPage)));
  }, [resume, presentation]);

  const issues = useMemo(
    () => (resume && presentation ? analyzeLayout(resume.content, presentation) : []),
    [resume, presentation],
  );
  const issueSummary = useMemo(() => summarizeLayoutIssues(issues), [issues]);

  const template = presentation ? getTemplate(presentation.templateId) : undefined;
  const templateNotice = template ? atsRiskNotice(template) : null;
  const requestedPaperUnsupported =
    resume && presentation && (previewPaper ?? resume.presentation.paper) !== presentation.paper;

  const goToPage = (page: number) => {
    const container = scrollRef.current;
    if (!container || !presentation) return;
    setCurrentPage(page);
    const scale = measureRef.current
      ? measureRef.current.clientWidth / (PAPER_WIDTH_MM[presentation.paper as "A4" | "Letter"] * MM_TO_PX)
      : 1;
    container.scrollTo({
      top: (page - 1) * PAGE_HEIGHT_MM[presentation.paper as "A4" | "Letter"] * MM_TO_PX * scale,
      behavior: "smooth",
    });
  };

  // 打开导出对话框：预填安全默认文件名（定向变体尽力取 JD 公司名）。
  const openExport = () => {
    if (!resume) return;
    setExportError(null);
    const base = {
      fullName: resume.content.basics.fullName,
      targetRole: (resume as { targetRoles?: string[] }).targetRoles?.[0],
    };
    setFileName(defaultExportFileName(base));
    setExportOpen(true);
    const targetJdId = (resume as { targetJdId?: string }).targetJdId;
    if (targetJdId) {
      void gatewayRef.current
        .get("jds", targetJdId)
        .then((jd) => {
          const company = (jd as { company?: string } | null)?.company;
          if (company) {
            setFileName((current) =>
              current === defaultExportFileName(base)
                ? defaultExportFileName({ ...base, company })
                : current,
            );
          }
        })
        .catch(() => {});
    }
  };

  // 浏览器端生成真实 PDF：本地字体子集嵌入，导出失败不清空任何状态。
  const runExport = async () => {
    if (!resume || !model || !presentation) return;
    setExporting(true);
    setExportError(null);
    try {
      const { generateResumePdf, downloadPdf } = await import("../../../../_lib/pdf/export");
      const accent = presentation.appearance["accentColor"];
      const bytes = await generateResumePdf(model, {
        accentColor: typeof accent === "string" ? accent : null,
      });
      downloadPdf(bytes, finalizeExportFileName(fileName, resume.name || "resume"));
      setExportOpen(false);
    } catch (cause) {
      setExportError(cause instanceof Error ? cause.message : "PDF 生成失败，请重试。");
    } finally {
      setExporting(false);
    }
  };

  if (loadState === "loading") {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10" aria-busy="true">
        <span className="jd-skeleton h-8 w-64" />
        <span className="jd-skeleton mt-8 h-96 w-full" />
      </div>
    );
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
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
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
              value={presentation.templateId}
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
          <div className="flex items-center gap-1" aria-label="页面导航">
            <button
              type="button"
              className="rounded-[var(--radius-sm)] border border-hairline px-2 py-1"
              disabled={currentPage <= 1}
              onClick={() => goToPage(currentPage - 1)}
            >
              上一页
            </button>
            <span className="tabular-nums">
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
            disabled={issueSummary.hasBlocking}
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
      previewPaper !== null ? (
        <p className="no-print border-b border-hairline bg-surface px-6 py-2 text-xs text-ink-soft">
          正在临时预览{previewTemplateId !== null ? "其他模板" : ""}
          {previewPaper !== null ? "其他纸张" : ""}，正文未被修改；要保存模板/纸张请回到编辑器切换。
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

      <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div
          ref={scrollRef}
          className="max-h-[calc(100vh-8rem)] overflow-auto bg-[var(--paper)] px-4 py-6 print-area"
          role="region"
          aria-label="预览滚动区"
          tabIndex={0}
        >
          <PreviewPage model={model} zoom={zoom} pageCount={pageCount} measureRef={measureRef} />
          <p className="no-print mt-3 text-center text-[11px] text-ink-soft">
            分页边界为估算值，实际分页以导出的 PDF 为准。
          </p>
        </div>

        <aside className="no-print border-t border-hairline px-4 py-4 lg:border-t-0 lg:border-l" aria-label="布局检查">
          <h2 className="text-sm font-semibold">布局检查</h2>
          {issues.length === 0 ? (
            <p className="mt-2 text-xs text-ink-soft">未发现问题。</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {issues.map((issue) => (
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
        </aside>
      </div>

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
              {issues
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

const PAPER_WIDTH_MM = { A4: 210, Letter: 215.9 } as const;

function PreviewPage({
  model,
  zoom,
  pageCount,
  measureRef,
}: {
  model: ReturnType<typeof buildRenderModel>;
  zoom: Zoom;
  pageCount: number;
  measureRef: React.RefObject<HTMLDivElement | null>;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = useState(1);

  useEffect(() => {
    if (zoom !== "fit") return;
    const container = containerRef.current;
    if (!container) return;
    const update = () => {
      setFitScale(Math.min(1, container.clientWidth / (PAPER_WIDTH_MM[model.paper] * MM_TO_PX)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, [zoom, model.paper]);

  const scale = zoom === "fit" ? fitScale : zoom === "actual" ? 1 : zoom;
  const pageHeightPx = PAGE_HEIGHT_MM[model.paper] * MM_TO_PX * scale;
  const pageWidthPx = PAPER_WIDTH_MM[model.paper] * MM_TO_PX * scale;

  // transform 不改变布局盒：测量内容实际高度，手动设置占位高度
  const pageRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState(0);
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    const update = () => setContentHeight(page.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(page);
    return () => observer.disconnect();
  }, [model]);

  return (
    <div ref={containerRef} className="flex justify-center">
      <div
        ref={measureRef}
        className="resume-zoom-outer relative"
        style={{ width: pageWidthPx, height: contentHeight * scale }}
      >
        <div
          className="resume-zoom absolute left-0 top-0"
          style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}
        >
          <div ref={pageRef}>
            <ResumePaper model={model} mode="flow" className="shadow-[var(--shadow-popover)]" />
          </div>
        </div>
        {/* 估算分页边界标记 */}
        {Array.from({ length: pageCount - 1 }, (_, index) => (
          <div
            key={index}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[var(--info)]"
            style={{ top: pageHeightPx * (index + 1) }}
          />
        ))}
      </div>
    </div>
  );
}
