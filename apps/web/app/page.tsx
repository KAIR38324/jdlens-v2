import type { Metadata } from "next";
import Link from "next/link";
import { buildRenderModel } from "./app/_lib/render/model";
import { ResumePaper } from "./app/_components/ResumePaper";
import { ContinuePanel } from "./_components/ContinuePanel";
import {
  SAMPLE_PRESENTATION,
  SAMPLE_PRESENTATION_ENGINEERING,
  sampleResumeContent,
} from "./_lib/sample-resume";

export const metadata: Metadata = {
  title: "JDLens — 本地优先的 AI 求职工作台",
};

const trustItems = [
  {
    title: "本地优先",
    body: "简历、JD、投递与面试记录默认保存在你浏览器的 IndexedDB 中，不经过我们的服务器；可随时导出为本地备份文件。",
  },
  {
    title: "BYO Key",
    body: "AI 调用使用你自己的 API Key。密钥保存在本机密钥库，仅在你发起 AI 请求时随该请求发送，可随时删除。",
  },
  {
    title: "开源",
    body: "全部代码以 MIT 许可公开，可审计每一行数据处理逻辑，也可以自托管属于你自己的实例。",
  },
] as const;

const steps = [
  {
    no: "01",
    title: "母版",
    body: "建立唯一可信的母版简历，它是所有定制版本的基准校样。",
  },
  {
    no: "02",
    title: "JD",
    body: "导入职位描述，系统分析岗位要求与关键词，每一处结论都标注依据。",
  },
  {
    no: "03",
    title: "投递",
    body: "按 JD 生成定制简历，记录每一次投递的去向与状态。",
  },
  {
    no: "04",
    title: "面试",
    body: "沉淀问答与自我介绍，围绕真实投递准备面试。",
  },
] as const;

const faqs = [
  {
    q: "我的数据存在哪里？",
    a: "默认全部存储在你浏览器的 IndexedDB 中，不上传到任何服务器。详见隐私说明中的数据矩阵。",
  },
  {
    q: "AI 调用花的是谁的额度？",
    a: "你自己的。JDLens 采用 BYO Key 模式，AI 请求直接由你的密钥发出，我们不经手、不计费。",
  },
  {
    q: "离线能用吗？",
    a: "浏览、编辑、检索等全部本地功能离线可用；仅 AI 生成类功能需要联网调用你自己的模型服务。",
  },
  {
    q: "如何备份或彻底删除数据？",
    a: "工作台内的「本地数据与备份」提供一键导出与清除；API Key 等敏感项不进入备份文件。",
  },
] as const;

