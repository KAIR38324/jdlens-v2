"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { WorkIcon, type WorkIconName } from "./WorkIcon";

export function WorkMenu({ label, icon = "more", caption, className, children }: {
  label: string;
  icon?: WorkIconName;
  caption?: string;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !panel.current || !trigger.current) return;
    const element = panel.current;
    const button = trigger.current;
    const fit = () => {
      const bounds = button.getBoundingClientRect();
      const nav = document.querySelector(".jd-app-sidebar");
      const visibleFixedNav = nav && nav.getClientRects().length > 0 && getComputedStyle(nav).position === "fixed";
      const navTop = visibleFixedNav ? nav.getBoundingClientRect().top : window.innerHeight;
      const above = bounds.top - 14;
      const below = navTop - bounds.bottom - 14;
      const showAbove = below < element.scrollHeight + 2 && above > below;
      element.dataset.placement = showAbove ? "above" : "below";
      element.style.maxBlockSize = `${Math.max(showAbove ? above : below, 44)}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [open]);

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
        if (!open || event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }}>
      <button className={caption ? "jd-work-button jd-work-menu__caption" : "jd-work-button jd-work-icon-button"} type="button" ref={trigger}
        title={label} aria-label={label} aria-expanded={open} aria-controls={panelId} onClick={event => {
          event.currentTarget.focus({ preventScroll: true });
          setOpen(value => !value);
        }}>
        <WorkIcon name={icon} />
        {caption ? <span>{caption}</span> : null}
      </button>
      <div id={panelId} className="jd-work-menu__panel" ref={panel} hidden={!open} inert={!open} onClick={event => {
        if (!(event.target instanceof Element) || !event.target.closest("button, a[href]")) return;
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }}>
        {children}
      </div>
    </div>
  );
}
