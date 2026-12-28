"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { startTransition, useEffect, useLayoutEffect, useMemo, useOptimistic, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { BrandMark } from "../../_components/BrandMark";
import { NavLink, WorkspaceNavigation } from "./NavLink";
import { WorkIcon } from "./WorkIcon";
import { WorkMenu } from "./WorkMenu";
import { WorkspaceSearch } from "./WorkspaceSearch";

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

const destinations = [...primaryNav, ...utilityNav] as const;
const densities = { compact: "紧凑", standard: "标准", roomy: "宽松" };
const storageKey = "jdlens.workspace.appearance.v1";
const defaultWidth = 240;
const minWidth = 196;
const maxWidth = 304;
const clampWidth = (width: number) => Math.min(maxWidth, Math.max(minWidth, Math.round(width)));
type Appearance = { width: number; collapsed: boolean; density: keyof typeof densities };
const defaults: Appearance = { width: defaultWidth, collapsed: false, density: "standard" };

function NavigationProgress({ target }: { target: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 210);
    return () => clearTimeout(timer);
  }, []);
  return visible ? <div className="desk-route-progress" role="status">
    正在打开{destinations.find(item => item.href === target)?.label ?? "页面"}…
  </div> : null;
}

function AppWordmark() {
  return <Link href="/" className="jd-app-wordmark" aria-label="JDLens · 首页">
    <BrandMark /><span>JDLens</span>
  </Link>;
}

