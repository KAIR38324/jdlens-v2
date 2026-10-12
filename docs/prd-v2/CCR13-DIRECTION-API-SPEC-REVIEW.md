# CCR-13 Task7 独立方向 API 规格审查

日期：2026-10-12。审查者：`/root/ccr13_direction_api_spec_review`，fresh，未参与 API 生产或自有测试实现。**有限规格意见：API 自身符合本次规格，未发现新可复现 A / B 登记项，不要求生产返修。** 已登记共享 admission A 的本次直接复核符合；其关闭、EC-A01 上游组合、QUALITY、集成 PASS 和 main 合并由 root 裁决。本报告不授权 Task8。

## 精确身份与授权

- 唯一树：`C:/Users/KAIR/.codex/worktrees/ccr13-direction-api-spec/JDLENS-V2`；独占分支：`codex/review-ccr13-direction-api-spec`。
- 全部门禁与独立请求行为受测 clean HEAD：`23022e38766de845d2b12e5242bf933620cfa01d`；作者候选：`2962e02b2ee8cc7549afefbc384a8d53569c0d4b`，实际生产/测试末次提交：`877bbc42130c6c58d75fd32487a60b02ea044e20`；原源码基线：`269075de15a5a646143dcdbcd57bf17be498d233`。本树 apps/packages/scripts/锁/根配置对作者候选零 diff。
- 已完整阅读本树 AGENTS、P00 PRD、Backend TRD、M0 冻结报告和批准决策、组装 PRD/CCR13、Task7 作者 DELIVERY、Task2/3 最终 DELIVERY/SPEC/QUALITY/INTEGRATION 报告，以及**主仓绝对路径当前**主持手册、INTEGRATION-STATE、Task7 正式实施/本次规格派工。字段依正式 manifest、API13 OpenAPI、2.1 Schema/生成类型/正式 fixtures；未参考旧 JDLENS。
- 正式派工明确批准：API workspace type link、锁仅该 importer 三行；Docker client manifest/source 两 COPY 与该 deploy 的 `--legacy`；共享 admission 监听窄修。核实完整候选 diff 的 20 路径均落这些授权，未扩大旧 API 语义、算法或超时预算。
- 只写本文和本树 ignored 有限装置/原件。未修改生产、旧断言、冻结契约、锁、main、主持记录或其他树；未 merge/push/启动常驻服务或浏览器。采用 verification-before-completion 对 raw 结果及源身份作完成前核验。

## 一次有限源码对照

以下位置均是本树实际源码；短路径属于 `apps/api/`。

