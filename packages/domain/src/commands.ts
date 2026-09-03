/**
 * Editor command model with session undo/redo (F05, TRD §6.5).
 *
 * Commands are small immutable transforms over a Resume. A command never
 * stores secrets or derived previews — only the data needed to apply and
 * revert one user intent (field value, indices, template id).
 */

import type { Resume, ResumeContent } from "@jdlens/contract-client/generated";

export interface EditorCommand {
  id: string;
  /** Short human label for the undo/redo affordance. */
  label: string;
  apply(resume: Resume): Resume;
  revert(resume: Resume): Resume;
}

/**
 * Session-scoped undo/redo stack. `execute` applies a command and truncates
 * the redo branch; `undo`/`redo` return the new resume plus the command that
 * was moved, so the UI can announce what happened.
 */
export class CommandStack {
  private past: EditorCommand[] = [];
  private future: EditorCommand[] = [];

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

  execute(resume: Resume, command: EditorCommand): Resume {
    const next = command.apply(resume);
    this.past.push(command);
    if (this.past.length > this.limit) this.past.shift();
    this.future = [];
    return next;
  }

  undo(resume: Resume): { resume: Resume; command: EditorCommand | undefined } {
    const command = this.past.pop();
    if (!command) return { resume, command: undefined };
    this.future.unshift(command);
    return { resume: command.revert(resume), command };
  }

  redo(resume: Resume): { resume: Resume; command: EditorCommand | undefined } {
    const command = this.future.shift();
    if (!command) return { resume, command: undefined };
    this.past.push(command);
    return { resume: command.apply(resume), command };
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
  return path.split("/").filter((segment) => segment.length > 0);
}

function getAtPath(root: unknown, path: string): unknown {
  let node = root;
  for (const segment of parsePath(path)) {
    if (node === null || typeof node !== "object") return undefined;
    node = (node as Record<string, unknown>)[segment];
  }
  return node;
}

/** Immutable set along a slash path; arrays are copied with numeric segments. */
function setAtPath<T>(root: T, path: string, value: unknown): T {
  const segments = parsePath(path);
  if (segments.length === 0) return value as T;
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

let commandCounter = 0;
function nextCommandId(): string {
  commandCounter += 1;
  return `cmd-${commandCounter}`;
}

/** Update one field; the previous value is captured lazily at apply time. */
export function createFieldUpdateCommand(
  path: string,
  value: unknown,
  label = "编辑字段",
): EditorCommand {
  let previous: unknown;
  const id = nextCommandId();
  return {
    id,
    label,
    apply(resume) {
      previous = getAtPath(resume, path);
      return setAtPath(resume, path, value);
    },
    revert(resume) {
      return setAtPath(resume, path, previous);
    },
  };
}

type EntryArrayKey = "work" | "projects" | "education" | "skills" | "certifications" | "awards" | "languages";

function reorderList<T>(list: readonly T[], from: number, to: number): T[] {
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
export function createReorderCommand(
  sectionKey: EntryArrayKey | "sectionOrder",
  fromIndex: number,
  toIndex: number,
  label = "调整顺序",
): EditorCommand {
  const id = nextCommandId();
  const applyMove = (resume: Resume, from: number, to: number): Resume => {
    if (sectionKey === "sectionOrder") {
      return {
        ...resume,
        presentation: {
          ...resume.presentation,
          sectionOrder: reorderList(resume.presentation.sectionOrder, from, to),
        },
      };
    }
    const content = resume.content as unknown as Record<string, unknown>;
    const list = (content[sectionKey] ?? []) as unknown[];
    return {
      ...resume,
      content: { ...resume.content, [sectionKey]: reorderList(list, from, to) } as ResumeContent,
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
export function createSetHiddenCommand(
  sectionKey: string,
  hidden: boolean,
  label = hidden ? "隐藏模块" : "恢复模块",
): EditorCommand {
  const id = nextCommandId();
  const setHidden = (resume: Resume, hide: boolean): Resume => {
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
    apply: (resume) => setHidden(resume, hidden),
    revert: (resume) => setHidden(resume, !hidden),
  };
}

/**
 * Switch the template. Only presentation.templateId changes; the content is
 * never touched (F06: 切换模板不修改正文、可撤销).
 */
export function createTemplateCommand(templateId: string, label = "切换模板"): EditorCommand {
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
export function createPaperCommand(paper: Resume["presentation"]["paper"], label = "切换纸张"): EditorCommand {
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
