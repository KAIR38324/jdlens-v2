import Link from "next/link";

/**
 * M0 空态占位：标题 + 一句说明 +「M1 交付」标注 + 下一步行动引导。
 * 保持 Proof Desk 版式：eyebrow 等宽小标 + 衬线标题 + hairline 分隔。
 * 页面状态文案遵循「发生了什么 / 数据是否安全 / 下一步」：
 * badge 说明发生了什么（M1 交付），description 说明现状，
 * action 给出立即可做的下一步。
 */
export function EmptyState({
  eyebrow,
  title,
  description,
  action,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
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
        <span className="jd-m1-badge">M1 交付</span>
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
