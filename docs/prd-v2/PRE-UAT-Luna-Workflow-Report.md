# PRE-UAT Luna C：投递与交接报告

分配基线：`a81a53a1d5f2e696219a52cd0fa80992d909e1bf`（`codex/pre-uat-luna-workflow`）。E2E build 在 `144ea1058ea38ac6ce65b266c1d646d92a78ef7e` + 本线测试改动下运行；首次浏览器套件代码随后整理为 `92fc8c9c772446a710cff0ea0a8be870e6c8a7a5`。复审后的当前测试源码 HEAD `5f74adb0e5942519d9dda003f94f6cfaa1cd7cfd` 已于第二浏览器时段复测通过 T18/T30/T22 共 3 项。报告提交会在该已验证代码之上只更新证据记录。

## 覆盖矩阵

| ID | PRD/风险 | 现有覆盖与缺口 | 本轮新增/检查 | 结果 |
|---|---|---|---|---|
| T18 | F10 四视图一致、事件重复 | `m4-applications.spec.ts` 已测搜索筛选跨四视图、看板/表格状态事件、撤销补偿及统计样本量 | 当前可见日历日期按钮的 accessible name 提取日期；检查实际 IndexedDB 日期/类型/唯一事件，切换视图并刷新；既有投递组全量重放 | **PASS**：复测 HEAD `5f74adb` 新增 1/1，既有投递 8/8 |
| T19 | 自定义字段备份/删除影响、关联资产删除后的快照 | 既有 `m4-applications.spec.ts` 第 6 项覆盖创建/取值/筛选/影响面删除；新增 T19 workflow 覆盖真实备份和关联 JD 快照删除路径 | `pre-uat-workflow-applications-history.spec.ts`（新增） | **RED 候选**：刷新前后两处 soft 断言均复现“未关联”；自定义字段刷新后仍在，pageerror 为空 |
| T20 | 面试内容共用 JD/简历事实上下文、本地恢复与部分报告 | `m4-interview.spec.ts` 覆盖会话作答、刷新恢复、自我介绍证据和报告证据/行动建议；部分报告原有覆盖检查本地结束按钮、使用非流式 fixture 渲染报告，未覆盖流式 `partial` 事件失败/刷新 | 新增 `pre-uat-workflow-interview-recovery.spec.ts`：合法 API-12 partial→failed SSE；校验 task draft 的快照、session 不落 final report、刷新后失败阶段恢复且不自动重放 | **RED：partial 本地暂存/恢复缺口**。契约合法 SSE 被消费，session 仍 active/report=null，API-12 task 状态 failed；刷新后失败状态横幅可见，点击恢复显示现有无草稿提示，request count 仍为 1；task draft 不含 `API12PartialData`，摘要恢复断言未满足 |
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

## 第三轮：T20 API-12 partial 失败与本地恢复（待测候选）

- 需求边界：PRD F11-AC03 要求随时结束面试并为已完成题生成 partial report；F11-AC04 和 PRD §7.5 要求中断/刷新恢复本地会话/流程。TRD §2.4 明确流式 `partial` 不能作为最终实体，只能显示并暂存到 task draft；TRD §7.2 要求刷新按本地状态恢复、不依赖 server session。冻结 `API12PartialData` 是 `{perTurn:[{turnId,summary}]}` 前缀快照。
- 本轮新增 `apps/web/e2e/pre-uat-workflow-interview-recovery.spec.ts`，不改旧测试、生产代码或契约。用合成作答后对 API-12 注入合约校验过的 started→progress→partial→failed SSE：请求 `partial=true`，partial 携带本轮 turnId 与合成摘要，failed 明确可重试；全程无固定等待或真实 Key。业务断言为报告未作为 `MockInterviewSession.report` 提交；API-12 task 保存 partial 快照；刷新后本地失败阶段可见且不自动重放；显式恢复可看到该摘要并保持非 final。用 `expect.soft` 记录 partial task snapshot 与可恢复 UI 两处缺口，避免首个红断言遮蔽其余恢复证据，不使用 expected-fail。
- 静态盘点依据：`runInterviewReport` 的 API-12 `onPartial` 目前只记进度/序号及内存 task status，没有将 partial 写入 task draft；错误/取消 catch 保存 `draft:null`。`InterviewClient` 会枚举本地 API-09~12 task，但 `MockInterviewPanel` 的 `ResumableTaskBanner.onResume` 固定返回 false；failed task 点击恢复显示已有“无可恢复草稿” notice。新测试使用现有交互/状态语义，不发明新的 UI 文案。
- T20 定向命令 `$env:NO_PROXY='127.0.0.1,localhost'; pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-workflow-interview-recovery.spec.ts` exit 1（1 项失败，Chromium 7.7 秒）。HTTP 200 / X-Contract-Version 2.0.0；测试在 fulfill 前用冻结 validator 校验 started→progress→partial→failed 事件及 `API12PartialData`。`input.partial=true` 与 requestId/sequence 断言通过；session 保持 active/report=null；task 为 failed；刷新后 task phase=failed 可见，恢复 affordance 没有自动重放请求（API12 request count=1）。两项 `expect.soft` 业务缺口：失败 task 的 `draft` 不含收到的 partial snapshot，点击恢复后 partial 摘要不显示，只出现现有“该任务没有可恢复的草稿快照”状态。Trace：`apps/web/test-results/pre-uat-workflow-interview-9e9d8-ecoverable-non-final-output-chromium/trace.zip`。该结果与测试假设直接对应 TRD §2.4 要求 partial 暂存，不是错误 SSE/夹具解析；作为缺陷候选交主持人裁决，不改产品代码、不将测试标 expected-fail。
- T20 ESLint、Web `tsc --noEmit`、`git diff --check` exit 0。该轮只运行上述专项 E2E，未重建生产包；使用独占树现存的 production E2E 构建。浏览器命令结束后 3100/4010 均无监听并已释放给主持人。

