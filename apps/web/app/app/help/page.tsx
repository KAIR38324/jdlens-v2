import Link from "next/link";
import { EmptyState } from "../_components/EmptyState";
import { DesktopExtensionPanel } from './_components/DesktopExtensionPanel';
import { BrandMark } from "../../_components/BrandMark";

const links = [
  { href: "/docs", label: "使用与自托管文档" },
  { href: "/privacy", label: "隐私说明（数据存储与发送矩阵）" },
] as const;

export default function HelpPage() {
  return (
    <EmptyState
      eyebrow="Help"
      title="帮助 / 隐私 / 版本"
      description="查看使用与自托管文档、数据隐私说明及当前版本信息。"
    >
      <p className="mt-6"><a className="text-accent-ink underline" href="/guide/index.html">新手入门 · 从安装到备份的逐步图文指南（可离线使用）</a></p>
      <DesktopExtensionPanel />
      <ul className="mt-8 divide-y divide-hairline border-y border-hairline text-sm">
        {links.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="group flex items-baseline justify-between py-4 text-ink-soft transition-colors duration-150 hover:text-ink"
            >
              <span>{item.label}</span>
              <span
                aria-hidden="true"
                className="text-hairline transition-colors duration-150 group-hover:text-accent"
              >
                ›
              </span>
            </Link>
          </li>
        ))}
        <li className="flex items-baseline justify-between py-4 text-ink-soft">
          <span className="jd-help-brand"><BrandMark />JDLens · 当前版本</span>
          <span className="font-mono text-xs">2.0.0-alpha.2 · MIT 开源</span>
        </li>
      </ul>
    </EmptyState>
  );
}
