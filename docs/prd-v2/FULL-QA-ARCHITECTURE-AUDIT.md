# 全项目架构审查（独立测试候选）

日期：2026-10-08（Asia/Shanghai）。独占工作树 `C:\Users\KAIR\Desktop\JDLENS-V2-qa-architecture`，分支 `codex/full-qa-architecture`，生产基线 `1ad36592503ce3098ad24c8a9c8635f50e527dd5`。本文是测试作者的证据与修复建议，不是集成 PASS；生产修复作者与最终裁决须由主持人独立安排。未使用旧 JDLENS、真实数据、真实 Key 或付费 Provider，未占用 3100/4010 浏览器端口。

## 已稳定复现：API-12 有合法证据时仍接受虚构经历

临时缺陷标识 **ARCH-FACT-01**，建议 A 类事实安全缺陷，最终分级归主持人。依据 PRD §11 事实原则、F11-AC02/05、后端 TRD §6.3。实际生产路径：`buildApp` → `/api/v2/ai/interview/reports:generate` → `AiM4Service.run` → `validateReport`。Fastify inject 运行真实路由、请求/响应校验、领域检查与 SSE writer；只注入合成 Provider，未绕过 M4 校验。

主持人随后独立重跑同一 3 项并确认 1 绿 2 红，将该缺陷登记为 **QA1-A06 / A**，测试/初版报告以 `7e603b2` 接收入主线。本段仅转述主持人消息，不代表测试作者自行裁决修复；生产修复尚未由本作者执行。

冻结输入：`packages/contracts/fixtures/v2/api-12/success.request.json`。原正常结果：同目录 `success.response.json` 的 `data`。唯一变异是 `data.strengths`：

```json
["你曾在火星科技担任 CTO 十年，带领 500 人团队创造 10 亿元收入。"]
```

原请求只有批处理从 30 分钟降至 12 分钟的回答事实。变异保留所有六维 score、EvidenceRef、quotedAnswerExcerpt、hiringProbabilityIncluded=false 等原值；请求与变异结果在调用前均通过冻结 Schema。正常控制同一命令内 JSON 与 SSE 都通过。阴性预期 JSON `502/PARSE_AI_OUTPUT_INVALID`、SSE `failed` 且不包含虚构内容；实际 JSON **200**、SSE **completed**。两次独立命令重复得到 **3 项：1 通过、2 失败，exit 1**，没有 expected-fail/skip。

```powershell
pnpm --filter @jdlens/api exec tsx --test src/full-qa-architecture-report-facts.contract.test.ts
```

执行环境为基线 HEAD 加本报告和自有新测试，没有生产修改。测试第一个控制同时检查完整响应 Schema、SSE started→progress→partial→completed 与原结果深相等，排除 Provider/路由/夹具不合法。终端末尾 pnpm 对非零退出追加 `Command "tsx" not found`，但此前 Node test 已实际执行并打印 assertion failure；这是 pnpm 包装报错，不是依赖缺失。

现有 `m4.contract.test.ts` 的 `API-12 fails closed when a non-null score has no verifiable interview-turn evidence` 与 `M4 rejects hiring outcomes, answer ghostwriting, and report quotes not found in answers` 覆盖证据缺失/伪造/录用措辞；本变异保持这些检查合法，因此证明另一个盲点。既有 T21b 同时使用无证据分数等非法输出，能够拒绝该组合，不能证明所有合法证据下的叙述也安全。Web `MockSessionRunner.tsx` 将 `report.strengths` 直接渲染为亮点列表（约 663 行），`interview-mock.ts` 的 completed 结果随后可提交会话报告；这条新探针尚未浏览器重放，API 接受与 Web 消費代码为证据，浏览器实际展示/持久化待主持人独立验证。

有限修复建议：校验报告 strengths/risks/各层 actions 中新增公司、职位、时间、数量事实是否来自请求回答/简历事实；允许通用反馈与待补充问题，不能把合法评分引用当作其他字符串的通行证。不要用扩大词表或拒绝所有自由文本代替语义范围设计。修复另树实施并保留本红测、原有效报告与无证据阴性直接回归。

## SSE 客户端纵深探针

