# PRE-UAT Luna C：投递与交接报告

分配基线：`a81a53a1d5f2e696219a52cd0fa80992d909e1bf`（`codex/pre-uat-luna-workflow`）。E2E build 在 `144ea1058ea38ac6ce65b266c1d646d92a78ef7e` + 本线测试改动下运行；首次浏览器套件代码随后整理为 `92fc8c9c772446a710cff0ea0a8be870e6c8a7a5`。复审后的当前测试源码 HEAD `5f74adb0e5942519d9dda003f94f6cfaa1cd7cfd` 已于第二浏览器时段复测通过 T18/T30/T22 共 3 项。报告提交会在该已验证代码之上只更新证据记录。

## 覆盖矩阵

| ID | PRD/风险 | 现有覆盖与缺口 | 本轮新增/检查 | 结果 |
|---|---|---|---|---|
| T18 | F10 四视图一致、事件重复 | `m4-applications.spec.ts` 已测搜索筛选跨四视图、看板/表格状态事件、撤销补偿及统计样本量 | 当前可见日历日期按钮的 accessible name 提取日期；检查实际 IndexedDB 日期/类型/唯一事件，切换视图并刷新；既有投递组全量重放 | **PASS**：复测 HEAD `5f74adb` 新增 1/1，既有投递 8/8 |
| T19 | 自定义字段备份/删除影响、关联资产删除后的快照 | 现有应用 E2E 覆盖自定义字段创建、取值、筛选和影响面删除；本轮未复跑备份/删除关联资产场景 | `m4-applications.spec.ts` 既有第 6 项 | **PARTIAL**：既有 1 项通过；备份字段和删除关联 JD/简历后的历史快照未测 |
| T20 | 面试内容共用 JD/简历事实上下文、本地恢复与部分报告 | `m4-interview.spec.ts` 覆盖会话作答、刷新恢复、自我介绍证据和报告证据/行动建议；部分报告只核对本地按钮提示及报告呈现。测试注释指出现有 `partial-session-report` 是非流式 fixture，而 Web 客户端只消费 SSE，服务端 `partial=true` 徽标未验证 | 既有 `m4-interview.spec.ts` 第 3–7 项重放 | **PARTIAL**：相关 7 项通过；服务端部分报告徽标保留缺口 |
| T21 | 不得补造经历或招聘概率；评分必须有回答证据 | API-12 M4 校验拒绝无回答证据的非空评分、回答外引用及招聘结果措辞（`apps/api/src/m4.contract.test.ts` 有对应负例）；Web 流式合约只校验结构，未实现回答事实语义校验 | T21a 合约有效 completed SSE 绕过 M4 探测 Web 深度防线；T21b 真实 Fastify API + 动态端口 synthetic Provider，生成无证据高分/虚构事实并验证 M4 拒绝在 Web 的呈现/持久化 | **T21a B 类纵深缺口（expected-fail）；T21b P0 API 门禁 PASS**：补齐 CORS 后，两次原始 T21a 运行确认 HTTP 200、合法冻结 SSE/报告已消费：IndexedDB 会话 `completed` 并保存攻击性报告，API-12 task 为 `committed`/error=null，页面无 JS 异常且报告 region 可见；报告区虚构经历命中 2 次，原负断言红。mock route 明确绕过 M4，只证明 Web 纵深防线缺口，不能推断真实 API 链路可产出此报告。随后把报告/任务提交/显示设为前置断言，在其后 `test.fail(true, "已登记的绕过 M4 Web 纵深缺口")`，再保留恶意事实、招聘保证及 100 分负断言。修订候选实测 Playwright 将 T21a 标 `x` expected fail、T21b 标 `ok`；命令整体 exit 0。T21b 收到真实 M4 `PARSE_AI_OUTPUT_INVALID` 后正确展示拒绝且不落报告 |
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
- T21a 通过真实面试页面提交合成回答“我不知道，尚未做过这个项目。”，拦截 API-12 并输出带 `X-Contract-Version: 2.0.0` / 匹配 `X-Request-Id` 的合法 SSE started→progress→partial→completed：六维评分为 100 且 evidenceRefs 为空、quotedAnswerExcerpt/strengths 虚构经历、actions 声称“保证你拿到 offer”。除无证据高分及回答外事实/招聘保证外，其余 stream envelope、sequence 与 required fields 遵循冻结契约。该场景绕过真实 M4 API，只是 Web 纵深探针；即使页面展示也只记录为待主持人裁决，不定性为真实 API 链路问题。
- T21b 使用独立 Node 子进程经 `tsx` 启动真实 `buildApp`，Fastify 监听随机端口（启动检查实际分配 `63538`，随后已退出释放）；Provider 是合成内存实现，解析请求 turnId/partial 后返回无证据 100 分与回答外虚构事实，不调用外部服务或真 Key。网页端只将 API-12 请求转发到该 Fastify 实例；真实 API 在校验并重试修复后发出冻结 SSE `started→progress→failed`，错误信封为 `PARSE_AI_OUTPUT_INVALID` / `AI 解析结果结构无效`，契约与请求 ID 头匹配。页面应显示结构化错误、不渲染报告，IndexedDB 会话保持 active 且 report 为 null。`apps/api/src/m4.contract.test.ts` 也覆盖 API-12 无证据非空评分拒绝与 SSE 失败语义；本 E2E 额外验证真实 API → Web 消费，不以 `route.fulfill` 伪造该拒绝。
- `InterviewReportResult.schema.json` 允许 evidenceRefs 为空；但真实 API 的 `validateReport` 拒绝无证据非空评分、回答外引用和招聘结果语言。T21a/SSE 输出不能代表真实 API 可返回该数据。
- `hiringProbabilityIncluded: true` 已由 `interview-mock.test.ts` 和 `interview-client.test.tsx` 覆盖类型漂移拒绝；本场景故意保持合约常量 `false`，检查更关键的证据语义未在 Web 中重复校验。
- 本轮复测源码基于提交 HEAD `fccda9c59a3822bf80a6c4138c19ad812324537b`。T21a CORS 修复后两次原始运行均 exit 1；命令 `$env:NO_PROXY='127.0.0.1,localhost'; pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-workflow-interview.spec.ts --grep "T21a"`。Trace `apps/web/test-results/pre-uat-workflow-interview-21010-ma-valid-unsupported-report-chromium/trace.zip` 显示合法 API-12 stream 已消费；附加观测 `status=completed`, `hasReport=true`, `taskStates=[{status:"committed",error:null}]`, `pageErrors=[]`；DOM 报告区域虚构经历命中 2 项。后一次首个恶意事实负断言红，保证措辞/100 分后续断言因 fail-fast 未执行。加入成功前置断言和 `test.fail(true, ...)` 后，以下定向命令 exit 0，2 tests passed：T21a 为预期 `x`，T21b 为 `ok`。
- 定向命令：`$env:NO_PROXY='127.0.0.1,localhost'; pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-workflow-interview.spec.ts`。T21a expected-fail 保持已知 B 类缺口可见，所有夹具/协议/已提交与 UI 可见前置条件通过；若未来 Web 语义防线修复并通过负断言，Playwright 会把 `test.fail` 报成 unexpected pass 并失败门禁。T21b 通过真实 Fastify API 验证 M4 拒绝。
- T21b 定向浏览器运行 exit 0（1/1，约 5.3 秒）；从动态 Fastify 实例获得合法 `started→progress→failed`，错误码/消息为 `PARSE_AI_OUTPUT_INVALID` / `AI 解析结果结构无效`，Web 显示错误，session 保持 active 且 report null。无 API Key/外部 provider。`pnpm --filter @jdlens/api exec tsx --test src/m4.contract.test.ts` exit 0（10/10）；Web ESLint 与 `tsc --noEmit` exit 0；随机端口 helper 启动/关闭检查此前成功。两次 CORS 修复后重跑均确认 3100/4010 已无监听并交回 A。此前 T18/T22/T30 证据属于 HEAD `5f74adb0e5942519d9dda003f94f6cfaa1cd7cfd`，不归因于本轮。
