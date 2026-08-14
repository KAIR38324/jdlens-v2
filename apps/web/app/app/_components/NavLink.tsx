"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/**
 * 工作台导航项：用 usePathname 标注当前页（aria-current + 朱砂左轨）。
 * 无 JS 时退化为普通链接，导航依然可用。
 */
export function NavLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  const pathname = usePathname();
  const isActive =
    href === "/app" ? pathname === "/app" : pathname.startsWith(href);

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`block border-l-2 px-4 py-2 text-sm transition-colors duration-150 ${
        isActive
          ? "border-accent font-medium text-ink"
          : "border-transparent text-ink-soft hover:border-ink-soft hover:text-ink"
      }`}
    >
      {label}
    </Link>
  );
}
