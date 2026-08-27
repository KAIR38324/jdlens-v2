/**
 * Editor commands beyond the domain factories: entry add/remove and custom
 * section add/remove. Each carries exactly the data needed to revert
 * (F05: 当前会话撤销/重做 via the command model).
 */
import type { Resume, ResumeContent } from "@jdlens/contract-client/generated";
import type { EditorCommand } from "@jdlens/domain";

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

function withContent(resume: Resume, key: string, list: unknown[]): Resume {
  return {
    ...resume,
    content: { ...resume.content, [key]: list } as ResumeContent,
  };
}

export function newEmptyEntry(): Entry {
  return { itemId: crypto.randomUUID(), title: "", bullets: [] };
}

export function createAddEntryCommand(sectionKey: EntryArrayKey, entry: Entry): EditorCommand {
  const id = nextId();
  return {
    id,
    label: "添加条目",
    apply: (resume) =>
      withContent(resume, sectionKey, [
        ...((resume.content[sectionKey] as Entry[] | undefined) ?? []),
        entry,
      ]),
    revert: (resume) =>
      withContent(
        resume,
        sectionKey,
        ((resume.content[sectionKey] as Entry[] | undefined) ?? []).filter(
          (item) => item.itemId !== entry.itemId,
        ),
      ),
  };
}

export function createRemoveEntryCommand(
  sectionKey: EntryArrayKey,
  index: number,
  entry: Entry,
): EditorCommand {
  const id = nextId();
  return {
    id,
    label: "删除条目",
    apply: (resume) =>
      withContent(
        resume,
        sectionKey,
        ((resume.content[sectionKey] as Entry[] | undefined) ?? []).filter((_, i) => i !== index),
      ),
    revert: (resume) => {
      const list = [...((resume.content[sectionKey] as Entry[] | undefined) ?? [])];
      list.splice(Math.min(index, list.length), 0, entry);
      return withContent(resume, sectionKey, list);
    },
  };
}

export function createAddCustomSectionCommand(section: CustomSection): EditorCommand {
  const id = nextId();
  const apply = (resume: Resume): Resume => ({
    ...resume,
    content: {
      ...resume.content,
      customSections: [...(resume.content.customSections ?? []), section],
    },
    presentation: {
      ...resume.presentation,
      sectionOrder: [...resume.presentation.sectionOrder, section.sectionId],
    },
  });
  return {
    id,
    label: "添加自定义小节",
    apply,
    revert: (resume) => ({
      ...resume,
      content: {
        ...resume.content,
        customSections: (resume.content.customSections ?? []).filter(
          (s) => s.sectionId !== section.sectionId,
        ),
      },
      presentation: {
        ...resume.presentation,
        sectionOrder: resume.presentation.sectionOrder.filter((key) => key !== section.sectionId),
        hiddenSections: resume.presentation.hiddenSections.filter(
          (key) => key !== section.sectionId,
        ),
      },
    }),
  };
}

export function createRemoveCustomSectionCommand(section: CustomSection): EditorCommand {
  const id = nextId();
  return {
    id,
    label: "删除自定义小节",
    apply: (resume) => ({
      ...resume,
      content: {
        ...resume.content,
        customSections: (resume.content.customSections ?? []).filter(
          (s) => s.sectionId !== section.sectionId,
        ),
      },
      presentation: {
        ...resume.presentation,
        sectionOrder: resume.presentation.sectionOrder.filter((key) => key !== section.sectionId),
        hiddenSections: resume.presentation.hiddenSections.filter(
          (key) => key !== section.sectionId,
        ),
      },
    }),
    revert: (resume) => ({
      ...resume,
      content: {
        ...resume.content,
        customSections: [...(resume.content.customSections ?? []), section],
      },
      presentation: {
        ...resume.presentation,
        sectionOrder: [...resume.presentation.sectionOrder, section.sectionId],
      },
    }),
  };
}
