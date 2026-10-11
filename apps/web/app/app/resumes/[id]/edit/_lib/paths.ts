/**
 * Slash-path get/set helpers for editor drafts (same addressing scheme as the
 * domain command model: "/content/work/0/bullets"). Generic structure utils —
 * no contract semantics here.
 */
import type { Resume } from "@jdlens/contract-client/generated";
import { getEditorValue, setEditorValue, type EditorCommand, type EditorDocument } from "@jdlens/domain";

export function getAtPath(root: unknown, path: string): unknown {
  return getEditorValue(root, path);
}

export function setAtPath<T>(root: T, path: string, value: unknown): T {
  return setEditorValue(root, path, value);
}

/**
 * A field command with BOTH values captured explicitly. Used for continuous
 * text editing: typing mutates the in-memory draft directly (live preview),
 * and on blur one command carrying previous/next is pushed onto the stack —
 * so undo granularity is per-field-edit, not per keystroke.
 */
export function createSetValueCommand<T extends EditorDocument = Resume>(
  path: string,
  previous: unknown,
  next: unknown,
  label = "编辑字段",
): EditorCommand<T> {
  const before = structuredClone(previous);
  const after = structuredClone(next);
  return {
    id: `set-${path}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label,
    apply: (resume) => setAtPath(resume, path, after),
    revert: (resume) => setAtPath(resume, path, before),
  };
}
