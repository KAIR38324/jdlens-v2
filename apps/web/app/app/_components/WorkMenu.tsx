"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { WorkIcon, type WorkIconName } from "./WorkIcon";

export function WorkMenu({ label, icon = "more", className, children }: {
  label: string;
  icon?: WorkIconName;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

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
      <button className="jd-work-button jd-work-icon-button" type="button" ref={trigger}
        title={label} aria-label={label} aria-expanded={open} aria-controls={panelId} onClick={() => setOpen(value => !value)}>
        <WorkIcon name={icon} />
      </button>
      <div id={panelId} className="jd-work-menu__panel" hidden={!open} onClick={event => {
        if (!(event.target instanceof Element) || !event.target.closest("button, a[href]")) return;
        setOpen(false);
        trigger.current?.focus({ preventScroll: true });
      }}>
        {children}
      </div>
    </div>
  );
}
