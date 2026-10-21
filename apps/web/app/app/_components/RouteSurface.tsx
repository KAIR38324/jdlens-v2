"use client";

import { usePathname } from "next/navigation";

/** Keep the shared content surface stable while preserving preview geometry. */
export function RouteSurface({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const preview = /^\/app\/resumes\/[^/]+\/preview$/.test(pathname);
  return <div className={`jd-route-surface${preview ? " jd-route-preview" : ""}`}>{children}</div>;
}
