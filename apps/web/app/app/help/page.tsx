import Link from "next/link";

export default function HelpPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <p className="jd-eyebrow">Help</p>
      <div className="mt-4 flex flex-wrap items-baseline gap-4">
        <h1 className="font-display text-4xl font-semibold tracking-tight">
          帮助 / 隐私 / 版本
        </h1>
        <span className="jd-m1-badge">M1 交付</span>
      </div>
      <p className="mt-4 max-w-xl leading-relaxed text-ink-soft">
        使用指引随 M1 补全；隐私说明与文档现已可读。
      </p>
      <ul className="mt-8 divide-y divide-hairline border-y border-hairline text-sm">
        <li>
          <Link
            href="/docs"
            className="block py-4 text-ink-soft transition-colors duration-150 hover:text-ink"
          >
            使用与自托管文档
          </Link>
        </li>
        <li>
          <Link
            href="/privacy"
            className="block py-4 text-ink-soft transition-colors duration-150 hover:text-ink"
          >
            隐私说明（数据存储与发送矩阵）
          </Link>
        </li>
        <li className="flex items-baseline justify-between py-4 text-ink-soft">
          <span>当前版本</span>
          <span className="font-mono text-xs">2.0.0 · MIT 开源</span>
        </li>
      </ul>
    </div>
  );
}
