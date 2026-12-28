"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

// Start on the company mark or calendar entry that was actually clicked.
// Animate the one live drawer. No duplicate text, focus targets or scroll areas.
function drawerFrames(panel: HTMLElement, source?: HTMLElement | null): Keyframe[] {
  const anchor = source?.querySelector(".jd-object-mark") ?? source;
  const start = anchor?.getBoundingClientRect();
  const end = panel.getBoundingClientRect();
  const mark = panel.querySelector(".jd-object-mark")?.getBoundingClientRect();
  if (!start?.width || !end.width || !mark || start.bottom <= 0 || start.top >= innerHeight ||
      start.right <= 0 || start.left >= innerWidth || source?.closest(".desk-drawer-layer")) {
    panel.dataset.motion = "slide";
    return [{ translate: "100% 0" }, { translate: "0 0" }];
  }
  panel.dataset.motion = "shared";
  const w = Math.min(end.width, Math.max(166, Math.min(300, source?.offsetWidth ?? 0)));
  const x = Math.round(Math.max(6, Math.min(innerWidth - w - 6, start.left - (mark.left - end.left))) - end.left);
  const y = Math.round(Math.max(4, Math.min(innerHeight - 80, start.top - (mark.top - end.top))) - end.top);
  const mask = (right: number, bottom: number, radius: number) =>
    `inset(0 ${Math.round(right)}px ${Math.round(bottom)}px 0 round ${radius}px)`;
  return [
    { translate: `${x}px ${y}px`, clipPath: mask(end.width - w, Math.max(0, end.height - 76), 18) },
    { translate: `${Math.round(x * .32)}px ${Math.round(y * .48)}px`,
      clipPath: mask((end.width - w) * .18, end.height * .54, 24), offset: .46 },
    { translate: "0 0", clipPath: mask(0, 0, 0) },
  ];
}

/** Reverse the current animation, including an exit requested during entry.
 * Neither the table nor the drawer's scrolling element is ever transformed. */
export function useDrawerMotion(panel: RefObject<HTMLElement | null>, onClose: () => void, onExitStart?: () => void, origin?: RefObject<HTMLElement | null>) {
  const transition = useRef<Animation | null>(null);
  const finish = useRef(onClose);
  useLayoutEffect(() => { finish.current = onClose; }, [onClose]);
  useLayoutEffect(() => {
    const node = panel.current;
    if (!node?.animate) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) return;
    const styles = getComputedStyle(node);
    const duration = parseFloat(styles.getPropertyValue("--desk-drawer-in"));
    if (!duration) return;
    const animation = node.animate(drawerFrames(node, origin?.current), {
      duration, easing: "cubic-bezier(.23,.64,.26,1)", fill: "backwards",
    });
    transition.current = animation;
    const stop = () => {
      animation.cancel();
      transition.current = null;
      if (node.dataset.closing) finish.current();
    };
    media.addEventListener("change", stop);
    return () => {
      media.removeEventListener("change", stop);
      animation.onfinish = null;
      animation.cancel();
      transition.current = null;
    };
  }, [panel, origin]);

  return () => {
    const node = panel.current;
    const animation = transition.current;
    if (node?.dataset.closing) return;
    onExitStart?.();
    if (!node || !animation || document.hidden) return finish.current();
    const styles = getComputedStyle(node);
    const exitTime = parseFloat(styles.getPropertyValue("--desk-drawer-out"));
    if (!exitTime || !animation.currentTime) return finish.current();
    node.dataset.closing = "true";
    node.parentElement?.setAttribute("data-closing", "true");
    animation.onfinish = () => finish.current();
    animation.playbackRate = -parseFloat(styles.getPropertyValue("--desk-drawer-in")) / exitTime;
    animation.play();
  };
}
