# CCR-13 Task7 独立方向 API 质量审查

日期：2026-10-12。审查者：`/root/ccr13_direction_api_quality_review`，fresh，独立于 API 作者及 SPEC。**有限 QUALITY 意见：本次事实、整份拒绝、请求隔离、真实 HTTP 失败/取消回收及限定组合正控符合，新增可复现 A=0、B=0，不要求生产返修。** 共享 admission 登记 A 的本轮直接证据符合；其关闭、EC-A01/G01 关闭、Task7 PASS / REVIEWED、主线接受及 Task8 启动均由 root 裁决。本报告不作集成裁决。

## 受测身份与边界

- 唯一树：`C:/Users/KAIR/.codex/worktrees/ccr13-direction-api-quality/JDLENS-V2`；独占分支：`codex/review-ccr13-direction-api-quality`。
- 全部产品行为及包门禁受测 clean HEAD：`8efe57046d3f4c5852ab7fa168e4c29430e132ac`。root 已组合作者 `2962e02b2ee8cc7549afefbc384a8d53569c0d4b`、SPEC `cc3c4def27bc722ce84b94a38451067764557acc` 与 main `cb03de5` 的两句已审 domain 源。API/锁对作者零 diff，domain 对 `cb03de5` 零 diff，contracts tree=`a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。报告提交为另一个 report-only HEAD，最终 SHA 由交接 receipt 给出。
- 完整阅读 AGENTS、P00 PRD、Backend TRD、M0 冻结报告/批准决策、组装 PRD/CCR13、作者 DELIVERY 与最终 SPEC；主仓绝对路径最新主持手册、INTEGRATION-STATE、Task7 正式实施及 QUALITY 派工。依据正式 Schema/manifest 核字段。未读取旧 JDLENS。
- 已核准 Task7 唯一 workspace 类型依赖/锁 importer 三行、Docker 两 COPY 与 deploy `--legacy`、共享 admission 监听窄修。未自行组合 Git、改变分支、修改生产/旧断言/冻结/锁/main/状态/其他树；只写本文与本树 ignored 有限证据。依 verification-before-completion 先执行、读取 native/raw，再形成意见。

## 一次有限源码审查

下列行号均对应本受测树。

| 防线 | 生产调用与结论 |
| --- | --- |
| 严重事实与关系 | `apps/api/src/api13.ts:99` 按完整分句、依赖顺序、两登记完整表达及有限 duration E2 比较；`:114` 同时调用 `expressionFactsPreserved`。`apps/api/src/ai-m3.ts:257` 复用已审 ledger 的量值/单位/关系、日期、组织/角色/专名等检查，`:281` 是原招聘结论规则。不是作者 fixture helper、简单数字 token 或模型自报 normalizedOnly。支持范围仍为有限安全表达语法，不宣称全面同义/翻译识别。 |
| 快照、目标与证据 | `api13.ts:53` 固定 selected 闭集；`:56` 目标原文/三路径 leaf 绑定；`:73` snapshot EvidenceRef 的 entity、scoped item/section、own-path、quote/range/unit；`:145` 所有 proposal 验证后才完整成功，非法后项整体失败。后端没有核验未发送的完整母版或实时 revision 真值的能力，该真值由本地捕获/事务负责。 |
| 修复仍复验 | `api13.ts:159` 将本请求 Key、Provider、AbortSignal 和 rejectIncomplete 传入；`:169` 只对有界 parsed 结构对象做一次修复，修复后重新执行同一完整结果验证。事实失败不被修复成成功。 |
| 生命周期与身份 | `apps/api/src/app.ts:70` 请求独立 controller/deadline/断开监听，cleanup 移除监听与 activeControllers；`:159` incoming close 仅 aborted 释放，`:163` reply close、`:166` onResponse 幂等释放；`:215` API13 finally 清理并释放。旧 API02 finally 保留原清理。`contracts.ts:77` 独立版本 validator，`errors.ts:47` 由所选版本写头。Key/正文不进入服务状态/audit，Provider 按请求传入。 |

## 自有 20 个有限主题：输入、真实响应与边界

实际命令：`node temp/ccr13-direction-api-quality/probes.mjs`，最终 `probes-final-verified.log/.exit` 为 **native0，20主题/0失败**。主题不是新增 node:test/Vitest cases，前五次装置修正重跑不累加为案例。请求、proposal、IDs 和 Provider stub 从正式字段独立构造，未调用作者 `api13-fixtures` / rewriteExchange / fixture 数字 helper；只有旧 API02 对照读原正式 synthetic request/response。所有数据、Key 与 Provider 都是合成，无真实厂商/用户正文。

自有基本原文为 `使用 TypeScript 维护批处理；将批处理耗时从 47 分钟降至 19 分钟；对接企业客户需求。`，来源 `/work/3`，请求 snapshot `/work/0`，source revision11/inputRevision6。完整合成 input、Provider 输出、Prompt、HTTP envelope/header、audit 及断言保存在 `probe-results.json`。

| 主题 | 实际结果 |
| --- | --- |
| 原 47/19 全保留，追加“完成销售业绩并负责客户签约”或“持有注册会计师资格” | 各真实 injection 502/PROVIDER_RESPONSE_INVALID/2.1，无 data；1 次 Provider 调用，没有通过保留数字绕过新增职责/资质防线。 |
| 数值相同，把分钟改小时、把“47分钟降至19分钟”改“升至” | 各502/2.1，无 data。 |
| “在质审合成科技负责系统维护”机构替换；“作为软件工程师”改“销售总监”；2023–2024 改2023–2025 | 各502/2.1，无 data，组织/角色/日期没有成为可采用结果。 |
| 追加“保证获得录用” | 502/2.1。 |
| evidenceRefs=[] | 502/2.1；空引用违反正式 Schema，是结构拒绝证据，不能冒称独立事实 guard 检验。 |
| 两 custom sections 使用相同 itemId/quote，把甲 section 的 proposal evidence 指到乙 section | 请求/结果正式 Schema 均合法，真实502；即使文字碰巧相同，仍核 section 归属。 |
| Schema 合法 proposal 指向未选 projects target | 502，无 data；未知 target 不进入允许闭集。 |
| 第一个 target 合法技术表达，第二个 target 将“负责系统维护”追加销售签约 | 整份502，无 data；合法前项没有以部分成功返回。 |
| 第一次 parsed 结果缺 warnings，第二次结构修复合法但新增注册会计师资格 | 两次 Provider 调用后502；修复后事实防线仍生效。 |
| 两个真实并发 port0 HTTP、不同 provider/model/Key/正文，先完成第二请求 | 两响应200/2.1且 resultId 各对应本请求；Key/Provider 精确分离，Signal 是不同对象，Prompt 没有 Key 或另一请求的独有事实，audit 无 Key/正文。调用完成后 abortInFlight 不再改变这两个已完成 Signal。 |
| 正常技术/销售各一次真实 HTTP → production domain prepare/apply/build | 技术“用 TypeScript 进行批处理维护；优化批处理，将耗时从47分钟降至19分钟；对接企业客户需求”，销售“沟通企业客户需求；使用 TypeScript 维护批处理；将批处理耗时从47分钟降至19分钟”，各API200/2.1→完整正式 CustomResume 草稿。保留 source work3→snapshot0、原 sourceContentSnapshot、组织/岗位和数字，完整母版逐字段相等，三未选 sentinel 不进 Prompt。使用生产 domain compiled 源与正式 strict 2.1 Schema 注入；没有本地保存/IDB/UI 声称。 |

## 共享 admission 登记 A：独立真实 HTTP 失败与取消

四个主题各用自有 `node:http` 客户端、独立 Fastify port0、aiConcurrency=1。首 Provider held 时第二请求均429，Provider count1/maxActive1；随后上游503或客户真正 `client.destroy()`，再入均200。每个可读响应完整消费并验正式 envelope、requestId/header；没有用 injection 替代 disconnect。

| 实际 route / port | 第一请求终态 | 第二 held / 再入 | Signal 与容量 |
| --- | --- | --- | --- |
| API02 `/api/v2/ai/resume-fields:assist` / 64490 | 503/PROVIDER_UNAVAILABLE/2.0 | 429/2.0 → 200/2.0 | 最终 calls2/maxActive1/active0；失败与再入 Signal 未 abort。 |
| 同旧 API02 / 64497 | 真实 ECONNRESET，无客户可采用响应 | 429/2.0 → 200/2.0 | 客户销毁后 Provider Signal 实际 abort，首调用已 finally 结束；再入 Signal 未 abort。 |
| API13 `/api/v2/ai/resumes:compose` / 64502 | 503/PROVIDER_UNAVAILABLE/2.1 | 429/2.1 → 200/2.1 | 最终 calls2/maxActive1/active0；失败与再入 Signal 未 abort。 |
| 同新 API13 / 64505 | 真实 ECONNRESET，无客户可采用响应 | 429/2.1 → 200/2.1 | Provider Signal 实际 abort，首调用已 finally 结束；再入 Signal 未 abort。 |

四主题的请求级命名 onAbort/onClose 监听在结束后均0；随后调用 abortInFlight 不会改变已完成的未取消 Signal，证明 activeControllers 未保留这些已完成请求。incoming raw 的 complete=true/aborted=false 不代表客户仍在线；本次客户在 body 完成后取消，通过 reply close 到 Provider Signal 的实际传播断言成立。这里只证明可观测清理和重入，没有冒称检查了 GC、所有框架监听或内存零残留。所有自有 app/server 在 finally 关闭，listening=false。

## 固定 eval 与独立实际 assertion red

`pnpm.cmd --filter @jdlens/api run eval:api13` 是重新执行已读作者固定入口，native0：19/19、严重接受0、expression/evidence 两 guard mutation 均被杀。它与自有20主题分开，不冒称独立设计19例或相加成39测试。完整固定JSON逐字复制为本证据 `fixed-eval.json`；其中旧 domain 限制文字沿作者历史环境，当前组合结论以本轮实际域正控为证。

另自有 `mutation-prepare.mjs` 仅在本树 ignored 隔离 compiled 副本移除一次 `!composeExpressionSafe(...)` 调用，未改生产源码/dist、正式契约或公开配置。自有同一“数字全部保留却追加销售业绩/签约职责”输入/Provider输出在生产502，在该副本200。执行同一拒绝断言真实出现 **`200 !== 502` / AssertionError / native1**，完整200 envelope保存在 `mutation-failure.json`，raw/native保存在 `mutation-final-red.log/.exit`。这是真实被杀的变异，不是生产漏洞或装置错误。

生产compiled SHA256 `b30e5e84a1b31dafd5726c8303ddee499410de2cf3db4d7a9677c23137479a7b`；自有表达 mutant `cc6e2d272f8e9df6055381f01999899bd43a1f8f2525fc50094c1b034c8888b9`。固定eval证据 mutant为 `d7867c0e801f155fe5a13e7a7575b041920fe00e95da77346728cf82c2074d51`。audit逐字段确认自有生产/变异反例输入输出完全相同，只有所加载的 compiled 防线身份变化。

## 原生门禁、装置失败、保护身份

Node v25.6.1、pnpm10.5.2。工作树根实跑，下表时间为保存的外层 elapsed；每项有独立 `.log/.exit/.metadata.json`。未改 timeout/skip/assert/test config，未把生产源码加入 test include。

| 命令 | native / 实际结果 |
| --- | --- |
| `pnpm.cmd install --offline --frozen-lockfile` | 0 / 46.586s，锁零漂移。 |
| `pnpm.cmd --filter @jdlens/api run build`（test前/最后） | 各0 / 3.998s、3.473s。 |
| `pnpm.cmd --filter @jdlens/api run lint` | 0 / 6.522s。 |
| `pnpm.cmd --filter @jdlens/api run typecheck` | 0 / 3.630s。 |
| `pnpm.cmd --filter @jdlens/api run test` | 0 / 140.069s，166 pass，fail/cancelled/skipped/todo均0；既有M2/M3/M4固定断言实际运行。 |
| `pnpm.cmd --filter @jdlens/api run test:contract` | 0 / 68.446s，98 pass，fail/cancelled/skipped/todo均0。 |
| `pnpm.cmd --filter @jdlens/api run eval:api13` | 0 / 23.177s，19/19、两guard killed。 |
| `pnpm.cmd --filter @jdlens/domain run build` | 0 / 2.274s，仅为实际组合加载 compiled 源；未重跑26纯domain审查或全domain gate。 |
| `node temp/ccr13-direction-api-quality/audit.mjs`、最终源身份与 `git diff --check` | 各0。 |

首次五个自有 harness 失败各为native1、不是生产A：①自建custom sectionId非UUID，在正式request Schema入口前失败；②误用domain compiled输出路径；③误调用API validator不存在的validate方法；④API入口validator不注册ResumeContent/CustomResume，自有适配失败；⑤自建direction-ai creationMeta漏正式必填requestId。只修自有UUID、输出路径、正式strict2.1 Ajv适配和使用真实HTTP response.requestId；前五harness源码、完整raw/native/failure JSON均保全。未把修装置当产品红绿，也未修改产品断言。另一次自有node -e编辑命令引号解析SyntaxError/native1，没有运行产品；改为文件编辑脚本，原tool输出留存于本会话。原API PDF字体warning以及audit Node shell deprecation warning如实保留，命令native仍0。

证据位于 ignored `temp/ccr13-direction-api-quality/`：自有probe/identity/audit/mutation/runner源码、native raw、20主题全输入输出、四HTTP结果、mutation实际失败、原件manifest。audit核 **75件原件**，manifest SHA256 `86b774e1440b2c4620b4644703fe3a26e701bef1f32075e5a881c153ace099ad`；20主题JSON SHA256 `d6850bab2d73d3ebccb2538295d8c173157689701dc2fe2d1485b767c54257fb`。manifest固定在报告前，后续identity-after/完成receipt为另记，不回填为另一受测HEAD。生产dist副本与临时依赖不提交。

实际核1,338个tracked apps/packages/scripts/根保护文件物理SHA前后零变化，19个旧API test对原基线零diff；API/锁对2962e02、domain对cb03de5零source diff，正式contracts a289保持。报告是唯一tracked新增文件，另作Conventional commit后核clean STOP，不合并/push。

**NOT RUN：** 本审查树根全仓check、contracts/client重新生成或冻结重审、旧全部QA/SPEC18重审、domain26纯矩阵、EC/G01主线接受、Task8/Task9/完整AS01–20、浏览器/IDB/自动保存/事务/备份/PDF、真实付费Provider/真实Key或个人正文、真实Docker/Linux/rootfs/tmpfs/SIGTERM、发布/部署/远端push。主线旧Toast G01由root另组织修复，本轮API只读QUALITY无依赖，未动Toast、吞错误或声称main gate通过；两句组合符合也不自行关闭EC。

本轮有限QUALITY结束，仅自有报告commit clean后停写。后续只验证root登记项及直接回归，真实生产问题返原owner，不扩无限词表/fuzz、不自行集成裁决或启动依赖阶段。
