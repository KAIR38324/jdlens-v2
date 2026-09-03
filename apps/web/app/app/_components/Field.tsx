"use client";

import { useId } from "react";

/**
 * Form field wrapper wiring label / description / error associations
 * (WCAG: 表单 label、description、error 正确关联).
 * Renders the control via a render prop so any input kind can plug in.
 */
export function Field({
  label,
  description,
  error,
  required = false,
  children,
}: {
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  children: (props: {
    id: string;
    "aria-describedby"?: string;
    "aria-invalid"?: true;
    "aria-required"?: true;
  }) => React.ReactNode;
}) {
  const id = useId();
  const descriptionId = description ? `${id}-desc` : undefined;
  const errorId = error ? `${id}-err` : undefined;
  const describedBy = [descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-1 text-accent-ink">
            *
          </span>
        ) : null}
      </label>
      {description ? (
        <p id={descriptionId} className="text-xs text-ink-soft">
          {description}
        </p>
      ) : null}
      {children({
        id,
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
        ...(error ? { "aria-invalid": true as const } : {}),
        ...(required ? { "aria-required": true as const } : {}),
      })}
      {error ? (
        <p id={errorId} role="alert" className="text-xs text-[var(--danger)]">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Shared input styling hook (className string), kept in one place. */
export const inputClassName =
  "w-full rounded-[var(--radius)] border border-hairline bg-surface px-3 py-2 text-sm outline-none focus-visible:border-accent";