## 第四轮：T19 投递自定义字段与关联 JD 历史（浏览器待排期）

- 基于 PRD F10-AC03/04/07 与 `PRE-UAT-TEST-CASES.md` T19；既有 `m4-applications.spec.ts` 已覆盖字段创建/取值/筛选及删除字段前影响面提示。本轮只补足真实备份 ZIP 内字段值/字段定义，以及关联 JD 采用产品支持的快照解绑删除后投递历史仍可读的路径。
- 新增 `apps/web/e2e/pre-uat-workflow-applications-history.spec.ts`：在真实 Web profile 的 IndexedDB 中放入合成 JD、Application、ApplicationEvent 关联图；在真实应用 UI 创建“推荐来源”自定义字段并保存合成值；从 `/app/data` 导出真实备份 ZIP 并验证 manifest 的 application value 与 viewConfig 字段定义；在 JD 库的删除确认 UI 选择“保留资产快照后解除关联并删除”，验证 application 的 jdId 清空、snapshot 标为 deleted、字段值保持，详情显示“已删除”引用与岗位/公司快照；刷新后复查详情与无页面异常。用例覆盖 JD 删除，不声称已覆盖简历/定向版本删除。
- 本轮是测试候选，未运行 E2E/build:e2e 或启动固定浏览器端口；需主持人另行排时段实测，未判定产品 PASS/FAIL。
- 非浏览器命令与结果：`pnpm --filter @jdlens/web exec eslint e2e/pre-uat-workflow-applications-history.spec.ts` exit 0；`pnpm --filter @jdlens/web exec tsc -p tsconfig.json --noEmit` exit 0；`pnpm --filter @jdlens/web exec vitest run app/app/applications/__tests__/applications-custom-fields.test.tsx app/app/jds/__tests__/jd-delete.test.tsx` exit 0（2 files / 5 tests）；`git diff --check` exit 0。浏览器专用时段尚未申请/使用。
## 第四轮：T19 投递自定义字段与关联 JD 历史（候选，待补刷新证据）

- 基于 PRD F10-AC03/04/07 与 `PRE-UAT-TEST-CASES.md` T19；既有 `m4-applications.spec.ts` 已覆盖字段创建/取值/筛选及删除字段前影响面提示。本轮补真实备份 ZIP 内字段值/定义，以及关联 JD 选择快照解绑删除后的投递历史。
- 新增 `apps/web/e2e/pre-uat-workflow-applications-history.spec.ts`：真实 Web profile 的 IndexedDB 合成 JD/Application/ApplicationEvent 关联图；通过 UI 建立自定义字段并保存值；真实导出 ZIP 并解析 manifest 验证 Application.customFields 和 shared-query ViewConfig 定义；通过 JD 库删除确认选择“保留资产快照后解除关联并删除”，断言 application.jdId=null、snapshot.deleted=true 且标题/公司保留、custom field 值保留。首次详情断言现改为 soft，以便同一用例继续刷新、检查字段/历史和 pageerror；待下一短时段实跑。
- 修正字段定义保存时序和 JSON 解码断言后，T19 浏览器重复运行在同一 JD 详情断言稳定失败（前两次 fail-fast，均 exit 1）。按主持人要求改为 soft 后再次运行，exit 1 且刷新前/刷新后两处快照展示断言均红：删除后的 IndexedDB 确认 `jdId=null`、`linkedAssetSnapshots` 对应记录 `deleted=true` 且 JD title/company 正确；详情 DOM 刷新前后均显示 `JD：未关联`。其余刷新证据通过：custom field 在刷新后仍显示 `内部推荐-合成来源`，`pageErrors=[]`；不存在页面崩溃或字段静默丢失，但用户看不到应有历史快照。最后运行现场 `apps/web/test-results/pre-uat-workflow-applicati-0576d-eadable-application-history-chromium/error-context.md` 与 trace 同目录。符合 F10-AC07 历史快照可理解要求的产品缺陷候选；不在本测试分支修生产代码，待主持人裁决。
- 初次浏览器执行中有两项测试断言/时序错误，已在候选中修正后再复测：字段定义 debounced ViewConfig 保存未等待，导致 ZIP 无 view config；增加 IndexedDB 轮询后修复。随后定义存在于 ZIP，但 `filters.cf.field_1` 按冻结本地 map 以 JSON 字符串存储；将错误的字符串搜索改为解析字段定义对象后继续测试。最终两次红均越过字段定义、备份值、依赖提示、删除 toast、jdId/snapshot/customFields 数据断言后才失败在详情呈现。
- E2E production build：`$env:NO_PROXY='127.0.0.1,localhost'; pnpm --filter @jdlens/web run build:e2e` exit 0。T19 定向命令（第一次夹具断言修订后）`$env:NO_PROXY='127.0.0.1,localhost'; pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-workflow-applications-history.spec.ts` exit 1；第二次完全相同复跑 exit 1，错误点相同。trace 位于 `apps/web/test-results/pre-uat-workflow-applicati-0576d-eadable-application-history-chromium/trace.zip`（复跑覆盖同名 test-result artifact）。第三次相同定向命令（soft 断言修订后）exit 1，两处详情快照断言均未通过，其他刷新后断言通过；浏览器命令后再次确认 3100/4010 均无监听并交回主持人。
- 非浏览器：ESLint 单文件 exit 0；Web `tsc --noEmit` exit 0；应用自定义字段和 JD 删除 Vitest 2 文件/5 项 exit 0。浏览器时段使用后 3100/4010 已释放；下一次短时段待主持人安排。
