"use client";

import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";

/** Own only the paper viewport; select mode leaves paper text to the browser. */
export function usePreviewPan(scrollRef: RefObject<HTMLDivElement | null>) {
  const [hand, setHand] = useState(false);
  const [panning, setPanning] = useState(false);
  const active = useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(null);
  const stop = (cancel = false) => {
    const drag = active.current;
    const container = scrollRef.current;
    active.current = null;
    setPanning(false);
    if (!drag || !container) return;
    if (cancel) { container.scrollLeft = drag.left; container.scrollTop = drag.top; }
    if (container.hasPointerCapture?.(drag.id)) container.releasePointerCapture(drag.id);
  };
  useEffect(() => {
    const cancel = () => {
      const drag = active.current;
      const container = scrollRef.current;
      active.current = null;
      setPanning(false);
      if (!drag || !container) return;
      container.scrollLeft = drag.left; container.scrollTop = drag.top;
      if (container.hasPointerCapture?.(drag.id)) container.releasePointerCapture(drag.id);
    };
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") { cancel(); setHand(false); } };
    window.addEventListener("blur", cancel); window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("blur", cancel); window.removeEventListener("keydown", key);
      const drag = active.current; active.current = null;
      if (drag && scrollRef.current?.hasPointerCapture?.(drag.id)) scrollRef.current.releasePointerCapture(drag.id);
    };
  }, [scrollRef]);
  return {
    hand, panning, setHand: (value: boolean) => { stop(); setHand(value); },
    handlers: {
      onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
        if (event.pointerType === "touch" || event.button !== 0 || event.isPrimary === false) return;
        const target = event.target as Element;
        if (target.closest("button, a, input, select, textarea") || (!hand && target.closest(".resume-page"))) return;
        const container = event.currentTarget;
        active.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: container.scrollLeft, top: container.scrollTop };
        container.setPointerCapture(event.pointerId);
        event.preventDefault(); setPanning(true);
      },
      onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
        const drag = active.current;
        if (drag?.id !== event.pointerId) return;
        event.currentTarget.scrollLeft = drag.left - (event.clientX - drag.x);
        event.currentTarget.scrollTop = drag.top - (event.clientY - drag.y);
      },
      onPointerUp: () => stop(), onPointerCancel: () => stop(true),
      onLostPointerCapture: () => { if (active.current) stop(); },
    },
  };
}
