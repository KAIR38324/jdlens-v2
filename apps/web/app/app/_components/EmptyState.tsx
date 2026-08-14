/**
 * M0 空态占位：标题 + 一句说明 +「M1 交付」标注。
 * 保持 Proof Desk 版式：eyebrow 等宽小标 + 衬线标题 + hairline 分隔。
 */
export function EmptyState({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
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
      <div
        aria-hidden="true"
        className="mt-12 border-t border-hairline pt-12 text-center font-mono text-xs tracking-widest text-ink-soft"
      >
        — 校样待排 —
      </div>
    </div>
  );
}
