import type { Metadata } from "next";
import Link from "next/link";
import { buildRenderModel } from "./app/_lib/render/model";
import { TEMPLATES } from "./app/_lib/templates";
import { ContinuePanel } from "./_components/ContinuePanel";
import { WorkIcon } from "./app/_components/WorkIcon";
import { DeskIllustration } from "./_ui/DeskIllustration";
import { BrandMark } from "./_components/BrandMark";
import { HomeResumeShowcase } from "./_components/HomeResumeShowcase";
import { SAMPLE_PRESENTATION, sampleResumeContent } from "./_lib/sample-resume";
import "./homepage.css";

export const metadata: Metadata = {
  title: "JDLens — 本地优先的 AI 求职工作台",
  description: "从真实简历母版出发，完成岗位理解、定向改写、投递管理与面试准备。无需账号，本地保存，使用自己的 AI Key，可开源自托管。",
};

const templateChoices = [
  { id: "inkline-ats", task: "网申与通用投递", body: "单栏、清楚的阅读顺序。优先考虑机器读取时，从墨线 ATS 开始。" },
  { id: "stack-ledger", task: "技术与工程岗位", body: "技能清单与经历分栏。先展示技术栈，再用工作和项目解释实际应用。" },
  { id: "bilingual-twin", task: "中英双语表达", body: "左右镜像对照。双栏有中等 ATS 风险，使用前检查阅读顺序与投递渠道。" },
] as const;

const steps = [
  { no: "01", title: "母版", detail: "把职业事实整理好", body: "用七步向导建立母版，或导入 PDF / DOCX 后逐项校对。工作、项目与技能成为后续版本的共同来源。" },
  { no: "02", title: "JD", detail: "看清岗位，也看清依据", body: "保存岗位原文，查看要求与匹配证据。逐条采纳、编辑或拒绝改写候选，生成独立的定向版本。" },
  { no: "03", title: "投递", detail: "让版本和进度对得上", body: "将 JD 与投递简历关联到记录，用表格、看板、日历和统计管理同一批机会，留下状态与下一步。" },
  { no: "04", title: "面试", detail: "围绕这一个岗位准备", body: "整理岗位题库、编辑自我介绍，进行文字模拟面试。回看回答证据与改进建议，再将题目加入复习。" },
] as const;

const trustItems = [
  { title: "本地优先", body: "简历、JD、投递与面试记录保存在当前浏览器或桌面应用的本机 IndexedDB 中，业务库未做全库加密。本地编辑、检索、台账与 PDF 导出不依赖 AI；记得定期导出备份。" },
  { title: "BYO Key", body: "使用自己的 API Key 与模型额度。Key 保存在独立的本机密钥库：桌面使用 Windows 系统保护，普通 Web 秘密库仍为明文。Key 不进入业务备份；主动 AI 请求经无状态 API 转发至你配置的模型服务。" },
  { title: "MIT 开源 · 可自托管", body: "你可以在 GitHub 查看源码，按部署指南运行自己的 Web 工作台和 API。无需注册，API 不持久保存业务正文、导入文件或密钥。" },
] as const;

const faqs = [
  { q: "不配置 AI，也能开始吗？", a: "可以。创建和编辑简历、切换模板、导出 PDF、保存 JD、记录投递以及整理已有面试内容都能手动完成。需要生成或分析时，再到设置配置自己的 Key。" },
  { q: "本地保存，是否代表数据从不离开设备？", a: "AI 请求会经无状态 API 将本次所需内容与 Key 转发到你配置的模型服务。桌面文件解析在内置本机 API 完成；Web 文件导入送至其部署的 API。链接抓取需要访问目标网站；API 不持久保存正文或文件，具体范围见隐私说明。" },
  { q: "模板切换会改变我的经历吗？", a: "所有模板共用同一份正文，支持 A4 / Letter。导出前可以查看分页、版式检查和当前模板的 ATS 风险提示。" },
  { q: "AI 可以直接替我改完简历吗？", a: "JD 定制中你逐条审核原文、候选和证据。新建自定义简历时可直接按原文保存；主动选择方向 AI 生成后，系统校验通过才自动保存独立版本。两条路径都不回写事实母版，仍需你核对内容，不代表招聘结果。" },
  { q: "可以离线使用吗？", a: "桌面版可在无外网时使用本地编辑、原文组装、PDF、备份和内置 PDF/DOCX 解析；AI 与链接抓取仍需联网。Web 已访问工作台可使用缓存与本地记录，文件解析需其 API 可达。离线不排队上传。" },
  { q: "如何备份或删除？", a: "工作台的「本地数据与备份」可导出、校验和恢复备份，也可明确确认后清空业务数据。API Key 与原始导入文件不进入业务备份；更换浏览器或设备前请先导出。" },
] as const;

