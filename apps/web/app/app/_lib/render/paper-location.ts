export interface ResumeLocation {
  sectionId: string;
  itemId?: string;
}

export interface PaperPointAnchor {
  lane: string | undefined;
  index: number;
  occurrence: number;
  text: string;
  previous: string | undefined;
  next: string | undefined;
  offset: number;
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

function paperLane(node: HTMLElement) {
  return node.closest<HTMLElement>("[data-paper-lane]")?.dataset.paperLane;
}

function entryPoints(stage: HTMLElement, location: ResumeLocation, lane: string | undefined) {
  const fragments = paperTargets(stage, location);
  const sameLane = fragments.filter(fragment => paperLane(fragment) === lane);
  return (sameLane.length ? sameLane : fragments)
    .flatMap(fragment => Array.from(fragment.querySelectorAll<HTMLElement>("[data-paper-point]")));
}

const pointText = (point: HTMLElement) => point.textContent?.trim() ?? "";

export function capturePaperPoint(stage: HTMLElement, location: ResumeLocation, source: HTMLElement): PaperPointAnchor | null {
  const point = source.closest<HTMLElement>("[data-paper-point]");
  if (!location.itemId || !point) return null;
  const lane = paperLane(point);
  const points = entryPoints(stage, location, lane);
  const index = points.indexOf(point);
  if (index < 0) return null;
  const texts = points.map(pointText);
  const text = texts[index]!;
  return {
    lane,
    index,
    occurrence: texts.slice(0, index).filter(value => value === text).length,
    text,
    previous: texts[index - 1],
    next: texts[index + 1],
    offset: point.getBoundingClientRect().top - stage.getBoundingClientRect().top,
  };
}

export function findPaperPoint(stage: HTMLElement, location: ResumeLocation, anchor: PaperPointAnchor): HTMLElement | null {
  const points = entryPoints(stage, location, anchor.lane);
  const matches = points.filter(point => pointText(point) === anchor.text);
  const exact = matches[anchor.occurrence] ?? matches.at(-1);
  if (exact) return exact;

  // A revised point can still be found between its unchanged neighbors.
  const texts = points.map(pointText);
  const previous = anchor.previous === undefined ? -1 : texts.lastIndexOf(anchor.previous);
  const next = anchor.next === undefined ? -1 : texts.indexOf(anchor.next, previous + 1);
  const index = previous >= 0 ? previous + 1 : next >= 0 ? Math.max(0, next - 1) : anchor.index;
  return points[Math.min(index, points.length - 1)] ?? null;
}

/** Use the viewport center, within one page from the top when multiple sheets fit. */
export function paperReadingPosition(pane: HTMLElement, pagePitch: number) {
  const rect = pane.getBoundingClientRect();
  return {
    x: rect.left + pane.clientLeft + pane.clientWidth / 2,
    y: rect.top + pane.clientTop + Math.min(pane.clientHeight / 2, Math.max(0, pagePitch - 1)),
  };
}

export function paperPageInViewport(pane: HTMLElement, pagePitch: number, pageCount: number) {
  const sheets = pane.querySelector<HTMLElement>(".pp-sheets");
  if (!sheets || !pane.clientHeight) return null;
  const offset = paperReadingPosition(pane, pagePitch).y - sheets.getBoundingClientRect().top;
  return Math.min(pageCount, Math.max(1, Math.floor(offset / pagePitch) + 1));
}

export function scrollPaneInstantly(pane: HTMLElement, position: { top: number; left: number }) {
  // Replace a running smooth scroll before setting the new position.
  pane.scrollTo?.({ ...position, behavior: "smooth" });
  pane.scrollTo?.({ ...position, behavior: "instant" });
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
  scrollPaneInstantly(pane, { top, left });
}
