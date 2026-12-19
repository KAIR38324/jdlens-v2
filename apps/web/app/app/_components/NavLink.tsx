"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { WorkIcon, type WorkIconName } from "./WorkIcon";
import { SelectionMark } from "./SelectionMark";

/**
 * 工作台导航项：用 usePathname 标注当前页。
 * 当前项的底色、字重和位置标记在桌面和手机上沿用同一套规则。
 * 无 JS 时退化为普通链接，导航依然可用。
 */
export function NavLink({
  href,
  label,
  icon,
}: {
  href: string;
  label: string;
  icon: WorkIconName;
}) {
  const pathname = usePathname();
  const isActive =
    pathname === href || (href !== "/app" && pathname.startsWith(`${href}/`));

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className="jd-nav-link"
    >
      <SelectionMark active={isActive} />
      <WorkIcon name={icon} />
      <span>{label}</span>
      <PendingHint />
    </Link>
  );
}

function PendingHint() {
  const { pending } = useLinkStatus();
  return <span className="jd-nav-hint" data-pending={pending || undefined} aria-hidden="true" />;
}
