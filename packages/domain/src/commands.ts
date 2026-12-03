/**
 * Editor command model with session undo/redo (F05, TRD §6.5).
 *
 * Commands are small immutable transforms over a Resume. A command never
 * stores secrets or derived previews — only the data needed to apply and
 * revert one user intent (field value, indices, template id).
 */

import type { Resume } from "@jdlens/contract-client/generated";

/** Generated common surface; full assets retain their own fields through T. */
export type EditorDocument = Pick<Resume, "content" | "presentation">;

export interface EditorCommand<T extends EditorDocument = Resume> {
  id: string;
  /** Short human label for the undo/redo affordance. */
  label: string;
  apply(resume: T): T;
  revert(resume: T): T;
}

/**
 * Session-scoped undo/redo stack. `execute` applies a command and truncates
 * the redo branch; `undo`/`redo` return the new resume plus the command that
 * was moved, so the UI can announce what happened.
 */
export class CommandStack<T extends EditorDocument = Resume> {
  private past: EditorCommand<T>[] = [];
  private future: EditorCommand<T>[] = [];

  constructor(private readonly limit = 100) {}

  get canUndo(): boolean {
    return this.past.length > 0;
  }

  get canRedo(): boolean {
    return this.future.length > 0;
  }

  get undoLabel(): string | undefined {
    return this.past[this.past.length - 1]?.label;
  }

  get redoLabel(): string | undefined {
    return this.future[0]?.label;
  }

  getCommandState(id: string): "applied" | "undone" | undefined {
    if (this.past.some(command => command.id === id)) return "applied";
    return this.future.some(command => command.id === id) ? "undone" : undefined;
  }

  execute(resume: T, command: EditorCommand<T>): T {
    const next = structuredClone(command.apply(structuredClone(resume)));
    this.past.push(command);
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
    return next;
  }

  undo(resume: T): { resume: T; command: EditorCommand<T> | undefined } {
    const command = this.past.pop();
    if (!command) return { resume, command: undefined };
    this.future.unshift(command);
    return { resume: structuredClone(command.revert(structuredClone(resume))), command };
  }

  redo(resume: T): { resume: T; command: EditorCommand<T> | undefined } {
    const command = this.future.shift();
    if (!command) return { resume, command: undefined };
    this.past.push(command);
    return { resume: structuredClone(command.apply(structuredClone(resume))), command };
  }

  clear(): void {
    this.past = [];
    this.future = [];
  }
}

// ---------------------------------------------------------------------------
// Path helpers (slash-delimited paths into the Resume, e.g.
// "/content/basics/fullName" or "/content/work/0/bullets/2")
// ---------------------------------------------------------------------------

function parsePath(path: string): string[] {
  if (!path.startsWith("/") || path.endsWith("/") || path.includes("//")) throw new Error("Invalid editor path");
  const segments = path.slice(1).split("/").map(segment => segment.replace(/~1/g, "/").replace(/~0/g, "~"));
  if (!new Set(["content", "presentation", "name", "language", "targetRoles"]).has(segments[0] ?? "") ||
      segments.some(segment => ["__proto__", "constructor", "prototype"].includes(segment))) throw new Error("Path is outside editable fields");
  return segments;
}

export function getEditorValue(root: unknown, path: string): unknown {
  let node = root;
  for (const segment of parsePath(path)) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[segment];
  }
  return node;
}

/** Immutable set along a slash path; arrays are copied with numeric segments. */
export function setEditorValue<T>(root: T, path: string, value: unknown): T {
  const segments = parsePath(path);
  const captured = structuredClone(value);
  const setIn = (node: unknown, depth: number): unknown => {
    const key = segments[depth] as string;
    const isLast = depth === segments.length - 1;
    if (Array.isArray(node)) {
      if (!/^(0|[1-9]\d*)$/.test(key)) throw new Error("Invalid array index");
      const index = Number(key);
      if (!Number.isSafeInteger(index) || index >= node.length) throw new Error("Array index is outside the current list");
      const copy = node.slice();
      copy[index] = isLast ? captured : setIn(node[index], depth + 1);
      return copy;
    }
    if (node === null || typeof node !== "object") throw new Error("Path does not resolve to an object");
    const record = node as Record<string, unknown>;
    const copy = { ...record };
    // Optional fields absent before the edit must be absent after undo too.
    if (isLast && captured === undefined) delete copy[key];
    else copy[key] = isLast ? captured : setIn(record[key], depth + 1);
    return copy;
  };
  return setIn(root, 0) as T;
}

