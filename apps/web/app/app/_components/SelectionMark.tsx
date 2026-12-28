"use client";

import { useLayoutEffect, useRef } from "react";

// State belongs to each mounted navigation group. No document observers,
// history interception, timers or second copies of the underlying screens.
const selected = new WeakMap<HTMLElement, HTMLElement>();

function animate(node: HTMLElement, frames: Keyframe[], timing: KeyframeAnimationOptions, media: MediaQueryList) {
  const animation = node.animate(frames, timing);
  const cancel = () => animation.cancel();
  const dispose = () => media.removeEventListener("change", cancel);
  media.addEventListener("change", cancel);
  animation.finished.then(dispose, dispose);
  return animation;
}

/** The previous marker stays measurable even after its link stops being current. */
export function SelectionMark({ active, panelId }: { active: boolean; panelId?: string }) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const mark = ref.current;
    const group = mark?.closest<HTMLElement>(".jd-app-sidebar")
      ?? mark?.closest<HTMLElement>("nav, [role='tablist'], .jd-collection-segments, .rs2-design-tabs");
    if (!mark || !group || !active) return;
    const previous = selected.get(group);
    selected.set(group, mark);
    if (previous === mark || !previous?.isConnected || !mark.animate) return;

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches || document.hidden) return;
    // Sample first so rapid reversal starts at the visible, in-flight position.
    const from = previous.getBoundingClientRect();
    previous.getAnimations().forEach(animation => animation.cancel());
    const to = mark.getBoundingClientRect();
    if (!from.width || !from.height || !to.width || !to.height) return;
    const dx = from.left - to.left;
    const dy = from.top - to.top;
    const style = getComputedStyle(mark);
    const easing = style.getPropertyValue("--jd-ease-travel").trim() || "ease-out";
    const duration = parseFloat(style.getPropertyValue("--jd-time-travel")) || 260;
    // The utility links are separated from the main links by a flexible gap.
    // A long sweep across this gap distracts from the destination.
    const acrossGroups = previous.closest("nav") !== mark.closest("nav");
    const start = acrossGroups
      ? { opacity: 0.2, transform: `translateY(${Math.sign(dy) * 8}px)` }
      : { transform: `translate(${dx}px, ${dy}px) scale(${from.width / to.width}, ${from.height / to.height})` };
    const wide = Math.abs(dx) > Math.abs(dy);
    const settle = wide ? "translateX(" + -Math.sign(dx) * 2.5 + "px) scaleX(1.028)"
      : "translateY(" + -Math.sign(dy) * 2.5 + "px) scaleY(1.055)";
    animate(mark, [start, { transform: settle, offset: .78 }, { transform: "none", opacity: 1 }],
      { duration, easing: acrossGroups ? easing : "cubic-bezier(.28,.68,.28,1)" }, media);

    // Keep the actual panel and its form/focus state intact on tab changes.
    const panel = panelId ? document.getElementById(panelId) : null;
    if (panel && !panel.hasAttribute("data-shared-items")) {
      const bounds = panel.getBoundingClientRect();
      const margin = dx > 0 ? bounds.left : document.documentElement.clientWidth - bounds.right;
      const shift = Math.sign(-dx) * Math.min(19, Math.max(0, Math.floor(margin) - 1));
      const reveal = animate(panel, [{ translate: shift + "px 9px" }, { translate: "none" }], {
        duration: parseFloat(style.getPropertyValue("--jd-time-content")) || 220,
        easing: style.getPropertyValue("--jd-ease-out").trim() || "ease-out",
      }, media);
      return () => reveal.cancel();
    }
  }, [active, panelId]);

  return <i ref={ref} aria-hidden="true" className="jd-selection-mark" />;
}
