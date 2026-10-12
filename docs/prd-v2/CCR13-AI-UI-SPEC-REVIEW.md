# CCR-13 Task8 可选 AI 界面：独立 SPEC 复核

2026-10-12。独立复核者 `/root/ccr13_ai_ui_spec_review`。**有限 SPEC 范围符合，建议 root 接受；A=0，B=1。** 本报告不裁决 Task8 PASS / REVIEWED；QUALITY、root 实际浏览器与全仓/main 门禁由各自责任人完成。报告提交后 clean STOP。

## 身份、权威与边界

- 唯一树 `C:/Users/KAIR/.codex/worktrees/ccr13-ai-ui-spec/JDLENS-V2`，独占分支 `codex/review-ccr13-ai-ui-spec`。
- 四 Web 门禁与自有探针精确受测 HEAD 均为 `95860fedf1b6a0f1841714c799a4dca084073ed4`；每步 before/after 相同且 tracked status 空。
- 作者候选 `44babc4700efc3fc3e3a1534a78eed5a3dcb0013`；本树全部 apps/packages/scripts/锁/根配置对作者零 diff。作者实际门禁 HEAD `922dcd0`、作者新增 39 tests 只作交付输入，不充作本次独立证据。
- 已读本树 AGENTS、完整 P00 PRD / Frontend TRD / M0 冻结报告、批准 CCR13 / RESUME-ASSEMBLY-PRD、Task8 完整实施任务及作者交付、上游最终集成报告。仓库没有同名 `RESUME-ASSEMBLY-SPEC` 文件，现行组装规格由 RESUME-ASSEMBLY-PRD 与已批准 PRD §22 / CCR13 提供。
- 当前正式 SPEC 派工读自 MAIN 的 `CCR13-AI-UI-SPEC-REVIEW-PROMPT.md`，ASSIGNED；MAIN 当前 INTEGRATION-STATE 与主持手册只读。未把本树历史 PREPARED 文本当当前授权。
- 一次有限源码审阅三个生产文件；只新增本报告及 ignored `temp/ccr13-ai-ui-spec/` 的自有探针/log/receipt。未改生产、作者/旧测试、contracts/client/domain/local-data/API/锁/根配置/main/状态/其他树；未 merge/push、启动服务/browser或重开已 CLOSED Tasks1–7。
- contracts tree 保持 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。源文件物理 SHA、大小、LinkType/Target 与 Git 身份见 `temp/ccr13-ai-ui-spec/identity.json`。

## 源码结论与实际独立输入输出

真实组件 AssemblyClient / AssemblyRunner、正式 generated client / validator、公开 BusinessGateway / SecretsGateway、真实 domain 与 Dexie + fake-indexeddb 均执行；只在 fetch 层返回完整合成 API13 或故障。自有源未复制作者 helper/断言。共 **8 个有限主题 / 11 个参数用例**，最终 native 0；它们不是真实 HTTP 端口、原生浏览器或付费厂商证据。