let commandCounter = 0;
function nextCommandId(): string {
  commandCounter += 1;
  return `cmd-${commandCounter}`;
}

/** Update one field; the previous value is captured lazily at apply time. */
export function createFieldUpdateCommand<T extends EditorDocument = Resume>(
  path: string,
  value: unknown,
  label = "编辑字段",
): EditorCommand<T> {
  let previous: unknown;
  const next = structuredClone(value);
  const id = nextCommandId();
  return {
    id,
    label,
    apply(resume) {
      previous = structuredClone(getEditorValue(resume, path));
      return setEditorValue(resume, path, next);
    },
    revert(resume) {
      return setEditorValue(resume, path, previous);
    },
  };
}

type EntryArrayKey = "work" | "projects" | "education" | "skills" | "certifications" | "awards" | "languages";

function reorderList<T>(list: readonly T[], from: number, to: number): T[] {
  if (![from, to].every(index => Number.isInteger(index) && index >= 0 && index < list.length)) throw new Error("Invalid reorder index");
  const copy = list.slice();
  const [moved] = copy.splice(from, 1);
  if (moved === undefined) return copy;
  copy.splice(to, 0, moved);
  return copy;
}

/**
 * Move one entry inside a content section (or the presentation sectionOrder
 * when sectionKey is "sectionOrder"). Keyboard/menu equivalent of drag&drop.
 */
export function createReorderCommand<T extends EditorDocument = Resume>(
  sectionKey: EntryArrayKey | "sectionOrder",
  fromIndex: number,
  toIndex: number,
  label = "调整顺序",
): EditorCommand<T> {
  const id = nextCommandId();
  const applyMove = (resume: T, from: number, to: number): T => {
    if (sectionKey === "sectionOrder") {
      return {
        ...resume,
        presentation: {
          ...resume.presentation,
          sectionOrder: reorderList(resume.presentation.sectionOrder, from, to),
        },
      };
    }
    const list = resume.content[sectionKey] ?? [];
    return {
      ...resume,
      content: { ...resume.content, [sectionKey]: reorderList(list, from, to) },
    };
  };
  return {
    id,
    label,
    apply: (resume) => applyMove(resume, fromIndex, toIndex),
    revert: (resume) => applyMove(resume, toIndex, fromIndex),
  };
}

/** Hide or restore a section (hidden != deleted; F05-AC03). */
export function createSetHiddenCommand<T extends EditorDocument = Resume>(
  sectionKey: string,
  hidden: boolean,
  label = hidden ? "隐藏模块" : "恢复模块",
): EditorCommand<T> {
  const id = nextCommandId();
  let previous: string[] = [];
  const setHidden = (resume: T, hide: boolean): T => {
    const current = resume.presentation.hiddenSections;
    const next = hide
      ? current.includes(sectionKey)
        ? current
        : [...current, sectionKey]
      : current.filter((key) => key !== sectionKey);
    return { ...resume, presentation: { ...resume.presentation, hiddenSections: next } };
  };
  return {
    id,
    label,
    apply: (resume) => {
      previous = [...resume.presentation.hiddenSections];
      return setHidden(resume, hidden);
    },
    revert: (resume) => ({ ...resume, presentation: { ...resume.presentation, hiddenSections: [...previous] } }),
  };
}

/**
 * Switch the template. Only presentation.templateId changes; the content is
 * never touched (F06: 切换模板不修改正文、可撤销).
 */
export function createTemplateCommand<T extends EditorDocument = Resume>(templateId: string, label = "切换模板"): EditorCommand<T> {
  let previous = "";
  const id = nextCommandId();
  return {
    id,
    label,
    apply(resume) {
      previous = resume.presentation.templateId;
      return { ...resume, presentation: { ...resume.presentation, templateId } };
    },
    revert(resume) {
      return { ...resume, presentation: { ...resume.presentation, templateId: previous } };
    },
  };
}

/** Replace the presentation paper size (A4/Letter); content untouched. */
export function createPaperCommand<T extends EditorDocument = Resume>(paper: EditorDocument["presentation"]["paper"], label = "切换纸张"): EditorCommand<T> {
  let previous: Resume["presentation"]["paper"] = "A4";
  const id = nextCommandId();
  return {
    id,
    label,
    apply(resume) {
      previous = resume.presentation.paper;
      return { ...resume, presentation: { ...resume.presentation, paper } };
    },
    revert(resume) {
      return { ...resume, presentation: { ...resume.presentation, paper: previous } };
    },
  };
}
