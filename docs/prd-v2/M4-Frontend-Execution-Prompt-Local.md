# Frontend M4 执行提示词（本地开发模式）

你负责 JDLens V2 的 **Frontend M4** 功能交付。只在以下工作树和分支工作：

- 工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m4`
- 分支：`codex/frontend-m4`
- 起点：`d227f56`（Frontend M3 合并后的已验证 main）

不要切换分支，不要操作 `main`，不要创建额外 worktree，不要 merge、push 或启动 Frontend M5。你不是集成负责人；你的最终结论只是候选，必须等待主持人独立复审。

## 0. 本地环境事实（已验证，直接用）

- 依赖已由主持人装好（`pnpm install --frozen-lockfile`）；不要升级/新增依赖。
- 本机 shell 带代理变量（`HTTP_PROXY/HTTPS_PROXY/ALL_PROXY=127.0.0.1:7897`），**跑 Playwright 前必须全部清除**，否则 webServer 就绪探测被劫持误报端口占用：
  `env -u HTTP_PROXY -u HTTPS_PROXY -u ALL_PROXY -u http_proxy -u https_proxy -u all_proxy npx playwright test`
- 若 contract-client 报缺 `src/generated/schemas-bundle.json`，跑 `pnpm --filter @jdlens/contract-client run generate` 重新生成（该文件是生成物、不入库；不要与构建并行跑 E2E，会撞生成窗口）。

## 1. 开始前必读（全部在工作树内）

1. `AGENTS.md`（仓库根）
2. `docs/prd-v2/PRD-V2.0-P00.md`（总控）
3. `docs/prd-v2/PRD-V2.0-P02-Information-Architecture.md`（信息架构与路由）
4. `docs/prd-v2/PRD-V2.0-P04-Design-System.md`（设计系统）
5. `docs/prd-v2/PRD-V2.0-P05-Functional-Requirements.md`（**F10 投递管理、F11 面试准备**的 AC）
6. `docs/prd-v2/PRD-V2.0-P06-AI-Interaction.md`（AI 交互范式：AiTaskState、预览/编辑/采纳、undo）
7. `docs/prd-v2/PRD-V2.0-P07-Non-Functional.md`（性能与可用性预算）
8. `docs/prd-v2/TRD-Frontend-V2.0.md`（重点 §6.10 F10、§6.11 F11、§10 里程碑边界：M4 做 F10+F11，M5 才做 F08 扩展与真实 API 切换）
9. `docs/prd-v2/M0-Contract-Freeze-Report.md`
10. `packages/contracts/openapi/openapi.v2.yaml` 的 api-09 / api-10 / api-11 / api-12 与相关 schemas（全部 frozen）
11. `packages/contracts/fixtures/interview/` api-09、api-10、api-11、api-12 全套 fixture 与 scenarios.yaml
12. `packages/mock-server/src/contracts.ts`（api-09~12 已注册，直接起 mock 联调）
13. `apps/web/src`（即 `apps/web/app`）现状：M1 职位/简历管理与工作区、M2 简历 AI 流水线/片段归并/图级删除/BYO Key 纪律、**M3 匹配工作区与 PDF 导出**——全部照用，不重复造轮子
14. `packages/contract-client/src`、`packages/local-data/src`、`packages/domain/src` 现有导出（禁止手写契约重复类型；禁止绕过既有 CAS/undo/状态机原语）
15. `docs/prd-v2/M3-Frontend-Delivery-Report.md` 与 `M3-Frontend-Integration-Review.md`（最近的交付范式与主持人复审口味，含 M3-FE-B1 skippedIds 诚实透出等已登记缺口，新代码不要重蹈）
16. `docs/prd-v2/AI-PROJECT-HOST-HANDBOOK.md`（了解主持人口径，不改）

权威顺序：PRD > 已批准决策日志 > 冻结共享契约 > TRD > 已验证实现。`packages/contracts/**` contract version `2.0.0` 已冻结；若冻结契约确实不能表达 P0，停止受影响部分并提交 Decision Request，不得绕过。

JDLens V2 是绿地项目。严禁读取、参考、复制、包装、迁移或复用 `C:\Users\KAIR\Desktop\JDLENS` 旧项目的任何代码或配置。

修改任何 Next.js 16 路由、handler、配置或构建行为前，先读工作树 `node_modules/next/dist/docs/` 对应指南，并在交付报告列出所读文件。

## 2. 本阶段唯一范围

Frontend M4 只交付 **F10 投递管理（纯本地、无必需 AI）+ F11 面试准备（API-09~12 全部对 Mock Server）**，并保持 M1/M2/M3 全部能力无回归。

### F10 投递管理（纯本地、零网络依赖）

- 投递 CRUD：基于 JD/Resume 创建投递；状态机 ACTIVE_STATUS_ENUM 10 个活跃态 + ARCHIVED_OUTCOME_ENUM 6 个归档结果。
- 四视图共享同一 ApplicationQuery + ViewConfig：列表（虚拟滚动）、看板（按状态分列，列可显隐/排序/重排）、日历（月/周/日+事件）、统计（口径/分布/转化/耗时/样本量展示）。
- 看板拖拽：每次移动生成事件并可撤销；必须有键盘等价操作；非法目标列拒绝并提示；300 卡片滚动/拖拽不崩。
- 筛选组合、排序、列配置、密度、每视图持久化，刷新后恢复。
- 自定义字段 7 种类型 + 配置变更影响报告 + 删除字段前影响确认。
- 跟进提醒与日历联动（P05-F10 AC）。
- 性能：1000 条投递本地查询+渲染 ≤200ms。

### F11 面试准备（对 Mock Server，API-09~12）

- 上下文组装：JD + Resume + 可选 Application；匹配引用可溯源；过期/撤销引用显示状态。
- API-09 知识清单：勾选确认后才允许入库，mastery 三态（unknown/learning/known）流转。
- API-10 答案生成：证据 + 双语 + 四种时长变体。
- API-11 模拟面试：每轮仅发送必要历史；禁止自动代答；作弊告警展示。
- API-12 面试报告：支持部分报告；评分必须附证据引用；禁止显示"通过率/预测通过概率"。
- 全部沿用 AiTaskState 全状态机（draft→queued→running→partial→validating→reviewable→committed，支持 cancelled/failed/expired）、CAS 并发保护、createEntityAndCommitTask 原子落库、BYO Key 仅 AI 路由注入、M3 的 MatchTask 式提交路径纪律。

### 明确禁止

- 不实现导出/分享/Application 增强字段（M5 范围）；不做 F08 工作台扩展（M5）；不接入真实 LLM API（M5）。
- 不改 contracts/fixtures/mock 契约语义；不引入未经批准的新依赖。
- API-09 的 evidence 粒度是已知 B 类遗留：如实展示 fixture 返回，不补造证据。

## 3. 工作区、写域与禁区

可写（前端授权域）：
- `apps/web/**`
- `packages/domain/**`、`packages/local-data/**`
- `packages/contract-client/**`（仅客户端封装与 validator 适配，不改语义）
- `packages/mock-server/**`（仅联调辅助，不改契约语义）
- `packages/ui/**`
- `docs/prd-v2/M4-Frontend-Delivery-Report.md`（新建；你的交付报告）

禁区（硬约束）：
- `packages/contracts/**`（OpenAPI/JSON Schema/catalog/fixtures/baselines，全部 frozen）
- `apps/api/**`（后端授权域）
- `docs/prd-v2/INTEGRATION-STATE.md`、`AI-PROJECT-HOST-HANDBOOK.md`、各 Integration-Review 文件（主持人域）
- 仓库根 `package.json`、`pnpm-lock.yaml`、`pnpm-workspace.yaml`、`turbo.json`、`tsconfig.base.json`、`eslint.config.mjs`（不新增依赖）
- 任何 `AGENTS.md`、`.git*`、`.env*`、凭据、缓存、构建产物

## 4. 实现要求（最少必须做到）

1. F10 纯本地能力必须离线可用、零网络依赖；网络不可达不改变本地数据与视图。
2. F11 AI 能力必须走 AiTaskState 全状态机 + 预览/编辑/部分采纳 + undo，禁止隐式覆盖人工字段。
3. F10 四视图共享同一查询状态与视图配置，视图切换不产生数据分叉。
4. 看板拖拽每次移动即生成事件，可撤销；键盘等价完整；非法拖拽有明确拒绝反馈。
5. F11 四链路全部对 Mock Server 联调通过；上下文引用（JD/Resume/Application）可溯源且状态可感知。
6. CAS 冲突走"保留我的/保留最新/取消"三选或既有 toast 范式，禁止自动 merge、禁止静默覆盖。
7. BYO Key 仅注入标记 `x-key-requirement` 的 AI 路由（api-09~12），其余路由零泄露；缺 Key fail closed 且 UI 诚实态。
8. 依赖图与删除保护沿用 M2 `deleteEntityGraph`；Application 引用完整时 JD/Resume 删除按契约拒绝。
9. 提交路径被第二道防线跳过的内容必须如实透出（M3-FE-B1 教训：不得 toast 无条件称成功）。

## 5. 测试、质量门槛与证据（必须全绿并给运行结果）

在工作树根执行（或包级等价命令）：
- `pnpm run typecheck`、`pnpm run lint`、`pnpm run test`、`pnpm run build`
- `pnpm --filter @jdlens/web run build`（生产构建必须通过）
- `TURBO_FORCE=true pnpm run check`（一级 gate，0 cached）
- 前端 E2E（清代理后跑）：F10 四视图（列表/看板/日历/统计）+ F11 四链路（API-09~12）对 Mock 的 Playwright 场景；看板键盘等价、拖拽撤销、CAS 冲突必须覆盖。
- 性能证据：1000 条投递本地查询+渲染 ≤200ms 的测量记录（方法写清楚：样本量、P95 取法）。

提交要求：Conventional Commits；每个逻辑闭环一次提交；**不 push**（本地模式，主持人复审后统一处理）。

## 6. 交付报告（必须新增）

新增 `docs/prd-v2/M4-Frontend-Delivery-Report.md`，至少包含：
- 范围映射（PRD F10/F11 AC ↔ 路由/页面 ↔ 数据/状态 ↔ 测试）
- 关键设计决策与取舍
- 风险与遗留（含 API-09 evidence B 类遗留的如实说明）
- 每条验收命令的实际运行结果（粘贴输出摘要）
- E2E 证据（含拖拽键盘等价、undo、CAS、1000 条性能测量）
- 变更文件清单与提交哈希清单
- 明确声明：未修改禁区；未新增依赖；未接触真实 API Key

## 7. 风险处置（遇到以下情况先暂停并说明）

- F10/F11 需求、契约、fixture 三者冲突；性能预算无法达标；看板交互与既有范式冲突；需要新增依赖或改 frozen 契约。

## 8. 汇报格式（完成后按此回复）

1. 完成范围摘要；2. 新增/变更文件清单；3. 质量门槛执行结果；4. E2E 与性能证据摘要；5. 风险与遗留；6. 分支与新 HEAD SHA、提交清单；7. 明确声明：未修改禁区、未动 main、未新增依赖。

## 9. 停止边界

- 完成 F10+F11 全部范围、测试全绿、报告完整后停止。
- 不顺手做 M5（F08 扩展/导出/真实 API 切换）；不改 frozen 契约，不动后端，不动 main，不合并，不 push。
- 交付后等待主持人复审；对复审意见只做定向修复，不扩散范围。