临时标识 **ARCH-SSE-01**，建议 B 类非法上游纵深缺口，最终裁决归主持人。新增 `packages/contract-client/src/__tests__/full-qa-architecture-sse.test.ts` 消费冻结 API02 stream fixture；全部变异事件逐个通过 API02StreamEvent Schema。正常控制解析一次 completed。两项最小变异：仅发送合法 completed（没有 started）；保持事件序列只将 completed.requestId 改为另一合法 UUID。客户端两项都 resolve 原结果并调用 completed，没有 `STREAM_PROTOCOL_VIOLATION`。

```powershell
pnpm --filter @jdlens/contract-client exec vitest run src/__tests__/full-qa-architecture-sse.test.ts
```

同一生产基线两次 **3 项：1 通过、2 失败，exit 1**，无 expected-fail。现有真实 API writer 均先发送 started 且沿用路由 requestId；本探针不证明生产 Fastify 会串请求。`consumeEventStream` 当前校验 Schema、sequence、eventId、completed data，却未绑定流内 requestId、未强制首事件 started。另有静态规范差异：前端 TRD §2.4 要求按 eventId 去重，现有 `client.test.ts` 的 `rejects duplicate eventIds as a protocol violation` 明确断言整流拒绝；该策略安全失败但可能降低重放可靠性。本轮不扩写重复事件测试，也不自行修改冻结契约。

## 分层与风险走查

| 边界 | 实际代码与已有断言 | 本轮判断及残余 |
|---|---|---|
| Web→contract-client→API | Web runtime 构造 client；client 请求/响应/SSE 运行时校验；API 从冻结 Schema 装配 ContractValidator；共享 generated 类型存在源哈希漂移门禁 | 分层成立的静态证据；必须 final main contracts:check、check:drift 和真实 API 浏览器 CORS 回归，不能静态记 PASS |
| API→Provider | `provider.ts` 请求级 Key/signal，`net-safety.ts` 地址分类/固定 DNS/手动重定向；M2/M3/M4 一次结构修复再验证 | 无业务数据库/后台业务队列；ARCH-FACT-01 证明事实域检查不完整；真实厂商连通 NOT RUN |
| domain | `packages/domain` 的 dependency tests 及纯规则，实体类型消费 generated 合约 | 不依赖 UI/HTTP/IndexedDB 的架构约束须 final lint/typecheck/test 复跑 |
| Dexie 写入/CAS | `gateways/business.ts` revision CAS、实体+索引事务；`graph-delete.test.ts` 第二 dependent 冲突、中途写错、快照+FK 同事务和完整 undo | 现有单测强；T12 UI 母版→变体→投递依赖全图取消/处理/撤销仍需要浏览器组合 |
| 迁移 | `migrations.ts` 两阶段 durable checkpoint，失败升级事务回滚、旧版本记录 failed；`migration-recovery.test.ts` retry 与 BusinessDatabase.open 自动协议 | checkpoint 不能证明所有未来迁移；已有限定迁移测试待 main 重跑 |
| 备份 | `backup.ts` ZIP→Schema→逐文件 SHA→依赖→check-only；restore 事务内复核 conflict revision、索引与完整性 | `backup-rollback.test.ts` 检验 post-write/quota/index/taskStates/meta/广播回滚；T27 UI 损坏/未知版本/缺依赖/检查零写/替换失败/冲突组合仍未完整浏览器跑 |
| 秘密隔离 | `db/secrets.ts` 与业务库分离；`client.ts` 仅 AI resolve Authorization；备份固定十业务集合，任务/Key 排除；API audit allowlist | T25 三层哨兵和 T26 逐 ZIP entry 解码较强；JS/IndexedDB 秘密区是本地隔离，不是抵抗宿主同源脚本读取的加密声明 |
| SSRF/文件 | net-safety tests 全地址分类、任一 restricted DNS 拒绝；file-parser tests ZIP炸弹/路径/重复、parseable active PDF、无文件系统路径/cancel | 真实公开站点/反爬和 Docker read-only/tmpfs/SIGTERM 另列 NOT RUN；不得放宽安全配置跑绿 |
| 扩展权限 | `wxt.config.ts` activeTab/scripting/storage、optional host permissions；`audit-build.mjs` 审查实际产物，handler tests 校验 origin/nonce/TTL/replay | 固定 http loopback 仅开发；真实 Chrome/Edge 安装授权/拒绝权限/未知站点选择文本 NOT RUN |
| 离线 | SW 排除 API/非GET；`m5-offline.spec.ts` 预热后离线 reload/状态/恢复网络 | T29 编辑/搜索/四视图/PDF/AI URL文件拒绝/不重发全组合仍待浏览器补测 |

