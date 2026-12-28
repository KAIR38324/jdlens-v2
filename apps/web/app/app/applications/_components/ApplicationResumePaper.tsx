"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Application } from "@jdlens/contract-client/generated/current";
import { Dialog } from "../../_components/Dialog";
import { isPaperLayoutReady, type PaperLayoutInfo } from "../../_components/PaginatedPaper";
import { paperSizeInPixels, ZoomedSheets } from "../../_components/ZoomedSheets";
import { finalizeExportFileName } from "../../_lib/pdf/filename";
import { buildRenderModel } from "../../_lib/render/model";
import { getTemplate } from "../../_lib/templates";
import { formatDateTime } from "../_lib/view-config";

type ResumeSnapshot = NonNullable<Application["customResumeSnapshot"]>;

export function ApplicationResumePaper({ snapshot }: { snapshot: ResumeSnapshot }) {
  const [opened, setOpened] = useState<ResumeSnapshot>();
  return (
    <>
      <button type="button" className="jd-btn jd-btn--secondary px-2 py-1 text-sm" onClick={() => setOpened(snapshot)}>
        查看投递稿
      </button>
      {opened && <ApplicationResumePaperDialog snapshot={opened} onClose={() => setOpened(undefined)} />}
    </>
  );
}

function ApplicationResumePaperDialog({
  snapshot,
  onClose,
}: {
  snapshot: ResumeSnapshot;
  onClose: () => void;
}) {
  const { name, content, presentation } = snapshot.resume;
  const model = useMemo(() => buildRenderModel(content, presentation), [content, presentation]);
  const viewportRef = useRef<HTMLDivElement>(null);
  const paperRootRef = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);
  const [width, setWidth] = useState(0);
  const [actualSize, setActualSize] = useState(false);
  const [layout, setLayout] = useState<PaperLayoutInfo | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const ready = isPaperLayoutReady(layout);
  const blockingIssue = layout?.issues.find(issue => issue.severity === "blocking");
  const paperWidth = paperSizeInPixels(model.paper).width;
  const scale = actualSize ? 1 : Math.min(1, Math.max(0.1, (width - 16) / paperWidth));

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const measure = () => setWidth(viewport.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  async function exportPaper() {
    const root = paperRootRef.current;
    if (!root || !ready || blockingIssue || inFlight.current) return;
    inFlight.current = true;
    setExporting(true);
    setExportError("");
    const isCurrent = () => root.isConnected;
    try {
      const { generateResumePdf, downloadPdf } = await import("../../_lib/pdf/export");
      const bytes = await generateResumePdf(model, { preview: { root, isCurrent } });
      if (isCurrent()) downloadPdf(bytes, finalizeExportFileName(`${name}-投递快照`, "投递快照"));
    } catch (error) {
      if (isCurrent()) setExportError(error instanceof Error ? error.message : "PDF 生成失败，请重试。");
    } finally {
      inFlight.current = false;
      if (isCurrent()) setExporting(false);
    }
  }

  return (
    <Dialog open title="投递稿" wide="workspace" onClose={onClose} footer={
      <>
        <button type="button" className="jd-btn jd-btn--secondary" onClick={onClose}>返回投递详情</button>
        <button
          type="button"
          className="jd-btn jd-btn--primary"
          disabled={!ready || !!blockingIssue || exporting}
          onClick={() => void exportPaper()}
        >
          {exporting ? "正在生成 PDF…" : "下载投递稿 PDF"}
        </button>
      </>
    }>
      <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="break-words font-medium">{name}</p>
          <p className="text-xs text-ink-soft">
            {[formatDateTime(snapshot.capturedAt), getTemplate(model.templateId)?.name, model.paper, ready && layout && `${layout.pageCount} 页`].filter(Boolean).join(" · ")}
          </p>
        </div>
        <button
          type="button"
          className="jd-btn jd-btn--secondary px-2 py-1 text-xs"
          onClick={() => {
            if (actualSize && viewportRef.current) viewportRef.current.scrollLeft = 0;
            setActualSize(size => !size);
          }}
        >
          {actualSize ? "适合宽度" : "实际大小"}
        </button>
      </div>
      {exportError || layout?.error || blockingIssue ? (
        <p role="alert" className="mb-2 shrink-0 text-[var(--danger)]">{exportError || layout?.error || blockingIssue?.message}</p>
      ) : null}
      {!ready && !layout?.error ? <p role="status" className="mb-2 shrink-0 text-ink-soft">正在排版…</p> : null}
      <div
        ref={viewportRef}
        role="region"
        aria-label="投递稿纸面"
        aria-busy={!ready && !layout?.error}
        tabIndex={0}
        className="min-h-0 min-w-0 flex-1 overflow-auto overscroll-contain rounded-md border border-hairline bg-paper"
      >
        <div ref={paperRootRef} className="mx-auto w-max p-2">
          {/* Measure the actual viewport first. A provisional ten-percent
              page would be laid out twice and could disappear under a tap. */}
          {width > 0 && <ZoomedSheets model={model} scale={scale} measurementScale={1} onLayout={setLayout} className="shadow-sm" />}
        </div>
      </div>
    </Dialog>
  );
}
