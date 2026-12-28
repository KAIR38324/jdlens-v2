import { useLayoutEffect, useRef, type RefObject } from "react";

type Position = { x: number; y: number };
type Snapshot = { at: number; cards: Map<string, Position> };

export function findBoardCard(root: HTMLElement, id: string) {
  for (const card of root.querySelectorAll<HTMLElement>("[data-card-id]")) {
    if (card.dataset.cardId === id) return card;
  }
}

/** Sample only the visible parts of the two affected lanes, only on a move. */
export function useBoardMotion(board: RefObject<HTMLElement | null>, records: readonly unknown[]) {
  const pending = useRef<Snapshot | null>(null);
  const playing = useRef(new Set<Animation>());

  useLayoutEffect(() => {
    if (!window.matchMedia) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const animations = playing.current;
    const stop = () => {
      pending.current = null;
      for (const animation of animations) animation.cancel();
      animations.clear();
    };
    preference.addEventListener("change", stop);
    return () => {
      preference.removeEventListener("change", stop);
      stop();
    };
  }, []);

  useLayoutEffect(() => {
    const root = board.current;
    const snapshot = pending.current;
    pending.current = null;
    if (!snapshot || !root || document.hidden || performance.now() - snapshot.at > 800) return;
    const tokens = getComputedStyle(root);
    const duration = parseFloat(tokens.getPropertyValue("--desk-marker"));
    if (!duration) return;
    const easing = tokens.getPropertyValue("--desk-ease").trim();
    const effects: { card: HTMLElement; x: number; y: number }[] = [];
    for (const card of root.querySelectorAll<HTMLElement>("[data-card-id]")) {
      const previous = snapshot.cards.get(card.dataset.cardId!);
      if (!previous) continue;
      const rect = card.getBoundingClientRect();
      // Lanes clip their contents. Enter a new lane from its near edge.
      const x = Math.max(-22, Math.min(22, previous.x - rect.left));
      const y = Math.max(-rect.height, Math.min(rect.height, previous.y - rect.top));
      if (Math.abs(x) + Math.abs(y) > 1) effects.push({ card, x, y });
    }
    for (const animation of playing.current) animation.cancel();
    for (const { card, x, y } of effects) {
      const animation = card.animate([{ translate: `${x}px ${y}px` }, { translate: "none" }], { duration, easing });
      const forget = () => playing.current.delete(animation);
      playing.current.add(animation);
      animation.finished.then(forget, forget);
    }
  }, [board, records]);

  return (id: string, target: string) => {
    const root = board.current;
    if (!root?.animate || document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const source = findBoardCard(root, id)?.closest("[data-lane]");
    const cards = new Map<string, Position>();
    for (const lane of root.querySelectorAll<HTMLElement>("[data-lane]")) {
      if (lane !== source && lane.dataset.lane !== target) continue;
      const list = lane.querySelector(".desk-board-list")?.getBoundingClientRect();
      if (!list) continue;
      for (const card of lane.querySelectorAll<HTMLElement>("[data-card-id]")) {
        const rect = card.getBoundingClientRect();
        if (rect.top > list.bottom + rect.height) break;
        if (rect.bottom >= list.top) cards.set(card.dataset.cardId!, { x: rect.left, y: rect.top });
      }
    }
    const snapshot = { at: performance.now(), cards };
    pending.current = snapshot;
    return () => { if (pending.current === snapshot) pending.current = null; };
  };
}
