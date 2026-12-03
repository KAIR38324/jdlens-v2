import type { ResumeContent } from "@jdlens/contract-client/generated";
import { defaultSectionOrder } from "./wizard.js";

const CUSTOM_PREFIX = "custom:";
const CUSTOM_GROUP = "customSections";
// ResumePresentation bounds the persisted list to 50 entries.
const MAX_HIDDEN_SECTIONS = 50;

/** Resolve the ids used by the editor, paper and layout analysis in the same order. */
export function orderedResumeSectionIds(content: ResumeContent, declared: readonly string[]): string[] {
  const canonical = new Set(defaultSectionOrder(content));
  const aliases = new Map((content.customSections ?? []).map(({ sectionId }) => [`${CUSTOM_PREFIX}${sectionId}`, sectionId]));
  const ordered = declared.map(key => aliases.get(key) ?? key).filter(key => canonical.has(key));
  return [...new Set([...ordered, ...canonical])];
}

/** Older side panels also recognize prefixed and whole-group custom flags. */
export function hiddenResumeSectionIds(content: ResumeContent | undefined, stored: readonly string[]): ReadonlySet<string> {
  const hidden = new Set(stored);
  for (const { sectionId } of content?.customSections ?? []) {
    if (hidden.has(CUSTOM_GROUP) || hidden.has(`${CUSTOM_PREFIX}${sectionId}`)) hidden.add(sectionId);
  }
  return hidden;
}

export function updateHiddenResumeSections(content: ResumeContent, stored: readonly string[], sectionId: string, hide: boolean): string[] {
  if (hide && hiddenResumeSectionIds(content, stored).has(sectionId)) return [...stored];
  const customIds = (content.customSections ?? []).map(section => section.sectionId);
  const isCustom = customIds.includes(sectionId);
  const groupRestore = !hide && isCustom && stored.includes(CUSTOM_GROUP);
  const keys = new Set(hide ? [...stored, sectionId] : stored.filter(key =>
    key !== sectionId && !(isCustom && key === `${CUSTOM_PREFIX}${sectionId}`) && !(groupRestore && key === CUSTOM_GROUP),
  ));
  if (groupRestore) {
    for (const id of customIds) {
      if (id !== sectionId && !keys.has(`${CUSTOM_PREFIX}${id}`)) keys.add(id);
    }
  }
  if (keys.size <= MAX_HIDDEN_SECTIONS) return [...keys];

  // Keep actual sections hidden when older orphaned or duplicate flags fill the list.
  const effective = hiddenResumeSectionIds(content, [...keys]);
  const protectedKeys = [CUSTOM_GROUP, "basics", "summary", ...defaultSectionOrder(content)].filter(key => effective.has(key));
  return [...new Set([...protectedKeys, ...keys])].slice(0, MAX_HIDDEN_SECTIONS);
}
