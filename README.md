# JDLens V2

JDLens V2 是一个**本地优先（local-first）的 AI 求职工作台**：以唯一的简历事实母版，管理独立简历版本、JD、投递和面试准备。业务数据由本机 IndexedDB / Dexie 保存，无需账号或数据库服务器。你主动调用 AI 时，必要内容与自己的 BYO Key 经无状态 API 转发给你配置的模型服务；API 不持久化这些内容或 Key。

> **English summary**: JDLens V2 is a local-first job-hunting workbench with a Next.js web app, stateless Fastify API, Chrome/Edge extension, and a Windows 11 x64 unsigned desktop preview. Business data stays in local IndexedDB. Windows desktop provider keys use Electron safeStorage / DPAPI; ordinary Web keys remain plaintext in a separate local database. AI requests send the required content and BYO key through the stateless API to your configured provider. The API never persists them. Current published preview: `2.0.0-alpha.2`, released 2026-10-22; MIT licensed. See the release record for the exact installer and untested environments.

## 当前状态

- 本地发布候选为 `2.0.0`，面向 Windows 11 x64，发布验收及正式分发尚未完成。下方公开链接仍对应 alpha.2。请以下载文件名和配套校验值为准。
- 当前已发布：`2.0.0-alpha.2`（2026-10-22），**Windows 11 x64 未签名预览版**，精确制品及有限验收见[交付记录](docs/desktop/RELEASE-ALPHA2.md)。
- 新版新增桌面扩展配对交接和[离线图文入门](apps/web/public/guide/index.html)；旧 alpha.1 安装版需更新到 alpha.2 才有桌面接收功能，扩展与指南可单独下载完整ZIP。
- 原网页功能及 CCR-13 自定义简历已经通过主线本地试用验收；此前 alpha.0 已验证受控覆盖安装及合成资料/Key保留，alpha.1/2 的真实覆盖安装未重做；干净机器与全平台稳定版验收仍未完成。最新集成结论见 [运营状态](docs/prd-v2/INTEGRATION-STATE.md)。
- 冻结共享契约：`2.0.0`（12 APIs / 107 Schemas / 118 fixtures）；已批准的 `2.1.0` 增量独立提供 API-13 与自定义简历，保留原 2.0 原件，见 `packages/contracts/manifest.json`。
- 源仓保持私有，Windows 安装包通过香港 HTTPS 源分发；不提供全平台稳定版承诺。反馈与漏洞私报使用维护者公开联系邮箱，见 [SECURITY.md](SECURITY.md)。
- 浏览器支持、离线能力与已知限制：见 [docs/browser-matrix.md](docs/browser-matrix.md) 与 [docs/offline-matrix.md](docs/offline-matrix.md)

JDLens V2 为全新实现（greenfield），与旧版 JDLens 代码库无关，不读取、复制或迁移任何旧实现。权威产品与契约文档位于 `docs/prd-v2/`。

## 功能概览（F01–F14）

| 编号 | 功能 | 简述 |
|---|---|---|
| F01 | Landing 与首次使用 | 产品介绍、无 JS 可读的说明页、进入工作台的引导 |
| F02 | 简历母版向导 | 分步建立母版简历，作为一切定向版本的来源 |
| F03 | PDF/DOCX 简历导入 | API 瞬时解析；桌面内置本机解析，Web 使用其部署的 API；不保存原文件 |
| F04 | 简历资产库 | 母版、JD 定向版本与无 JD 自定义版本的列表、检索与管理 |
| F05 | 简历编辑器、预览与导出 | 实时预览、自动保存恢复、A4/Letter PDF 导出（浏览器端） |
| F06 | 简历模板体系 | 可切换的版式模板，预览与导出结构一致 |
| F07 | JD 获取、解析与管理 | 粘贴文本 / URL 抓取，结构化分析，重复检测与回看原文 |
| F08 | 浏览器扩展 | Chrome/Edge MV3 扩展，一键抓取招聘站 JD 并安全交回工作台（见 [docs/extension.md](docs/extension.md)） |
| F09 | JD 匹配与定向改写 | 基于母版证据的匹配报告，逐条采纳/拒绝的定向改写 |
| F10 | 投递管理四视图 | 投递记录的看板/列表等视图与状态流转 |
| F11 | 面试准备 | 基于 JD 与简历的面试问答准备与模拟 |
| F12 | AI 设置与运行诊断 | BYO Key 配置、连通性测试与诊断 |
| F13 | 本地数据中心 | 本地数据的统计、搜索、备份导出/导入（API Key 永不进入备份） |
| F14 | 双语、可访问性、键盘与离线降级 | 中英文界面、a11y 与键盘操作、离线能力矩阵（见 [docs/offline-matrix.md](docs/offline-matrix.md)） |

