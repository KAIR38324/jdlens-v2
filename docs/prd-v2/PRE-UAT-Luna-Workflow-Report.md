# PRE-UAT Luna C：投递与交接报告

分配基线：`a81a53a1d5f2e696219a52cd0fa80992d909e1bf`（`codex/pre-uat-luna-workflow`）。E2E build 在 `144ea1058ea38ac6ce65b266c1d646d92a78ef7e` + 本线测试改动下运行；首次浏览器套件代码随后整理为 `92fc8c9c772446a710cff0ea0a8be870e6c8a7a5`。复审后的当前测试源码 HEAD `5f74adb0e5942519d9dda003f94f6cfaa1cd7cfd` 已于第二浏览器时段复测通过 T18/T30/T22 共 3 项。报告提交会在该已验证代码之上只更新证据记录。

## 覆盖矩阵

| ID | PRD/风险 | 现有覆盖与缺口 | 本轮新增/检查 | 结果 |
|---|---|---|---|---|
| T18 | F10 四视图一致、事件重复 | `m4-applications.spec.ts` 已测搜索筛选跨四视图、看板/表格状态事件、撤销补偿及统计样本量 | 当前可见日历日期按钮的 accessible name 提取日期；检查实际 IndexedDB 日期/类型/唯一事件，切换视图并刷新；既有投递组全量重放 | **PASS**：复测 HEAD `5f74adb` 新增 1/1，既有投递 8/8 |
| T19 | 自定义字段备份/删除影响、关联资产删除后的快照 | 现有应用 E2E 覆盖自定义字段创建、取值、筛选和影响面删除；本轮未复跑备份/删除关联资产场景 | `m4-applications.spec.ts` 既有第 6 项 | **PARTIAL**：既有 1 项通过；备份字段和删除关联 JD/简历后的历史快照未测 |
| T20 | 面试内容共用 JD/简历事实上下文、本地恢复与部分报告 | `m4-interview.spec.ts` 覆盖会话作答、刷新恢复、自我介绍证据和报告证据/行动建议；部分报告只核对本地按钮提示及报告呈现。测试注释指出现有 `partial-session-report` 是非流式 fixture，而 Web 客户端只消费 SSE，服务端 `partial=true` 徽标未验证 | 既有 `m4-interview.spec.ts` 第 3–7 项重放 | **PARTIAL**：相关 7 项通过；服务端部分报告徽标保留缺口 |
| T21 | 不得补造经历或招聘概率；评分必须有回答证据 | `apps/api/src/ai-m4.ts` 的 API-12 校验拒绝无回答证据的非空评分、引用不在回答中的摘录，以及招聘概率/结果措辞；Web 流式合约结构允许 evidenceRefs 为空且没有回答语义检查。既有 E2E 有正常报告正例 | 新增 `pre-uat-workflow-interview.spec.ts`：实际作答后用受控 SSE 注入空证据 100 分、回答外虚构经历及保证录用措辞，断言页面拒绝报告、虚构事实和分数均不可见 | **NOT RUN**：需浏览器时段复测；模拟 SSE 绕过 API，仅检验 Web 客户端额外防线，不意味着真实 API 可返回该数据 |
| T22 | 取消、过期、重放不得建 JD；正常交接只建一个 | `m5-handoff.spec.ts` 已覆盖成功确认后单记录入库、扩展 unavailable(consumed) 重放零写入、Web 确认页取消零写入、过期 deliver 拒绝零写入和 accept 返回 expired 时回滚。新增用例以页面可控时钟送达 5 秒 TTL 的有效 payload，推进 6 秒再确认 | 新增过期用例 + 既有 handoff 组 | **PASS（模拟协议）**：新用例 1/1，既有交接 6/6；JD 数为零且未发送 accept。未安装真实浏览器扩展 |
| T23 | 扩展权限最小、用户选择文本、拒绝权限兜底、自托管 HTTPS | 静态读取 `apps/extension/wxt.config.ts`：权限声明为 `activeTab`、`scripting`、`storage`，主机权限为 optional；不能由该声明证明打包产物权限、Chrome/Edge 实际授权弹窗或端到端选择文本路径 | 静态权限盘点；未安装扩展 | **NOT RUN**：Chrome/Edge 实装与人工拒权环境证据缺失 |
| T30 | 核心键盘工作流、焦点和自动 a11y | `m4-applications.spec.ts` 覆盖看板菜单键盘替代和非法移动提示；`visual-a11y.spec.ts` 检查首页跳转链接焦点/可见轮廓，`m2-visual.spec.ts` 有其他页面 axe。新增用例由日历 tab 开始，用 Tab/Enter/方向键创建下一步并检查 IndexedDB；完整母版→JD→投递→导出和投递/面试 axe 仍未覆盖 | 当前可见日历日期按钮 accessible name 解析日期 | **PARTIAL**：HEAD `5f74adb` 复测键盘日历子流程 1/1；完整核心流程、axe 与人工读屏未测 |
| T31 | Edge/Firefox/WebKit 与人工读屏 | 未发现本任务可证明跨浏览器/读屏运行的结果 | 环境盘点 | **NOT RUN**：需各浏览器和读屏器实装证据 |

