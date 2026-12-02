"use client";

/**
 * 纸张缩放包装：transform 只改变观察尺寸，不改变排版事实与 PDF 结果。
 * 外层占位高度跟随内容实测（缩放不改变布局盒）。
 */

import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { PaginatedPaper, type DensityMode, type PaperLayoutInfo } from "./PaginatedPaper";
import type { RenderModel } from "../_lib/render/model";

const MM_TO_PX = 96 / 25.4;
const PAPER_SIZE_MM = {
  A4: { width: 210, height: 297 },
  Letter: { width: 215.9, height: 279.4 },
} as const;

export function paperSizeInPixels(paper: RenderModel["paper"]) {
  const { width, height } = PAPER_SIZE_MM[paper];
  return { width: width * MM_TO_PX, height: height * MM_TO_PX };
}

export function ZoomedSheets({
  model,
  scale,
  densityMode = model.appearance?.density ?? "auto",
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
  const [innerHeight, setInnerHeight] = useState(0);

  useEffect(() => {
    const el = innerRef.current;
    if (!el) return;
    const update = () => setInnerHeight(el.offsetHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [model, densityMode]);

  const { width: pageWidthPx } = paperSizeInPixels(model.paper);
  const measurementUnscale = (measurementScale ?? scale) / scale;
  const zoomStyle = {
    transform: `scale(${scale})`,
    transformOrigin: "top left",
    "--jdlens-zoom-unscale": String(measurementUnscale),
  } as CSSProperties;

  return (
    <div className="resume-zoom-outer relative" style={{ width: pageWidthPx * scale, height: innerHeight * scale }}>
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
