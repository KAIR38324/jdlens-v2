/**
 * Slash-path get/set helpers for editor drafts (same addressing scheme as the
 * domain command model: "/content/work/0/bullets"). Generic structure utils —
 * no contract semantics here.
 */
import type { Resume } from "@jdlens/contract-client/generated";
import type { EditorCommand } from "@jdlens/domain";

function parsePath(path: string): string[] {
  return path.split("/").filter((segment) => segment.length > 0);
}

export function getAtPath(root: unknown, path: string): unknown {
  let node = root;
  for (const segment of parsePath(path)) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[segment];
  }
  return node;
}

export function setAtPath<T>(root: T, path: string, value: unknown): T {
  const segments = parsePath(path);
  const setIn = (node: unknown, depth: number): unknown => {
    const key = segments[depth] as string;
    const isLast = depth === segments.length - 1;
    if (Array.isArray(node)) {
      const index = Number(key);
      const copy = node.slice();
      copy[index] = isLast ? value : setIn(node[index], depth + 1);
      return copy;
    }
    const record = (node ?? {}) as Record<string, unknown>;
    return { ...record, [key]: isLast ? value : setIn(record[key], depth + 1) };
  };
  return setIn(root, 0) as T;
}

/**
 * A field command with BOTH values captured explicitly. Used for continuous
 * text editing: typing mutates the in-memory draft directly (live preview),
 * and on blur one command carrying previous/next is pushed onto the stack —
 * so undo granularity is per-field-edit, not per keystroke.
 */
export function createSetValueCommand(
  path: string,
  previous: unknown,
  next: unknown,
  label = "编辑字段",
): EditorCommand {
  return {
    id: `set-${path}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label,
    apply: (resume: Resume) => setAtPath(resume, path, next),
    revert: (resume: Resume) => setAtPath(resume, path, previous),
  };
}
