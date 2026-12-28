import Link from "next/link";
import { BrandMark } from "./BrandMark";
import "../reference.css";

export function ReferenceHeader({ otherHref, otherLabel }: { otherHref: string; otherLabel: string }) {
  return <header className="jd-reference-header">
    <nav aria-label="主导航" className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
      <Link href="/" className="inline-flex items-center gap-2 text-xl font-bold tracking-tight"><BrandMark />JDLens</Link>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Link href="/app/help" className="text-ink-soft hover:text-ink">返回帮助</Link>
        <Link href={otherHref} className="text-ink-soft hover:text-ink">{otherLabel}</Link>
        <Link href="/app" className="jd-btn jd-btn--primary">进入工作台</Link>
      </div>
    </nav>
  </header>;
}
