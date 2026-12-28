"use client";

import { usePathname } from "next/navigation";
import { useContext } from "react";
import { WorkspaceNavigation } from "./NavLink";

/** Keep the shared content surface stable while preserving preview geometry. */
export function RouteSurface({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const navigation = useContext(WorkspaceNavigation);
  const pending = !!navigation && navigation.target !== pathname;
  const preview = /^\/app\/resumes\/[^/]+\/preview$/.test(pathname);
  return <div className={`jd-route-surface${preview ? " jd-route-preview" : ""}`}
    aria-busy={pending || undefined} inert={pending}>{children}</div>;
}
