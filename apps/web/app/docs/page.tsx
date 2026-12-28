import type { Metadata } from "next";
import Link from "next/link";
import { ObjectMark } from "../_ui/Elements";
import { ReferenceHeader } from "../_components/ReferenceHeader";

export const metadata: Metadata = {
  title: "文档",
};

const sections = [
  {
    id: "quick-start", icon: "play", tone: "brand",
    title: "快速开始",
    items: [
      "进入工作台（/app），在「简历」中建立你的第一份母版简历。",
      "在「简历 → 新建自定义简历」命名并勾选母版的完整经历/项目/技能，按原文生成并自动保存；无需 JD、方向、AI Key 或外网。",
      "在「JD」中粘贴职位描述，查看系统分析。",
      "在「匹配」中生成针对该 JD 的定制简历。",
    ],
  },
  {
    id: "byo-key", icon: "lock", tone: "ai",
    title: "配置 API Key（BYO Key）",
    items: [
      "在工作台底部「AI 状态与设置」中填入你自己模型服务的 API Key。",
      "Key 与业务库分离：桌面新 Key 通过 Windows 系统保护保存密文，普通 Web 秘密 IndexedDB 仍为明文；业务数据本身未做全库加密。",
      "主动 AI 请求经无状态 API 把必要内容与 Key 转发给你配置的模型服务；Key 不进入备份。无法解密时保留配置，可重新输入或删除。",
      "JDLens 服务端只做请求时透传，不落盘、不记录。",
    ],
  },
  {
    id: "self-host", icon: "device", tone: "info",
    title: "开源部署（自托管）",
    items: [
      "源码采用 MIT 许可。项目 README 提供源码运行步骤和 Windows 预览版下载入口。",
      "生产部署：docker compose up --build 一键启动 web + api + nginx 同源反代（无数据库），详见仓库 docs/deployment.md。",
      "自托管实例同样本地优先：数据仍在访问者自己的浏览器中，服务端不持久化业务数据与密钥。",
    ],
  },
  {
    id: "extension", icon: "link", tone: "brand",
    title: "浏览器扩展",
    items: [
      "Chrome / Edge（Manifest V3）扩展用于抓取 Boss 直聘、猎聘、拉勾、LinkedIn 的 JD，其他站点用通用选择兜底。",
      "构建：pnpm --filter @jdlens/extension run build，再以开发者模式加载 .output/chrome-mv3 或 edge-mv3。",
      "抓取内容经一次性 handoff（nonce + 10 分钟 TTL + 单次消费）交回工作台，写入前需你双确认；详见仓库 docs/extension.md。",
    ],
  },
  {
    id: "offline", icon: "offline", tone: "info",
    title: "离线能力",
    items: [
      "离线时本地 CRUD、搜索、简历编辑、浏览器端 PDF 导出、备份恢复均可用。",
      "桌面内置 PDF/DOCX 解析在本机可离线使用；Web 文件解析需其部署的 API 可达。AI 分析与 JD URL 抓取仍需要外网，不在离线时排队上传。",
      "完整能力 × 离线表现矩阵见仓库 docs/offline-matrix.md。",
    ],
  },
  {
    id: "backup", icon: "archive", tone: "warning",
    title: "备份与迁移",
    items: [
      "工作台底部「本地数据与备份」提供导出 / 导入。",
      "备份为单一文件，可跨设备迁移；敏感项（API Key）不包含在内。",
      "网页资料不会自动出现在桌面；只用你主动导出的 ZIP 导入，不读取浏览器 profile。业务清空需明确确认词，Key 另在设置中删除。",
    ],
  },
  {
    id: "desktop", icon: "device", tone: "brand",
    title: "Windows 桌面版",
    items: [
      "Windows 桌面版 2.0.0 适用于 Windows 11 x64，安装包未签名。",
      "维护者交付安装包与 SHA256 后，核验并按当前用户安装。使用者无需 Node、pnpm、PowerShell 或数据库；不要关闭系统防护来绕过信誉提示。",
      "桌面资料保存在当前 Windows 用户的 AppData/Roaming/JDLens；默认卸载保留资料，重要操作前先导出业务 ZIP。",
      "选择应用顶部「帮助 → 检查更新」，有新版本时由你确认下载；保存工作并正常关闭，下次打开时再次确认安装。也可下载新安装包手动覆盖。",
      "仓库 docs/desktop/ 提供上手、迁移、隐私、升级恢复、已知限制与许可说明。当前没有账号或云同步。",
    ],
  },
  {
    id: "feedback", icon: "shield", tone: "ai",
    title: "反馈与安全报告",
    items: [
      "普通问题可以公开反馈。涉及安全漏洞时，请使用私密报告表单，避免在公开讨论区披露细节。",
      "请只提供应用版本、错误码和脱敏复现步骤。请勿上传密钥、简历正文、完整备份或 Windows 用户目录。",
    ],
  },
  {
    id: "more-docs", icon: "book", tone: "info",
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
    <div className="jd-reference min-h-screen text-ink">
      <ReferenceHeader otherHref="/privacy" otherLabel="隐私" />

      <main id="main" className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-9">
        <p className="jd-eyebrow">文档</p>
        <h1 className="jd-reference-title">
          使用与自托管
        </h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-ink-soft">
          使用路径与自托管要点。完整的部署、扩展、离线与浏览器支持文档见文末「更多文档」。
        </p>
        <p className="desk-downloads">
          <a
            href="https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0/JDLens-2.0.0-x64-Setup.exe"
            className="jd-btn jd-btn--primary"
          >
            下载 Windows 11 x64 安装包
          </a>
          <a
            href="https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0/SHA256SUMS"
            className="jd-btn jd-btn--secondary"
          >
            核对 SHA256
          </a>
        </p>

        <nav aria-label="文档目录" className="desk-reference-index">
          {sections.map(section => <a href={`#${section.id}`} key={section.id}>{section.title}</a>)}
        </nav>
        <div className="desk-reference-content">
          {sections.map((section) => (
            <section
              key={section.id}
              id={section.id}
              aria-labelledby={`${section.id}-heading`}
              className="desk-reference-block"
            >
              <h2
                id={`${section.id}-heading`}
                className="font-display text-2xl font-semibold"
              >
                <ObjectMark icon={section.icon} tone={section.tone} />{section.title}
              </h2>
              <ul className="mt-4 list-disc space-y-2 pl-6 text-sm leading-relaxed text-ink-soft">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {section.id === "feedback" && (
                <div className="desk-downloads">
                  <a
                    href="https://github.com/KAIR38324/jdlens-v2/issues"
                    className="jd-btn jd-btn--secondary"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    反馈普通问题
                  </a>
                  <a
                    href="https://github.com/KAIR38324/jdlens-v2/security/advisories/new"
                    className="jd-btn jd-btn--primary"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    私密报告安全漏洞
                  </a>
                </div>
              )}
            </section>
          ))}
        </div>
      </main>

      <footer className="jd-reference-footer">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-ink-soft">
          <p>JDLens · 版本 2.0.0 · MIT 开源许可</p>
          <nav aria-label="页脚导航" className="flex items-center gap-6">
            <Link href="/" className="hover:text-ink">
              首页
            </Link>
            <Link href="/privacy" className="hover:text-ink">
              隐私
            </Link>
              <a href="https://github.com/KAIR38324/jdlens-v2" target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                GitHub
              </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