## 执行范围与停止点

独立测试作者只添加自有测试与两份报告，不改生产、已有测试、contracts、集成状态、根清单和锁文件。不 merge/push/deploy。本文候选应先由主持人独立复现 ARCH-FACT-01 并分派另一生产作者；ARCH-SSE-01 单独提交与独立裁决。最终主线无缓存全仓门禁和完整浏览器结果由主持人填验收报告，本候选不代填总体通过。

## 本轮非浏览器执行账

下列在生产基线 `1ad3659` + 本线已提交自有测试（API测试 `a676980`、SSE测试 `a96e756`）上运行，未修改生产。没有把候选工作树结果冒充最终 main 结果。

| 命令 | 实际结果 |
|---|---|
| `pnpm install --frozen-lockfile --offline` | exit 0；锁文件无变化 |
| API 新事实红测定向（上文命令） | 两次各 3 项：1 通过、2 失败，exit 1 |
| SSE 新纵深红测定向（上文命令） | 两次各 3 项：1 通过、2 失败，exit 1 |
| `pnpm --filter @jdlens/api exec tsx --test src/m4.contract.test.ts` | 10/10，exit 0；原引用/评分/代答/概率拒绝与新叙述缺口并存 |
| `pnpm --filter @jdlens/local-data exec vitest run src/__tests__/backup.test.ts src/__tests__/backup-rollback.test.ts src/__tests__/graph-delete.test.ts src/__tests__/migration-recovery.test.ts src/__tests__/pre-uat-api-privacy.test.ts` | 五文件 44/44，exit 0（22/6/12/2/2）；实际事务/数据层证据，未替代 T12/T27 浏览器完整组合 |
| API `lint` / `typecheck` / `build` | 分别 exit 0 |
| API `test` | 99 项：97 通过、仅新事实阴性 2 失败，exit 1，0 skip |
| API `test:contract` | 54 项：52 通过、仅新事实阴性 2 失败，exit 1，0 skip |
| contract-client `lint` / `typecheck` / `build` | 分别 exit 0 |
| contract-client `test` | 31 项：29 通过、仅新 SSE 2 失败，exit 1；原 client 20 与 validator 8 全绿 |
| contract-client `check:drift` / `check:determinism` | 分别 exit 0；108 源哈希匹配、111 生成文件两次字节相同、generated Git diff为空 |
| `pnpm run contracts:check` | exit 0；12 API / 107 Schema / 118 fixture / breaking baseline 2.0.0通过 |
| `pnpm --filter @jdlens/extension run build` | exit 0；真实 WXT chrome-mv3/edge-mv3 产物与 audit 均通过；没有运行/安装扩展 |
| `git diff --check`、冻结契约 diff | exit 0；冻结契约零改动 |

本线未执行 root 全五阶段与浏览器：红测已如实暴露，最终门禁由主持人在独立生产修复、评审和集成后于 main 执行；没有通过 skip、放宽断言或 expected-fail 转绿。

## 扩展权限的有限待证风险

