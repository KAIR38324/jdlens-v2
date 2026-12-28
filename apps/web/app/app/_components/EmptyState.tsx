import Link from "next/link";
import { StatusTag } from "../../_ui/Elements";

/**
 * 占位空态：标题 + 一句说明 + 阶段标注 + 下一步行动引导。
 * M2 起仅用于 M3+ 范围页面（匹配/投递/面试）；保持 Proof Desk 版式。
 * 页面状态文案遵循「发生了什么 / 数据是否安全 / 下一步」。
 */
export function EmptyState({
  eyebrow,
  title,
  description,
  badge = "后续里程碑交付",
  action,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  /** 阶段标注，默认「后续里程碑交付」 */
  badge?: string;
  /** 下一步行动引导：指向已存在的真实页面或文档锚点 */
  action?: { href: string; label: string };
  children?: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <p className="jd-eyebrow">{eyebrow}</p>
      <div className="mt-4 flex flex-wrap items-baseline gap-4">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          {title}
        </h1>
        <StatusTag>{badge}</StatusTag>
      </div>
      <p className="mt-4 max-w-xl leading-relaxed text-ink-soft">
        {description}
      </p>
      {action ? (
        <p className="mt-8">
          <Link href={action.href} className="jd-btn jd-btn--secondary">
            {action.label}
          </Link>
        </p>
      ) : null}
      {children}
      <div
        aria-hidden="true"
        className="mt-12 border-t border-hairline pt-12 text-center font-mono text-xs tracking-widest text-ink-soft"
      >
        — 校样待排 —
      </div>
    </div>
  );
}
