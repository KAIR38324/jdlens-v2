# PRE-UAT Luna C：投递与交接报告

基线：`a81a53a1d5f2e696219a52cd0fa80992d909e1bf`（`codex/pre-uat-luna-workflow`）。本报告只记录本工作树中的盘点与非浏览器检查；浏览器时段尚未获主持人通知，因此不能据此宣称 E2E 通过。复审指出新增种子夹具原先在 `page.evaluate` 回调中捕获闭包常量；现已将 `appId`、`company` 显式作为序列化参数传入，并检查其他 `page.evaluate` 回调未引用外部值。修正后的候选仍未运行浏览器测试。

## 覆盖矩阵

| ID | PRD/风险 | 现有覆盖与缺口 | 本轮新增/检查 | 结果 |
|---|---|---|---|---|
| T18 | F10 四视图一致、事件重复 | `m4-applications.spec.ts` 已测搜索筛选跨四视图、看板/表格状态事件、撤销补偿及统计样本量；未测日历创建下一步后刷新和事件唯一性 | `e2e/pre-uat-workflow-applications.spec.ts` 检查真实 IndexedDB 中的日期、类型、时间线事件数，并切换统计/表格和刷新后复核 | E2E **NOT RUN**：等待“浏览器时段”；新增测试需在浏览器复现 |
| T19 | 自定义字段备份/删除影响、关联资产删除后的快照 | 现有应用 E2E 覆盖自定义字段创建、取值、筛选和影响面删除；本轮未复跑备份/删除关联资产场景 | 无新增 | **NOT RUN**：本轮浏览器测试未执行 |
| T20 | 面试内容共用 JD/简历事实上下文、本地恢复与部分报告 | `m4-interview.spec.ts` 覆盖会话作答、刷新恢复、自我介绍证据和报告证据/行动建议；部分报告只核对本地按钮提示及报告呈现。测试注释指出现有 `partial-session-report` 是非流式 fixture，而 Web 客户端只消费 SSE，服务端 `partial=true` 徽标未验证 | 检查既有测试与 `interview-client.test.tsx` | 单测 **PASS**；浏览器 **NOT RUN**。服务端部分报告徽标保留缺口 |
| T21 | 不得补造经历或招聘概率；评分必须有回答证据 | 现有 E2E 检查报告六维、回答证据、具体建议及无通过率/概率；本轮未独立执行无证据反例和有效证据正例 | 检查现有 `m4-interview.spec.ts` 断言 | **NOT RUN**：需浏览器/合成 SSE 结果复核；不得按现有覆盖推断本轮通过 |
| T22 | 取消、过期、重放不得建 JD；正常交接只建一个 | `m5-handoff.spec.ts` 已覆盖成功确认后单记录入库、扩展 unavailable(consumed) 重放零写入、Web 确认页取消零写入、过期 deliver 拒绝零写入和 accept 返回 expired 时回滚。新增用例以页面可控时钟送达 5 秒 TTL 的有效 payload，推进 6 秒再确认，断言过期 UI、JD 库为零、无 accept 信封 | `pre-uat-workflow-handoff.spec.ts` | E2E **NOT RUN**：等待浏览器时段；新增路径尚未复现 |
| T23 | 扩展权限最小、用户选择文本、拒绝权限兜底、自托管 HTTPS | 静态读取 `apps/extension/wxt.config.ts`：权限声明为 `activeTab`、`scripting`、`storage`，主机权限为 optional；不能由该声明证明打包产物权限、Chrome/Edge 实际授权弹窗或端到端选择文本路径 | 静态权限盘点；未安装扩展 | **NOT RUN**：Chrome/Edge 实装与人工拒权环境证据缺失 |
| T30 | 核心键盘工作流、焦点和自动 a11y | `m4-applications.spec.ts` 覆盖看板菜单键盘替代和非法移动提示；`visual-a11y.spec.ts` 检查首页跳转链接焦点/可见轮廓，`m2-visual.spec.ts` 有其他页面 axe。新增纯键盘 Tab/Enter/方向键建立日历下一步并检查 IndexedDB 记录与事件；母版→JD→投递→导出的完整流程及本轮投递/面试 axe 仍未覆盖 | `pre-uat-workflow-applications.spec.ts` | E2E **NOT RUN**；自动 a11y 与人工读屏都未在本轮执行 |
| T31 | Edge/Firefox/WebKit 与人工读屏 | 未发现本任务可证明跨浏览器/读屏运行的结果 | 环境盘点 | **NOT RUN**：需各浏览器和读屏器实装证据 |

## 非浏览器检查

命令均在基线 `a81a53a1d5f2e696219a52cd0fa80992d909e1bf` 的指定工作树运行：

| 命令 | 退出码 | 结果 |
|---|---:|---|
| `pnpm --filter @jdlens/web exec tsc -p tsconfig.json --noEmit` | 0 | PASS |
| `pnpm --filter @jdlens/web exec eslint e2e/pre-uat-workflow-applications.spec.ts e2e/pre-uat-workflow-handoff.spec.ts` | 0 | PASS (rerun after adding T22/T30) |
| `pnpm --filter @jdlens/web exec vitest run app/app/applications/__tests__/applications-views.test.tsx app/app/applications/__tests__/applications-stats-reminders.test.tsx app/app/interview/__tests__/interview-client.test.tsx app/app/jds/__tests__/handoff-client.test.ts app/app/jds/__tests__/handoff-cancel-expired.test.tsx` | 0 | 5 files / 56 tests passed |
| `git diff --check` | 0 | PASS |

### 待浏览器时段复核

1. 运行新增 T18/T22/T30 用例，保存 Playwright trace；若失败，原命令至少重跑一次并记录最小反例。当前不得启动 `build:e2e`、`test:e2e` 或固定端口服务。
2. 定向重跑现有 `m4-applications.spec.ts`、`m4-interview.spec.ts`、`m5-handoff.spec.ts`。优先关注 calendar next-step refresh/event count、T20 `partial=true` 的实际 UI、T22 可控时钟过期保护和正常流程只生成一条 JD。
3. T23/T31 仍需真实 Chrome/Edge 扩展安装、权限拒绝和跨浏览器/读屏环境；缺环境继续标 `NOT RUN`。

## 缺陷与结论

本轮没有浏览器红测证据，不创建缺陷号，也不把未运行记录为 PASS。当前发现的验证缺口是：T20 流式部分报告 fixture 缺失、T22 新增的 deliver 后确认前过期保护尚待浏览器复现、T23 扩展实际权限/拒绝权限路径、T30 完整核心键盘流与投递/面试 axe、T31 跨浏览器与读屏验证。

状态：**修正后候选等待浏览器时段；浏览器验证尚未完成，尚未达到 READY FOR HOST REVIEW**。
