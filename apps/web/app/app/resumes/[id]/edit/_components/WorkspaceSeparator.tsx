"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

export const DEFAULT_SPLIT = 36;
export const SPLIT_STORAGE_KEY = "jdlens:editor-workspace:v1";
const MIN_EDITOR = 320;
const MIN_PREVIEW = 340;

export function readSplitPreference(): number {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(SPLIT_STORAGE_KEY) ?? "null");
    if (value && typeof value === "object" && "version" in value && (value.version === 1 || value.version === 2) && "ratio" in value && typeof value.ratio === "number" && Number.isFinite(value.ratio)) {
      if (value.version === 1 && value.ratio === 42) return DEFAULT_SPLIT;
      return Math.min(70, Math.max(30, value.ratio));
    }
  } catch { /* Storage denial/corruption must never prevent editing. */ }
  return DEFAULT_SPLIT;
}

export function useWorkspaceSplit() {
  const [ratio, setRatio] = useState(DEFAULT_SPLIT);
  const [loaded, setLoaded] = useState(false);
  useLayoutEffect(() => { setRatio(readSplitPreference()); setLoaded(true); }, []);
  useEffect(() => {
    if (!loaded) return;
    try { window.localStorage.setItem(SPLIT_STORAGE_KEY, JSON.stringify({ version: 2, ratio })); } catch { /* UI preference only. */ }
  }, [loaded, ratio]);
  return { ratio, setRatio, resetSplit: () => setRatio(DEFAULT_SPLIT) };
}

export function WorkspaceSeparator({ workspaceRef, ratio, onChange, onReset }: {
  workspaceRef: RefObject<HTMLElement | null>;
  ratio: number;
  onChange: (ratio: number) => void;
  onReset: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; initial: number; left: number; width: number } | null>(null);
  const [limits, setLimits] = useState({ min: 30, max: 70 });
  const latest = useRef({ onChange, ratio });
  latest.current = { onChange, ratio };

  const geometry = () => {
    const host = workspaceRef.current;
    if (!host) return { left: 0, width: 0 };
    const outline = host.querySelector<HTMLElement>(".rs2-outline-layer");
    const outlineWidth = outline && getComputedStyle(outline).position !== "fixed" ? outline.getBoundingClientRect().width : 0;
    const gap = ref.current?.getBoundingClientRect().width ?? 14;
    return { left: host.getBoundingClientRect().left + outlineWidth, width: host.clientWidth - outlineWidth - gap };
  };

  useLayoutEffect(() => {
    const host = workspaceRef.current;
    if (!host) return;
    const update = () => {
      const { width } = geometry();
      if (width < MIN_EDITOR + MIN_PREVIEW) return;
      setLimits({ min: Math.max(30, Math.ceil(MIN_EDITOR / width * 100)), max: Math.min(70, Math.floor((1 - MIN_PREVIEW / width) * 100)) });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    const outline = host.querySelector(".rs2-outline-layer");
    if (outline) observer.observe(outline);
    return () => observer.disconnect();
  }, [workspaceRef]);

  const clamp = (value: number) => Math.min(limits.max, Math.max(limits.min, Math.round(value)));
  const displayed = clamp(ratio);

  useEffect(() => {
    const cancel = () => {
      const active = drag.current;
      if (!active) return;
      drag.current = null;
      latest.current.onChange(active.initial);
      workspaceRef.current?.removeAttribute("data-resizing");
      if (ref.current?.hasPointerCapture?.(active.id)) ref.current.releasePointerCapture(active.id);
    };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && drag.current) { event.preventDefault(); cancel(); } };
    window.addEventListener("blur", cancel);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("blur", cancel);
      window.removeEventListener("keydown", key);
      const active = drag.current;
      drag.current = null;
      workspaceRef.current?.removeAttribute("data-resizing");
      if (active && ref.current?.hasPointerCapture?.(active.id)) ref.current.releasePointerCapture(active.id);
    };
  }, [workspaceRef]);

  return <div ref={ref} className="rs2-separator" role="separator" aria-label="编辑与预览分栏" aria-orientation="vertical" aria-valuemin={limits.min} aria-valuemax={limits.max} aria-valuenow={displayed} aria-valuetext={`编辑 ${displayed}%，预览 ${100 - displayed}%`} tabIndex={0}
    title="拖动调整分栏；方向键调整，Home/End 到边界，双击重置，Escape 取消拖动"
    onDoubleClick={onReset}
    onKeyDown={event => {
      const delta = event.shiftKey ? 5 : 2;
      const value = event.key === "ArrowLeft" ? displayed - delta : event.key === "ArrowRight" ? displayed + delta : event.key === "Home" ? limits.min : event.key === "End" ? limits.max : null;
      if (value === null) return;
      event.preventDefault(); onChange(clamp(value));
    }}
    onPointerDown={event => {
      if (event.button !== 0 || event.isPrimary === false) return;
      const { left, width } = geometry();
      if (width <= 0) return;
      event.preventDefault();
      drag.current = { id: event.pointerId, initial: ratio, left, width };
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.focus({ preventScroll: true });
      workspaceRef.current?.setAttribute("data-resizing", "true");
    }}
    onPointerMove={event => {
      const active = drag.current;
      if (active?.id === event.pointerId) onChange(clamp((event.clientX - active.left) / active.width * 100));
    }}
    onPointerUp={event => {
      if (drag.current?.id !== event.pointerId) return;
      drag.current = null;
      workspaceRef.current?.removeAttribute("data-resizing");
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    }}
    onPointerCancel={event => {
      const active = drag.current;
      if (active?.id !== event.pointerId) return;
      drag.current = null; onChange(active.initial);
      workspaceRef.current?.removeAttribute("data-resizing");
      if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    }}
    onLostPointerCapture={() => {
      const active = drag.current;
      if (active) { drag.current = null; onChange(active.initial); }
      workspaceRef.current?.removeAttribute("data-resizing");
    }}
  ><span aria-hidden="true">⋮</span></div>;
}
