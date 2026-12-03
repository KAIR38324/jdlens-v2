"use client";

import { useRef, useState } from "react";
import { Field, inputClassName } from "../../../../_components/Field";

type DraftTextProps = {
  path: string;
  value: string;
  bufferInput?: boolean;
  onEdit: (path: string, value: string) => void;
  onCommit: (path: string, previous: string, next: string) => void;
};

type TextControl = HTMLInputElement | HTMLTextAreaElement;

function useDraftText({ path, value, bufferInput, onEdit, onCommit }: DraftTextProps) {
  const focusValue = useRef<string | null>(null);
  const confirmedValue = useRef<string | null>(null);
  const compositionStartValue = useRef<string | null>(null);
  const [buffer, setBuffer] = useState<string | null>(null);

  function edit(next: string) {
    // Keep separators the user is still typing when the draft normalizes the list.
    setBuffer(bufferInput ? next : null);
    if (next === (confirmedValue.current ?? value)) return;
    confirmedValue.current = next;
    onEdit(path, next);
  }

  return {
    value: buffer ?? value,
    onFocus: () => {
      focusValue.current = value;
      confirmedValue.current = value;
    },
    onCompositionStart: (event: React.CompositionEvent<TextControl>) => {
      compositionStartValue.current = event.currentTarget.value;
      setBuffer(event.currentTarget.value);
    },
    onChange: (event: React.ChangeEvent<TextControl>) => {
      const next = event.currentTarget.value;
      if (compositionStartValue.current !== null) setBuffer(next);
      else edit(next);
    },
    onCompositionEnd: (event: React.CompositionEvent<TextControl>) => {
      const previous = compositionStartValue.current;
      if (previous === null) return;
      compositionStartValue.current = null;
      if (event.data === "") setBuffer(bufferInput ? previous : null);
      else edit(event.currentTarget.value);
    },
    onBlur: () => {
      const previous = focusValue.current;
      const next = confirmedValue.current ?? value;
      focusValue.current = null;
      confirmedValue.current = null;
      compositionStartValue.current = null;
      setBuffer(null);
      if (previous !== null && previous !== next) onCommit(path, previous, next);
    },
  };
}

/**
 * Confirmed input updates the live draft. An IME candidate stays in the
 * control until selection. A blur records one undo command for the edit.
 */
export function DraftField({
  label,
  multiline = false,
  type,
  description,
  required = false,
  ...text
}: DraftTextProps & {
  label: string;
  multiline?: boolean;
  type?: "url";
  description?: string;
  required?: boolean;
}) {
  const shared = {
    className: multiline ? `${inputClassName} min-h-24` : inputClassName,
    "data-editor-path": text.path,
    ...useDraftText(text),
  };
  return (
    <Field label={label} description={description} required={required}>
      {(props) => (multiline ? <textarea {...props} {...shared} /> : <input {...props} {...shared} type={type} />)}
    </Field>
  );
}

export function ResumeNameInput({ className, ...text }: Omit<DraftTextProps, "path" | "bufferInput"> & { className: string }) {
  const binding = useDraftText({ ...text, path: "/name" });
  return <input aria-label="简历名称" className={className} {...binding} />;
}