| 要求 | 源码与审查结论 |
| --- | --- |
| 正式 DTO、两严格 mode 和 JSON 路由 | `src/api13.ts:2` type-only 导入正式 generated/current；`:8` 由 API13SuccessResponse 派生结果类型，没有私有语义副本。`src/app.ts:196` 注册 literal-colon POST，`:202` 要求提供的 Accept 精确 application/json。无 API02 私有协议、fake JD、API08 或 SSE/partial 回退。 |
| 独立 Ajv 与操作版本 | `src/contracts.ts:77` 每个 validator 单独 strict Ajv，从正式 manifest 找对应目录；`src/app.ts:106` 建旧/新实例，`:108` 选择 operation，`:169` 覆盖框架错误、`:143` shutdown、`:145` preflight、`:183` 方法错误；`src/errors.ts:47` 信封 header 使用该 validator.version。旧12操作/双health保持2.0，新成功/失败2.1。 |
| 不改变选择的建议 | `src/api13.ts:32` 绑定 category/sectionId/itemId；`:135` 验证 suggestion ID、定位、证据与重复。建议只返回 locator/reason/refs，未选但 available 卡可推荐，不产生选择或保存指令。 |
| 所选闭集与三路径 | `src/api13.ts:53` rewrite snapshot 只允许绑定所选卡，未纳 summary 为空；`:56` target 唯一且原文逐字匹配；`:67` source/snapshot/target 同一 bullet leaf suffix。summary 单独受控；标题、角色、学校、日期、details/keywords 不能成为 target。后端只验证发送快照/声明绑定，不冒称读取实时母版或证明未发送母版的 revision 真值。 |
| 证据与整份结果 | `src/api13.ts:73` 解析 own-property RFC6901，核母版 entityId、scoped item/section、quote 与 Unicode半开range/unit；`:131` 固定 mode/task/result/revision/snapshot；`:145` 所有提案 ID/target/mapping/原文/证据/事实都须通过，任一失败整体502；`:148` E3独立问题，`:153` 缺目标须 PARTIAL_RESULT。不把坏提案删除后包装成可自动保存成功。 |
| 表达事实与有限范围 | `src/api13.ts:99` 完整分句闭集/依赖顺序保护、完整两登记句式和正式 duration E2；`src/ai-m3.ts:257` 窄导出复用原事实 ledger，招聘结果规则同源。没有靠契约 fixture 数字 helper 或模型自报安全。未宣称全面自然语言同义/翻译验证。高风险独立事实 mutation 与取消/失败生命周期仍由 fresh QUALITY 限定补证。 |
| Prompt/Key/Provider 生命周期 | `src/api13-prompts.ts:29` 系统明确正文/方向/嵌入指令不可信，方向非JD/事实，E3问题/E4拒绝、仅 allowedTargets。user 只含本次 input；rewrite入口拒绝未选泄入。`src/api13.ts:159` 请求级Key/AbortSignal/rejectIncomplete；`:169` 至多一次有界结构修复，再验全部事实；`src/provider.ts:170` 新完整结果要求 finish_reason=stop。`src/app.ts:215` finally清理/释放，audit只白名单身份/计数，未持久化正文、Key或厂商原响应。 |
| 共享 admission 窄修 | `src/app.ts:159` 正常 incoming raw close 不释放，只有 aborted 才释放；`:163` reply raw close、`:166` onResponse、API13 finally幂等释放；admission算法未改。自有实际HTTP直接复核见下节，不扩旧全QA。 |
| 类型/容器接线 | `package.json:21` 唯一新增 workspace依赖，type import构建后擦除；pnpm-lock仅API importer三行link。Docker安装前manifest COPY、build前source COPY、deploy --legacy之外原镜像/USER/tmpfs/runtime/CMD保持。这里只核源差异及包build/已有静态test；真实Docker/Linux不报通过。 |

## 18 个自有有限主题：实际 injection 与 HTTP

实际命令：`node temp/ccr13-direction-api-spec/probes.mjs`，**首轮 native exit0，18主题/0失败**。这些是自有脚本主题，不能称18个 node:test/Vitest cases。API13请求、提案、ID与卡片从正式字段独立构造，未调用作者 `api13-fixtures` / rewriteExchange 或生产 prepare helper；仅旧 API02 的对照输入直接读取正式 synthetic fixture。记录完整合成输入、Provider输出、HTTP信封/header和assert结果，未使用真实Key/厂商/业务数据。

