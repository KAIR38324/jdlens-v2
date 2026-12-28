"use client";

import { useContext, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Dialog } from "./Dialog";
import { WorkspaceNavigation } from "./NavLink";
import { WorkIcon, type WorkIconName } from "./WorkIcon";

type Destination = { href: string; label: string; icon: WorkIconName };
const shortcuts: Destination[] = [
  { href: "/app/resumes/new", label: "新建母版简历", icon: "plus" },
  { href: "/app/resumes/import", label: "导入简历", icon: "upload" },
  { href: "/app/jds/new", label: "新建 JD", icon: "plus" },
  { href: "/app/applications?create=1", label: "新增投递", icon: "plus" },
  { href: "/app/applications?reminders=1", label: "投递提醒", icon: "bell" },
];
const names: Record<string, string> = {
  "/app": "总览", "/app/resumes": "简历资产库", "/app/jds": "JD 库",
  "/app/match": "匹配工作区", "/app/applications": "投递管理", "/app/interview": "面试准备",
};

export function WorkspaceSearch({ open, onOpenChange, destinations }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  destinations: readonly Destination[];
}) {
  const navigation = useContext(WorkspaceNavigation);
  const [value, setValue] = useState("");
  const [index, setIndex] = useState(0);
  const list = useRef<HTMLDivElement>(null);
  const id = useId();
  const options = [...destinations.map(item => ({ ...item, label: names[item.href] ?? item.label })), ...shortcuts]
    .filter(item => (item.label + " " + item.href).toLowerCase().includes(value.trim().toLowerCase()));

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat || !(event.ctrlKey || event.metaKey) ||
        event.altKey || event.shiftKey || event.key.toLowerCase() !== "k") return;
      if (event.target instanceof Element &&
        event.target.closest("input, textarea, select, [contenteditable]:not([contenteditable=false]), [role=textbox]")) return;
      if (document.querySelector('[aria-modal="true"], .jd-application-drawer, .jd-work-menu__panel:not([hidden])')) return;
      event.preventDefault();
      onOpenChange(true);
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [onOpenChange]);

  function close() {
    onOpenChange(false);
    setValue("");
    setIndex(0);
  }

  return <Dialog open={open} title="快速跳转" onClose={close}>
    <div className="desk-palette">
      <label className="jd-collection-search">
        <WorkIcon name="search" />
        <input role="combobox" aria-label="搜索页面和操作" placeholder="搜索页面和操作"
          autoComplete="off" aria-controls={id} aria-expanded="true" aria-autocomplete="list"
          aria-activedescendant={options[index] ? id + "-" + index : undefined}
          value={value} onChange={event => {
            setValue(event.target.value);
            setIndex(0);
            if (list.current) list.current.scrollTop = 0;
          }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing || !options.length) return;
            if (event.key === "Enter") {
              event.preventDefault();
              // Follow the same anchor as a pointer click. Unsaved-work handlers
              // may cancel the click before navigation or palette dismissal.
              list.current?.querySelector<HTMLElement>('[aria-selected="true"]')?.click();
            }
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            const next = (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length;
            setIndex(next);
            list.current?.children[next]?.scrollIntoView({ block: "nearest" });
          }} />
      </label>
      <div id={id} ref={list} role="listbox" aria-label="页面和操作">
        {options.map((option, i) => <Link key={option.href} href={option.href} prefetch={false}
          id={id + "-" + i} role="option" tabIndex={-1} aria-selected={index === i}
          onPointerMove={event => { if (event.pointerType === "mouse") setIndex(i); }}
          onMouseDown={event => event.preventDefault()} onNavigate={() => {
            close();
            navigation?.select(option.href.split("?")[0]!);
          }}>
          <WorkIcon name={option.icon} />{option.label}
          {i === index && <WorkIcon name="arrow" />}
        </Link>)}
      </div>
      {!options.length && <p role="status">没有找到页面或操作，换个关键词试试。</p>}
      <footer><span>↑ ↓ 选择　Enter 打开</span>
        <button type="button" className="jd-work-button" onClick={close}>关闭 <kbd>Esc</kbd></button>
      </footer>
    </div>
  </Dialog>;
}
