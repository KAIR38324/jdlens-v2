"use client";

import Link, { useLinkStatus } from "next/link";
import { createContext, useContext } from "react";
import { WorkIcon, type WorkIconName } from "./WorkIcon";
import { SelectionMark } from "./SelectionMark";

export const WorkspaceNavigation = createContext<{
  pathname: string;
  target: string;
  select: (path: string) => void;
} | null>(null);

/** The marker responds to intent. aria-current always describes the committed page. */
export function NavLink({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: WorkIconName;
}) {
  const navigation = useContext(WorkspaceNavigation);
  const matches = (path?: string) => path === href || (href !== "/app" && path?.startsWith(`${href}/`));
  const isActive = !!matches(navigation?.target);

  return (
    <Link
      href={href}
      aria-current={matches(navigation?.pathname) ? "page" : undefined}
      aria-label={label}
      data-selected={isActive || undefined}
      onNavigate={() => navigation?.select(href)}
      className="jd-nav-link"
    >
      <SelectionMark active={isActive} />
      <WorkIcon name={icon} />
      <span className="jd-nav-label">{label}</span>
      <PendingHint />
    </Link>
  );
}

function PendingHint() {
  const { pending } = useLinkStatus();
  return <span className="jd-nav-hint" data-pending={pending || undefined} aria-hidden="true" />;
}
