"use client";

/**
 * 纸张缩放包装：transform 只改变观察尺寸，不改变排版事实与 PDF 结果。
 * 外层占位高度跟随内容实测（缩放不改变布局盒）。
 */

import { useEffect, useRef, useState } from "react";
import { PaginatedPaper, type DensityMode, type PaperLayoutInfo } from "./PaginatedPaper";
import type { RenderModel } from "../_lib/render/model";

const MM_TO_PX = 96 / 25.4;
const PAPER_WIDTH_MM = { A4: 210, Letter: 215.9 } as const;

export function ZoomedSheets({
  model,
  scale,
  densityMode = "auto",
  onLayout,
  className = "",
}: {
  model: RenderModel;
  scale: number;
  densityMode?: DensityMode;
  onLayout?: (info: PaperLayoutInfo) => void;
  className?: string;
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

  const pageWidthPx = PAPER_WIDTH_MM[model.paper as "A4" | "Letter"] * MM_TO_PX;

  return (
    <div className="resume-zoom-outer relative" style={{ width: pageWidthPx * scale, height: innerHeight * scale }}>
      <div
        ref={innerRef}
        className="resume-zoom absolute left-0 top-0"
        style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}
      >
        <PaginatedPaper model={model} densityMode={densityMode} onLayout={onLayout} className={className} />
      </div>
    </div>
  );
}