## 非浏览器检查

以下命令分阶段运行于同一独占工作树。E2E commands 使用 PowerShell 设置 `NO_PROXY`，见各条命令；提交/HEAD 记录见首段和复核说明。

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `$env:NO_PROXY='127.0.0.1,localhost'; pnpm --filter @jdlens/web run build:e2e` | 0 | production E2E build 通过；Next 输出 `next start` 与 standalone 配置的提示，但 Playwright 服务启动并完成测试 |
| `$env:NO_PROXY='127.0.0.1,localhost'; pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-workflow-applications.spec.ts e2e/pre-uat-workflow-handoff.spec.ts`（HEAD `92fc8c9c772446a710cff0ea0a8be870e6c8a7a5` 对应代码，日期复审前） | 0 | 3 tests passed：T18/T30/T22 各 1；当前日期选择复审改动等待复测 |
| `$env:NO_PROXY='127.0.0.1,localhost'; pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-workflow-applications.spec.ts e2e/pre-uat-workflow-handoff.spec.ts`（复审修订 HEAD `5f74adb0e5942519d9dda003f94f6cfaa1cd7cfd`） | 0 | 3 tests passed：T18/T30/T22 各 1，日期边界修订已实测 |
| `$env:NO_PROXY='127.0.0.1,localhost'; pnpm --filter @jdlens/web run test:e2e -- e2e/m4-applications.spec.ts e2e/m4-interview.spec.ts e2e/m5-handoff.spec.ts` | 0 | 23 tests passed：8/9/6 |
| `pnpm --filter @jdlens/web exec tsc -p tsconfig.json --noEmit` | 0 | PASS |
| `pnpm --filter @jdlens/web exec eslint e2e/pre-uat-workflow-applications.spec.ts e2e/pre-uat-workflow-handoff.spec.ts` | 0 | PASS |
| `pnpm --filter @jdlens/web exec vitest run app/app/applications/__tests__/applications-views.test.tsx app/app/applications/__tests__/applications-stats-reminders.test.tsx app/app/interview/__tests__/interview-client.test.tsx app/app/jds/__tests__/handoff-client.test.ts app/app/jds/__tests__/handoff-cancel-expired.test.tsx` | 0 | 5 files / 56 tests passed |
| `git diff --check` | 0 | PASS |

### 首轮夹具错误与复核

E2E 源码在开始浏览器时段时的已提交 HEAD 为 `144ea1058ea38ac6ce65b266c1d646d92a78ef7e`；其上只叠加本线授权的新增测试/报告改动。首次新增套件运行失败（exit 1）：T18/T30 种子夹具在本地 IndexedDB upgrade 尚未创建两个 object stores 时即开启事务。相同两项立即复跑再次失败（exit 1），trace 均显示 `NotFoundError` 出自 `seedApplication`，确认是夹具初始化竞态而不是产品结果。已加入有时限的 stores-ready 轮询。随后一轮暴露两个测试定位问题：T18 `getByLabel(exact)` 与必填字段实际 combobox 名称不一致；T30 从 body 全局 Tab 起点超过遍历预算。改用 combobox role/名称定位，并把键盘用例起点放到“日历”tab 后，两条均单独通过，最终新增套件 3/3 通过。

