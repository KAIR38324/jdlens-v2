/** Shared document lock, with exact restoration when the last modal closes. */
let lockCount = 0;
let restore: (() => void) | null = null;

export function lockDocumentScroll(): () => void {
  if (lockCount === 0) {
    const root = document.documentElement;
    const body = document.body;
    const rootOverflow = root.style.overflow;
    const bodyOverflow = body.style.overflow;
    const rootPadding = root.style.paddingRight;
    // Feature support does not mean this route has reserved a gutter. Preview
    // uses its established width, so compensate its actual scrollbar instead.
    const rootStyle = getComputedStyle(root);
    const hasStableGutter = rootStyle.getPropertyValue("scrollbar-gutter").includes("stable");
    const scrollbarWidth = Math.max(0, window.innerWidth - root.clientWidth);
    if (!hasStableGutter && scrollbarWidth > 0) {
      root.style.paddingRight = `${(parseFloat(rootStyle.paddingRight) || 0) + scrollbarWidth}px`;
    }
    root.style.overflow = "hidden";
    body.style.overflow = "hidden";
    restore = () => {
      root.style.overflow = rootOverflow;
      body.style.overflow = bodyOverflow;
      root.style.paddingRight = rootPadding;
    };
  }
  lockCount += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    lockCount -= 1;
    if (lockCount === 0) { restore?.(); restore = null; }
  };
}