| 主题 | 独立输入与实际输出 | 对应生产路径/行 |
| --- | --- | --- |
| S01（2） | 真实 UI 展开 AI 区；不填方向和只填技术/工程师两种输入分别按原文保存。fetch=0、compose=0；facts asset 完整 content 与 selected 原文 snapshot 全等、方向仅作为说明，来源完整实体不变。 | AssemblyClient.tsx:166、181–182；assembly-runner.ts:193–209 |
| S02 | 请求技能证据建议；返回后以及主动忽略后全部 7 checkbox 值保持。再次请求并明确采用后，工作卡取消、仅合法 skills/itemId 被选择，summary 保持；保存任务 selection 精确匹配、Custom 数量 0。 | assembly-ai.ts:38–51、72–95；assembly-runner.ts:245–262；AssemblyClient.tsx:183 |
| S03 | 结构合法建议把 locator.itemId 换成未知 UUID。UI 持续错误、没有采用按钮、checkbox 零变化、零 Custom。 | assembly-ai.ts:77–86；AssemblyClient.tsx:168、183 |
| S04（2） | suggestions 请求收到完整 rewrite 联合、rewrite 请求收到完整 suggestions 联合；两例都 failed、无 suggestions / validatedResult / Custom，不显示 Saved。 | 正式 client.ts:400–443；assembly-runner.ts:226–240、251–255 |
| S05 | 自有四张 work 卡只选 source work/3；合法 TypeScript 表达重组。实际请求 snapshot 仅 work/0，不含三个未选 sentinel；固定 mapping `/work/3/bullets/0`→`/work/0/bullets/0`，公共 gateway 实际调用顺序 start→validate→commit；同 resultId 整份 saved / completed，第二条原文保留，源母版整实体不变。 | assembly-runner.ts:213–241；179–185 |
| S06（2） | 真实 UI 的 fetch network throw、截断 JSON 两例。名称/方向/checkbox 全保留，持续 alert、明确方向重试及原文入口；主动重试后各 2 请求，仍非 Saved / 零 Custom；没有自动 facts 假成功。 | assembly-ai.ts:99–105；assembly-runner.ts:154–161；AssemblyClient.tsx:167–168 |
| S07 | 方向结果已验证后合成保存故障，reopen 同 task 未发 Provider；来源 revision 更新后 retry 先要求明确快照选择，零 Custom。主动 use-captured 后同 requestId/resultId/snapshotId 保存，Provider 总次数仍 1、历史 selected snapshot 保持。 | assembly-runner.ts:49–57、109–137、266–269 |
| S08 | 正式 SecretsGateway 设两个合成配置；捕获 A 后全局 active 切 B。实际请求仍使用 A/model，仅 Authorization 为 A 的合成 Key；URL、JSON body、runner task 与持久 taskStates 均无 Key。 | assembly-ai.ts:16–34；正式 client.ts:401–429 |

方向输入与 details 展开没有调用 AI；UI 两操作名称及说明清楚、建议采用效果明确；正式整份事实校验后保存，未引入强制预览/逐项审核。来源更新的“继续原快照 / 重新载入并重选”入口明确。请求 config/client/provider 在点击时捕获，Key 读取前后重核 masked 身份；没有手写共享 DTO、第二持久任务表或绕过上游验证。

取消/保存事务竞态和严重事实反例由独立 QUALITY 专项处理；本审没有重复那组实验或展开词表/fuzz。旧 JD 工作台源/断言对作者基线保持，未把有限本页证据冒称 AS-20 全量验收。

## B01：API13 专用 client 的全局网络状态上报接线

**非阻断 B，源读观察，未另增 probe。** `assembly-ai.ts:27` 创建请求级 client 时仅设置 baseUrl/getAuthToken，没有传现有 `runtime.ts:119` 的 reportingFetch；既有公共 client 在 `runtime.ts:214` 使用该包装来报告全局 F14 API reachability。因此单独的 API13 fetch 成功/失败不会经同一路径更新全局 online/unreachable，全局提示可能保持旧状态。本页 network/truncated 持续错误、保留输入及主动 retry 已实际通过，没有数据丢失或假 Saved。

建议后续原生产责任人接入既有 reportingFetch，同时保留本次 captured config / Key 隔离。该登记不要求本阶段返修，不阻塞本次有限 SPEC 建议接受；真实全局提示表现仍由 root 浏览器补证，不推断更广离线问题。

## 本树实际命令、native 与原件

从指定树根串行执行，使用 pnpm.cmd / pwsh；UTC 起止、native `.exit`、HEAD/status、完整日志大小/SHA 均在对应 `.receipt.json`。

