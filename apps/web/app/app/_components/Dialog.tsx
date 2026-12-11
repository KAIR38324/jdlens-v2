"use client";

import { useCallback, useLayoutEffect, useId, useRef } from "react";
import { lockDocumentScroll } from "../_lib/scroll-lock";

/**
 * Accessible modal dialog (WCAG 2.2 APG pattern):
 * - role="dialog" + aria-modal, labelled by its title;
 * - focus moves into the dialog on open and returns to the trigger on close;
 * - Tab / Shift+Tab cycle inside (focus containment);
 * - Escape closes (unless `dismissible` is false).
 * No emoji, no third-party overlay lib.
 */
export function Dialog({
  open,
  title,
  onClose,
  dismissible = true,
  wide = false,
  scrollBodyLabel,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  /** When false, Escape and the backdrop do not close the dialog. */
  dismissible?: boolean;
  wide?: boolean | "workspace";
  /** Keep the title and actions visible while this named body scrolls. */
  scrollBodyLabel?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const dismissibleRef = useRef(dismissible);
  onCloseRef.current = onClose;
  dismissibleRef.current = dismissible;
  const workspace = wide === "workspace";
  const scrollBody = workspace || !!scrollBodyLabel;

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!open) return;
      if (event.key === "Escape" && dismissibleRef.current) {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = [...panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )].filter(element => {
        const disclosure = element.closest("details:not([open])");
        return !element.closest("[hidden], [inert]") && (!disclosure || disclosure.querySelector(":scope > summary")?.contains(element));
      });
      if (focusables.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    },
    [open],
  );

  useLayoutEffect(() => {
    if (!open) return;
    const unlock = lockDocumentScroll();
    restoreFocusRef.current = document.activeElement as HTMLElement | null;
    document.addEventListener("keydown", handleKeyDown, true);
    // Move focus into the dialog: first focusable, else the panel itself.
    const panel = panelRef.current;
    const target =
      panel?.querySelector<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) ?? panel;
    target?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      unlock();
      if (restoreFocusRef.current?.isConnected) restoreFocusRef.current.focus({ preventScroll: true });
      restoreFocusRef.current = null;
    };
  }, [open, handleKeyDown]);

  if (!open) return null;

  return (
    <div
      className="jd-dialog-overlay fixed inset-0 z-[500] flex items-center justify-center p-4"
      style={{ backgroundColor: "rgb(25 28 31 / 0.32)" }}
      onMouseDown={(event) => {
        if (dismissible && event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`jd-dialog-panel w-full rounded-md border border-hairline bg-surface shadow-[var(--shadow-popover)] outline-none ${workspace ? "flex h-[calc(100dvh-32px)] max-w-6xl flex-col overflow-hidden! p-3 sm:p-5" : wide ? "max-w-3xl p-4 sm:p-6" : "max-w-lg p-6"} ${scrollBodyLabel ? "flex flex-col overflow-hidden!" : ""}`}
      >
        <h2 id={titleId} className="shrink-0 font-display text-xl font-semibold tracking-tight">
          {title}
        </h2>
        <div role={scrollBodyLabel ? "region" : undefined} aria-label={scrollBodyLabel} tabIndex={scrollBodyLabel ? 0 : undefined} className={`mt-3 text-sm leading-relaxed ${scrollBody ? "flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain" : ""}`}>{children}</div>
        {footer ? <div className={`${scrollBody ? "mt-3 shrink-0" : "mt-6"} flex flex-wrap justify-end gap-3`}>{footer}</div> : null}
      </div>
    </div>
  );
}
