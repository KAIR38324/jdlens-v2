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

  // Hint from the intact row so ordinary continuations need only check nearby cuts.
  // Each chosen cut still uses the layout of its actual slice, including spacing.
  const rowTop = row.getBoundingClientRect().top;
  const boxes = points.map(point => point.getBoundingClientRect());
  const verticalFlow = boxes.every((box, index) => box.height > 0 && (index === 0 || box.top > boxes[index - 1]!.top));

  const slices: Array<{ el: HTMLElement; height: number }> = [];
  let start = 0;
  while (start < points.length) {
    const limit = start === 0 ? Math.min(firstPageHeight, availableHeight) : availableHeight;
    let low = start + 1;
    let high = points.length;
    const bottom = (start === 0 ? rowTop : boxes[start]!.top) + limit;
    let hint = low;
    if (verticalFlow) {
      while (hint < points.length && boxes[hint]!.bottom <= bottom) hint++;
    } else {
      hint = Math.floor((low + high) / 2);
    }
    let probeEnd = hint;
    let end = start;
    let best: (typeof slices)[number] | undefined;
    while (low <= high) {
      const probe = makeSlice(start, probeEnd);
      const height = measureSlice(probe);
      const fits = height <= limit;
      if (fits) {
        best = { el: probe, height };
        end = probeEnd;
        low = probeEnd + 1;
      } else {
        high = probeEnd - 1;
      }
      if (verticalFlow && probeEnd === hint) probeEnd = fits ? low : high;
      else probeEnd = Math.floor((low + high) / 2);
    }
    if (!best) return [];
    slices.push(best);
    start = end;
  }
  return slices.length > 1 ? slices : [];
}
