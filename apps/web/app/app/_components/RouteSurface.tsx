"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/** A brief arrival cue; the same subtree stays mounted and navigation never waits. */
export function RouteSurface({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const surfaceRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    const surface = surfaceRef.current;
    const preference = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!surface?.animate || preference?.matches) return;
    const animation = surface.animate([{ opacity: 0.82 }, { opacity: 1 }], {
      duration: 140, easing: "cubic-bezier(.2,.6,.2,1)",
    });
    const stop = () => { if (preference?.matches) animation.cancel(); };
    preference?.addEventListener("change", stop);
    return () => { animation.cancel(); preference?.removeEventListener("change", stop); };
  }, [pathname]);
  const preview = /^\/app\/resumes\/[^/]+\/preview$/.test(pathname);
  return <div ref={surfaceRef} className={`jd-route-surface${preview ? " jd-route-preview" : ""}`}>{children}</div>;
}
