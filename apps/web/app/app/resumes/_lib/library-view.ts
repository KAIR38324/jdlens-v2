/** Ephemeral UI snapshots, scoped to Next's back/forward entry id.
 * No entities are cached, and a document reload clears this module. */
export interface ResumeLibraryView {
  query: string;
  typeFilter: "all" | "master" | "variant" | "custom";
  showArchived: boolean;
  scrollY: number;
}

const views = new Map<string, ResumeLibraryView>();
const MAX_VIEWS = 20;

export function readLibraryView(entryId: string): ResumeLibraryView | undefined {
  const view = views.get(entryId);
  return view ? { ...view } : undefined;
}

export function rememberLibraryView(entryId: string, view: ResumeLibraryView): void {
  views.delete(entryId);
  views.set(entryId, { ...view });
  if (views.size > MAX_VIEWS) views.delete(views.keys().next().value!);
}
