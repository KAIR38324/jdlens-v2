"use client";

import { useRef } from "react";
import { Field, inputClassName } from "../../../../_components/Field";

/**
 * A text input bound to the in-memory editor draft. Typing mutates the draft
 * directly (live preview); on blur a single undoable command is committed
 * with the focus-time previous value — undo granularity is per edit, not per
 * keystroke (F05 command model).
 */
export function DraftField({
  label,
  path,
  value,
  multiline = false,
  description,
  required = false,
  onEdit,
  onCommit,
}: {
  label: string;
  path: string;
  value: string;
  multiline?: boolean;
  description?: string;
  required?: boolean;
  onEdit: (path: string, value: string) => void;
  onCommit: (path: string, previous: string, next: string) => void;
}) {
  const focusValue = useRef<string | null>(null);
  const shared = {
    className: multiline ? `${inputClassName} min-h-24` : inputClassName,
    "data-editor-path": path,
    value,
    onFocus: () => {
      focusValue.current = value;
    },
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onEdit(path, event.target.value),
    onBlur: () => {
      if (focusValue.current !== null && focusValue.current !== value) {
        onCommit(path, focusValue.current, value);
      }
      focusValue.current = null;
    },
  };
  return (
    <Field label={label} description={description} required={required}>
      {(props) => (multiline ? <textarea {...props} {...shared} /> : <input {...props} {...shared} />)}
    </Field>
  );
}
