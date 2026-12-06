"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";
import { paperReadingPosition, scrollPaneInstantly } from "../_lib/render/paper-location";

function positionWithinPaper(offset: number, size: number) {
  return Math.max(0, Math.min(1, offset / size));
}

/** Keep the same reading position on the paper during an explicit zoom. */
export function usePaperZoomAnchor(paneRef: RefObject<HTMLDivElement | null>, scale: number, pagePitch: number, layoutKey: string | null) {
  const pending = useRef<{ layoutKey: string; scale: number; paper: HTMLElement; x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const saved = pending.current;
    if (!saved) return;
    const pane = paneRef.current;
    if (!pane || saved.layoutKey !== layoutKey || !pane.contains(saved.paper)) {
      pending.current = null;
      return;
    }
    if (scale === saved.scale) return;
    pending.current = null;
    const rect = saved.paper.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const reading = paperReadingPosition(pane, pagePitch);
    scrollPaneInstantly(pane, {
      left: pane.scrollLeft + rect.left + saved.x * rect.width - reading.x,
      top: pane.scrollTop + rect.top + saved.y * rect.height - reading.y,
    });
  }, [layoutKey, pagePitch, paneRef, scale]);

  return (nextScale: number) => {
    if (!layoutKey || scale === nextScale) return;
    const pane = paneRef.current;
    const paper = pane?.querySelector<HTMLElement>(".pp-sheets");
    if (!pane || !paper) return;
    const rect = paper.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const reading = paperReadingPosition(pane, pagePitch);
    pending.current = {
      layoutKey, scale, paper,
      x: positionWithinPaper(reading.x - rect.left, rect.width),
      y: positionWithinPaper(reading.y - rect.top, rect.height),
    };
  };
}
