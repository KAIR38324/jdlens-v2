"use client";

import { Component, type ReactNode } from "react";
import type { ResumeContent, ResumePresentation } from "@jdlens/contract-client/generated";
import { buildRenderModel } from "../_lib/render/model";
import { PAPER_MM, ResumePaper } from "./ResumePaper";
import { usePaperFonts } from "../_lib/render/paper-fonts";

/**
 * Real template thumbnail for library cards (F04: 真实缩略预览). Rendering
 * failures degrade to a structured summary — never a broken image.
 */
export function ResumeThumbnail({
  content,
  presentation,
  scale = 0.24,
}: {
  content: ResumeContent;
  presentation: Pick<ResumePresentation, "templateId" | "paper" | "sectionOrder" | "hiddenSections"> & Partial<Pick<ResumePresentation, "appearance">>;
  scale?: number;
}) {
  const model = buildRenderModel(content, presentation);
  const fonts = usePaperFonts(model);
  if (fonts.error) return <StructuredSummary content={content} />;
  if (!fonts.ready) {
    const paper = PAPER_MM[model.paper];
    return <div aria-hidden="true" className="bg-surface" style={{
      width: `${paper.width * scale}mm`, height: `${paper.height * scale}mm`,
    }} />;
  }
  return (
    <ThumbnailBoundary fallback={<StructuredSummary content={content} />}>
      <ResumePaper model={model} scale={scale} />
    </ThumbnailBoundary>
  );
}

/** Structured fallback when template rendering throws (F04: 不显示破图). */
function StructuredSummary({ content }: { content: ResumeContent }) {
  const counts: [string, number][] = [
    ["工作", content.work.length],
    ["项目", content.projects.length],
    ["教育", content.education.length],
    ["技能", content.skills.length],
    ["证书", content.certifications?.length ?? 0],
    ["获奖", content.awards?.length ?? 0],
    ["语言", content.languages?.length ?? 0],
  ];
  return (
    <div className="flex h-full flex-col justify-center gap-1 bg-surface px-4 text-xs text-ink-soft">
      <p className="font-medium text-ink">{content.basics.fullName || "（未命名）"}</p>
      {counts
        .filter(([, count]) => count > 0)
        .map(([label, count]) => (
          <p key={label}>
            {label} {count} 条
          </p>
        ))}
      <p className="mt-1 text-[10px]">（缩略预览不可用，显示结构化摘要）</p>
    </div>
  );
}

class ThumbnailBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
