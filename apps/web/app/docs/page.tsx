import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "文档",
};

const sections = [
  {
    id: "quick-start",
    title: "快速开始",
    items: [
      "进入工作台（/app），在「简历」中建立你的第一份母版简历。",
      "在「JD」中粘贴职位描述，查看系统分析。",
      "在「匹配」中生成针对该 JD 的定制简历。",
    ],
  },
  {
    id: "byo-key",
    title: "配置 API Key（BYO Key）",
    items: [
      "在工作台底部「AI 状态与设置」中填入你自己模型服务的 API Key。",
      "密钥仅保存在本机密钥库，不会进入备份文件。",
      "M0 阶段为占位说明，设置界面随 M1 交付。",
    ],
  },
  {
    id: "self-host",
    title: "开源部署（自托管）",
    items: [
      "仓库以 MIT 许可开源，克隆后 pnpm install && pnpm dev 即可本地运行。",
      "生产部署：pnpm build && pnpm start，或部署到任意支持 Next.js 的平台。",
      "自托管实例同样本地优先：数据仍在访问者自己的浏览器中。",
    ],
  },
  {
    id: "backup",
    title: "备份与迁移",
    items: [
      "工作台底部「本地数据与备份」提供导出 / 导入。",
      "备份为单一文件，可跨设备迁移；敏感项（API Key）不包含在内。",
    ],
  },
] as const;

export default function DocsPage() {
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
            <Link href="/privacy" className="text-ink-soft hover:text-ink">
              隐私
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
        <p className="jd-eyebrow">文档</p>
        <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight">
          使用与自托管
        </h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-ink-soft">
          M0 文档入口占位：以下小节给出使用路径与自托管要点，完整文档随里程碑逐步补全。
        </p>

        <div className="mt-10 divide-y divide-hairline border-y border-hairline">
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-heading`}
              className="scroll-mt-20 py-8"
            >
              <h2
                id={`${section.id}-heading`}
                className="font-display text-2xl font-semibold"
              >
                {section.title}
              </h2>
              <ul className="mt-4 list-disc space-y-2 pl-6 text-sm leading-relaxed text-ink-soft">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </main>

      <footer className="border-t border-hairline">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-ink-soft">
          <p>JDLens · 版本 2.0.0 · MIT 开源</p>
          <nav aria-label="页脚导航" className="flex items-center gap-6">
            <Link href="/" className="hover:text-ink">
              首页
            </Link>
            <Link href="/privacy" className="hover:text-ink">
              隐私
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
