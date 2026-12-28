<h1 align="center">
  <a href="https://kair38324.github.io/jdlens-v2/">
    <picture>
      <source media="(max-width: 600px)" srcset="docs/assets/readme/cover-small.png">
      <img src="docs/assets/readme/cover.png" width="100%" alt="JDLens · 本地优先的 AI 求职工作台。点击播放 2 分钟宣传片《把做过的事，讲出分量。》">
    </picture>
  </a>
</h1>

<p align="center">
  <a href="#快速开始"><img src="docs/assets/readme/start.png" width="126" alt="快速开始"></a>
  <a href="docs/product-tour.md"><img src="docs/assets/readme/tour.png" width="126" alt="界面导览"></a>
  <a href="#本地开发"><img src="docs/assets/readme/code.png" width="126" alt="本地开发"></a>
  <a href="README.en.md"><img src="docs/assets/readme/english.png" width="126" alt="English"></a>
</p>

**面试通知来了。上周投的是哪一版简历？**

打开 JDLens 的投递记录，就能找回关联的职位描述（JD）和简历。你可以为不同岗位单独改写一份经历，再用投递时写下的成果练习面试。

**无需注册，也可以不配 AI。** 简历、职位、投递和面试记录保存在本机。使用 AI 时，自备模型服务和密钥。[了解数据去向](#数据与隐私)

## 快速开始

- **先看效果**　[播放 2 分钟宣传片](https://kair38324.github.io/jdlens-v2/)，或[跟着林悦走完一次求职](#产品导览)。
- **Windows 11 x64**　[下载安装包与扩展](#windows-预览版使用)。公开版本为未签名预览版 `2.0.0-alpha.2`。
- **体验当前界面**　[用 Docker 启动](#docker-部署)，或按[开发指南](#本地开发)运行 Web 和 API。
- **从另一台设备迁移**　先看[备份与恢复](docs/desktop/MIGRATION.md)，模型密钥需要在新设备重新配置。

> 本页用虚构数据展示当前开发版本，界面与公开预览版可能有差异。`2.0.0` 是本地发布候选，尚未完成正式分发验收。

### 做出第一份简历

1. 在 **简历** 中新建母版，录入一段经历。已有 PDF、DOCX 或 Markdown 简历可以先导入并校对。
2. 打开 **新建自定义简历**，选择母版，勾选这次想展示的经历、项目或技能。至少选一项。
3. 选择 **按原文生成并保存**。打开新版本，换一套模板，检查 A4 或 Letter 的分页，导出 PDF。这个版本可以单独编辑，母版保持原样。
4. 在 **本地数据与备份** 导出 ZIP，保存到自己能找回的位置。清理浏览器数据、换设备或升级前，再备份一次。

这条路径无需 JD 或模型密钥。想针对某个职位改写，可以继续下面的例子。

## 产品导览

林悦要应聘云途科技的后端工程师。她有一项可以核实的成果，**把批处理耗时从 30 分钟缩短到 12 分钟**。同一条经历会出现在简历、投递记录和面试回答里。

<a href="docs/product-tour.md#核对改写">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/assets/readme/evidence-small.png">
    <img src="docs/assets/readme/evidence.png" width="100%" alt="定向改写示例。母版和改写后的版本都保留了从 30 分钟缩短到 12 分钟的原始数据。">
  </picture>
</a>

**哪些建议值得写进简历？** 粘贴 JD、通过链接抓取，或用浏览器扩展带回职位。选定母版后，匹配报告会标出要求和对应证据。林悦逐条对照原文、修改建议和理由，决定采纳、编辑或拒绝，再生成独立的定向版本。[查看匹配与审核界面 →](docs/product-tour.md#核对改写)

<a href="docs/product-tour.md#跟进投递">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/assets/readme/tracking-small.png">
    <img src="docs/assets/readme/tracking.png" width="100%" alt="投递管理看板按状态分列，窄屏的新增投递表单已展开日期选择器。">
  </picture>
</a>

**哪份简历发给了谁？** 记录投递时，关联 JD 和实际使用的版本。用表格查记录，用看板移动阶段，在日历里安排下一步，再用统计回看进展。[查看投递看板 →](docs/product-tour.md#跟进投递)

<a href="docs/product-tour.md#模拟面试">
  <picture>
    <source media="(max-width: 600px)" srcset="docs/assets/readme/interview-small.png">
    <img src="docs/assets/readme/interview.png" width="100%" alt="模拟面试示例。候选人说明耗时变化，面试官继续追问如何核对优化前后的订单结果。">
  </picture>
</a>

**快了 18 分钟，结果还准确吗？** 林悦的第一遍回答只讲了耗时。她在逐轮回顾中发现缺少验证方法，把这道追问加入题库，下一次练习时补上核对订单结果的过程。[查看模拟面试与复盘 →](docs/product-tour.md#模拟面试)

<details>
<summary><strong>完整功能索引 · F01–F14</strong></summary>

| 范围 | 能力 |
| --- | --- |
| F01 · 首次使用 | 产品介绍、无需 JavaScript 即可阅读的说明页、工作台引导 |
| F02 · 简历母版 | 分步骤记录基本信息、经历、项目和技能，支持草稿恢复 |
| F03 · 文件导入 | 解析有文本层的 PDF 和 DOCX，本机读取 Markdown，校对后保存 |
| F04 · 简历资产 | 管理母版、JD 定向版本和无需 JD 的自定义版本，支持检索及归档 |
| F05 · 编辑与导出 | 实时预览、自动保存、命名历史版本、撤销与重做、A4 和 Letter PDF |
| F06 · 模板 | 切换版式，检查预览与输出效果 |
| F07 · JD 库 | 保存原文、链接抓取、重复检测、按需结构化分析 |
| F08 · 浏览器扩展 | 在 Chrome 或 Edge 中预览职位，确认后交给 Web 或配对的桌面端 |
| F09 · 匹配与改写 | 岗位要求、母版证据、差异对照、逐条决策和版本生成 |
| F10 · 投递 | 表格、看板、日历、统计、状态更新和提醒 |
| F11 · 面试 | 题库、自我介绍、模拟问答、报告与复习 |
| F12 · AI 配置 | 自备密钥、连接测试、模型选择与诊断 |
| F13 · 本地数据 | 本地搜索、统计、备份导出及恢复，备份排除模型密钥 |
| F14 · 使用体验 | 中英文、键盘操作、减少动态效果、离线提示和降级 |

详见[产品需求](docs/prd-v2/PRD-V2.0-P00.md)、[本地 Markdown 导入](docs/prd-v2/MARKDOWN-IMPORT-CCR14.md)、[浏览器支持](docs/browser-matrix.md)和[离线能力矩阵](docs/offline-matrix.md)。

</details>

## Windows 预览版使用

**Windows 11 x64** · `2.0.0-alpha.2` · 2026 年 10 月 22 日 · 未签名预览版

[**下载安装包**][setup]　·　[Chrome / Edge 扩展与离线指南][bundle]　·　[SHA256SUMS][hashes]　·　[发布记录](docs/desktop/RELEASE-ALPHA2.md)

安装包自带运行环境和本机 API，无需另装 Node.js 或数据库。请确认下载来源，用 PowerShell 核对所下载文件的 SHA-256 与同批校验清单，匹配后再运行安装程序。遇到系统信誉提示时请保留系统防护。

```powershell
Get-FileHash -Algorithm SHA256 .\JDLens-2.0.0-alpha.2-x64-Setup.exe
```

<details>
<summary><strong>首次安装、扩展配对和旧版本升级</strong></summary>

- **首次使用**　按当前 Windows 用户安装。从桌面快捷方式打开工作台，等待本机服务就绪。可在帮助中打开离线图文指南。[五分钟上手](docs/desktop/QUICKSTART.md)沿用早期预览版示例，下载文件名以本节为准。
- **浏览器扩展**　解压配套 ZIP，选择对应浏览器的扩展目录加载。支持 BOSS 直聘、猎聘、拉勾和 LinkedIn 的职位页。先预览抓取内容，发送后再到工作台确认保存。扩展未上架商店。[加载与权限](docs/extension.md) · [桌面配对](docs/desktop/EXTENSION-HANDOFF.md)
- **从旧版迁移**　alpha.1 需要升级到 alpha.2 才有桌面接收功能。Web 和桌面使用各自的本地数据，跨端请用业务备份迁移。保留原资料目录，提前确认能重新取得自己的密钥。
- **未来升级**　alpha 与 stable 使用独立更新频道。正式版发布后，请先备份、关闭旧版、核验新安装包，再在同一 Windows 用户下手动覆盖安装一次。后续更新依赖有效的 stable 清单。[更新机制](docs/desktop/UPDATES.md) · [升级与恢复](docs/desktop/UPGRADE-RECOVERY.md)

交付范围见[预览版记录](docs/desktop/RELEASE-ALPHA2.md)和[已知限制](docs/desktop/KNOWN-LIMITATIONS.md)。早期受控覆盖安装结果不代表每一版都已在干净机器或全部环境验证。

</details>

## 数据与隐私

业务数据保存在当前浏览器站点或桌面用户目录的 IndexedDB 中。没有账号同步、遥测或第三方分析脚本。清除站点数据、切换浏览器配置或更换访问地址，都可能让你在当前入口看不到原来的资料。

| 你执行的操作 | 数据如何处理 |
| --- | --- |
| 编辑、搜索、管理投递、导出 PDF | 在本机完成。业务库没有整库加密 |
| 读取 Markdown | `.md` 和 `.markdown` 文件在本机读取。只有主动选择 AI 处理时才发送相应内容 |
| 导入 PDF 或 DOCX | 桌面端由内置本机服务解析。Web 端把文件交给所配置的 API，解析后不持久化原件 |
| 粘贴 JD 或抓取网址 | 直接保存文本可以离线完成。抓取链接时，API 会访问目标网站 |
| 使用 AI | 本次所需内容和你的密钥经无状态 API 传给所选模型服务。API 不持久化这些内容或密钥。模型服务的留存和计费规则由服务方决定 |
| 导出业务 ZIP | 包含已保存的业务记录及关联，排除 API Key。备份可能含个人资料，请妥善保管 |

**密钥存储有端侧差异。** 普通 Web 将密钥以明文保存在独立的 IndexedDB 中。Windows 桌面端新保存的密钥经 Electron `safeStorage` 和 Windows DPAPI 保护。系统保护仍有边界，同一用户下的恶意进程可能访问数据。请只使用可信的 API 地址。

已访问并缓存的 Web 工作台可在离线时处理本地资料。AI 和网址抓取需要网络，离线请求不会排队自动重发。桌面本机文件解析与 Web 远端解析的联网需求不同。

[安全政策与漏洞私报](SECURITY.md) · [桌面隐私说明](docs/desktop/PRIVACY.md) · [离线能力](docs/offline-matrix.md) · [迁移资料](docs/desktop/MIGRATION.md)

## 本地开发

先获取源码。已有本地副本时可直接进入仓库根目录。

```bash
git clone https://github.com/KAIR38324/jdlens-v2.git
cd jdlens-v2
```

在仓库根目录执行下列命令。建议使用与 CI 一致的 **Node.js 24** 和锁定的 **pnpm 10.5.2**。桌面工具链至少需要 Node.js 22.12。首次运行先构建 API 引用的领域模块。

```bash
pnpm install --frozen-lockfile
pnpm --filter @jdlens/domain run build
```

### 运行 Web 与 API

用两个终端分别启动服务。以下为 PowerShell 示例，浏览器统一使用 `http://localhost:3000`，与 API 允许的来源保持一致。

**终端一 · 启动无状态 API**

```powershell
$env:API_CORS_ORIGINS = "http://localhost:3000"
pnpm --filter @jdlens/api run dev
```

**终端二 · 启动工作台**

```powershell
$env:NEXT_PUBLIC_JDLENS_API_BASE = "http://127.0.0.1:3001"
pnpm --filter @jdlens/web run dev
```

打开 [工作台](http://localhost:3000/app)。访问 [API 就绪检查](http://127.0.0.1:3001/health/ready) 可以确认本地服务是否就绪。更改构建环境变量后请重启对应进程。

<details>
<summary><strong>macOS 或 Linux、Mock 调试与本机配置优先级</strong></summary>

在两个终端分别执行对应命令。

```bash
API_CORS_ORIGINS=http://localhost:3000 pnpm --filter @jdlens/api run dev
```

```bash
NEXT_PUBLIC_JDLENS_API_BASE=http://127.0.0.1:3001 pnpm --filter @jdlens/web run dev
```

- **统一启动**　`pnpm run dev` 通过 Turbo 运行各工作区的开发服务。Web 默认请求同源 API，跨端口开发时可使用上面的单独启动方式。
- **模拟接口**　`pnpm run mock` 在 `127.0.0.1:4010` 提供固定的 HTTP 和 SSE 示例响应。将 Web 的 API 地址改为 `http://127.0.0.1:4010` 再启动。只用模拟数据，不要配置真实密钥。
- **请求地址**　设置页中的本机 API 地址优先于 `NEXT_PUBLIC_JDLENS_API_BASE`，两者均未指定时使用同源路径。`localhost` 和 `127.0.0.1` 属于不同的来源，切换后可能需要重新配置。

</details>

### Docker 部署

已有 Docker Compose 的环境可以直接构建完整 Web 栈。

```bash
docker compose up --build
```

打开 [http://localhost:8080/app](http://localhost:8080/app)。nginx 将 `/api/` 和 `/health/` 转发至 Fastify，其余路径转发至 Next.js。无需数据库容器。若此前使用开发端口，请先导出需要迁移的数据。

面向其他用户部署之前，请阅读[部署指南](docs/deployment.md)，核对 HTTPS、允许来源、代理信任范围、请求大小及日志配置。[Compose 配置](docker-compose.yml) · [nginx 配置](deploy/nginx/jdlens.conf)

### 构建其他入口

<details>
<summary><strong>交互图鉴、浏览器扩展与 Windows 安装包</strong></summary>

**交互图鉴**　构建后在本机打开 `temp/jdlens-ui/index.html`，查看设计令牌、图标、组件和交互演示。

```bash
pnpm --filter @jdlens/web run ui:catalog
```

**浏览器扩展**　在 `apps/extension/.output/` 生成 `chrome-mv3` 和 `edge-mv3`。只需加载本地目录时，可以跳过打包命令。

```bash
pnpm --filter @jdlens/extension run build
pnpm --filter @jdlens/extension run zip
```

**Windows 安装包**　生成未签名的本地安装包，输出到 `apps/desktop/release/`，禁用发布。

```bash
pnpm run desktop:package
```

</details>

## 架构

JDLens V2 为独立实现。Web 和桌面共享工作台与领域规则。日常编辑直接读写本地库，文件解析、链接抓取与模型调用按需经过 API。

<picture>
  <source media="(max-width: 600px)" srcset="docs/assets/readme/system-small.png">
  <img src="docs/assets/readme/system.png" width="100%" alt="Web 和桌面工作台分开保存本地业务记录和密钥。文件解析、网址抓取与模型请求通过 HTTP 或 SSE 调用无状态 API。">
</picture>

浏览器扩展先预览职位，再经用户确认交给 Web 或配对的桌面工作台。模型密钥留在工作台侧，扩展无法读取。详见[扩展权限与交接流程](docs/extension.md)。

<details>
<summary><strong>源码地图与契约边界</strong></summary>

| 目录 | 主要职责 |
| --- | --- |
| [apps/web](apps/web) | Next.js 16 App Router、工作台、编辑器、说明页与交互图鉴 |
| [apps/desktop](apps/desktop) | Windows Electron 应用、内置运行环境、本机服务与更新 |
| [apps/api](apps/api) | 无状态 Fastify API、模型请求、职位抓取、文档解析与健康检查 |
| [apps/extension](apps/extension) | WXT 与 Manifest V3，职位页面采集和确认交接 |
| [packages/contracts](packages/contracts) | OpenAPI 3.1、JSON Schema 2020-12、目录、样例与基线 |
| [packages/contract-client](packages/contract-client) | 生成的类型、校验器、HTTP 客户端与 SSE 适配器 |
| [packages/domain](packages/domain) | 纯领域规则，不依赖 React、HTTP 或 IndexedDB |
| [packages/local-data](packages/local-data) | Dexie 持久化、迁移、搜索、备份和恢复 |
| [packages/mock-server](packages/mock-server) | 契约样例驱动的 HTTP / SSE 模拟服务 |
| [packages/ui](packages/ui) | 设计令牌与共享展示组件 |

共享契约 `2.0.0` 已冻结，含 12 个 API、107 个 Schema 和 118 份 fixture。已批准的 `2.1.0` 增量独立提供 API-13 与自定义简历。以[契约清单](packages/contracts/manifest.json)和[冻结报告](docs/prd-v2/M0-Contract-Freeze-Report.md)为准。

</details>

## 测试与质量

```bash
pnpm run check
```

仓库检查依次运行 lint、类型检查、测试、契约测试和构建。可用 `pnpm run contracts:check` 单独检查共享契约。Web 组件测试使用 Vitest。浏览器端到端测试需要另行运行。

<details>
<summary><strong>运行 Chromium 端到端与无障碍测试</strong></summary>

```bash
pnpm --filter @jdlens/web exec playwright install chromium
pnpm --filter @jdlens/web run build:e2e
pnpm --filter @jdlens/web run test:e2e
```

Playwright 使用 `3100` 端口的测试构建和 `4010` 端口的模拟服务。先停止占用这些端口的其他服务。运行期间避免在同一工作目录并发执行 Web 构建或 `pnpm run check`，以免覆盖 `.next`。

`build:e2e` 会写入模拟服务配置。发布前请在没有测试环境变量的干净终端中重新运行 `pnpm --filter @jdlens/web run build`。

自动化结果仅覆盖实际运行的环境。浏览器实机、读屏软件、真实模型服务、容器部署和桌面安装仍需按[浏览器矩阵](docs/browser-matrix.md)、[部署清单](docs/deployment.md)和[桌面发布清单](docs/desktop/RELEASE-CHECKLIST.md)分别核验。

</details>

## 常见问题

<details>
<summary><strong>发给招聘方、换电脑继续编辑、迁移全部资料，分别用哪种文件？</strong></summary>

- **对外投递**　从预览页导出 PDF，检查版式和个人信息后再发送。
- **继续编辑一份简历**　在简历资产库选择「导出可编辑文件」，到目标设备的资产库导入这份 JDLens ZIP。它可能包含联系方式、隐藏内容和来源资料，请勿直接发给招聘方。
- **迁移整个工作台**　到「本地数据与备份」导出业务备份，再从同一入口恢复。单份简历 ZIP 和整库备份用途不同。

如果只想在同一台电脑保留修改前的稿子，可以在编辑器的「版本历史」里为当前稿命名并保存。上述操作以当前源码为准。

</details>

<details>
<summary><strong>没有 AI Key 可以做什么？</strong></summary>

可以录入和编辑母版，按原文组装独立简历、导出 PDF、保存 JD 原文、管理投递和备份资料。匹配、改写和模拟问答等生成任务需要在「AI 状态与设置」里配置模型服务。只填写自定义简历的方向不会自动发送请求。

</details>

<details>
<summary><strong>为什么换个浏览器或端口就看不到之前的资料？</strong></summary>

Web 数据随浏览器配置和站点来源隔离。先回到原来的浏览器、协议、主机和端口确认资料，再导出业务 ZIP，切换到目标工作台后按提示恢复。桌面端使用独立资料目录。密钥需要另行配置。详见[迁移指南](docs/desktop/MIGRATION.md)。

</details>

<details>
<summary><strong>网页能打开，为什么导入或模型请求失败？</strong></summary>

先确认 API 的 `/health/ready` 可访问，再检查「API 服务」中是否留有旧地址。分端口运行时，浏览器的实际来源必须和 `API_CORS_ORIGINS` 一致。确认 API 正常后，再测试模型服务连接。抓取职位网址失败时也可以粘贴 JD 原文。

</details>

## 参与贡献

从你关心的界面或业务流程入手，在[贡献指南](CONTRIBUTING.md)中查看开发约定和提交清单。[提交普通问题或功能建议](https://github.com/KAIR38324/jdlens-v2/issues/new/choose)时请提供版本、运行环境、最短复现步骤、预期与实际结果。截图使用虚构资料，移除密钥、真实简历和备份内容。

- **界面与交互**　先看 [UI 规范](docs/design/JDLENS-UI-SPEC.md) 和 [动效规范](docs/design/MOTION.md)。调整交互时一并检查窄屏、键盘焦点和减少动态效果。
- **协议与实现**　以产品需求、已批准决策、冻结契约、技术设计、实现的顺序核对。共享类型从契约生成，变更冻结内容需先通过 CCR。
- **安全问题**　请通过[安全政策](SECURITY.md)中的私密渠道联系维护者，不要在公开讨论中披露漏洞细节或个人数据。

[行为准则](CODE_OF_CONDUCT.md) · [版本管理](docs/VERSIONING.md) · [变更记录](CHANGELOG.md)

### 文档索引

| 读者 | 资料 |
| --- | --- |
| 使用者 | [图文导览](docs/product-tour.md) · [桌面文档](docs/desktop/README.md) · [扩展使用](docs/extension.md) · [离线图文指南源码](apps/web/public/guide/index.html) |
| 开发者 | [产品需求](docs/prd-v2/PRD-V2.0-P00.md) · [前端技术设计](docs/prd-v2/TRD-Frontend-V2.0.md) · [后端技术设计](docs/prd-v2/TRD-Backend-V2.0.md) |
| 维护者 | [源码架构](#架构) · [部署与配置](docs/deployment.md) · [集成记录](docs/prd-v2/INTEGRATION-STATE.md) · [发布检查](docs/desktop/RELEASE-CHECKLIST.md) |

## 许可证

代码采用 [MIT 许可证](LICENSE)。桌面分发中的第三方依赖和字体请另见[第三方声明](docs/desktop/THIRD-PARTY-NOTICES.md)。

Copyright © 2026 JDLens contributors

<p align="center"><a href="#快速开始">回到快速开始 ↑</a></p>

[setup]: https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/JDLens-2.0.0-alpha.2-x64-Setup.exe
[bundle]: https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/JDLens-2.0.0-alpha.2-extension-guide.zip
[hashes]: https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/SHA256SUMS