| 实际命令 | native / 耗时 | 实际结果 / log SHA256 |
| --- | --- | --- |
| `pnpm install --offline --frozen-lockfile` | 0 / 47.475s | downloaded 0，锁零变；`066d154d93bc056d5bb4270f3f66d5398aaef14dd9c3ac2049d7d2777d34c4db` |
| `pnpm --filter @jdlens/web run lint` | 0 / 15.025s | ESLint；`79328fd6f55905595c66c28b0d6608e7b1eaa87ca7f9510235b5d1cf08a5bae3` |
| `pnpm --filter @jdlens/web run typecheck` | 0 / 25.656s | tsc noEmit；`95cfc03c80112630aa2e575842374067db49ff88c3437bc052565d29f43ec194` |
| `pnpm --filter @jdlens/web run test` | 0 / 88.856s | 59 files / 621 passed，无 unhandled；`dcfe35a387134f7d89a5eee351c1ff0f8336905de8b5a69e5222fa6e6eb98de3` |
| `pnpm --filter @jdlens/web run build` | 0 / 121.488s | 正常 next build --webpack，20/20 静态页，assemble 动态页；`1d527c4ca32b0a51ec158a4062543045bbdf3c802a97bf70a5ced402bfc4e4e5` |
| `pnpm --filter @jdlens/web exec vitest run --config ../../temp/ccr13-ai-ui-spec/vitest.config.ts` | 0 / 11.039s | 本审独立 11/11；`1d67461f43a188bf12c573e3455ca7d9fd4edbc1291699e49decb3691ebbeb56` |

正常 build 不是 build:e2e，没有启动应用。本树 build 后环境 receipt 见 API_BASE/MOCK_SCENARIO_ENABLED 未设、Web `.env*` 数量 0；本审未改这些环境变量。Web 没有独立 test:contract script；本审用正式 generated API13 validator/client 实际校验，不虚报额外 contracts 命令。既有 Node localstorage/deprecation、JSDOM navigation、模板回退及无 build cache 提示原样保留，不宣称日志无任何 warning。

首失败保全且只修自有装置：

- install-harness-attempt1：PowerShell5 在 Node DEP0169 stderr 上因 ErrorAction Stop 提前中止，实际 wrapper exit 1，未完成安装；原 PS 源、已写 Scope 日志和工具返回异常保留。换 pwsh/pnpm.cmd 后同 offline frozen 命令真实 native 0；没有依赖升级或生产修复。
- probe-harness-attempt1：native 1，11 项均因 JSDOM import.meta.url 为 HTTP 导致 fs 要求 file URL，在读 fixture 前失败；afterAll 写结果同错。原自有源、完整 raw log / exit / receipt 保全，没有业务首红或产品 A。仅把自有 fixture/results 路径改为指定绝对树，全部断言与输入不变，同 11 项真实绿，不追加主题数。

证据目录 `temp/ccr13-ai-ui-spec/`：spec-probes.test.tsx、vitest.config.ts、run-gate.ps1、verify-identity.ps1、results.json、identity.json、全部 gate 原件及首失败。最终 artifacts-manifest.json 按物理 SHA/大小登记全部原件；candidate.json 记录报告提交后 clean HEAD / 单一报告 diff。

- 自有 probe 源 SHA256：`14df89dc108b94ef38f8640bbff9a76589cfd31bdc04672600ed240a95cb7f2e`。
- 最终 11 记录 results.json SHA256：`ece9ddb228a75ccb9875e46cf6c069ede17975621901b6d804635960df81a884`。
- identity.json SHA256：`ed84c76e2f1c18d24b20679fe9d0db54029337d842505a8a2f5d7b1be659d27b`。

NOT RUN：本审未运行 contracts generator / 完整 contracts 或全仓 check、真实 API13 端口/Provider、browser/E2E/全 AS01–20、三视口/axe/人工读屏、十五模板真实 PDF、原生多标签/全备份矩阵、Docker/Linux/部署/push/视频。按正式派工由 QUALITY、root 与 Task9 在其各自范围继续；本审结束后不自行扩审。
