"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { WizardDraft } from "@jdlens/contract-client/generated";
import { defaultSectionOrder } from "@jdlens/domain";
import { SAMPLE_PRESENTATION, sampleResumeContent } from "../../../../_lib/sample-resume";
import { paperSizeInPixels, ZoomedSheets } from "../../../_components/ZoomedSheets";
import { buildRenderModel, type RenderModel } from "../../../_lib/render/model";
import { getTemplate } from "../../../_lib/templates";

const PREVIEW_MAX_HEIGHT = "min(64dvh, 36rem)";

function hasPreviewContent(model: RenderModel): boolean {
  const basics = [model.fullName, model.headline, model.summary, ...model.contact, ...model.targetRoles];
  if (basics.some((value) => value.trim().length > 0)) return true;

  return model.sections.some(({ entries }) =>
    entries.some(({ title, subtitle, dateRange, bullets, keywords }) =>
      Boolean(title.trim() || subtitle?.trim() || dateRange || bullets.length || keywords.length),
    ),
  );
}

export function WizardResumePreview({
  draft: { content, paper, templateId },
  className = "",
}: {
  draft: WizardDraft;
  className?: string;
}) {
  const headingId = useId();
  const pageWidthRef = useRef<HTMLDivElement>(null);
  const [availableWidth, setAvailableWidth] = useState(0);
  const { model, sample } = useMemo(() => {
    const draftModel = buildRenderModel(content, {
      templateId,
      paper,
      sectionOrder: defaultSectionOrder(content),
      hiddenSections: [],
    });
    if (hasPreviewContent(draftModel)) return { model: draftModel, sample: false };

    return {
      model: buildRenderModel(sampleResumeContent(), { ...SAMPLE_PRESENTATION, templateId, paper }),
      sample: true,
    };
  }, [content, paper, templateId]);

  useEffect(() => {
    const frame = pageWidthRef.current;
    if (!frame) return;
    const fit = () => setAvailableWidth(frame.clientWidth);
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const paperSize = paperSizeInPixels(model.paper);
  const scale = availableWidth > 0 ? Math.min(1, availableWidth / paperSize.width) : 0.34;
  const firstPageWidth = `calc((${PREVIEW_MAX_HEIGHT} - 2.5rem - 2px) * ${paperSize.width / paperSize.height})`;
  const templateName = getTemplate(model.templateId)?.name ?? model.templateId;

  return (
    <section aria-labelledby={headingId} className={`min-w-0 overflow-hidden rounded-xl border border-hairline bg-surface shadow-sm ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-hairline px-4 py-3 sm:px-5">
        <div>
          <h3 id={headingId} className="text-base font-semibold">简历预览</h3>
          <p className="mt-0.5 text-xs text-ink-soft" aria-live="polite">{templateName} · {model.paper}</p>
        </div>
        <span className="rounded-full border border-hairline bg-paper px-2.5 py-1 text-xs text-ink-soft">
          {sample ? "版式示例" : "当前草稿"}
        </span>
      </header>
      <div
        role="region"
        aria-label="简历纸张"
        tabIndex={0}
        className="overflow-x-hidden overflow-y-auto bg-[#e8edf2] p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent sm:p-5"
        style={{ maxHeight: PREVIEW_MAX_HEIGHT }}
      >
        <div ref={pageWidthRef} className="mx-auto flex w-full justify-center" style={{ maxWidth: firstPageWidth }}>
          <ZoomedSheets model={model} scale={scale} measurementScale={1} className="shadow-xl shadow-slate-950/15 ring-1 ring-black/10" />
        </div>
      </div>
    </section>
  );
}