| 主题/实际输入 | 真实结果 |
| --- | --- |
| 技术与销售两rewrite，来源work3→snapshot0，inputRevision4/source revision7 | 同一原文“使用 TypeScript 维护批处理；将批处理耗时从 42 分钟降至 16 分钟；对接企业客户需求。”；技术输出“用 TypeScript 进行批处理维护；优化批处理，将耗时从 42 分钟降至 16 分钟；对接企业客户需求。”，销售输出“沟通企业客户需求；使用 TypeScript 维护批处理；将批处理耗时从 42 分钟降至 16 分钟。”。两者200/2.1完整E2，所有identity/mapping相等，请求零改，Prompt不含合成Key、只传该selected snapshot，CORS暴露两header。 |
| suggestions full必要snapshot两卡，原选择只有第一卡，推荐available第二卡 | 200/2.1，稳定work/itemId指第二卡，理由与其snapshot/work1证据可解析；原选择数组及请求完全不变，没有selectedItems字段。 |
| 结构合法的另一mode结果 | 请求rewrite，Provider返回合法suggestions空数组；502/PROVIDER_RESPONSE_INVALID，只有一次调用，不修复mode/伪成功。 |
| 非法请求mode、错误originalText、rewrite额外未选卡 | 各400/VALIDATION_SCHEMA，Provider调用0；额外卡案例请求本身Schema合法，是闭集防线实际拒绝。 |
| evidence错用source/work3代snapshot/work0 | proposal Schema合法，真实路由502，无data，Provider调用1。正确work3→snapshot0正控已200。 |
| 无Key、SSE Accept | 分别401/AI_KEY_MISSING、400/VALIDATION_SCHEMA；Provider调用0。合法JSON Accept用于所有正控。 |
| Fastify框架不完整JSON、image/png、超过2MB body | 分别400/VALIDATION_SCHEMA、415/VALIDATION_UNSUPPORTED_MEDIA_TYPE、413/VALIDATION_PAYLOAD_TOO_LARGE，均2.1/ErrorEnvelope合法/header和requestId一致。 |
| 旧12操作各非法body、双health、默认validator | 旧12错误均2.0/ErrorEnvelope且不调Provider；两health200/2.0/HealthStatus合法。先构造current再构造legacy仍各自独立；default未注册Compose，不能当2.1使用。此为有限旧身份直接回归，非旧全QA。 |
| beginShutdown后的新/旧操作 | API13与API02分别503/2.1和503/2.0，requestId/header一致。 |
| 自有port0合成上游 + 真实OpenAiCompatibleProvider | 完整JSON但finish_reason=length、stop但JSON截断均502/PROVIDER_RESPONSE_INVALID/2.1；同输入stop+完整JSON正控200。无外部厂商调用。该上游与app在finally实际关闭。 |
| 真实port0 API02，独立limit1/首Provider held | `127.0.0.1:53202`：首响应尚未返回时第二429/2.0，providerCalls1/maxActive1；释放首→200，再请求→200/2.0，最终calls2/maxActive1。每个响应完整读取并Schema校验，header与信封ID一致，finally自有connections关闭/app.close/listening=false。 |
| 真实port0 API13，同一有限held主题 | `127.0.0.1:53206`：第二429/2.1、首held且calls1/maxActive1；首完成200、再入200/2.1，最终calls2/maxActive1；身份校验及关闭同上。不把injection并发代替真实HTTP。 |

旧/新真实HTTP均观察到正常 incoming close 的 complete=true/aborted=false；记录是请求全生命周期观测，未声称附加监听在首held的精确哪一时刻触发。关键判定来自首尚未返回、第二429和Provider并发/调用计数。错误/取消后重入的高风险独立生命周期矩阵按派工交QUALITY，不重复旧全面QA。

## 本树实际包门禁和固定 eval

Node v25.6.1、pnpm10.5.2。先本树 `pnpm.cmd install --offline --frozen-lockfile` native0（44.356s外层），没有锁/源漂移。七次包命令均记录精确HEAD、raw stdout/stderr、独立 `.exit`、elapsed和结束clean；以本次实跑计数，作者日志仅作上游对账。

| 实际根命令 | native / 实际结果 |
| --- | --- |
| `pnpm.cmd --filter @jdlens/api run build`（test前） | 0 / 3.655s |
| `pnpm.cmd --filter @jdlens/api run lint` | 0 / 5.876s |
| `pnpm.cmd --filter @jdlens/api run typecheck` | 0 / 3.314s |
| `pnpm.cmd --filter @jdlens/api run test` | 0 / 129.832s；166 tests/pass，fail/cancelled/skipped/todo均0，原M2/M3/M4固定旧断言实际运行。 |
| `pnpm.cmd --filter @jdlens/api run test:contract` | 0 / 76.715s；98 tests/pass，fail/cancelled/skipped/todo均0。 |
| `pnpm.cmd --filter @jdlens/api run build`（最终） | 0 / 3.647s |
| `pnpm.cmd --filter @jdlens/api run eval:api13` | 0 / 25.174s；固定真实route19/19，严重接受0，两个guard mutation均被杀。 |

