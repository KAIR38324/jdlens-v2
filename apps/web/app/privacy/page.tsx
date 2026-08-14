import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "隐私说明",
};

const matrix = [
  {
    data: "母版简历与定制简历",
    store: "浏览器 IndexedDB（本地）",
    send: "仅在你主动发起 AI 请求时，作为请求内容发送给你自己配置的模型服务",
    backup: "进入备份",
    remove: "工作台内删除，或清除浏览器站点数据",
  },
  {
    data: "JD 文本与分析结果",
    store: "浏览器 IndexedDB（本地）",
    send: "同上：仅随你发起的 AI 请求发送",
    backup: "进入备份",
    remove: "工作台内删除，或清除浏览器站点数据",
  },
  {
    data: "投递记录 / 面试准备",
    store: "浏览器 IndexedDB（本地）",
    send: "不发送（除非你主动把相关内容放入 AI 请求）",
    backup: "进入备份",
    remove: "工作台内删除，或清除浏览器站点数据",
  },
  {
    data: "API Key（BYO Key）",
    store: "本机密钥库（与业务数据分离存储）",
    send: "仅作为请求凭证随你发起的 AI 请求发送，不作他用",
    backup: "不进入备份（排除项）",
    remove: "设置中一键删除",
  },
  {
    data: "界面偏好（主题、布局）",
    store: "浏览器本地存储",
    send: "不发送",
    backup: "进入备份",
    remove: "清除浏览器站点数据",
  },
] as const;

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-hairline">
        <nav
          aria-label="主导航"
          className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4"
        >
          <Link
            href="/"
            className="font-display text-xl font-semibold tracking-tight"
          >
            JDLens
          </Link>
          <div className="flex items-center gap-6 text-sm">
            <Link href="/docs" className="text-ink-soft hover:text-ink">
              文档
            </Link>
            <Link
              href="/app"
              className="rounded-md bg-accent px-4 py-2 font-medium text-paper transition-colors duration-150 hover:bg-accent-ink"
            >
              立即开始
            </Link>
          </div>
        </nav>
      </header>

      <main id="main" className="mx-auto max-w-5xl px-6 py-16">
        <p className="jd-eyebrow">隐私</p>
        <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight">
          数据存储与发送矩阵
        </h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-ink-soft">
          JDLens 是本地优先应用：数据默认留在你的设备上。下表说明每类数据存在哪里、
          何时会离开设备、是否进入备份、以及如何删除。M0 为占位版本，随功能交付逐项核实更新。
        </p>

        <div className="mt-10 overflow-x-auto rounded-md border border-hairline">
          <table className="w-full min-w-3xl border-collapse bg-surface text-sm">
            <caption className="sr-only">
              各类数据的存储位置、发送时机、备份策略与删除方式
            </caption>
            <thead>
              <tr className="border-b border-hairline text-left">
                <th scope="col" className="px-4 py-3 font-medium">
                  数据类别
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  存储位置
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  何时发送
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  备份策略
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  删除方式
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {matrix.map((row) => (
                <tr key={row.data} className="align-top">
                  <th scope="row" className="px-4 py-3 font-medium">
                    {row.data}
                  </th>
                  <td className="px-4 py-3 text-ink-soft">{row.store}</td>
                  <td className="px-4 py-3 text-ink-soft">{row.send}</td>
                  <td className="px-4 py-3 text-ink-soft">{row.backup}</td>
                  <td className="px-4 py-3 text-ink-soft">{row.remove}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <section aria-labelledby="privacy-principles" className="mt-12">
          <h2
            id="privacy-principles"
            className="font-display text-2xl font-semibold"
          >
            三条原则
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-6 text-sm leading-relaxed text-ink-soft">
            <li>没有账号体系，没有遥测上报，没有第三方分析脚本。</li>
            <li>
              AI 请求直连你自己配置的模型服务（BYO Key），JDLens 不做中间转发。
            </li>
            <li>备份文件由你显式导出；API Key 等敏感项永不进入备份。</li>
          </ul>
        </section>
      </main>

      <footer className="border-t border-hairline">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-ink-soft">
          <p>JDLens · 版本 2.0.0 · MIT 开源</p>
          <nav aria-label="页脚导航" className="flex items-center gap-6">
            <Link href="/" className="hover:text-ink">
              首页
            </Link>
            <Link href="/docs" className="hover:text-ink">
              文档
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
