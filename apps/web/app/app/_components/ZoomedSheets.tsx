"use client";

/**
 * 纸张缩放包装：transform 只改变观察尺寸，不改变排版事实与 PDF 结果。
 * 外层占位高度跟随内容实测（缩放不改变布局盒）。
 */

import type { CSSProperties } from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { PaginatedPaper, type DensityMode, type PaperLayoutInfo } from "./PaginatedPaper";
import type { RenderModel } from "../_lib/render/model";

const MM_TO_PX = 96 / 25.4;
const PAPER_WIDTH_MM = { A4: 210, Letter: 215.9 } as const;
const PAPER_HEIGHT_MM = { A4: 297, Letter: 279.4 } as const;

export function ZoomedSheets({
  model,
  scale,
  densityMode = "auto",
  measurementScale,
  onLayout,
  className = "",
}: {
  model: RenderModel;
  scale: number;
  densityMode?: DensityMode;
  onLayout?: (info: PaperLayoutInfo) => void;
  className?: string;
  /** Scale used by the hidden measurement tree; defaults to visual scale for existing callers. */
  measurementScale?: number;
}) {
  const innerRef = useRef<HTMLDivElement>(null);
  // A cold/SSR render already reserves a full sheet; measuring never starts at zero.
  const [measuredHeight, setMeasuredHeight] = useState<{ paper: string; height: number } | null>(null);
  const pageHeightPx = PAPER_HEIGHT_MM[model.paper] * MM_TO_PX;
  const innerHeight = measuredHeight?.paper === model.paper
    ? Math.max(pageHeightPx, measuredHeight.height) : pageHeightPx;

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const update = () => {
      const height = Math.max(pageHeightPx, el.offsetHeight);
      setMeasuredHeight((previous) => previous?.paper === model.paper && previous.height === height
        ? previous : { paper: model.paper, height });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [model.paper, pageHeightPx]);

  const pageWidthPx = PAPER_WIDTH_MM[model.paper as "A4" | "Letter"] * MM_TO_PX;
  const measurementUnscale = (measurementScale ?? scale) / scale;
  const zoomStyle = {
    transform: `scale(${scale})`,
    transformOrigin: "top left",
    "--jdlens-zoom-unscale": String(measurementUnscale),
  } as CSSProperties;

  return (
    <div className="resume-zoom-outer relative shrink-0" style={{ width: pageWidthPx * scale, height: innerHeight * scale }}>
      <div
        ref={innerRef}
        className="resume-zoom absolute left-0 top-0"
        style={zoomStyle}
      >
        <PaginatedPaper model={model} densityMode={densityMode} onLayout={onLayout} className={className} />
      </div>
    </div>
  );
}
