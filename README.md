# JDLens V2

JDLens V2 是一个**本地优先（local-first）的 AI 求职工作台**：简历母版、JD 分析、定向改写、投递管理与面试准备全部围绕你自己的数据展开，业务数据默认只保存在浏览器的 IndexedDB 中；AI 能力采用 BYO Key（自带密钥）模式，密钥只在请求发出时透传给你自己配置的模型服务，不落盘、不经 JDLens 中转。

> **English summary**: JDLens V2 is a local-first, AI-assisted job-hunting workbench. All business data (resumes, job descriptions, applications, interview prep) stays in your browser's IndexedDB; the stateless Fastify backend never persists user data, and AI features are BYO-Key — your API key is only forwarded to the model provider you configure, at request time, and is never stored server-side. The monorepo ships a Next.js 16 web app, a stateless Fastify API, a Manifest V3 browser extension (Chrome/Edge) for JD capture, and a frozen, versioned OpenAPI/JSON-Schema contract. Released under the MIT license; see [CONTRIBUTING.md](CONTRIBUTING.md), [SECURITY.md](SECURITY.md) and the [docs index](#文档索引).

## 当前状态

- 产品版本：`2.0.0-alpha`（开发中，未达到发布验收；M5 为候选状态，待集成复审）
- 冻结共享契约：`2.0.0`（12 APIs / 107 Schemas / 118 fixtures，见 `packages/contracts/`）
- 浏览器支持、离线能力与已知限制：见 [docs/browser-matrix.md](docs/browser-matrix.md) 与 [docs/offline-matrix.md](docs/offline-matrix.md)

JDLens V2 为全新实现（greenfield），与旧版 JDLens 代码库无关，不读取、复制或迁移任何旧实现。权威产品与契约文档位于 `docs/prd-v2/`。

## 功能概览（F01–F14）

| 编号 | 功能 | 简述 |
|---|---|---|
| F01 | Landing 与首次使用 | 产品介绍、无 JS 可读的说明页、进入工作台的引导 |
| F02 | 简历母版向导 | 分步建立母版简历，作为一切定向版本的来源 |
| F03 | PDF/DOCX 简历导入 | 服务端解析提取文本（不保存原文件），导入为母版 |
| F04 | 简历资产库 | 母版与定向简历的列表、检索与管理 |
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

## 架构

```text
apps/web/                 Next.js 16 App Router 前端（工作台、Landing、隐私/文档页）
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
浏览器（工作台 UI）
  ├─ 业务数据 ──► IndexedDB（Dexie，本地；备份由用户显式导出）
  ├─ HTTP/SSE ──► apps/api（无状态；同源反代或显式 CORS）
  │                 ├─ AI 请求：携带用户当次提供的 BYO Key 透传至其自配模型服务，不落盘
  │                 ├─ JD URL 抓取 / 简历文件解析：处理即弃，不持久化
  │                 └─ /health/live、/health/ready 健康检查
  └─ 浏览器扩展 ──► 抓取页面 JD，经一次性 handoff（nonce + TTL + 单次消费）交回工作台
```

权威顺序：PRD > 已批准决策日志 > 冻结共享契约 > TRD > 实现。契约 `2.0.0` 已冻结，修改须走 CCR 流程（见 [CONTRIBUTING.md](CONTRIBUTING.md)）。

## 快速开始

要求：Node.js ≥ 20，pnpm 10.5.2（`packageManager` 字段锁定）。

```bash
pnpm install --frozen-lockfile
pnpm run mock     # 启动 Mock Server（127.0.0.1:4010），提供契约 fixtures 的 HTTP/SSE 响应
pnpm run dev      # 启动各 workspace 的开发服务器（turbo）
```

质量门禁（仓库级，提交前必须通过）：

```bash
pnpm run check    # lint → typecheck → test → test:contract → build
```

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
| [CHANGELOG.md](CHANGELOG.md) | 里程碑变更记录 |
| `docs/prd-v2/` | 权威 PRD / TRD / 契约冻结报告 / 集成状态（流程文档） |

## 测试与质量门槛

- 仓库级门禁：`pnpm run check`（lint → typecheck → test → test:contract → build）。
- Web 端自动化：vitest 单元/组件测试 + Playwright（Chromium）端到端与 a11y 用例。
- 契约测试：`pnpm run test:contract` 校验实现与冻结契约 2.0.0 的一致性。
- 诚实声明：Firefox / Safari / Edge 实机验证、NVDA / VoiceOver 读屏走查、Docker 镜像冒烟、外部真实 AI Provider 联调属于**发布前人工门槛**，当前未全部执行；逐项状态见 [docs/browser-matrix.md](docs/browser-matrix.md) 与 [docs/deployment.md](docs/deployment.md)。

## 隐私与安全要点

- 本地优先：业务数据只存在你自己的浏览器 IndexedDB；无账号体系、无遥测、无第三方分析脚本。
- BYO Key：API Key 保存在本机，与业务数据分离；仅在发起 AI 请求时透传给你自己配置的模型服务；永不进入备份，永不写入服务端。
- 后端无状态：API 不持久化用户业务数据与密钥。
- 扩展最小权限：仅 `activeTab` / `scripting` / `storage` 与按需目标 origin；抓取内容经一次性 handoff 交回工作台，全程双确认。
- 数据类别 × 存储 × 发送 × 删除的完整矩阵见站内「隐私说明」页（`/privacy`）与 [SECURITY.md](SECURITY.md) 的安全模型。

## 参与贡献

- 贡献指南：[CONTRIBUTING.md](CONTRIBUTING.md)（开发环境、Conventional Commits、门禁、契约冻结规则、PR 清单）
- 行为准则：[CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- 安全政策与漏洞报告：[SECURITY.md](SECURITY.md)

## 许可证

[MIT](LICENSE) · Copyright (c) 2026 JDLens contributors
