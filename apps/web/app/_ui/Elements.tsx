import type { ComponentPropsWithoutRef, ReactNode } from "react";
import { WorkIcon, type WorkIconName } from "../app/_components/WorkIcon";

export const tones = ["quiet", "brand", "info", "ai", "success", "warning", "danger"] as const;
export type Tone = (typeof tones)[number];

type ActionProps = ComponentPropsWithoutRef<"button"> & {
  kind?: "primary" | "secondary" | "danger" | "quiet";
  icon?: WorkIconName;
  pending?: boolean;
};

export function Action({ kind = "secondary", icon, pending, disabled, type = "button",
  className = "", children, ...props }: ActionProps) {
  return <button type={type} className={`jd-btn jd-btn--${kind} ${className}`.trim()}
    disabled={pending || disabled} aria-busy={pending || undefined} data-loading={pending || undefined} {...props}>
    {icon && <WorkIcon name={icon} size={18} />}{children}
  </button>;
}

/** Instant list filters keep checkbox semantics and a native keyboard target. */
export function FilterToggle({ children, ...input }: Omit<ComponentPropsWithoutRef<"input">,
  "type" | "className" | "children"> & { children: ReactNode }) {
  return (
    <label className="jd-collection-check">
      <input {...input} type="checkbox" className="jd-toggle" />
      {children}
    </label>
  );
}

export function StatusTag({ tone = "quiet", icon, className = "", children, ...props }: ComponentPropsWithoutRef<"span"> & {
  tone?: Tone; icon?: WorkIconName; children: ReactNode;
}) {
  return <span {...props} className={`jd-tag ${className}`.trim()} data-kind={tone}>
    {icon && <WorkIcon name={icon} size={15} />}{children}
  </span>;
}

/** Used next to an accessible name. The fallback initial never imitates a logo. */
export function ObjectMark({ icon, label, tone }: { icon?: WorkIconName; label?: string; tone?: Tone }) {
  const first = Array.from(label?.trim() || "·")[0]!;
  const palette = ["info", "ai", "brand", "warning", "success"] as const;
  const fill = tone ?? (icon ? "brand" : palette[first.codePointAt(0)! % palette.length]);
  return <span aria-hidden="true" className="jd-object-mark" data-kind={fill}>
    {icon ? <WorkIcon name={icon} /> : first.toUpperCase()}
  </span>;
}
