/** Ephemeral UI snapshots, scoped to Next's back/forward entry id.
 * No entities are cached, and a document reload clears this module. */
export interface ResumeLibraryView {
  query: string;
  typeFilter: "all" | "master" | "variant" | "custom";
  showArchived: boolean;
  scrollY: number;
  focusId?: string;
}

const views = new Map<string, ResumeLibraryView>();
const MAX_VIEWS = 20;
let departure: { id: string; view: ResumeLibraryView } | undefined;
let returned: ResumeLibraryView | undefined;

/** A same-tab edit can carry its originating view back without persisting assets. */
export function rememberLibraryEdit(id: string, view: ResumeLibraryView): void {
  departure = { id, view: { ...view, focusId: id } };
}

/** Only the matching editor may claim the departure; unrelated editors cannot reuse it. */
export function claimLibraryEdit(id: string): ResumeLibraryView | undefined {
  const found = departure?.id === id ? departure.view : undefined;
  departure = undefined;
  return found ? { ...found } : undefined;
}

export function returnToLibrary(view: ResumeLibraryView): void {
  returned = { ...view };
}

export function takeLibraryReturn(): ResumeLibraryView | undefined {
  const view = returned;
  returned = undefined;
  return view ? { ...view } : undefined;
}

export function readLibraryView(entryId: string): ResumeLibraryView | undefined {
  const view = views.get(entryId);
  return view ? { ...view } : undefined;
}

export function rememberLibraryView(entryId: string, view: ResumeLibraryView): void {
  views.delete(entryId);
  views.set(entryId, { ...view });
  if (views.size > MAX_VIEWS) views.delete(views.keys().next().value!);
}
