# PRE-UAT Luna C：投递与交接报告

分配基线：`a81a53a1d5f2e696219a52cd0fa80992d909e1bf`（`codex/pre-uat-luna-workflow`）。E2E build 在 `144ea1058ea38ac6ce65b266c1d646d92a78ef7e` + 本线测试改动下运行；浏览器用例源码与相关回归随后整理为提交 `92fc8c9c772446a710cff0ea0a8be870e6c8a7a5`，该提交包含已通过的用例版本。当前报告/用例又按复审意见改为从可见日历选择日期，尚待复测，因此旧 PASS 不代表当前工作树最终候选已验证。

## 覆盖矩阵

| ID | PRD/风险 | 现有覆盖与缺口 | 本轮新增/检查 | 结果 |
|---|---|---|---|---|
| T18 | F10 四视图一致、事件重复 | `m4-applications.spec.ts` 已测搜索筛选跨四视图、看板/表格状态事件、撤销补偿及统计样本量 | 旧用例版本曾通过；现在改为解析当前可见日期按钮，待复测 | **RETEST PENDING**：旧候选 1/1，既有投递 8/8；当前日期选择修订尚未浏览器验证 |
| T19 | 自定义字段备份/删除影响、关联资产删除后的快照 | 现有应用 E2E 覆盖自定义字段创建、取值、筛选和影响面删除；本轮未复跑备份/删除关联资产场景 | `m4-applications.spec.ts` 既有第 6 项 | **PARTIAL**：既有 1 项通过；备份字段和删除关联 JD/简历后的历史快照未测 |
| T20 | 面试内容共用 JD/简历事实上下文、本地恢复与部分报告 | `m4-interview.spec.ts` 覆盖会话作答、刷新恢复、自我介绍证据和报告证据/行动建议；部分报告只核对本地按钮提示及报告呈现。测试注释指出现有 `partial-session-report` 是非流式 fixture，而 Web 客户端只消费 SSE，服务端 `partial=true` 徽标未验证 | 既有 `m4-interview.spec.ts` 第 3–7 项重放 | **PARTIAL**：相关 7 项通过；服务端部分报告徽标保留缺口 |
| T21 | 不得补造经历或招聘概率；评分必须有回答证据 | 现有 E2E 检查报告六维、回答证据、具体建议及无通过率/概率；本轮未独立执行无证据反例 | 既有 `m4-interview.spec.ts` 第 5 项重放 | **PARTIAL**：正向证据/无概率文案断言通过；无证据评分反例未测 |
| T22 | 取消、过期、重放不得建 JD；正常交接只建一个 | `m5-handoff.spec.ts` 已覆盖成功确认后单记录入库、扩展 unavailable(consumed) 重放零写入、Web 确认页取消零写入、过期 deliver 拒绝零写入和 accept 返回 expired 时回滚。新增用例以页面可控时钟送达 5 秒 TTL 的有效 payload，推进 6 秒再确认 | 新增过期用例 + 既有 handoff 组 | **PASS（模拟协议）**：新用例 1/1，既有交接 6/6；JD 数为零且未发送 accept。未安装真实浏览器扩展 |
| T23 | 扩展权限最小、用户选择文本、拒绝权限兜底、自托管 HTTPS | 静态读取 `apps/extension/wxt.config.ts`：权限声明为 `activeTab`、`scripting`、`storage`，主机权限为 optional；不能由该声明证明打包产物权限、Chrome/Edge 实际授权弹窗或端到端选择文本路径 | 静态权限盘点；未安装扩展 | **NOT RUN**：Chrome/Edge 实装与人工拒权环境证据缺失 |
| T30 | 核心键盘工作流、焦点和自动 a11y | `m4-applications.spec.ts` 覆盖看板菜单键盘替代和非法移动提示；`visual-a11y.spec.ts` 检查首页跳转链接焦点/可见轮廓，`m2-visual.spec.ts` 有其他页面 axe。新增用例将焦点放在日历 tab 后，仅用 Tab/Enter/方向键创建下一步并检查 IndexedDB；完整母版→JD→投递→导出和投递/面试 axe 仍未覆盖 | 日期改为当前日历可见按钮解析，待复测 | **RETEST PENDING**：旧候选日历子流程 1/1；完整核心流程、axe 与人工读屏仍未测 |
| T31 | Edge/Firefox/WebKit 与人工读屏 | 未发现本任务可证明跨浏览器/读屏运行的结果 | 环境盘点 | **NOT RUN**：需各浏览器和读屏器实装证据 |