export default function LandingPage() {
  const sampleContent = sampleResumeContent();
  return (
    <div className="min-h-screen bg-paper text-ink">
      <noscript>
        <p className="border-b border-hairline bg-surface px-6 py-3 text-center text-sm">
          当前浏览器已禁用 JavaScript：产品介绍、隐私说明与部署文档均可正常阅读；进入工作台需要启用
          JavaScript（数据仍只保存在你自己的设备上）。
        </p>
      </noscript>
      {/* 细线顶部导航 */}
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
            <a href="#trust" className="hidden text-ink-soft hover:text-ink md:inline">
              信任保证
            </a>
            <a href="#flow" className="hidden text-ink-soft hover:text-ink md:inline">
              四步闭环
            </a>
            <a href="#faq" className="hidden text-ink-soft hover:text-ink md:inline">
              常见问题
            </a>
            <Link href="/privacy" className="hidden text-ink-soft hover:text-ink md:inline">
              隐私
            </Link>
            <Link href="/docs" className="hidden text-ink-soft hover:text-ink md:inline">
              文档
            </Link>
            <Link href="/app" className="jd-btn jd-btn--primary whitespace-nowrap">
              立即开始
            </Link>
          </div>
        </nav>
      </header>

      <main id="main">
        {/* Hero */}
        <section className="mx-auto max-w-5xl px-6 pt-24 pb-20">
          <div className="max-w-5xl">
            <ContinuePanel />
          </div>
          <p className="jd-eyebrow mt-10">Proof Desk · 校样台</p>
          <h1 className="mt-4 max-w-3xl font-display text-5xl leading-tight font-semibold tracking-tight">
            把每一次投递，当作一次有依据的校对。
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft">
            从一份母版简历出发，为每个 JD 生成有据可依的定制简历，追踪投递、准备面试——全部数据留在你自己的设备上。
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <Link href="/app" className="jd-btn jd-btn--primary">
              立即开始
            </Link>
            <Link href="/docs#self-host" className="jd-btn jd-btn--secondary">
              查看开源部署
            </Link>
          </div>
        </section>

        {/* 真实产品预览：与工作台完全相同的渲染管线，非截图、非营销图 */}
        <section
          aria-labelledby="preview-heading"
          className="border-t border-hairline"
        >
          <div className="mx-auto max-w-5xl px-6 py-16">
            <h2 id="preview-heading" className="jd-eyebrow">
              真实产品预览
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ink-soft">
              以下两份示例简历由工作台的真实渲染管线直接生成（同一份内容、两种模板），不是截图。模板只改变排版，正文不需要重复录入。
            </p>
            <div className="mt-8 grid gap-8 md:grid-cols-2">
              <figure>
                <div className="overflow-hidden rounded-[var(--radius)] border border-hairline bg-white shadow-[var(--shadow-popover)]">
                  <ResumePaper
                    model={buildRenderModel(sampleContent, SAMPLE_PRESENTATION)}
                    mode="page"
                    scale={0.42}
                    className="origin-top-left"
                  />
                </div>
                <figcaption className="mt-3 text-xs text-ink-soft">
                  示例 · 墨线 ATS（ATS 友好，文本提取顺序与视觉一致）
                </figcaption>
              </figure>
              <figure>
                <div className="overflow-hidden rounded-[var(--radius)] border border-hairline bg-white shadow-[var(--shadow-popover)]">
                  <ResumePaper
                    model={buildRenderModel(sampleContent, SAMPLE_PRESENTATION_ENGINEERING)}
                    mode="page"
                    scale={0.42}
                    className="origin-top-left"
                  />
                </div>
                <figcaption className="mt-3 text-xs text-ink-soft">
                  示例 · 技档清单（信息密度更高，适合技术研发岗位）
                </figcaption>
              </figure>
            </div>
          </div>
        </section>

        {/* 信任带：三栏事实性说明 */}
        <section
          id="trust"
          aria-labelledby="trust-heading"
          className="border-t border-hairline"
        >
          <div className="mx-auto max-w-5xl px-6 py-16">
            <h2 id="trust-heading" className="jd-eyebrow">
              信任保证
            </h2>
            <dl className="mt-8 grid gap-px overflow-hidden rounded-md border border-hairline bg-hairline md:grid-cols-3">
              {trustItems.map((item) => (
                <div key={item.title} className="bg-surface p-6">
                  <dt className="font-display text-lg font-semibold">
                    {item.title}
                  </dt>
                  <dd className="mt-3 text-sm leading-relaxed text-ink-soft">
                    {item.body}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* 四步闭环 */}
        <section
          id="flow"
          aria-labelledby="flow-heading"
          className="border-t border-hairline"
        >
          <div className="mx-auto max-w-5xl px-6 py-16">
            <h2 id="flow-heading" className="jd-eyebrow">
              四步闭环
            </h2>
            <ol className="mt-8 divide-y divide-hairline border-y border-hairline">
              {steps.map((step) => (
                <li key={step.no} className="flex items-baseline gap-6 py-5">
                  <span
                    aria-hidden="true"
                    className="font-mono text-sm text-accent"
                  >
                    {step.no}
                  </span>
                  <h3 className="w-20 shrink-0 font-display text-xl font-semibold">
                    {step.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-ink-soft">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* FAQ 简版 */}
        <section
          id="faq"
          aria-labelledby="faq-heading"
          className="border-t border-hairline"
        >
          <div className="mx-auto max-w-5xl px-6 py-16">
            <h2 id="faq-heading" className="jd-eyebrow">
              常见问题
            </h2>
            <dl className="mt-8 grid gap-x-12 gap-y-8 md:grid-cols-2">
              {faqs.map((faq) => (
                <div key={faq.q}>
                  <dt className="font-medium">{faq.q}</dt>
                  <dd className="mt-2 text-sm leading-relaxed text-ink-soft">
                    {faq.a}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-ink-soft">
          <p>
            <span className="font-display font-semibold text-ink">JDLens</span>
            {" · 版本 2.0.0 · MIT 开源"}
          </p>
          <nav aria-label="页脚导航" className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-ink">
              隐私
            </Link>
            <Link href="/docs" className="hover:text-ink">
              文档
            </Link>
            <Link href="/app" className="hover:text-ink">
              进入工作台
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
