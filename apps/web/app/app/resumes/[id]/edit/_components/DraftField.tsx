"use client";

import { useRef, useState } from "react";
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
  bufferInput = false,
  description,
  required = false,
  onEdit,
  onCommit,
}: {
  label: string;
  path: string;
  value: string;
  multiline?: boolean;
  bufferInput?: boolean;
  description?: string;
  required?: boolean;
  onEdit: (path: string, value: string) => void;
  onCommit: (path: string, previous: string, next: string) => void;
}) {
  const focusValue = useRef<string | null>(null);
  const [buffer, setBuffer] = useState<string | null>(null);
  const shared = {
    className: multiline ? `${inputClassName} min-h-24` : inputClassName,
    "data-editor-path": path,
    value: buffer ?? value,
    onFocus: () => {
      focusValue.current = value;
    },
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      const next = event.target.value;
      // Keep separators the user is still typing when the draft normalizes the list.
      if (bufferInput) setBuffer(next);
      onEdit(path, next);
    },
    onBlur: () => {
      const next = buffer ?? value;
      if (focusValue.current !== null && focusValue.current !== next) {
        onCommit(path, focusValue.current, next);
      }
      focusValue.current = null;
      if (bufferInput) setBuffer(null);
    },
  };
  return (
    <Field label={label} description={description} required={required}>
      {(props) => (multiline ? <textarea {...props} {...shared} /> : <input {...props} {...shared} />)}
    </Field>
  );
}