## 非浏览器检查

以下命令分阶段运行于同一独占工作树。E2E commands 使用 PowerShell 设置 `NO_PROXY`，见各条命令；提交/HEAD 记录见首段和复核说明。

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `$env:NO_PROXY='127.0.0.1,localhost'; pnpm --filter @jdlens/web run build:e2e` | 0 | production E2E build 通过；Next 输出 `next start` 与 standalone 配置的提示，但 Playwright 服务启动并完成测试 |
| `$env:NO_PROXY='127.0.0.1,localhost'; pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-workflow-applications.spec.ts e2e/pre-uat-workflow-handoff.spec.ts`（HEAD `92fc8c9c772446a710cff0ea0a8be870e6c8a7a5` 对应代码，日期复审前） | 0 | 3 tests passed：T18/T30/T22 各 1；当前日期选择复审改动等待复测 |
| `$env:NO_PROXY='127.0.0.1,localhost'; pnpm --filter @jdlens/web run test:e2e -- e2e/m4-applications.spec.ts e2e/m4-interview.spec.ts e2e/m5-handoff.spec.ts` | 0 | 23 tests passed：8/9/6 |
| `pnpm --filter @jdlens/web exec tsc -p tsconfig.json --noEmit` | 0 | PASS |
| `pnpm --filter @jdlens/web exec eslint e2e/pre-uat-workflow-applications.spec.ts e2e/pre-uat-workflow-handoff.spec.ts` | 0 | PASS |
| `pnpm --filter @jdlens/web exec vitest run app/app/applications/__tests__/applications-views.test.tsx app/app/applications/__tests__/applications-stats-reminders.test.tsx app/app/interview/__tests__/interview-client.test.tsx app/app/jds/__tests__/handoff-client.test.ts app/app/jds/__tests__/handoff-cancel-expired.test.tsx` | 0 | 5 files / 56 tests passed |
| `git diff --check` | 0 | PASS |

### 首轮夹具错误与复核

E2E 源码在开始浏览器时段时的已提交 HEAD 为 `144ea1058ea38ac6ce65b266c1d646d92a78ef7e`；其上只叠加本线授权的新增测试/报告改动。首次新增套件运行失败（exit 1）：T18/T30 种子夹具在本地 IndexedDB upgrade 尚未创建两个 object stores 时即开启事务。相同两项立即复跑再次失败（exit 1），trace 均显示 `NotFoundError` 出自 `seedApplication`，确认是夹具初始化竞态而不是产品结果。已加入有时限的 stores-ready 轮询。随后一轮暴露两个测试定位问题：T18 `getByLabel(exact)` 与必填字段实际 combobox 名称不一致；T30 从 body 全局 Tab 起点超过遍历预算。改用 combobox role/名称定位，并把键盘用例起点放到“日历”tab 后，两条均单独通过，最终新增套件 3/3 通过。

首轮及立即复跑证据 trace 位于 `apps/web/test-results/pre-uat-workflow-applicati-2b557-sh-without-duplicate-events-chromium/trace.zip` 和 `apps/web/test-results/pre-uat-workflow-applicati-21d5c-sists-the-application-event-chromium/trace.zip`（本地构建产物，不纳入提交）。既有回归无失败。

### 运行阶段与复核

上一轮浏览器时段已完成，端口已释放。复审后 T18/T30 改为从当前可见日历按钮读取日期，规避跨月时定位不存在日期的问题；该改动尚未复跑，等待主持人再次分配浏览器时段。T23/T31 的真实扩展安装、跨浏览器和人工读屏仍未运行，按环境缺失标 `NOT RUN`。

## 缺陷与结论

本轮唯一红测来自夹具初始化时序及 locator/Tab 起点设置，已在测试层修正；未观察到产品红测。未关闭验证缺口：T20 流式部分报告 fixture 未暴露 `partial=true` 徽标；T21 无证据评分反例；T23 扩展实际权限/拒绝权限路径；T30 完整核心键盘流与投递/面试 axe；T31 跨浏览器与读屏验证。

状态：**等待复测**。此前 `92fc8c9` 候选的专项 E2E 与相关回归已通过；当前 T18/T30 日期选择修订未浏览器验证，复测后再更新为 `READY FOR HOST REVIEW` 或记录缺陷。