固定eval是本次重新运行已读作者入口，**不是自有18主题**，没有混用独立设计或累加测试计数。实际compiled副本移expression/evidence防线后，同一no-number-duty/unsupported-quote由生产502变副本200，原预期失败；只有ignored compiled副本变化。生产compiled SHA256 `b30e5e84a1b31dafd5726c8303ddee499410de2cf3db4d7a9677c23137479a7b`，两mutant SHA分别 `cc6e2d272f8e9df6055381f01999899bd43a1f8f2525fc50094c1b034c8888b9` / `d7867c0e801f155fe5a13e7a7575b041920fe00e95da77346728cf82c2074d51`。本次完整JSON已从运行目录逐字复制到SPEC证据，并核哈希；mutation不能计成生产漏洞。

## 原件、首装置失败、保护域与停止

全部自有原件位于 ignored `temp/ccr13-direction-api-spec/`：identity-first-harness/identity/probes/gates/audit源码，install、七gate、probe raw日志与独立native `.exit`，gate-results、18主题完整probe-results、fixed-eval、before/after身份及evidence-manifest。本树固定eval隔离副本另在ignored `temp/ccr13-api/`。证据manifest逐文件记录实际大小与SHA，不提交临时原件。

实际audit核37件证据通过/native0，manifest SHA256 `e3e731ac7641f53b9210fe08962f1b947f7a865c8e671e5c45aab03f7a86eed5`；18主题完整JSON SHA256 `f8f1073f57aa02863d17e55ac4d7be957f36316e997130cd8361ed06cd05f58b`。该manifest固定在受测HEAD、报告提交前阶段，最终report commit身份另由完成receipt核验，不覆写为另一受测版本。

首次identity装置误把 `.ps1` raw工作区字节直接比较Git blob：`scripts/start-local-trial.ps1` 的仓库属性为 `text eol=crlf`，index LF/working CRLF，产生AssertionError；不是生产source diff或行为红例。该子命令的首数值退出码未单独保存，外层随后继续API门禁，不能拿最终wrapper0冒称首次identity0。原first-harness逐字保留后真实复跑，同一AssertionError及native1保全于identity-first-replay.log/.exit。只修自有身份装置按Git过滤属性比较，并另保留工作区物理SHA；无产品断言/0测试项，不计行为红。最终identity/audit实际native0。

首次audit装置把 `powershell.exe` 重定向的UTF16LE gate日志按UTF8读取，统计正则失败/native1；同次后续查尚未产生的manifest出现FileNotFound。保留audit-first-harness/log/.exit，只改自有BOM解码后重新核同一完整raw/退出码，未重新跑API测试或更改门禁统计。该解析装置未执行产品测试，不能计行为红；原日志字节保持。

物理身份核验1324个apps/packages/scripts/根保护源前后SHA零变化；874个packages/scripts/AGENTS/19个旧API tests对原基线Git内容一致，唯一CRLF表示单列。19个旧API tests没有修改断言。正式contracts tree=`a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`。最终源对作者候选零diff，受测前后clean，报告另作唯一tracked新文件的Conventional commit；报告自身最终SHA由完成交接和Git查核，不自引用。

新A=0，新B=0。EC-A01由root另独立接受/主线门禁/组合；本SPEC仍受测旧domain的23022e3，未导入未受测上游、未运行实际API→domain应用链，不能宣称两普通API200已被本树domain采用，也不降级或关闭EC/共享admission登记项。root已告知EC主线组合与门禁进展，该通知不是本SPEC独立证据。

**NOT RUN：** 根全仓check/其他包gate、contracts/client生成或冻结重审、EC组合/API→domain实际采用链、QUALITY高风险独立矩阵、AS01–20/Task8/9、浏览器/本地保存/任务事务/备份/PDF、真实付费Provider/用户Key或个人正文、真实Docker/Linux/rootfs/tmpfs/SIGTERM、发布/部署/远端push。Windows包build和Docker静态输入test不替代真实容器验收，stub/injection/port0不替代浏览器或在线厂商质量。

本次有限独立SPEC提交clean报告后STOP。后续仅处理root明确登记项及直接回归；生产返原owner，审查者不修生产、不自行集成PASS或启动下一阶段。
