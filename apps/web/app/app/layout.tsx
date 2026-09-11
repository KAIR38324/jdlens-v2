import type { Metadata } from "next";
import Link from "next/link";
import { AiStatusBadge } from "./_components/AiStatusBadge";
import { NavLink } from "./_components/NavLink";
import { NetworkBootstrap } from "./_components/NetworkBootstrap";
import { NetworkIndicator } from "./_components/NetworkIndicator";
import { StorageGate } from "./_components/StorageGate";
import { ToastProvider } from "./_components/Toast";

export const metadata: Metadata = {
  title: "工作台",
};

const primaryNav = [
  { href: "/app", label: "总览" },
  { href: "/app/resumes", label: "简历" },
  { href: "/app/jds", label: "JD" },
  { href: "/app/match", label: "匹配" },
  { href: "/app/applications", label: "投递" },
  { href: "/app/interview", label: "面试" },
] as const;

const utilityNav = [
  { href: "/app/settings", label: "AI 状态与设置" },
  { href: "/app/data", label: "本地数据与备份" },
  { href: "/app/help", label: "帮助 / 隐私 / 版本" },
] as const;

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-paper text-ink md:flex">
      {/* F14：SW 注册（仅生产）+ 三态网络监控绑定，渲染为空 */}
      <NetworkBootstrap />
      {/* 左侧导航壳（移动端收为底部栏） */}
      <aside className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-surface md:static md:flex md:min-h-screen md:w-60 md:shrink-0 md:flex-col md:border-t-0 md:border-r">
        <div className="hidden items-baseline justify-between border-b border-hairline px-4 py-4 md:flex">
          <Link
            href="/"
            className="font-display text-lg font-semibold tracking-tight"
          >
            JDLens
          </Link>
          <span className="font-mono text-[10px] tracking-widest text-ink-soft">
            校样台
          </span>
        </div>

        <nav
          aria-label="工作台主导航"
          className="flex overflow-x-auto md:mt-2 md:block md:flex-1 md:overflow-visible"
        >
          <ul className="flex w-full md:block md:space-y-0.5">
            {primaryNav.map((item) => (
              <li key={item.href} className="flex-1 md:flex-none">
                <NavLink href={item.href} label={item.label} />
              </li>
            ))}
          </ul>
        </nav>

        {/* 底部三项：移动端收纳到底部栏之外，桌面端固定于侧栏底部 */}
        <nav
          aria-label="工作台辅助导航"
          className="hidden border-t border-hairline py-2 md:block"
        >
          <ul className="space-y-0.5">
            {utilityNav.map((item) => (
              <li key={item.href}>
                <NavLink href={item.href} label={item.label} />
              </li>
            ))}
          </ul>
        </nav>

        {/* 状态区：网络指示（F14）、AI 状态（F12）、本地优先承诺与版本，常驻侧栏底部 */}
        <div className="hidden border-t border-hairline px-4 py-3 md:block">
          <NetworkIndicator />
          <AiStatusBadge />
          <p className="text-xs leading-normal text-ink-soft">
            本地优先 · 数据保存在本设备
          </p>
          <p className="mt-1 font-mono text-[10px] tracking-widest text-ink-soft">
            v2.0.0 · M4
          </p>
        </div>
      </aside>

      {/* 移动端为底部导航栏留出空间 */}
      <main id="main" className="flex-1 pb-16 md:pb-0">
        <ToastProvider>
          <StorageGate>{children}</StorageGate>
        </ToastProvider>
      </main>
    </div>
  );
}
