/**
 * Editor commands beyond the domain factories: entry add/remove and custom
 * section add/remove. Each carries exactly the data needed to revert
 * (F05: 当前会话撤销/重做 via the command model).
 */
import type { Resume, ResumeContent } from "@jdlens/contract-client/generated";
import { setEditorValue, type EditorCommand, type EditorDocument } from "@jdlens/domain";
import { resolveEditorSections } from "./section-meta";

type EntryArrayKey =
  | "work"
  | "projects"
  | "education"
  | "skills"
  | "certifications"
  | "awards"
  | "languages";

type Entry = ResumeContent["work"][number];
type CustomSection = NonNullable<ResumeContent["customSections"]>[number];

let counter = 0;
function nextId(): string {
  counter += 1;
  return `ext-${counter}`;
}

function withContent<T extends EditorDocument>(resume: T, key: string, list: unknown): T {
  return setEditorValue(resume, `/content/${key}`, list);
}

/** Display indices may differ from sparse persisted orders, including basics. */
export function createSectionReorderCommand<T extends EditorDocument = Resume>(from: number, to: number): EditorCommand<T> {
  let previous: string[] = [];
  return {
    id: nextId(),
    label: "调整栏目顺序",
    apply: (resume) => {
      const order = resolveEditorSections(resume).map(section => section.id);
      if (![from, to].every(index => Number.isInteger(index) && index >= 0 && index < order.length)) throw new Error("Invalid section reorder index");
      previous = [...resume.presentation.sectionOrder];
      const [moved] = order.splice(from, 1);
      order.splice(to, 0, moved!);
      return { ...resume, presentation: { ...resume.presentation, sectionOrder: order } };
    },
    revert: resume => ({ ...resume, presentation: { ...resume.presentation, sectionOrder: [...previous] } }),
  };
}

export function newEmptyEntry(): Entry {
  return { itemId: crypto.randomUUID(), title: "", bullets: [] };
}

export function createAddEntryCommand<T extends EditorDocument = Resume>(sectionKey: EntryArrayKey, entry: Entry): EditorCommand<T> {
  const captured = structuredClone(entry);
  let previous: ResumeContent[EntryArrayKey];
  return {
    id: nextId(),
    label: "添加条目",
    apply: (resume) => {
      previous = structuredClone(resume.content[sectionKey]);
      return withContent(resume, sectionKey, [...(resume.content[sectionKey] ?? []), structuredClone(captured)]);
    },
    revert: resume => withContent(resume, sectionKey, structuredClone(previous)),
  };
}

export function createRemoveEntryCommand<T extends EditorDocument = Resume>(
  sectionKey: EntryArrayKey,
  index: number,
  entry: Entry,
): EditorCommand<T> {
  const id = nextId();
  const captured = structuredClone(entry);
  let previous: ResumeContent[EntryArrayKey];
  return {
    id,
    label: "删除条目",
    apply: (resume) => {
      const list = resume.content[sectionKey] ?? [];
      if (!Number.isInteger(index) || list[index]?.itemId !== captured.itemId) throw new Error("Entry identity no longer matches its position");
      previous = structuredClone(resume.content[sectionKey]);
      return withContent(
        resume,
        sectionKey,
        list.filter((_, i) => i !== index),
      );
    },
    revert: resume => withContent(resume, sectionKey, structuredClone(previous)),
  };
}

export function createAddCustomSectionCommand<T extends EditorDocument = Resume>(section: CustomSection): EditorCommand<T> {
  const captured = structuredClone(section);
  let previous: EditorDocument["content"]["customSections"];
  let order: string[] = [];
  let hidden: string[] = [];
  return {
    id: nextId(),
    label: "添加自定义小节",
    apply: resume => {
      previous = structuredClone(resume.content.customSections);
      order = [...resume.presentation.sectionOrder];
      hidden = [...resume.presentation.hiddenSections];
      return {
        ...resume,
        content: { ...resume.content, customSections: [...(resume.content.customSections ?? []), structuredClone(captured)] },
        presentation: { ...resume.presentation, sectionOrder: [...order, captured.sectionId] },
      };
    },
    revert: resume => ({
      ...withContent(resume, "customSections", structuredClone(previous)),
      presentation: { ...resume.presentation, sectionOrder: [...order], hiddenSections: [...hidden] },
    }),
  };
}

export function createRemoveCustomSectionCommand<T extends EditorDocument = Resume>(section: CustomSection): EditorCommand<T> {
  const captured = structuredClone(section);
  let previous: EditorDocument["content"]["customSections"];
  let order: string[] = [];
  let hidden: string[] = [];
  return {
    id: nextId(),
    label: "删除自定义小节",
    apply: resume => {
      if (!resume.content.customSections?.some(item => item.sectionId === captured.sectionId)) throw new Error("Custom section no longer exists");
      previous = structuredClone(resume.content.customSections);
      order = [...resume.presentation.sectionOrder];
      hidden = [...resume.presentation.hiddenSections];
      return {
        ...resume,
        content: { ...resume.content, customSections: resume.content.customSections.filter(item => item.sectionId !== captured.sectionId) },
        presentation: {
          ...resume.presentation,
          sectionOrder: order.filter(key => key !== captured.sectionId),
          hiddenSections: hidden.filter(key => key !== captured.sectionId),
        },
      };
    },
    revert: resume => ({
      ...withContent(resume, "customSections", structuredClone(previous)),
      presentation: { ...resume.presentation, sectionOrder: [...order], hiddenSections: [...hidden] },
    }),
  };
}
