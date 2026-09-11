# Changelog

本仓库的版本流与标签规则见 [docs/VERSIONING.md](docs/VERSIONING.md)：产品版本使用 `2.0.0-alpha.N`（开发期），冻结共享契约独立使用 `2.0.0`。产品在 M5 完成并通过发布验收前不声明稳定版 `2.0.0`。

格式约定：每个产品版本条目按里程碑（M0–M5）分组列出；仅记录已合入集成分支或已进入集成复审的候选交付。

## [2.0.0-alpha] - 未发布

### M0 — 契约冻结与项目基座

- 冻结共享契约 `2.0.0`：12 个 API、107 个 Schema、118 个 fixture（`packages/contracts/`）。
- 建立 monorepo 基座：`apps/web`（Next.js 16）、`apps/api`（Fastify）、`packages/{contracts,contract-client,domain,local-data,mock-server,ui}`。
- 冻结后勘误：API-09/11/12 EvidenceRef fixture 来源绑定（非破坏性，见 `docs/prd-v2/M4-Contract-Decision-CCR12-Evidence.md`）。

### M1 — 无状态后端与工作台基础

- `apps/api`：无状态 Fastify API，BYO Key 请求时透传、不落盘；限流、超时、健康检查与 CORS 配置。
- `apps/web`：工作台骨架、简历母版向导（F02）与本地持久化（IndexedDB / Dexie）落地。

### M2 — 简历资产库、编辑器与模板

- F04 简历资产库、F05 简历编辑器 / 实时预览 / PDF 导出、F06 简历模板体系。
- 后端安全加固与 M2 交付复审通过。

### M3 — JD 匹配与定向改写

- F09 JD 匹配报告与基于母版证据的定向改写（逐条采纳 / 编辑 / 拒绝 / 恢复）。
- 前端远端 + 本地开发通道打通。

### M4 — AI 设置、运行诊断与后端加固

- F12 AI 设置与运行诊断（BYO Key 配置、连通性测试）。
- 后端 AI 网关加固与 M4 评估证据。

### M5 — 浏览器扩展、部署与开源治理（候选，待集成复审）

- F08 浏览器扩展（WXT Manifest V3，Chrome/Edge）：Boss 直聘 / 猎聘 / 拉勾 / LinkedIn 四站适配 + 通用选择兜底；一次性 handoff（128-bit nonce、10 分钟 TTL、单次消费）与双确认写入。
- 部署材料：Docker Compose（web + api + nginx 同源反代）、环境变量与健康检查文档。
- 开源治理：LICENSE（MIT）、CONTRIBUTING、CODE_OF_CONDUCT、SECURITY、CHANGELOG、Issue/PR 模板。
- 文档：部署（docs/deployment.md）、扩展（docs/extension.md）、离线能力矩阵（docs/offline-matrix.md）、浏览器矩阵（docs/browser-matrix.md）。
- 状态说明：M5 各项为**交付候选**，集成复审与发布前门槛（Docker 冒烟、实机浏览器矩阵、读屏走查、外部真实 AI Provider 联调）尚未执行，见各文档中的诚实标注。
