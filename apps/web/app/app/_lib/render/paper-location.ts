export interface ResumeLocation {
  sectionId: string;
  itemId?: string;
}

export function entryLocationKey(sectionId: string, itemId: string) {
  return `${sectionId}/${itemId}`;
}

export function readPaperLocation(element: Element | null): ResumeLocation | null {
  const sectionId = element?.closest<HTMLElement>("[data-paper-section]")?.dataset.paperSection;
  if (!sectionId) return null;
  const itemId = element?.closest<HTMLElement>("[data-paper-entry]")?.dataset.paperEntry;
  return { sectionId, ...(itemId ? { itemId } : {}) };
}

/** Select from the visible page clones. A bilingual or continued section can have several fragments. */
export function paperTargets(stage: HTMLElement, location: ResumeLocation): HTMLElement[] {
  const sections = Array.from(stage.querySelectorAll<HTMLElement>(".pp-sheets [data-paper-section]"))
    .filter(section => section.dataset.paperSection === location.sectionId);
  if (!location.itemId) return sections.map(section => section.querySelector<HTMLElement>(":scope > h2") ?? section);
  return sections.flatMap(section => Array.from(section.querySelectorAll<HTMLElement>("[data-paper-entry]"))
    .filter(entry => entry.dataset.paperEntry === location.itemId));
}

/** Move only the owning pane, leaving the document and the other pane in place. */
export function revealInPane(pane: HTMLElement, target: HTMLElement, alignTop = false) {
  const bounds = pane.getBoundingClientRect();
  const rect = target.getBoundingClientRect();
  const margin = 16;
  const top = alignTop || rect.top < bounds.top + margin || rect.top >= bounds.bottom - margin
    ? pane.scrollTop + rect.top - bounds.top - margin
    : pane.scrollTop;
  const left = rect.left >= bounds.right - margin || rect.right <= bounds.left + margin
    ? pane.scrollLeft + rect.left - bounds.left - margin
    : pane.scrollLeft;
  pane.scrollTo?.({ top, left, behavior: "instant" });
}
