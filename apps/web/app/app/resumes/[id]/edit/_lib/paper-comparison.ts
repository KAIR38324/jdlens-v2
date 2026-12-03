import { canonicalStringify, hiddenResumeSectionIds } from "@jdlens/domain";
import type { ResumeEditableContent } from "../../../_lib/resume-asset";
import { entryLocationKey, type ResumeLocation } from "../../../../_lib/render/paper-location";
import { resolveEditorSections, type EditorSection, type EntryArrayKey } from "./section-meta";

export type PaperDifference = {
  key: string;
  label: string;
  location: ResumeLocation;
};

const differs = (left: unknown, right: unknown) => canonicalStringify(left) !== canonicalStringify(right);

function entries(snapshot: ResumeEditableContent, section: EditorSection | undefined) {
  if (!section) return [];
  return section.builtIn ? snapshot.content[section.id as EntryArrayKey] ?? [] : section.custom?.items ?? [];
}

/** Match original entries by section and ID. Old drafts may contain duplicate IDs within a section. */
function uniqueEntries(items: ReturnType<typeof entries>) {
  const result = new Map<string, (typeof items)[number] | null>();
  for (const item of items) result.set(item.itemId, result.has(item.itemId) ? null : item);
  return result;
}

export function findPaperDifferences(left: ResumeEditableContent, right: ResumeEditableContent): PaperDifference[] {
  const result: PaperDifference[] = [];
  const leftHidden = hiddenResumeSectionIds(left.content, left.presentation.hiddenSections);
  const rightHidden = hiddenResumeSectionIds(right.content, right.presentation.hiddenSections);
  const visibilityChanged = (id: string) => leftHidden.has(id) !== rightHidden.has(id);
  const { summary: leftSummary, ...leftBasics } = left.content.basics;
  const { summary: rightSummary, ...rightBasics } = right.content.basics;

  if (differs(leftBasics, rightBasics) || differs(left.content.targetRoles ?? [], right.content.targetRoles ?? [])) {
    result.push({ key: "basics", label: "基本信息", location: { sectionId: "basics" } });
  }
  if (leftSummary !== rightSummary || ((leftSummary || rightSummary) && visibilityChanged("summary"))) {
    result.push({ key: "summary", label: "个人总结", location: { sectionId: "summary" } });
  }

  const leftSections = new Map(resolveEditorSections(left).map(section => [section.id, section]));
  const rightSections = new Map(resolveEditorSections(right).map(section => [section.id, section]));
  for (const sectionId of new Set([...leftSections.keys(), ...rightSections.keys()])) {
    const leftSection = leftSections.get(sectionId);
    const rightSection = rightSections.get(sectionId);
    const leftItems = entries(left, leftSection);
    const rightItems = entries(right, rightSection);
    const sectionTitle = rightSection?.title ?? leftSection?.title ?? sectionId;
    const changedEntries = differs(leftItems, rightItems);
    if (!changedEntries && leftSection?.title === rightSection?.title && !visibilityChanged(sectionId)) continue;
    result.push({ key: sectionId, label: sectionTitle, location: { sectionId } });
    if (!changedEntries) continue;

    const before = uniqueEntries(leftItems);
    const after = uniqueEntries(rightItems);
    for (const itemId of new Set([...before.keys(), ...after.keys()])) {
      const leftItem = before.get(itemId);
      const rightItem = after.get(itemId);
      if (leftItem === null || rightItem === null || !differs(leftItem, rightItem)) continue;
      const item = rightItem ?? leftItem;
      if (!item) continue;
      const ordered = rightItem ? rightItems : leftItems;
      const number = ordered.findIndex(entry => entry.itemId === itemId) + 1;
      result.push({
        key: entryLocationKey(sectionId, itemId),
        label: `${sectionTitle} · 第 ${number} 条${item.title.trim() ? ` ${item.title}` : ""}`,
        location: { sectionId, itemId },
      });
    }
  }
  return result;
}
