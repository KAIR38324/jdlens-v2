"use client";

import { useLayoutEffect, useRef, type PointerEvent, type RefObject } from "react";
import { lockDocumentScroll } from "../_lib/scroll-lock";

const stack: HTMLElement[] = [];
const targets = "a[href], button, input:not([type=hidden]), select, textarea, summary, [tabindex], [contenteditable=true]";

function focusableElements(panel: HTMLElement) {
  return Array.from(panel.querySelectorAll<HTMLElement>(targets)).filter(element => {
    if (element.tabIndex < 0 || element.matches(":disabled") || element.closest("[hidden], [inert]")) return false;
    const disclosure = element.closest("details:not([open])");
    if (disclosure && !disclosure.querySelector(":scope > summary")?.contains(element)) return false;
    return element.checkVisibility?.({ visibilityProperty: true }) ?? true;
  });
}

/** One Escape belongs to one layer, including when the child is another modal. */
export function useModalLayer({
  open, panel, onClose, dismissible = true, restoreFocus = true, initialFocus,
}: {
  open: boolean;
  panel: RefObject<HTMLElement | null>;
  onClose: () => void;
  dismissible?: boolean;
  restoreFocus?: boolean;
  initialFocus?: RefObject<HTMLElement | null>;
}) {
  const close = useRef(onClose);
  const canClose = useRef(dismissible);
  const pointer = useRef<number | null>(null);
  const released = useRef(false);
  const returnTo = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    close.current = onClose;
    canClose.current = dismissible;
  });

  useLayoutEffect(() => {
    const node = panel.current;
    if (!open || !node) {
      // An animating panel stays in the DOM after "open" changes. React can
      // restore its previously focused control at the end of the mutation
      // phase, after cleanup. Hand focus back before paint in that case.
      const trigger = returnTo.current;
      returnTo.current = null;
      if (trigger?.isConnected && (node?.contains(document.activeElement) || document.activeElement === document.body)) {
        trigger.focus({ preventScroll: true });
      }
      return;
    }
    returnTo.current = null;
    const unlock = lockDocumentScroll();
    const trigger = document.activeElement;
    stack.push(node);
    const handleKey = (event: KeyboardEvent) => {
      if (stack.at(-1) !== node || event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (canClose.current && !event.repeat) close.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusableElements(node);
      const first = items[0];
      const last = items.at(-1);
      const active = document.activeElement;
      if (!first || !last) {
        event.preventDefault();
        node.focus();
      } else if (event.shiftKey && (active === first || !node.contains(active) || active === initialFocus?.current || active === node)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !node.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    const items = focusableElements(node);
    (initialFocus?.current ?? items.find(item => !item.matches('[role="region"]')) ?? items[0] ?? node).focus({ preventScroll: true });
    return () => {
      pointer.current = null;
      released.current = false;
      document.removeEventListener("keydown", handleKey);
      const index = stack.lastIndexOf(node);
      const top = index === stack.length - 1;
      if (index >= 0) stack.splice(index, 1);
      unlock();
      if (restoreFocus && top && trigger instanceof HTMLElement && trigger.isConnected) {
        returnTo.current = trigger;
        trigger.focus({ preventScroll: true });
      }
    };
  }, [open, panel, restoreFocus, initialFocus]);

  // A drag that begins or ends inside the panel is never a dismissal. Check
  // the release point too, since touch devices may implicitly capture it.
  return {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      released.current = false;
      if (event.target === event.currentTarget) event.preventDefault();
      pointer.current = event.target === event.currentTarget && event.isPrimary !== false && event.button === 0
        ? event.pointerId : null;
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      const at = document.elementFromPoint?.(event.clientX, event.clientY) ?? event.target;
      released.current = pointer.current !== null && event.pointerId === pointer.current && at === event.currentTarget;
      pointer.current = null;
    },
    onPointerCancel() {
      pointer.current = null;
      released.current = false;
    },
    onClick() {
      if (released.current && canClose.current && stack.at(-1) === panel.current) close.current();
      released.current = false;
    },
  };
}