function SidebarResize({ width, onChange }: { width: number; onChange: (value: number) => void }) {
  const drag = useRef<{ pointer: number; offset: number } | null>(null);
  return <div role="separator" aria-label="调整侧栏宽度" aria-orientation="vertical"
    aria-valuemin={minWidth} aria-valuemax={maxWidth} aria-valuenow={width}
    tabIndex={0} className="desk-resize" title="拖动或按左右键调整，双击恢复默认宽度"
    onKeyDown={event => {
      if (drag.current && event.key === "Escape") {
        event.preventDefault();
        event.currentTarget.releasePointerCapture(drag.current.pointer);
        event.currentTarget.parentElement?.style.removeProperty("--desk-nav-drag");
        drag.current = null;
        return;
      }
      const values: Record<string, number> = {
        ArrowLeft: width - 8, ArrowRight: width + 8, Home: minWidth, End: maxWidth, Enter: defaultWidth,
      };
      const next = values[event.key];
      if (typeof next !== "number") return;
      event.preventDefault();
      onChange(clampWidth(next));
    }}
    onDoubleClick={() => onChange(defaultWidth)}
    onPointerDown={event => {
      if (event.button !== 0 || !event.isPrimary) return;
      event.currentTarget.focus({ preventScroll: true });
      drag.current = { pointer: event.pointerId, offset: width - event.clientX };
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={event => {
      if (drag.current?.pointer !== event.pointerId) return;
      const next = clampWidth(event.clientX + drag.current.offset);
      event.currentTarget.parentElement?.style.setProperty("--desk-nav-drag", next + "px");
    }}
    onPointerUp={event => {
      if (drag.current?.pointer !== event.pointerId) return;
      const node = event.currentTarget.parentElement;
      const next = parseInt(node?.style.removeProperty("--desk-nav-drag") ?? "", 10);
      if (Number.isFinite(next)) onChange(next);
      drag.current = null;
    }}
    onLostPointerCapture={event => {
      event.currentTarget.parentElement?.style.removeProperty("--desk-nav-drag");
      drag.current = null;
    }}
  />;
}

/** Only device appearance preferences are persisted. Never copy workspace records here. */
export function WorkspaceFrame({ children, status }: { children: ReactNode; status: ReactNode }) {
  const pathname = usePathname();
  const [target, select] = useOptimistic(pathname);
  const navigation = useMemo(() => ({
    pathname, target, select: (href: string) => startTransition(() => select(href)),
  }), [pathname, target, select]);
  const [appearance, setAppearance] = useState(defaults);
  const [searchOpen, setSearchOpen] = useState(false);
  const { width, collapsed, density } = appearance;
  const documentRoute = /^\/app\/resumes\/[^/]+\/(edit|preview)$/.test(pathname);
  useLayoutEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
      if (!saved) return;
      setAppearance({
        width: Number.isFinite(saved.width) ? clampWidth(saved.width) : defaultWidth,
        collapsed: saved.collapsed === true,
        density: Object.hasOwn(densities, saved.density) ? saved.density : "standard",
      });
    } catch { /* Private mode and invalid preferences both use the defaults. */ }
  }, []);
  const update = (patch: Partial<Appearance>) => {
    const next = { ...appearance, ...patch };
    setAppearance(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep in memory. */ }
  };
  const toggleLabel = collapsed ? "展开侧栏" : "收起侧栏";
  const densityOptions = (Object.keys(densities) as Array<keyof typeof densities>).map(value =>
    <button key={value} type="button" aria-pressed={density === value}
      onClick={() => update({ density: value })}>
      <WorkIcon name={density === value ? "check" : "density"} />{densities[value]}密度
    </button>);
  const search = <button type="button" className="desk-search-trigger" aria-label="快速跳转"
    aria-haspopup="dialog" aria-keyshortcuts="Control+k Meta+k" onClick={() => setSearchOpen(true)}>
    <WorkIcon name="search" /><span>快速跳转</span><kbd>Ctrl K</kbd>
  </button>;

  return <WorkspaceNavigation value={navigation}>
    <div className="jd-workspace jd-app-shell min-h-screen md:flex" data-density={density}
      data-collapsed={collapsed || undefined} data-document={documentRoute || undefined}
      style={{ "--desk-nav-width": width + "px" } as CSSProperties}>
      <div className="jd-app-mobile-header no-print">
        <AppWordmark />
        {search}
        <WorkMenu label="工作台设置" icon="settings" className="jd-app-mobile-menu">
          <nav aria-label="工作台辅助导航">
            {utilityNav.map(item => <NavLink key={item.href} {...item} />)}
          </nav>
          <div className="jd-work-menu__divider" />
          {densityOptions}
        </WorkMenu>
      </div>

      <aside className="jd-app-sidebar no-print fixed inset-x-0 bottom-0 z-40 md:sticky md:top-0 md:flex md:h-dvh md:shrink-0 md:flex-col md:self-start">
        <div className="jd-app-sidebar__brand hidden md:flex">
          <AppWordmark />
          <button type="button" className="jd-work-button jd-work-icon-button" title={toggleLabel}
            aria-label={toggleLabel} aria-expanded={!collapsed} onClick={() => update({ collapsed: !collapsed })}>
            <WorkIcon name={collapsed ? "sidebar" : "collapse"} />
          </button>
        </div>
        <div className="desk-shortcuts hidden md:block">{search}</div>
        <nav aria-label="工作台主导航" className="desk-primary">
          <div className="desk-nav-heading hidden md:flex">
            <span>工作台</span>
            <WorkMenu label="工作台布局" icon="density" topLayer className="desk-density">
              {densityOptions}
              <div className="jd-work-menu__divider" />
              <button type="button" onClick={() => update(defaults)}><WorkIcon name="reset" />恢复默认布局</button>
            </WorkMenu>
          </div>
          <ul className="flex w-full md:block">
            {primaryNav.map(item => <li key={item.href} className="flex-1 md:flex-none">
              <NavLink {...item} />
            </li>)}
          </ul>
        </nav>
        <nav aria-label="工作台辅助导航" className="desk-secondary hidden md:block">
          <ul>{utilityNav.map(item => <li key={item.href}><NavLink {...item} /></li>)}</ul>
        </nav>
        <div className="desk-device hidden md:block">
          {status}
          <p><WorkIcon name="device" />本地优先 · 数据保存在本设备</p>
          <p>v2.0.0</p>
        </div>
        {!collapsed && <SidebarResize width={width} onChange={value => update({ width: value })} />}
      </aside>
      {pathname !== target && <NavigationProgress key={target} target={target} />}
      {children}
      <WorkspaceSearch open={searchOpen} onOpenChange={setSearchOpen} destinations={destinations} />
    </div>
  </WorkspaceNavigation>;
}