各功能的验收标准以 `docs/prd-v2/PRD-V2.0-P00.md` 为准。

自定义简历从「简历 → 新建自定义简历」进入：命名、选择母版、勾选完整经历/项目/技能，再按原文生成并自动保存。无需 JD、方向、Key 或外网；填写方向本身不会发送请求。AI 建议和整份方向表达可选，保存的独立版本不回写母版；原 JD 定制仍逐条审核。

## Windows 预览版使用

下载 [Windows 11 x64 安装包](https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/JDLens-2.0.0-alpha.2-x64-Setup.exe)及 [SHA256SUMS](https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/SHA256SUMS)，核对 SHA256 后按当前用户安装并打开 JDLens。普通用户不需要安装 Node、pnpm、PowerShell 或数据库。安装包大小 `129123862` bytes；下载文件及校验和已核对，完整范围与保留限制见[交付记录](docs/desktop/RELEASE-ALPHA2.md)。[浏览器扩展与离线指南ZIP](https://jdlens-updates-hk-20261019.oss-cn-hongkong.aliyuncs.com/updates/releases/2.0.0-alpha.2/JDLens-2.0.0-alpha.2-extension-guide.zip)完整解压后打开index.html，按步骤使用。

从 [5 分钟上手](docs/desktop/QUICKSTART.md) 开始，已有网页资料先看 [备份迁移](docs/desktop/MIGRATION.md)。数据位置、覆盖升级、卸载保留和故障恢复见 [升级与恢复](docs/desktop/UPGRADE-RECOVERY.md)。未签名程序可能出现系统信誉提示，不保证没有 SmartScreen 提示，也不建议关闭系统防护。

alpha 预览版不能通过旧更新频道直接升级到正式版。正式版发布后，请先导出业务备份，确认可以重新取得自己的 API Key，再关闭旧版，核验新安装包并在同一 Windows 账户下手动覆盖安装一次。请保留原应用资料目录。

正式版使用独立的 stable 更新频道。发布方提供有效清单后，可从「帮助 → 检查更新」确认下载。保存工作并正常关闭后，下次启动再次确认安装。详见[更新说明](docs/desktop/UPDATES.md)。

## 架构

```text
apps/web/                 Next.js 16 App Router 前端（工作台、Landing、隐私/文档页）
apps/desktop/             Windows Electron 安装版、内置运行时和本机服务
apps/api/                 无状态 Fastify API（AI 透传、JD URL 抓取、文件解析；不持久化任何业务数据）
apps/extension/           WXT Manifest V3 浏览器扩展（Chrome/Edge，M5 新增）
packages/contracts/       冻结的 OpenAPI 3.1 / JSON Schema 2020-12、目录与 fixtures（契约 2.0.0）
packages/contract-client/ 由冻结契约生成的类型、校验器、HTTP 客户端与 SSE 适配器
packages/domain/          纯领域规则（无 React / HTTP / IndexedDB 依赖）
packages/local-data/      Dexie/IndexedDB 持久化、迁移、备份与本地搜索
packages/mock-server/     fixture 驱动的本地 HTTP/SSE Mock Server（127.0.0.1:4010）
packages/ui/              设计令牌与共享展示原语
deploy/nginx/             同源反代参考配置
```

数据流简述：

```text
浏览器 / 桌面工作台 UI
  ├─ 业务数据 ──► IndexedDB（Dexie，本地；备份由用户显式导出）
  ├─ HTTP/SSE ──► apps/api（无状态；同源反代或显式 CORS）
  │                 ├─ AI 请求：携带用户当次提供的 BYO Key 透传至其自配模型服务，不落盘
  │                 ├─ JD URL 抓取 / 简历文件解析：处理即弃，不持久化
  │                 └─ /health/live、/health/ready 健康检查
  └─ 浏览器扩展 ──► 抓取页面 JD，经一次性 handoff（nonce + TTL + 单次消费）交回工作台
```

权威顺序：PRD > 已批准决策日志 > 冻结共享契约 > TRD > 实现。契约 `2.0.0` 已冻结，修改须走 CCR 流程（见 [CONTRIBUTING.md](CONTRIBUTING.md)）。

## 快速开始

以下为开发者命令；桌面使用者直接安装应用。开发/CI 推荐 Node.js 24 LTS、pnpm 10.5.2（`packageManager` 字段锁定）。桌面工具要求至少 Node 22.12；根 `engines` 的 Web/API 下限不代表桌面工具链下限。

```bash
pnpm install --frozen-lockfile
pnpm run mock     # 启动 Mock Server（127.0.0.1:4010），提供契约 fixtures 的 HTTP/SSE 响应
pnpm run dev      # 启动各 workspace 的开发服务器（turbo）
```

质量门禁（仓库级，提交前必须通过）：

```bash
pnpm run check    # lint → typecheck → test → test:contract → build
```

完整桌面工作区合入后，`pnpm run desktop:package` 重建生产资源并生成本地未签名安装包，固定 `--publish never`。输出位于 `apps/desktop/release/`，不提交二进制到 Git。CI 与本地等价门禁见 [首发检查清单](docs/desktop/RELEASE-CHECKLIST.md)。

里程碑未完成期间，仓库级门禁可能因未完成包而失败；此时仍需对每个改动的 workspace 运行包级 `lint` / `typecheck` / `test` / `test:contract` / `build`，并显式报告与本改动无关的既有阻塞。

浏览器扩展构建：

```bash
pnpm --filter @jdlens/extension run build   # 产出 .output/chrome-mv3 与 .output/edge-mv3
```

加载与权限说明见 [docs/extension.md](docs/extension.md)。

## Docker 部署

```bash
docker compose up --build   # 启动 web + api + nginx 反代（无数据库）
```

Compose 栈包含无状态 API、Web 前端（由 `apps/web/Dockerfile` 可复现构建，Next.js standalone、非 root 运行）与 nginx 同源反代（`deploy/nginx/jdlens.conf`），默认监听 `8080`。完整的环境变量表、CORS、健康检查语义与发布前检查清单见 [docs/deployment.md](docs/deployment.md)。

## 文档索引

| 文档 | 内容 |
|---|---|
| [docs/deployment.md](docs/deployment.md) | 本地开发、Docker Compose、同源反代、跨域 CORS、环境变量、健康检查、发布前清单 |
| [docs/extension.md](docs/extension.md) | 扩展安装、权限说明、四站适配、handoff 安全流程、隐私承诺与故障排查 |
| [docs/offline-matrix.md](docs/offline-matrix.md) | F14 离线能力矩阵与已知限制 |
| [docs/browser-matrix.md](docs/browser-matrix.md) | 浏览器支持矩阵（自动化/人工验证状态）与 a11y 走查清单 |
| [docs/VERSIONING.md](docs/VERSIONING.md) | 版本流、分支、门禁与标签规则 |
| [docs/desktop/README.md](docs/desktop/README.md) | Windows 上手、迁移、升级、隐私、限制、许可与首发清单 |
| [CHANGELOG.md](CHANGELOG.md) | 里程碑变更记录 |
| `docs/prd-v2/` | 权威 PRD / TRD / 契约冻结报告 / 集成状态（流程文档） |

## 测试与质量门槛

- 仓库级门禁：`pnpm run check`（lint → typecheck → test → test:contract → build）。
- Web 端自动化：vitest 单元/组件测试 + Playwright（Chromium）端到端与 a11y 用例。
- 契约测试：`pnpm run test:contract` 校验实现与冻结契约 2.0.0 的一致性。
- 诚实声明：Firefox / Safari / Edge 实机验证、NVDA / VoiceOver 读屏走查、Docker 镜像冒烟、外部真实 AI Provider 联调属于**发布前人工门槛**，当前未全部执行；逐项状态见 [docs/browser-matrix.md](docs/browser-matrix.md) 与 [docs/deployment.md](docs/deployment.md)。

## 隐私与安全要点

- 本地优先：业务数据位于浏览器站点或桌面固定用户目录中的 IndexedDB；业务库未做全库加密。无账号体系、无遥测、无第三方分析脚本。
- BYO Key：桌面新保存的 Key 经 safeStorage / Windows DPAPI 保护，以密文存入独立秘密库；普通 Web 秘密库仍为明文 IndexedDB。两者都不进入业务备份；仅随主动 AI 请求转发给自配 Provider，API 不持久化 Key。
- 系统保护不抵御同一登录用户下的所有恶意程序；旧明文迁移失败会保留原记录并提示重输/删除，不承诺磁盘残留被安全擦除。
- 后端无状态：API 不持久化用户业务数据与密钥。
- 扩展最小权限：仅 `activeTab` / `scripting` / `storage` 与按需目标 origin；抓取内容经一次性 handoff 交回工作台，全程双确认。
- 数据类别 × 存储 × 发送 × 删除的完整矩阵见站内「隐私说明」页（`/privacy`）与 [SECURITY.md](SECURITY.md) 的安全模型。

## 参与贡献

- 贡献指南：[CONTRIBUTING.md](CONTRIBUTING.md)（开发环境、Conventional Commits、门禁、契约冻结规则、PR 清单）
- 行为准则：[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- 安全政策与漏洞报告：[SECURITY.md](SECURITY.md)

## 许可证

[MIT](LICENSE) · Copyright (c) 2026 JDLens contributors
