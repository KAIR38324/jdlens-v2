"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { WorkIcon } from "./WorkIcon";
import { useModalLayer } from "./useModalLayer";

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
  mark,
  onClose,
  dismissible = true,
  wide = false,
  scrollBodyLabel,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  mark?: React.ReactNode;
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
  const workspace = wide === "workspace";
  const scrollBody = workspace || !!scrollBodyLabel;
  const showClose = dismissible && !!scrollBodyLabel && (!footer || !!mark);
  const backdrop = useModalLayer({ open, panel: panelRef, onClose, dismissible });

  // Focus and the scroll lock always follow "open". On exit keep the actual
  // surface inert just long enough to settle. Never clone controls or IDs.
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  useLayoutEffect(() => {
    const node = panelRef.current;
    const overlay = node?.parentElement;
    if (open || !mounted || !node || !overlay) return;
    const hide = () => setMounted(false);
    if (!node.animate || document.hidden || typeof matchMedia !== "function" ||
        matchMedia("(prefers-reduced-motion: reduce)").matches) {
      hide();
      return;
    }
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const styles = getComputedStyle(node);
    const timing = { duration: parseFloat(styles.getPropertyValue("--desk-modal-out")) || 210,
      easing: "cubic-bezier(.36,0,.50,1)", fill: "forwards" } as const;
    const sheet = node.animate([
      { transform: styles.transform, opacity: styles.opacity },
      { transform: "translateY(18px) scale(.955)", opacity: 0 },
    ], timing);
    const veil = overlay.animate([{ backgroundColor: getComputedStyle(overlay).backgroundColor },
      { backgroundColor: "transparent" }], timing);
    sheet.onfinish = sheet.oncancel = hide;
    media.addEventListener("change", hide);
    return () => {
      sheet.onfinish = sheet.oncancel = null;
      sheet.cancel();
      veil.cancel();
      media.removeEventListener("change", hide);
    };
  }, [open, mounted]);
  if (!open && !mounted) return null;

  return (
    <div
      className="jd-dialog-overlay fixed inset-0 z-[500] flex items-center justify-center p-4"
      style={{ backgroundColor: "var(--desk-veil, rgb(25 28 31 / 0.32))" }}
      inert={!open}
      aria-hidden={!open || undefined}
      {...backdrop}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        data-title-close={showClose || undefined}
        data-marked={!!mark || undefined}
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`jd-dialog-panel w-full rounded-md border border-hairline bg-surface shadow-[var(--shadow-popover)] outline-none ${workspace ? "flex h-[calc(100dvh-32px)] max-w-6xl flex-col overflow-hidden! p-3 sm:p-5" : wide ? "max-w-3xl p-4 sm:p-6" : "max-w-lg p-6"} ${scrollBodyLabel ? "flex flex-col overflow-hidden!" : ""}`}
      >
        <h2 id={titleId} className="shrink-0 font-display text-xl font-semibold tracking-tight">
          {mark}{title}
        </h2>
        <div role={scrollBodyLabel ? "region" : undefined} aria-label={scrollBodyLabel} tabIndex={scrollBodyLabel ? 0 : undefined} className={`mt-3 text-sm leading-relaxed ${scrollBody ? "flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain" : ""}`}>{children}</div>
        {footer ? <div className={`jd-dialog-footer ${scrollBody ? "mt-3 shrink-0" : "mt-6"} flex flex-wrap justify-end gap-3`}>{footer}</div> : null}
        {showClose && <button type="button" className="jd-work-button jd-work-icon-button desk-dialog-close"
          aria-label={`关闭${title}`} onClick={onClose}><WorkIcon name="close" /></button>}
      </div>
    </div>
  );
}
