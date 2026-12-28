"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { WorkIcon, type WorkIconName } from "./WorkIcon";

export function WorkMenu({ label, icon = "more", caption, className, menuLabel, topLayer = false, disabled, children }: {
  label: string;
  icon?: WorkIconName;
  caption?: string;
  className?: string;
  menuLabel?: string;
  /** Escape a scrolling container without turning a settings group into an ARIA menu. */
  topLayer?: boolean;
  disabled?: boolean;
  children: ReactNode | (() => ReactNode);
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const enterFrom = useRef<"start" | "end" | null>(null);
  const choices = () => Array.from(panel.current?.querySelectorAll<HTMLElement>(
    "a[href], button:not(:disabled)",
  ) ?? []).filter(element => !element.closest("[hidden], [inert]") && element.getClientRects().length);

  useLayoutEffect(() => {
    if (!open || !panel.current || !trigger.current) return;
    const element = panel.current;
    const button = trigger.current;
    const floating = (topLayer || !!menuLabel) && typeof element.showPopover === "function";
    if (floating) element.showPopover();
    const fit = () => {
      const bounds = button.getBoundingClientRect();
      // Measure the anchor and untransformed panel, not its animated scale.
      const rootLeft = root.current?.getBoundingClientRect().left ?? bounds.left;
      const left = floating ? bounds.right - element.offsetWidth : rootLeft + element.offsetLeft;
      const right = left + element.offsetWidth;
      const correction = Math.max(8 - left, Math.min(0, document.documentElement.clientWidth - right - 8));
      const nav = document.querySelector(".jd-app-sidebar");
      const visibleFixedNav = nav && nav.getClientRects().length > 0 && getComputedStyle(nav).position === "fixed";
      const navTop = visibleFixedNav ? nav.getBoundingClientRect().top : window.innerHeight;
      const above = bounds.top - 14;
      const below = navTop - bounds.bottom - 14;
      const showAbove = below < element.scrollHeight + 2 && above > below;
      element.dataset.placement = showAbove ? "above" : "below";
      element.style.setProperty("--jd-menu-correction", `${correction}px`);
      element.style.maxBlockSize = `${Math.max(showAbove ? above : below, 44)}px`;
      if (floating) {
        element.style.position = "fixed";
        element.style.margin = "0";
        const top = showAbove ? bounds.top - element.offsetHeight - 6 : bounds.bottom + 6;
        element.style.inset = `${Math.max(8, top)}px auto auto ${left}px`;
      }
    };
    fit();
    if (enterFrom.current || menuLabel) {
      choices().at(enterFrom.current === "end" ? -1 : 0)?.focus({ preventScroll: true });
      enterFrom.current = null;
    }
    let frame = 0;
    const reposition = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; fit(); });
    };
    window.addEventListener("resize", fit);
    document.addEventListener("scroll", reposition, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", fit);
      document.removeEventListener("scroll", reposition, true);
      if (floating && element.matches(":popover-open")) element.hidePopover();
    };
  }, [open, menuLabel, topLayer]);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  return (
    <div className={`jd-work-menu${className ? ` ${className}` : ""}`} ref={root}
      onMouseDown={event => {
        // WebKit blurs the trigger before a button or link click, hiding the item before it can run.
        if (event.button === 0 && event.target instanceof Element && event.target.closest("button, a[href]")) {
          event.preventDefault();
        }
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === "ArrowDown" || event.key === "ArrowUp" || (open && (event.key === "Home" || event.key === "End"))) {
          event.preventDefault();
          event.stopPropagation();
          if (!open) {
            enterFrom.current = event.key === "ArrowUp" ? "end" : "start";
            setOpen(true);
            return;
          }
          const items = choices();
          if (!items.length) return;
          const current = items.indexOf(document.activeElement as HTMLElement);
          const index = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
            : event.key === "ArrowDown" ? (current + 1) % items.length
            : current < 1 ? items.length - 1 : current - 1;
          items[index]?.focus();
          return;
        }
        if (!open || event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }}>
      <button className={caption ? "jd-work-button jd-work-menu__caption" : "jd-work-button jd-work-icon-button"} type="button" ref={trigger}
        title={label} aria-label={label} aria-expanded={open} aria-controls={panelId}
        aria-haspopup={menuLabel ? "menu" : undefined} disabled={disabled} onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          setOpen(value => !value);
        }}>
        <WorkIcon name={icon} />
        {caption ? <span>{caption}</span> : null}
      </button>
      <div id={panelId} className="jd-work-menu__panel" ref={panel} hidden={!open} inert={!open}
        role={menuLabel ? "menu" : undefined} aria-label={menuLabel} popover={topLayer || menuLabel ? "manual" : undefined} onClick={event => {
        if (!(event.target instanceof Element) || !event.target.closest("button, a[href]")) return;
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }}>
        {typeof children === "function" ? open && children() : children}
      </div>
    </div>
  );
}
