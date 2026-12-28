"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

function visibleMarks(panel: HTMLElement) {
  const marks = new Map<string, { node: HTMLElement; rect: DOMRect }>();
  for (const node of panel.querySelectorAll<HTMLElement>("[data-application-open-id] .jd-object-mark")) {
    const id = node.closest<HTMLElement>("[data-application-open-id]")?.dataset.applicationOpenId;
    if (!id) continue;
    const rect = node.getBoundingClientRect();
    if (!rect.width || rect.top < 0 || rect.bottom > innerHeight || rect.left < 0 || rect.right > innerWidth) continue;
    // Ignore clipped columns and covered rows, even when their layout rect is on screen.
    const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    if (!top?.closest("[data-application-open-id]")?.contains(node)) continue;
    marks.set(id, { node, rect });
    if (marks.size === 8) break;
  }
  return marks;
}

/** Preserve spatial identity between the table and board. Only a decorative
 * initial travels. Rows, virtualized lists and interactive controls stay live. */
export function useApplicationReflow(view: string, panelId: string) {
  const origins = useRef<Map<string, DOMRect> | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const capture = useCallback((next: string) => {
    stop.current?.();
    origins.current = null;
    const panel = document.getElementById(panelId);
    if (!panel?.animate || next === view || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const marks = new Map<string, DOMRect>();
    if ([next, view].every(name => name === "table" || name === "board")) {
      for (const [id, { rect }] of visibleMarks(panel)) marks.set(id, rect);
    }
    origins.current = marks;
  }, [panelId, view]);

  useLayoutEffect(() => {
    const from = origins.current;
    origins.current = null;
    const panel = document.getElementById(panelId);
    if (!from || !panel?.animate || document.hidden) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const events = new AbortController();
    const moves = new Map<Animation, () => void>();
    function dispose() {
      events.abort();
      for (const [animation, cleanup] of moves) {
        animation.cancel();
        cleanup();
      }
      stop.current = null;
    }
    function track(animation: Animation, restore?: () => void) {
      const cleanup = () => {
        animation.onfinish = animation.oncancel = null;
        restore?.();
        moves.delete(animation);
        if (!moves.size) events.abort();
      };
      moves.set(animation, cleanup);
      animation.onfinish = animation.oncancel = cleanup;
    }
    let count = 0;
    if (from.size) {
      for (const [id, { node, rect }] of visibleMarks(panel)) {
        const start = from.get(id);
        if (!start) continue;
        const x = Math.round(start.left - rect.left);
        const y = Math.round(start.top - rect.top);
        if (Math.hypot(x, y) < 6) continue;
        const tile = node.cloneNode(true) as HTMLElement;
        tile.inert = true;
        tile.dataset.travel = "company";
        Object.assign(tile.style, {
          position: "fixed", pointerEvents: "none", zIndex: "18", transformOrigin: "top left",
          left: rect.left + "px", top: rect.top + "px", width: rect.width + "px", height: rect.height + "px",
          font: getComputedStyle(node).font, borderRadius: getComputedStyle(node).borderRadius,
        });
        document.body.append(tile);
        const previous = node.style.visibility;
        node.style.visibility = "hidden";
        track(tile.animate([
          { transform: `translate3d(${x}px,${y}px,0) scale(${start.width / rect.width})` },
          { transform: `translate3d(${x * .52}px,${y * .52 - 22}px,0) scale(1.15)`, offset: .48 },
          { transform: "none" },
        ], { duration: 420, delay: 12 * count++, easing: "cubic-bezier(.27,.55,.28,1)", fill: "both" }),
        () => { tile.remove(); node.style.visibility = previous; });
      }
    }
    if (!count) {
      track(panel.animate([{ translate: "0 20px" }, { translate: "0 0" }],
        { duration: 370, easing: "cubic-bezier(.21,.72,.23,1)" }));
    }
    const options = { capture: true, signal: events.signal };
    for (const name of ["scroll", "resize", "pointerdown", "keydown"]) window.addEventListener(name, dispose, options);
    media.addEventListener("change", dispose, options);
    stop.current = dispose;
    return dispose;
  }, [panelId, view]);
  return capture;
}