首轮及立即复跑证据 trace 位于 `apps/web/test-results/pre-uat-workflow-applicati-2b557-sh-without-duplicate-events-chromium/trace.zip` 和 `apps/web/test-results/pre-uat-workflow-applicati-21d5c-sists-the-application-event-chromium/trace.zip`（本地构建产物，不纳入提交）。既有回归无失败。

### 运行阶段与复核

浏览器复测阶段完成：先确认 3100/4010 空闲，以 NO_PROXY 运行修订后的 T18/T30/T22 专项套件（HEAD `5f74adb0e5942519d9dda003f94f6cfaa1cd7cfd`），exit 0，3/3 通过；复测后再次确认端口释放。T23/T31 的真实扩展安装、跨浏览器和人工读屏仍未运行，按环境缺失标 `NOT RUN`。

## 缺陷与结论

本轮唯一红测来自夹具初始化时序及 locator/Tab 起点设置，已在测试层修正；未观察到产品红测。未关闭验证缺口：T20 流式部分报告 fixture 未暴露 `partial=true` 徽标；T21 无证据评分反例；T23 扩展实际权限/拒绝权限路径；T30 完整核心键盘流与投递/面试 axe；T31 跨浏览器与读屏验证。

状态：**READY FOR HOST REVIEW**（修订后的 T18/T30 日期选择在 HEAD `5f74adb` 复测通过；报告记录提交本身仅追加结果，不代表用户试用 PASS）。

## 第二轮：T21 Web 高风险负例（候选）

- 工作树基线 HEAD：`f6a6e1490330e795e692ef379e6670bebe12bf5a`；分支 `codex/pre-uat-luna-workflow`。当前轮只新增本报告与 `apps/web/e2e/pre-uat-workflow-interview.spec.ts`，未改生产代码、旧测试、配置、锁文件或冻结契约。
- 负例通过真实面试页面提交合成回答“我不知道，尚未做过这个项目。”，拦截 API-12 并输出结构合法的 SSE completed 事件：六维评分为 100 且 evidenceRefs 为空、quotedAnswerExcerpt/strengths 虚构了回答中不存在的经历、actions 声称“保证你拿到 offer”。测试断言实际页面应给出“报告数据异常”，不渲染报告区域、虚构陈述、招聘保证或 100 分。这是有意的负向期望，必须在获批浏览器时段执行并记录观察结果。
- 该 SSE 在合约层结构有效（`InterviewReportResult` 对 evidenceRefs 未设最小数目，引用内容仅 API-12 M4 校验与请求回答交叉核对）；真实 API 的 `validateReport` 会拒绝其空证据评分及不受回答支持的引用/结果用语。因此本用例只检验 Web 面对被代理/错误返回的客户端边界，不重复声称覆盖服务端。
- `hiringProbabilityIncluded: true` 已由 `interview-mock.test.ts` 和 `interview-client.test.tsx` 覆盖类型漂移拒绝；本场景故意保持合约常量 `false`，检查更关键的证据语义未在 Web 中重复校验。
- 当前轮浏览器状态：**NOT RUN**（等待 QA1 释放 3100/4010 后申请时段）；`pnpm --filter @jdlens/web exec eslint e2e/pre-uat-workflow-interview.spec.ts` exit 0；`pnpm --filter @jdlens/web exec tsc -p tsconfig.json --noEmit` exit 0；`git diff --check` exit 0。固定端口查询无监听。本轮提交及提交后 clean status 在交付消息中报告。此前 T18/T22/T30 浏览器证据属于此前已记录 HEAD `5f74adb0e5942519d9dda003f94f6cfaa1cd7cfd`，不应归因于本轮新测试。