export default function LandingPage() {
  const model = buildRenderModel(sampleResumeContent(), SAMPLE_PRESENTATION);
  return (
    <div className="homepage min-h-screen bg-paper text-ink">
      <noscript>
        <p className="home-noscript">当前浏览器已禁用 JavaScript：产品介绍、示例全文、隐私说明与部署文档仍可阅读；进入工作台需要启用 JavaScript。</p>
      </noscript>
      <header className="home-header">
        <nav aria-label="主导航" className="home-width home-nav">
          <Link href="/" className="home-brand"><BrandMark /><b>JDLens</b><span className="home-brand-subtitle">求职工作台</span></Link>
          <div className="home-nav-links">
            <a href="#templates" className="home-nav-detail">模板</a>
            <a href="#flow" className="home-nav-detail">四步闭环</a>
            <Link href="/privacy" className="home-nav-detail">隐私</Link>
            <Link href="/docs" className="home-nav-detail">文档</Link>
            <Link href="/app" className="jd-btn jd-btn--primary">立即开始</Link>
          </div>
        </nav>
      </header>

      <main id="main">
        <section className="home-width home-hero" aria-labelledby="hero-heading">
          <div className="home-hero-copy">
            <p className="jd-eyebrow">Proof Desk · 你的求职校样台</p>
            <h1 id="hero-heading">一份真实母版，<br />做好每一次投递。</h1>
            <p className="home-lead">为每个岗位准备有据可查的简历，管理投递，准备面试。内容、版本与进度，在一处理清。</p>
            <div className="home-actions">
              <Link href="/app" className="jd-btn jd-btn--primary">立即开始<span aria-hidden="true"><WorkIcon name="arrow" /></span></Link>
              <Link href="/docs#self-host" className="jd-btn jd-btn--secondary">查看开源部署</Link>
            </div>
            <p className="home-start-note">无需账号 · 手动创建，或导入已有简历 · <Link href="/app/resumes/assemble">新建自定义简历</Link></p>
            <dl className="home-first-trust">
              <div><dt><WorkIcon name="device" />本地优先</dt><dd>记录保存在本机</dd></div>
              <div><dt><WorkIcon name="lock" />BYO Key</dt><dd>自己的 Key 与模型</dd></div>
              <div><dt><WorkIcon name="book" />MIT 开源</dt><dd>可审计，可自托管</dd></div>
            </dl>
            <p className="home-request-note">AI、导入与链接抓取按请求临时处理。<Link href="/privacy">了解数据如何发送</Link></p>
          </div>
          <HomeResumeShowcase model={model} />
        </section>

        <div className="home-width home-continue"><ContinuePanel /></div>

        <section id="templates" className="home-section" aria-labelledby="templates-heading">
          <div className="home-width">
            <div className="home-section-heading">
              <div><p className="jd-eyebrow">模板与成品</p><h2 id="templates-heading">{TEMPLATES.length} 套模板，一份职业事实。</h2></div>
              <p>预览与导出使用同一版式。选择适合岗位与阅读方式的模板，正文不必重复录入。</p>
            </div>
            <div className="home-template-choices">
              {templateChoices.map((choice, index) => {
                const template = TEMPLATES.find((item) => item.id === choice.id)!;
                return <article key={choice.id}>
                  <p className="home-template-task"><span aria-hidden="true">0{index + 1}</span>{choice.task}</p>
                  <h3>{template.name}</h3>
                  <p>{choice.body}</p>
                  <p className="home-template-meta">{template.columns} 栏 · ATS 风险{template.atsRisk === "low" ? "低" : "中"} · A4 / Letter</p>
                </article>;
              })}
            </div>
            <div className="home-template-catalog">
              <p>从网申、技术研发、管理咨询到校招、学术与双语，工作台提供全部 {TEMPLATES.length} 套模板：</p>
              <ul>{TEMPLATES.map((template) => <li key={template.id}>{template.name}</li>)}</ul>
              <Link href="/app/resumes" className="home-text-link">进入简历库选择模板<span aria-hidden="true"><WorkIcon name="arrow" /></span></Link>
            </div>
          </div>
        </section>

        <section id="flow" className="home-section" aria-labelledby="flow-heading">
          <div className="home-width">
            <div className="home-section-heading">
              <div><p className="jd-eyebrow">从职业事实，到下一步行动</p><h2 id="flow-heading">四步闭环</h2></div>
              <p>每次定制都有来源，每份投递都能回到当时的岗位和版本，面试准备也沿用这份上下文。</p>
            </div>
            <ol className="home-flow">
              {steps.map((step, index) => <li key={step.no}>
                <DeskIllustration name={index === 0 ? "resume" : index === 1 ? "job" : index === 2 ? "applications" : "interview"} />
                <span className="home-step-number" aria-hidden="true">{step.no}</span>
                <h3>{step.title}</h3><p className="home-step-detail">{step.detail}</p><p>{step.body}</p>
              </li>)}
            </ol>
            <div className="home-capabilities">
              <div><h3>编辑时看成品</h3><p>结构化内容编辑、撤销与重做、真实纸张预览、模板切换与 PDF 导出。</p></div>
              <div><h3>建议先审核</h3><p>原文、改写候选和事实证据一起看，确认后生成新的定向简历，不覆盖母版。</p></div>
              <div><h3>记录可带走</h3><p>备份与恢复包含业务记录和关联关系，换设备前导出，清理数据前先校验。</p></div>
            </div>
          </div>
        </section>

        <section id="trust" className="home-section home-trust-section" aria-labelledby="trust-heading">
          <div className="home-width">
            <div className="home-section-heading">
              <div><p className="jd-eyebrow">信任保证</p><h2 id="trust-heading">自己保存，清楚发送，按需使用。</h2></div>
              <p>本地持久保存与请求期间的临时处理，是两件不同的事。你决定何时使用联网能力。</p>
            </div>
            {/* 业务本地存储使用 IndexedDB，独立本机密钥库保存 Key。 */}
            <dl className="home-trust-grid">
              {trustItems.map((item) => <div key={item.title}><dt>{item.title}</dt><dd>{item.body}</dd></div>)}
            </dl>
            <div className="home-provider-note">
              <p>可配置 Kimi、DeepSeek、Qwen、GLM 或自定义 OpenAI-compatible 服务，模型与调用费用由你选择的服务决定。</p>
              <div><Link href="/privacy" className="home-text-link">阅读隐私说明</Link><Link href="/docs#self-host" className="home-text-link">查看自托管步骤</Link></div>
            </div>
          </div>
        </section>

        <section id="faq" className="home-section" aria-labelledby="faq-heading">
          <div className="home-width home-faq-layout">
            <div><p className="jd-eyebrow">开始前，你可能想知道</p><h2 id="faq-heading">常见问题</h2></div>
            <div className="home-faq-list">{faqs.map((faq) => <details key={faq.q}><summary>{faq.q}</summary><p>{faq.a}</p></details>)}</div>
          </div>
        </section>
        <section className="home-width home-final-action" aria-label="开始使用">
          <div><h2>从你已有的经历开始。</h2><p>先整理一份母版，再为下一个岗位做好准备。</p></div>
          <Link href="/app" className="jd-btn jd-btn--primary">立即开始</Link>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-width"><p><span className="home-footer-brand"><BrandMark />JDLens</span> · 版本 2.0.0 · MIT 开源许可</p><nav aria-label="页脚导航"><Link href="/privacy">隐私</Link><Link href="/docs">文档</Link><a href="https://github.com/KAIR38324/jdlens-v2" target="_blank" rel="noopener noreferrer">GitHub</a><Link href="/app">进入工作台</Link></nav></div>
      </footer>
    </div>
  );
}
