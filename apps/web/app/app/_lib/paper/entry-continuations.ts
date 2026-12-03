const POINT = "[data-paper-point]";

export function consecutivePaperPoints(entry: HTMLElement): Element[] {
  if (!entry.hasAttribute("data-paper-entry")) return [];
  const points = Array.from(entry.querySelectorAll(POINT));
  if (points.length < 2) return [];
  return points.slice(1).every((point, index) => points[index]!.nextElementSibling === point) ? points : [];
}

/** Work on a disposable measuring tree. A slice keeps leading details on
 * the first row and trailing details on the last, in their original order. */
export function splitPaperEntry(
  row: HTMLElement,
  points: Element[],
  firstPageHeight: number,
  availableHeight: number,
  measure: (slice: HTMLElement) => number,
) {
  if (firstPageHeight <= 0 || availableHeight <= 0) return [];
  const skeleton = row.cloneNode(true) as HTMLElement;
  const placeholders = Array.from(skeleton.querySelectorAll(POINT));
  placeholders[0]!.replaceChildren();
  placeholders.slice(1).forEach(point => point.remove());

  function makeSlice(start: number, end: number): HTMLElement {
    const slice = skeleton.cloneNode(true) as HTMLElement;
    const anchor = slice.querySelector(POINT)!;
    const range = slice.ownerDocument.createRange();
    if (start > 0) {
      range.setStart(slice, 0);
      range.setEndBefore(anchor);
      range.deleteContents();
    }
    if (end < points.length) {
      range.setStartAfter(anchor);
      range.setEnd(slice, slice.childNodes.length);
      range.deleteContents();
    }
    anchor.replaceWith(...points.slice(start, end).map(point => point.cloneNode(true)));
    slice.dataset.paperEntryFragment = start > 0 ? "continued" : "start";
    return slice;
  }

  function measureSlice(slice: HTMLElement): number {
    row.replaceWith(slice);
    try {
      return measure(slice);
    } finally {
      slice.replaceWith(row);
    }
  }

  const slices: Array<{ el: HTMLElement; height: number }> = [];
  let start = 0;
  while (start < points.length) {
    const limit = start === 0 ? Math.min(firstPageHeight, availableHeight) : availableHeight;
    let low = start + 1;
    let high = points.length;
    let end = start;
    let best: (typeof slices)[number] | undefined;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      const probe = makeSlice(start, mid);
      const height = measureSlice(probe);
      if (height <= limit) {
        best = { el: probe, height };
        end = mid;
        low = mid + 1;
      } else {
        high = mid - 1;
      }
    }
    if (!best) return [];
    slices.push(best);
    start = end;
  }
  return slices.length > 1 ? slices : [];
}
