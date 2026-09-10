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
      "密钥仅保存在本机密钥库（与业务数据分离），仅在发起 AI 请求时透传给你的模型服务，不会进入备份文件。",
      "JDLens 服务端只做请求时透传，不落盘、不记录。",
    ],
  },
  {
    id: "self-host",
    title: "开源部署（自托管）",
    items: [
      "仓库以 MIT 许可开源：克隆后 pnpm install --frozen-lockfile && pnpm run dev 即可本地运行。",
      "生产部署：docker compose up --build 一键启动 web + api + nginx 同源反代（无数据库），详见仓库 docs/deployment.md。",
      "自托管实例同样本地优先：数据仍在访问者自己的浏览器中，服务端不持久化业务数据与密钥。",
    ],
  },
  {
    id: "extension",
    title: "浏览器扩展",
    items: [
      "Chrome / Edge（Manifest V3）扩展用于抓取 Boss 直聘、猎聘、拉勾、LinkedIn 的 JD，其他站点用通用选择兜底。",
      "构建：pnpm --filter @jdlens/extension run build，再以开发者模式加载 .output/chrome-mv3 或 edge-mv3。",
      "抓取内容经一次性 handoff（nonce + 10 分钟 TTL + 单次消费）交回工作台，写入前需你双确认；详见仓库 docs/extension.md。",
    ],
  },
  {
    id: "offline",
    title: "离线能力",
    items: [
      "离线时本地 CRUD、搜索、简历编辑、浏览器端 PDF 导出、备份恢复均可用。",
      "AI 分析、JD URL 抓取、服务端文件解析离线禁用且不排队，恢复网络后手动重试。",
      "完整能力 × 离线表现矩阵见仓库 docs/offline-matrix.md。",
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
  {
    id: "more-docs",
    title: "更多文档（仓库内）",
    items: [
      "docs/deployment.md：部署、环境变量、健康检查与发布前检查清单。",
      "docs/extension.md：扩展安装、权限说明、handoff 安全流程与故障排查。",
      "docs/offline-matrix.md / docs/browser-matrix.md：离线能力矩阵与浏览器支持矩阵。",
      "CONTRIBUTING.md / SECURITY.md / CHANGELOG.md：贡献指南、安全政策与变更记录。",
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
            <Link href="/app" className="jd-btn jd-btn--primary">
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
          使用路径与自托管要点。完整的部署、扩展、离线与浏览器支持文档见文末「更多文档」。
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
