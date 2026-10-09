"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";

/**
 * 工作台导航项：用 usePathname 标注当前页。
 * 当前项三重指示：aria-current + 朱砂标线 + 纸面底色（不只依赖颜色）。
 * 桌面侧栏为左轨（border-l），移动端底部栏转为顶轨（border-t）。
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
      className={`jd-nav-link relative block border-t-2 px-4 py-2.5 text-center text-sm transition-colors duration-150 md:border-t-0 md:border-l-2 md:py-2 md:text-left ${
        isActive
          ? "border-accent bg-paper font-medium text-ink"
          : "border-transparent text-ink-soft hover:border-ink-soft hover:text-ink"
      }`}
    >
      {label}<PendingHint />
    </Link>
  );
}

function PendingHint() {
  const { pending } = useLinkStatus();
  return <span className="jd-nav-hint" data-pending={pending || undefined} aria-hidden="true" />;
}