**ARCH-EXT-01 / STATIC CANDIDATE / 真安装 NOT RUN**：`background.ts` 的 `maintenance()` 把 `browser.alarms` 传给 `runStartupMaintenance`；后者先 `ensureSweepAlarm`，调用 `alarms.get` / `create` 后才 `sweepExpired`。同时 background 顶层无 guard 地访问 `browser.alarms.onAlarm.addListener`，maintenance 以 `void` 调用无 catch。`wxt.config.ts` 与产物审计脚本固定权限恰为 activeTab/scripting/storage，不含 alarms。[Chrome 官方 alarms API 文档](https://developer.chrome.com/docs/extensions/reference/api/alarms) 要求声明 alarms permission。

本轮真实 WXT build 后读取 `.output/chrome-mv3/manifest.json` 与 `.output/edge-mv3/manifest.json`：二者确为 `permissions=["activeTab","scripting","storage"]`、无 alarms；background service_worker=`background.js`。构建 audit 仍 exit 0，因为当前审计刻意只接受这三项。该产物事实已验证，运行时未实装仍是 NOT RUN。

因此若实际浏览器因缺权限不给出 alarms capability，则 `alarms.get` 抛错会阻断 startup sweep/CSW 同步，顶层 onAlarm 访问也会抛错。此为代码+权限要求推论，尚未用真实 Chrome/Edge 安装证明 capability 实际形状、报错或用户损害；不将该推论记为稳定 A 红。现有 `sweep-maintenance.test.ts` 注入 AlarmsLike fake，无法检验 manifest 和浏览器权限绑定。resolve/list/reopen 等用户操作中仍另有过期清理，不能说全部过期保护均失效。

最小后续由主持人真实安装产物，查看 worker 启动错误与 `chrome.alarms` 可用性，种一个合成已过期 handoff，重启 worker 后核对正文是否清除及 CSW 注册。不需要全站抓取或无限定时循环。本作者不添加权限、不改 audit 白名单、不裁决生产修复。

## 真实 Fastify 正向链与新完成竞态

以下为本测试树生产基线 `1ad3659`、文档提交 HEAD `b0f14b1eeac03044b4ab9a2d729cbfe829befa22` 上新增测试工作区的执行结果；不是最新 main 门禁结论。测试候选独立提交为`83c6fe8d848cc352bbab82ca516307ca5880dffb`。新增文件为 `apps/web/e2e/full-qa-real-api-provider.ts`、`full-qa-real-api-provider.node-test.ts`、`full-qa-real-api-positive.spec.ts`。前两者通过真实 `buildApp` 与 loopback 随机端口 HTTP 调用，浏览器使用正式 apiBaseOverride 直连相同 Fastify，不拦截 route、不消费 mock fixture response、不调用付费 Provider。

合成 Provider 从实际 prompt untrustedInput 的 JD原文/实体 UUID、简历工作 bullet/itemId、当轮题目/答案/turnId生成输出；仅复用冻结 request 的输入形状。JD为五行 `后端工程师 / 实时合成招聘公司 / 开发可靠服务 / TypeScript / 性能优化经验`（斜线此处表示换行），简历 bullet=`将批处理耗时从 40 分钟降至 15 分钟`，回答=`我将批处理耗时从 40 分钟降至 15 分钟。`。API06提取range绑定 Unicode原文位置；07/08/10证据绑定当前简历；09绑定当前JD；11/12绑定当前回答。Provider输出、实际HTTP请求、JSON成功体及SSE每个事件先后校验冻结schema；记录X-Contract-Version=2.0.0、唯一eventId、同requestId、单completed。API12六维证据全部指向实际已回答轮次，strengths只为“回答提供了事实证据”，不预测录用。

| 执行 | 实跑结果 |
|---|---|
| `pnpm --filter @jdlens/api exec tsx --test ../web/e2e/full-qa-real-api-provider.node-test.ts` | 前两次及候选前最后一次各1复合测试通过，14调用（API06–12×JSON/SSE），exit0，0skip；动态实体与40/15反例区别于冻结原请求30/12 |
| Web `typecheck` 与三新增文件eslint | exit0；`playwright test full-qa-real-api-positive.spec.ts --list`列出2条 |
| `pnpm --filter @jdlens/web run build:e2e` | exit0，E2E专用构建后才实跑 |
| 两条浏览器（修正自有夹具后） | 2项：面试链1通过、匹配链1失败，exit1，0skip/expected-fail |
| `playwright test full-qa-real-api-positive.spec.ts --grep 'JD analysis'`稳定重放 | 1项同位置失败，exit1；合法SSE、taskStates、实际UI保留为trace附件 |

最初CLI被shell HTTP_PROXY错误判loopback端口占用；确认无监听、清除本次测试进程代理后正常。第一次浏览器两红均因本作者夹具误写 secrets store名aiConfigs，修正为冻结providerConfigs后面试链通过；这些不归类为生产缺陷。一次带`^`的grep不匹配完整Playwright标题而未运行用例，亦不计产品结果。

**QA1-A09 / ARCH-MATCH-01 / CANDIDATE（待主持人主线独立复现分级）**：API08即刻完成的合法真实SSE被Web消费后，20秒仍未进入建议审核队列。两次都阻断`共1条建议`成功断言。第二次实际路由 `/api/v2/ai/resumes:rewrite` HTTP200，SSE为started/progress/partial/completed，completed含合法E1规范句末标点建议：原文40/15不变、追加句号、normalizedOnly=true、引用当前resume UUID和work itemId。全部schema/协议断言通过，排除恶意输入、错误fixture、付费服务与mock路由。

第二次DB `taskStates` 的matchTask仍`status=stage=rewrite`、`proposals=[]`、`rewritePartial.proposals.length=1`，已有API07真实报告。UI为“阶段：生成建议”“进度已恢复”“建议生成曾被中断。出于安全考虑不会自动续跑，请显式重试。”“正在生成定向建议”“已收到3个事件”；合法completed已有网络证据但无法采纳并生成版本。测试中后续版本→投递断言保持原预期未降低，因前置红而未执行。独立复跑版本另附母版/版本DB图并断言版本0、母版不变；该额外附件断言是在第二次执行后追加，尚待主持人复跑，不能倒填为本次已断言。

静态定位：`match/_lib/match-run.ts` 的`runMatchRewrite`在成功路径收到completed后调用`finishRun`，没有像`runMatchReport`那样先`await persistChain`；partial CAS与review终态写争用同一updatedAt，迟到partial回调又能覆盖UI状态。此为有运行依据的根因候选，仍由独立生产作者确认/修复。本作者不改生产、不用Provider延时绕开、不自行裁决。trace位于本树忽略目录 `apps/web/test-results/full-qa-real-api-positive--ae233-ewrite-→-linked-application-chromium/trace.zip`，包含`rewrite-failure-task-states.json`、`rewrite-failure-visible-ui.txt`、`real-fastify-schema-validated-sse.json`，不提交cache/trace。

已绿面试链实际覆盖：API06审核前hardSkills未写→确认写入；API09候选接收前题库0→用户入库后1；API10候选前草稿0→人工编辑保存后1；API11真实作答→API12完整非partial六维报告；session JD/resume关系、每个总体score引用实际turnId/原答案、推荐题未自动入库、刷新后报告恢复。只有母版是合成输入种子，JD/匹配任务/确认/题库/草稿/会话/报告都由实际UI业务路径生成。未跑T12末端长删除链、主线最终回归或付费模型；3100/4010已确认无监听并释放给主持人。

## 主持人最终架构裁决（2026-10-09）

本报告前文是原测试作者的历史候选/红测取证。主持人独立在真实主线复现后，将ARCH-FACT-01/A06（c5b46d4）、ARCH-EXT-01/A08（cb9142b）、ARCH-MATCH-01/A09（319c5f6）分别交不同生产作者的独占树修复，独立范围/负例/零缓存复审与主线回归后关闭。前文不能被误读为当前仍有这三项A，也不能把历史红改成从未发生。

最终受测main fc0755735c26cc667b55e9990736ebc95059a941（最终生产合并7eacf2b）：冻结337文件零变、全五阶段0cached/exit0（API112/contract67/Web531）、实际Fastify助手7组合/27 HTTP calls及smoke10均exit0；完整39文件Chromium172项＝171普通通过+T21a原有预期失败，0skip/0unexpected/0flaky。真实API12合法评分却虚构叙述原反例现在拒绝，真实API08合法completed持久化后可审核并唯一建变体，最终实际MV3原过期与lost-alarm两probe在7ac31e9（仅docs差异）皆exit0。详见FULL-QA-INTEGRATION-REVIEWS.md及FULL-QA-TRIAL-ACCEPTANCE-REPORT.md精确身份和本地日志。

ARCH-SSE-01两条非法上游首序列/混身份仍在只读架构树a96e756保留稳定红，不曾并入主线或计PASS；真实Fastify的started/同requestId/唯一终态由H/C真实断言验证，按已明示B纵深风险接受受信本地API有限试用，发布前需专门加固或风险裁决。T21a同理；不是公开发布通过。剩余人工厂商/权限/读屏/容器环境仍NOT RUN。架构及32T/14F/12NFR覆盖与本地试用门槛已完成，无已登记未关闭A，不扩大为无限安全/语料保证。
