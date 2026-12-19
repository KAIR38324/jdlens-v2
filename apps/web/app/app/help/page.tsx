import { CollectionHeader } from "../_components/CollectionChrome";
import Link from "next/link";
import { DesktopExtensionPanel } from "./_components/DesktopExtensionPanel";
import { BrandMark } from "../../_components/BrandMark";

export default function HelpPage() {
  return (
    <div className="jd-collection jd-help">
      <CollectionHeader title="帮助 / 隐私 / 版本" detail="指南、扩展连接和数据隐私说明。" />
      <div className="max-w-3xl">
        <section aria-labelledby="help-guide" className="rounded-xl border border-hairline bg-surface p-5">
          <h2 id="help-guide" className="font-display text-lg font-semibold">新手入门</h2>
          <p className="mt-1 text-sm text-ink-soft">从安装到备份的逐步图文指南，可离线阅读。</p>
          <a className="jd-btn jd-btn--primary mt-3" href="/guide/index.html">打开入门指南</a>
        </section>
        <DesktopExtensionPanel />
        <section aria-labelledby="help-resources" className="mt-6">
          <h2 id="help-resources" className="font-display text-lg font-semibold">使用与隐私</h2>
          <ul className="mt-2 divide-y divide-hairline border-y border-hairline text-sm">
            <li><Link href="/docs" className="flex justify-between gap-4 py-4 text-ink-soft hover:text-ink"><span>使用与自托管文档</span><span aria-hidden="true">›</span></Link></li>
            <li><Link href="/privacy" className="flex justify-between gap-4 py-4 text-ink-soft hover:text-ink"><span>隐私说明（数据存储与发送矩阵）</span><span aria-hidden="true">›</span></Link></li>
          </ul>
        </section>
        <p className="jd-help-brand mt-6 text-sm text-ink-soft"><BrandMark />JDLens · 2.0.0-alpha.2 · MIT 开源</p>
      </div>
    </div>
  );
}
