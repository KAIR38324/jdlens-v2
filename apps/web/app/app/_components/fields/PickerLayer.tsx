"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Field = HTMLSelectElement | HTMLInputElement;
type Visit<F extends Field> = { anchor: F; expanded: boolean; initialKey: string };

/** Native controls stay in the form. Only an open picker owns a floating layer. */
export function usePicker<F extends Field>() {
  const id = useId();
  const [visit, setVisit] = useState<Visit<F> | null>(null);
  const open = useCallback((anchor: F, initialKey = "") => {
    if (anchor.matches(":disabled, [readonly]") || anchor.closest("[inert]")) return;
    anchor.focus({ preventScroll: true });
    setVisit({ anchor, expanded: true, initialKey });
  }, []);
  const close = useCallback(() => setVisit(old => old?.expanded ? { ...old, expanded: false } : old), []);
  const finish = useCallback(() => setVisit(old => old?.expanded ? old : null), []);
  const expanded = !!visit?.expanded;
  return { id, visit, open, close, expanded, finish };
}

export function writeInput(input: HTMLInputElement, value: string) {
  if (input.value === value || input.disabled || input.readOnly) return;
  // Use the platform setter so React sees the same events as a typed edit.
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

export function fieldLabel(anchor: Field) {
  const label = anchor.labels?.[0]?.cloneNode(true) as HTMLElement | undefined;
  label?.querySelectorAll("input, select, button, [aria-hidden='true']").forEach(item => item.remove());
  return anchor.getAttribute("aria-label") || label?.textContent?.trim() || anchor.title || "选择";
}

type Props = {
  anchor: Field;
  expanded: boolean;
  close: () => void;
  finish: () => void;
  onKey: (event: KeyboardEvent) => void;
  kind: "options" | "calendar" | "suggestions";
  children: ReactNode;
};

function canAnimate() {
  return !document.hidden && typeof matchMedia === "function" && !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function position(layer: HTMLDivElement, anchor: Field, width: number) {
  const rect = anchor.getBoundingClientRect();
  const viewport = window.visualViewport;
  const left = viewport?.offsetLeft ?? 0;
  const top = viewport?.offsetTop ?? 0;
  const right = left + Math.min(document.documentElement.clientWidth, viewport?.width ?? innerWidth);
  let bottom = top + (viewport?.height ?? innerHeight);
  const nav = document.querySelector(".jd-app-sidebar");
  if (nav && !anchor.closest('[role="dialog"]') && getComputedStyle(nav).position === "fixed") {
    const bar = nav.getBoundingClientRect();
    if (bar.top > rect.bottom && bar.width > right * .8) bottom = Math.min(bar.top, bottom);
  }
  const gap = 7, margin = 12;
  const room = Math.max(0, right - left - margin * 2);
  const w = Math.min(room, Math.max(width, Math.min(440, rect.width)));
  const x = Math.max(left + margin, Math.min(right - margin - w, rect.left));
  layer.style.width = w + "px";
  const availableBelow = bottom - rect.bottom - margin - gap;
  const availableAbove = rect.top - top - margin - gap;
  const desired = Math.min(366, layer.scrollHeight + Array.from(layer.querySelectorAll<HTMLElement>("[data-picker-scroll]"))
    .reduce((sum, child) => sum + child.scrollHeight - child.clientHeight, 0));
  const above = availableBelow < desired && availableAbove > availableBelow;
  const space = Math.max(availableAbove, availableBelow);
  const overAnchor = space < Math.min(desired, 152);
  const maxHeight = overAnchor ? bottom - top - margin * 2 : above ? availableAbove : availableBelow;
  layer.style.maxHeight = Math.max(1, Math.min(366, maxHeight)) + "px";
  const target = above ? rect.top - gap - layer.offsetHeight : rect.bottom + gap;
  const y = Math.min(bottom - margin - layer.offsetHeight, Math.max(top + margin, target));
  layer.dataset.side = above ? "above" : "below";
  layer.style.transformOrigin = Math.max(0, Math.min(w, rect.left + rect.width * .5 - x)) + "px " + (above ? "bottom" : "top");
  layer.style.inset = Math.round(y) + "px auto auto " + Math.round(x) + "px";
}

export function PickerLayer({ anchor, expanded, close, finish, onKey, children, kind }: Props) {
  const panel = useRef<HTMLDivElement>(null);
  const keys = useRef(onKey);
  useLayoutEffect(() => { keys.current = onKey; });
  const host = anchor.closest<HTMLElement>('.jd-work-menu__panel, [role="dialog"], [role="alertdialog"]') ?? document.body;

  useLayoutEffect(() => {
    const node = panel.current;
    if (!node || !anchor.isConnected) return;
    // Popovers escape containment and scroll clipping without detaching from
    // a parent menu or the focus boundary of the current modal.
    node.showPopover?.();
    let raf = 0;
    const width = kind === "calendar" ? 316 : kind === "suggestions" ? 240 : 206;
    const fit = () => {
      if (!anchor.isConnected || anchor.matches(":disabled") || anchor.closest("[inert], [hidden]") ||
          !anchor.getClientRects().length) return close();
      const { top, left, right, bottom } = anchor.getBoundingClientRect();
      if (top >= innerHeight || left >= innerWidth || bottom <= 0 || right <= 0) return close();
      position(node, anchor, width);
    };
    const reposition = (event?: Event) => {
      if (event?.target instanceof Node && node.contains(event.target)) return;
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; fit(); });
    };
    fit();
    // A dialog/drawer may still be moving when a user immediately opens a field.
    for (const shell of [anchor.closest(".jd-dialog-panel"), anchor.closest(".jd-application-drawer")]) {
      shell?.getAnimations?.().forEach(animation => {
        animation.finished.then(() => { if (node.isConnected) reposition(); }, () => undefined);
      });
    }
    const size = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => reposition());
    size?.observe(anchor);
    size?.observe(node);
    const visibility = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      if (entries[0]?.isIntersecting === false) close();
    });
    visibility?.observe(anchor);
    window.visualViewport?.addEventListener("resize", reposition);
    window.visualViewport?.addEventListener("scroll", reposition);
    window.addEventListener("resize", reposition);
    document.addEventListener("scroll", reposition, true);
    return () => {
      size?.disconnect();
      visibility?.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", reposition);
      window.visualViewport?.removeEventListener("resize", reposition);
      window.visualViewport?.removeEventListener("scroll", reposition);
      document.removeEventListener("scroll", reposition, true);
      if (node.hidePopover && node.matches(":popover-open")) node.hidePopover();
    };
  }, [anchor, close, kind]);

  useLayoutEffect(() => {
    const node = panel.current;
    if (!node || !expanded) return;
    const outside = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Node) || node.contains(target) || target === anchor) return;
      // A backdrop tap dismisses one layer at a time, like Escape.
      if (event.type === "pointerdown" && target instanceof Element &&
          target.matches(".jd-dialog-overlay, .desk-drawer-layer") && target.contains(anchor)) {
        event.preventDefault();
        event.stopPropagation();
        anchor.focus({ preventScroll: true });
      }
      close();
    };
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (event.key === "Escape" || event.key === "Tab") {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
        }
        if (anchor.isConnected) anchor.focus({ preventScroll: true });
        close();
      } else keys.current(event);
    };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside, true);
    document.addEventListener("keydown", key, true);
    window.addEventListener("blur", close);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside, true);
      document.removeEventListener("keydown", key, true);
      window.removeEventListener("blur", close);
    };
  }, [anchor, expanded, close]);

  const motion = useRef<Animation | null>(null);
  useLayoutEffect(() => {
    const node = panel.current;
    if (!node) return;
    const previous = motion.current;
    if (!canAnimate() || !node.animate) {
      previous?.cancel();
      motion.current = null;
      if (!expanded) finish();
      return;
    }
    const style = getComputedStyle(node);
    const duration = parseFloat(style.getPropertyValue("--desk-menu-in")) || 300;
    const out = parseFloat(style.getPropertyValue("--desk-menu-out")) || 180;
    const above = node.dataset.side === "above";
    const animation = previous ?? node.animate([
      { transform: "translateY(" + (above ? 9 : -9) + "px) scale(.96, .85)", opacity: .25,
        clipPath: above ? "inset(65% 0 0 0 round 18px)" : "inset(0 0 65% 0 round 18px)" },
      { offset: .72, transform: "translateY(" + (above ? -1 : 1) + "px) scale(1.003)", opacity: 1,
        clipPath: "inset(0 0 0 0 round 16px)" },
      { transform: "none", opacity: 1, clipPath: "inset(0 0 0 0 round 16px)" },
    ], { duration, easing: "cubic-bezier(.2,.7,.24,1)", fill: "backwards" });
    motion.current = animation;
    animation.onfinish = expanded ? null : finish;
    if (!expanded && !animation.currentTime) { finish(); return; }
    animation.playbackRate = expanded ? 1 : -duration / out;
    animation.play();
    const change = () => {
      animation.cancel();
      motion.current = null;
      if (!expanded) finish();
    };
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    media.addEventListener("change", change);
    return () => {
      animation.onfinish = null;
      media.removeEventListener("change", change);
    };
  }, [expanded, finish]);
  useLayoutEffect(() => () => { motion.current?.cancel(); motion.current = null; }, []);

  return createPortal(<div ref={panel} popover="manual" className="jd-picker"
    data-kind={kind} data-state={expanded ? "open" : "closing"} inert={!expanded} aria-hidden={!expanded || undefined}
    onMouseDown={event => { if (!(event.target instanceof HTMLInputElement)) event.preventDefault(); }}
    onClick={event => event.stopPropagation()}>
    {children}
  </div>, host);
}
