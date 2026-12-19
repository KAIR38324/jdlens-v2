import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BrandMark } from "../_components/BrandMark";
import { AiStatusBadge } from "./_components/AiStatusBadge";
import { DesktopInboxNotice } from './_components/DesktopInboxNotice';
import { NavLink } from "./_components/NavLink";
import { NetworkBootstrap } from "./_components/NetworkBootstrap";
import { NetworkIndicator } from "./_components/NetworkIndicator";
import { StorageGate } from "./_components/StorageGate";
import { RouteSurface } from "./_components/RouteSurface";
import { NavigationReads } from "./_components/NavigationReads";
import { RouteLoading } from "./_components/RouteLoading";
import { ToastProvider } from "./_components/Toast";
import { WorkMenu } from "./_components/WorkMenu";
import homeNavigation from "./home-navigation.module.css";
import "./workbench-ui.css";
import "./collection-ui.css";
import "./workflow-ui.css";
import "./entry-ui.css";

export const metadata: Metadata = {
  title: "工作台",
};

const primaryNav = [
  { href: "/app", label: "总览", icon: "overview" },
  { href: "/app/resumes", label: "简历", icon: "document" },
  { href: "/app/jds", label: "JD", icon: "job" },
  { href: "/app/match", label: "匹配", icon: "match" },
  { href: "/app/applications", label: "投递", icon: "applications" },
  { href: "/app/interview", label: "面试", icon: "interview" },
] as const;

const utilityNav = [
  { href: "/app/settings", label: "AI 状态与设置", icon: "settings" },
  { href: "/app/data", label: "本地数据与备份", icon: "archive" },
  { href: "/app/help", label: "帮助 / 隐私 / 版本", icon: "help" },
] as const;

function AppWordmark() {
  return <Link href="/" className="jd-app-wordmark" aria-label="JDLens · 首页">
    <BrandMark />
    <span>JDLens</span>
  </Link>;
}

export default function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="jd-app-shell min-h-screen bg-paper text-ink md:flex">
      <div className="jd-app-mobile-header no-print">
        <AppWordmark />
        <WorkMenu label="工作台设置" icon="settings" className="jd-app-mobile-menu">
          <nav aria-label="工作台辅助导航">
            {utilityNav.map(item => <NavLink key={item.href} {...item} />)}
          </nav>
        </WorkMenu>
      </div>
      {/* F14：SW 注册（仅生产）+ 三态网络监控绑定，渲染为空 */}
      <NetworkBootstrap />
      {/* 左侧导航壳（移动端收为底部栏） */}
      <aside className="jd-app-sidebar no-print fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-surface md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:self-start md:border-t-0 md:border-r">
        <div className="jd-app-sidebar__brand hidden md:flex">
          <AppWordmark />
        </div>

        <nav
          aria-label="工作台主导航"
          className="flex overflow-x-auto md:mt-2 md:block md:min-h-0 md:flex-1 md:overflow-y-auto"
        >
          <ul className="flex w-full md:block md:space-y-0.5">
            {primaryNav.map((item) => (
              <li key={item.href} className="flex-1 md:flex-none">
                <NavLink {...item} />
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
                <NavLink {...item} />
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
            v2.0.0-alpha.2
          </p>
        </div>
      </aside>

      {/* 移动端为底部导航栏留出空间 */}
      <main id="main" className={`jd-app-main min-w-0 flex-1 md:pb-0 ${homeNavigation.content}`}>
        <ToastProvider>
          <DesktopInboxNotice />
          <RouteSurface>
            <StorageGate>
              {/* Keep one revealed boundary across routes, including cold chunk loads. */}
              <NavigationReads>
                <Suspense fallback={<RouteLoading message="正在打开页面…" />}>
                  {children}
                </Suspense>
              </NavigationReads>
            </StorageGate>
          </RouteSurface>
        </ToastProvider>
      </main>
    </div>
  );
}
