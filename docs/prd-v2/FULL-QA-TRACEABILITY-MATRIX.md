# F01–F14 / NFR / T01–T32 可执行追溯矩阵（独立草案）

日期 2026-10-08，生产基线 `1ad36592503ce3098ad24c8a9c8635f50e527dd5`；测试作者独占 `codex/full-qa-architecture`。本文件建立断言与缺口的对应关系，不裁决整体 PASS。历史证据来自三个 Luna 报告及基线 INTEGRATION-STATE，不能代替最终 main 实跑。本轮不占用固定浏览器端口；下表浏览器行的当前结果统一为 **NOT RUN（待最终主线复跑）**，即使历史有通过也不改成 PASS。新增事实红测见 FULL-QA-ARCHITECTURE-AUDIT。

## 命令和证据身份

- `E(file)`：先 `pnpm --filter @jdlens/web run build:e2e`，再 `$env:NO_PROXY='127.0.0.1,localhost'; $env:no_proxy=$env:NO_PROXY; pnpm --filter @jdlens/web run test:e2e -- e2e/<file>`。以下 E 文件均位于 `apps/web/e2e/`，所有列出的名称是源码实际 test title，编号简称对应标题原始前缀。主线生产 build 会覆盖 E2E 配置，完整 root gate 后必须重新 build:e2e。
- `L(files)`：`pnpm --filter @jdlens/local-data exec vitest run src/__tests__/<files>`；L 文件均位于 `packages/local-data/src/__tests__/`。
- `A(files)`：`pnpm --filter @jdlens/api exec tsx --test src/<files>`；A 文件均位于 `apps/api/src/`。`*.contract.test.ts` 也可经包 `test:contract` 运行。
- `C(files)`：`pnpm --filter @jdlens/contract-client exec vitest run src/__tests__/<files>`。
- `D(files)`：`pnpm --filter @jdlens/domain exec vitest run src/__tests__/<files>`；`X(files)`：`pnpm --filter @jdlens/extension run test -- test/<files>`。
- 历史 H-A：Luna Local report 的首次完整 Chromium 130/130，基线 `0fd41014959e7ffaa3c7379f096031519f3f15b7`，实际代码叠加其自有测试，报告并非逐项完整 T 证明。
- 历史 H-B：Luna API report 的基线 `a81a53a1d5f2e696219a52cd0fa80992d909e1bf`，真实 API 93/93、contract 49/49、smoke 10 检查，T15/T25/T26 分轮运行；不能将此基线冒充所有后续候选 SHA。
- 历史 H-C：Luna Workflow report 的 T18/T22/T30 在 `5f74adb0e5942519d9dda003f94f6cfaa1cd7cfd` 为 3/3；既有投递/面试/交接 23/23。后续 T19/T20/T21 结果分别列于本表。
- 主线历史：基线 INTEGRATION-STATE 记录 QA1-A01、A02、A03 已独立合并及直接回归；A04/T19、A05/T28 在 `1379e5e` 稳定红。它们是旧运行记录，最新主线 HEAD/结果须主持人填交付报告。
- 当前 M-FACT：`A(full-qa-architecture-report-facts.contract.test.ts)` 在生产基线加自有测试，两次均 3 项 1 绿 2 红 / exit 1；随后只测试/报告提交 `a676980b340ef9429b60db6edfbdc7e805411917`。原正常 JSON/SSE 控制绿、合法证据下虚构 strengths JSON 200/SSE completed 红。
- 当前 M-SSE：`C(full-qa-architecture-sse.test.ts)` 同一生产基线，两次均 3 项 1 绿 2 红 / exit 1；正常 fixture 绿，无 started、异 requestId 红。它是非法上游纵深探针，不是实际 API 生成此流的证明。
- 当前 M-L：在 `a676980` 加自有 SSE 草稿/矩阵，L(backup.test.ts backup-rollback.test.ts graph-delete.test.ts migration-recovery.test.ts pre-uat-api-privacy.test.ts) 五文件 **44/44 / exit 0**；对应 T12/T25/T26/T27/NFR02 的数据库层断言，不是浏览器完整组合。原 M4 contract 10/10；随后 `a96e756` 上 API全测试99项97绿2红、contract54项52绿2红，仅M-FACT失败；client31项29绿2红，仅M-SSE失败。两包lint/typecheck/build、生成漂移/确定性和冻结契约12/107/118均exit0。
- 当前 M-X：`a96e756` 上 `pnpm --filter @jdlens/extension run build` exit0，真实chrome/edge manifest都只含activeTab/scripting/storage，无alarms；background直接使用alarms，具体使用/抛错传播见架构报告 **ARCH-EXT-01静态候选**。真实安装NOT RUN，不能将build audit通过推成runtime权限通过。

## T01–T32：实际断言与未覆盖步骤

| T / PRD | 自动化断言文件与真实名称（命令） | 历史结果 / 当前主线待办 | 尚未覆盖或需补证的步骤 / 缺陷 |
|---|---|---|---|
| T01 F01 | E(visual-a11y.spec.ts) `JavaScript 禁用冒烟：产品说明、隐私与部署链接可读`；`键盘与焦点：跳至主内容可用，向导键盘可走` | H-A 子流程通过；当前 NOT RUN | 新 profile CTA→首次引导→API断开后Landing刷新同例；核对无配置/无门槛 |
| T02 F02 | E(m1-flow.spec.ts) `2. 向导中断后恢复全部字段与最后步骤`；`2f-1. 半填草稿：只填母版名称，立即刷新与关闭重开均可恢复（F-R3-B03）` | H-A 通过；当前 NOT RUN | 暂无工作经历→项目优先→冲突日期定位→修正后唯一母版的完整组合 |
| T03 F02 | E(m1-flow.spec.ts) `9a. 注入可解析证据的候选：显式采用后写入（F-R2-B02 正向）`；`9b. Mock 错误：结构化失败呈现，流程可继续`；`9d. 事实安全边界：E3 转追问、unknown 禁止写入、missingQuestions 保留（B-02/F-R2-B02）` | H-A Mock 子流程通过；当前 NOT RUN | 真实Fastify API02超时/无效输出、拒绝与编辑采纳的实体对照；不能Mock替代真API |
| T04 F03 | E(pre-uat-local-t04-t06.spec.ts) `T04: synthetic DOCX traverses real Fastify parse and structure APIs, evidence review, and resume creation`；E(m2-import.spec.ts) `1. 合法导入全流程：API-03 解析 + API-04 流式结构化 + 校对提交建档（F03-AC01）` | 主线旧记录真实DOCX通过；PDF浏览器Mock通过；当前 NOT RUN | 合法PDF经真实API03/04、校对证据/未归类→建档；A02普通数字UUID修复的主线哨兵必须重跑 |
| T05 F03 | E(m2-import.spec.ts) `3. 取消导入：不创建实体、任务行 cancelled（F03-AC05）`；`4. 错误态互不相同：加密 / 扫描无文本 / 伪装签名（F03-AC06）`；A(file-parser.test.ts) `DOCX ZIP metadata policy blocks traversal, duplicate entries, encryption, oversized entries, and bombs` | H-A/H-B 分层子流程通过；当前 NOT RUN | 实API错误→页面分类→原实体数不变/校对取消；真实容器清理日志未跑；10MB边界不只超限 |
| T06 F05/NFR02 | E(pre-uat-local-t04-t06.spec.ts) `T06: two editor fields persist together after confirmed save, reload, and reopening the tab` | 旧主线2字段通过；当前 NOT RUN | 等已保存/对应revision后两字段实体与UI一致；作为最终回归 |
| T07 §7.5 | E(pre-uat-local-t07.spec.ts) `T07: cancelling ordinary navigation from an unsaved editor keeps the draft editable` 与 `T07: cancelling the editor's asset-library Link navigation keeps the draft editable`；E(qa1-a01-unsaved-leave.spec.ts) `QA1-A01: saved editor leaves without a prompt` | QA1-A01旧主线8/8直接组通过；当前 NOT RUN | 最终复跑取消/确认/已保存无需提示三分支；不承诺强杀未保存恢复 |
| T08 F05/NFR02 | E(pre-uat-local-t07.spec.ts) `T08: a stale editor tab cannot overwrite the other tab's saved resume revision`；`T08: failed local editor write keeps the in-memory draft and retry persists it` | H-A及A01旧直接组通过；当前 NOT RUN | 真实双标签共享DB CAS、quota失败保留内存、重试刷新；最终必须原断言不削弱 |
| T09 F05/F06 | E(rs2-editor.spec.ts) `desktop 三栏、定位、折叠与三通道排序都改变真实草稿`；E(m2-templates.spec.ts) `十五模板逐一切换：正文不变、可预览、可撤销` | H-A和RS2旧通过；当前 NOT RUN | 同一R-long组合隐藏/恢复/排序/纸张/撤销重做后hash及stable item ID不变 |
| T10 F05/F06 | E(rs3-templates.spec.ts) `十五模板 A4/Letter 长文多页：条目守恒、长链接换行与零裁切`；`PDF 真实导出：A4/Letter 尺寸正确、文本可提取、字段与预览一致` | RS3旧主线完整组通过；当前 NOT RUN | Poppler可用性/skip计数必须报告；ATS单栏阅读顺序与人工灰度/PDF复制搜索另列证据 |
| T11 F05 | E(pre-uat-local-t07.spec.ts) `preserves preview content and a retry downloads the PDF`（T11 describe）；E(m3-export.spec.ts) `阻断问题禁用导出（不可绕过）` | H-A最终隔离1/1，真实metrics503→200；当前 NOT RUN | 保持仅本例block SW避免注入被缓存吃掉，不扩大timeout；最终重跑 |
| T12 F04 | E(m1-flow.spec.ts) `8. 资产库：搜索、归档、恢复、删除与会话撤销`；L(graph-delete.test.ts) `第二个 dependent revision 冲突：整体回滚，实体与搜索索引保持原样`；D(dependencies.test.ts) `reaches transitive dependents (application -> variant) when deleting a resume` | H-A单实体UI/现有事务层子流程；当前浏览器NOT RUN | **高风险补测**：母版→变体→投递全图真实UI依赖预览/取消/快照解绑或子项处理/撤销，核对各FK和快照；不要只JD代替母版 |
| T13 F07 | E(m2-jd.spec.ts) `1. 粘贴保存不依赖 AI → 详情 → 流式分析 → 差异审核 → 采纳写入`；`4. 重复 URL：合并 / 另存为副本 / 取消三选（F07-AC03）`；`5. source=user 字段在重新分析差异中默认保留` | H-A通过，B未独立重跑；当前 NOT RUN | 离线粘贴/重复文本/不重分析下手改字段保留的实体数与原文 |
| T14 F07/NFR06 | A(web-fetcher.test.ts) `fetch revalidates every redirect and blocks DNS rebinding`；E(m2-jd.spec.ts) `3. URL 抓取失败：按冻结错误码分类 + 粘贴兜底（F07-AC04）` | H-B API/H-A Mock UI通过；当前 NOT RUN | 真实API浏览器公开合成页/内网跳转拒绝→粘贴兜底/依赖删除完整组合 |
| T15 F07/contract | E(pre-uat-api-cors.spec.ts) `allowed Web origin reads contract header and renders provider failure; denied origin cannot read SSE` | H-B真实浏览器+Fastify通过；当前 NOT RUN | 确切allow/deny两origin、JS可读版本头/SSE error；UAT-A01-E1主线哨兵 |
| T16 F09 | E(m3-match.spec.ts) `1. 主流程：报告 → 建议 → 采纳 → 定向版本 → 变体预览`；A(m3.contract.test.ts) API07/08证据/immutable负例 | H-A/H-B层面通过；当前 NOT RUN | 明确unsupported技能只成为问题，有证据建议可回指，source hash不变的真实API UI例 |
| T17 F09 | E(m3-match.spec.ts) `3. 部分失败：草稿建议保留，显式转入审核后可采纳提交`；`2. 取消：中断后 stage=cancelled，刷新恢复且不自动重放` | H-A通过；当前 NOT RUN | 逐条采纳/编辑/拒绝/恢复+重复提交不双建版本的关系断言；partial不是自动事实 |
| T18 F10 | E(m4-applications.spec.ts) `1. 四视图共享查询：筛选后的记录集在 表格/看板/日历/统计 一致`；E(pre-uat-workflow-applications.spec.ts) `T18: calendar next step is shared across views and refresh without duplicate events` | H-C 1/1新增+8/8原组；当前 NOT RUN | 状态命令/事件数/统计分母/刷新唯一性，固定日期边界用实际月份避免旧候选脆弱性 |
| T19 F10 | E(pre-uat-workflow-applications-history.spec.ts) `T19: custom field is backed up and linked JD deletion leaves readable application history`；E(m4-applications.spec.ts) `6. 视图配置持久化 + 自定义字段全链路（创建/取值/筛选/影响面删除）` | QA1-A04旧main稳定红；当前 NOT RUN | 已存deleted快照却UI未关联；修复候选需独立评审。简历/变体删除快照UI分支未由该JD例证明 |
| T20 F11 | E(pre-uat-workflow-interview-recovery.spec.ts) `T20: API-12 partial failure survives refresh as recoverable non-final output`；E(m4-interview.spec.ts) `7. 刷新恢复：进行中会话从断点继续，历史轮次保留（AC04）` | QA1-A03旧main原红转绿；当前 NOT RUN | 真部分草稿非final、刷新显式恢复且不自动重发；APP准备入口+共享JD/resume上下文组合 |
| T21 F11事实 | E(pre-uat-workflow-interview.spec.ts) `T21a: Web trust-boundary probe for a schema-valid unsupported report`；`T21b: Web surfaces the structured M4 API-12 rejection and does not persist a report`；A(full-qa-architecture-report-facts.contract.test.ts) 本文M-FACT | H-C a=expected-fail/B，b=真API拒绝通过；本轮M-FACT稳定2红 | **ARCH-FACT-01**：真API在保留合法评分证据时接受虚构strengths；不能用T21b拒绝组合抵消。T21a expected fail不是产品PASS；真实安全层修复后重跑正反 |
| T22 F08/F07 | E(m5-handoff.spec.ts) `accept 被扩展确定性拒绝（expired）：刚创建的 JD 回滚删除，如实提示`；E(pre-uat-workflow-handoff.spec.ts) `T22: delivered handoff expiring before web confirmation creates no JD` | H-C模拟协议6/6+1/1；当前 NOT RUN | 扩展确认取消/nonce replay/TTL/Web取消都零JD；真实安装与授权不由页面协议模拟证明 |
| T23 F08 | X(adapters.test.ts) `未知站点 + 用户选中文本 → selected-text 兜底`；X(handoff-service.test.ts) `origin 不匹配 → origin-mismatch（不泄露 payload）`；extension build audit | 本轮真实WXT构建exit0；真扩展 NOT RUN | ARCH-EXT-01产物确缺alarms但runtime使用，需真实安装/worker错误与过期清除验证；Chrome/Edge权限弹窗、自托管HTTPS、拒权兜底 |
| T24 F12 | E(m2-settings.spec.ts) `全局唯一默认：第二个配置设为默认后第一个降级；删除默认需选替代`；`连接测试失败按冻结错误码给出诊断（api-01-retryable-error → 503）` | H-A/H-B分层通过；当前 NOT RUN | 缺/错Key、model/429/timeout/无效结构各UI诊断，删除最后配置后的CRUD/PDF/备份组合 |
| T25 F12/NFR05 | A(pre-uat-api-privacy.test.ts) `T25 API failure response, audit output, and metrics exclude distinct key and resume/JD sentinels`；L(pre-uat-api-privacy.test.ts) `exports business data while excluding a key stored in the separate secrets database` | 旧main三个包哨兵通过；当前API/Web哨兵NOT RUN | DOM/URL/decoded ZIP/日志/错误联合哨兵；连接测试固定body不含业务正文；外部部署stdout运输未跑 |
| T26 F13 | L(pre-uat-api-privacy.test.ts) `restores a linked master/JD/variant/application graph into a fresh business database without exporting the API key`；E(m1-flow.spec.ts) `7. 导出备份 → 清除数据 → 检查 → 替换恢复` | 旧main扩图2/2；本轮L定向另见运行账 | 全新浏览器profile UI完整图恢复仍需实际组合；原始文件/cache/log无独立持久表，task哨兵排除不能冒充真实二进制存储验证 |
| T27 F13 | L(backup.test.ts) `round-trips a valid package and leaves the database untouched`；`重检与写入事务之间的竞态：事务内复核 abort，零写入、零成功广播`；L(backup-rollback.test.ts) `a full restoreBackupZip replace followed by a forced failure keeps the pre-restore database byte-identical` | H-B现有层覆盖；本轮L定向另见运行账 | **高风险补测**：UI检查零写、损坏/未知版本/缺依赖包、replace中途错→旧图完整、merge冲突不得静默覆盖 |
| T28 F13 | E(pre-uat-api-data-clear.spec.ts) `T28 清除业务数据：取消保持关联图，确认后刷新为空且 Key 按告知保留` | QA1-A05旧main红仅确认词；当前 NOT RUN | 修复后普通点击/错误确认词/取消均零写，正确词→10业务集/任务清空，refresh不复活，Key按告知；跨标签旧编辑应关闭/阻写 |
| T29 F14/NFR02 | E(m5-offline.spec.ts) `预热缓存 → 离线重载 → shell/指示器/本地数据 → 恢复在线` | H-A子流程通过；当前 NOT RUN | **高风险补测**：断网编辑/搜索/筛选/四视图/PDF，AI/URL/file明确拒绝且保存草稿、不排队偷传；联网不重复任务/不回滚 |
| T30 F14/NFR04 | E(pre-uat-workflow-applications.spec.ts) `T30: keyboard calendar next-step creation persists the application event`；E(m2-visual.spec.ts) `设置页对话框：焦点进入对话框，Esc 关闭后焦点归还触发按钮` | H-C子流程1/1；当前 NOT RUN | 全键盘母版→JD→投递→导出与投递/面试axe组合；自动axe不等同人工读屏 |
| T31 NFR03/04 | 候选现有Playwright Chromium配置、跨浏览器计划；没有在本轮读取到真实Edge/Firefox/WebKit或人工读屏断言结果 | **NOT RUN**（真实运行证据缺失） | 对各已安装浏览器复跑T06/07/10/15/26，逐版本列出；人工读屏器独立列证据，不由Chromium模拟冒充 |
| T32 NFR06/07/12 | A(net-safety.test.ts) `DNS policy rejects a hostname when any A/AAAA result is restricted`；A(file-parser.test.ts) `parseable malicious PDFs hit parser-level JavaScript, page action, attachment, indirect object, and defensive Name checks`；contracts:check/check/smoke | H-B层面旧通过；**最终main门禁NOT RUN** | 主持人执行最新main契约12/107/118 + FORCE全五阶段0cached +build:e2e+完整E2E+API smoke；新增红不能skip/expected-fail藏掉 |

## F01–F14 映射（P0没有删除）

此表沿用上表精确文件/test名称与命令，F行引用的T集合是实际断言映射。F级整体当前均 **未作最终判定**，不能把T子步骤通过推成全部AC通过。

| 功能 | 实际断言映射与实现边界 | 当前缺口/缺陷 |
|---|---|---|
| F01 Landing | T01；visual-a11y JS-off/键盘/三视口axe | API断开+首次进入整体NOT RUN |
| F02 母版向导 | T02/T03；m1-flow unique母版/本地草稿CAS/AI候选门 | 暂无工作经历与日期纠错、真API02失败组合 |
| F03 文件导入 | T04/T05；API03 parser→API04 structure→ImportTask→用户校对create | 真实合法PDF全程、错误前后实体/日志；A02须最终回归 |
| F04 资产库 | T12；m1-flow 8 + domain dependencies + local graph-delete | 完整母版依赖删除UI高风险组合 |
| F05 编辑预览/PDF | T06–T11；editor CAS→统一纸张/PDF文本 | A01最终主线回归；纸张/搜索/字体可提取结果与skip |
| F06 模板 | T09/T10；m2-template正文不变、rs3全部模板长文A4/Letter | 人工ATS阅读顺序/灰度/PDF；已批准视觉历史不能替代新缺陷测试 |
| F07 JD | T13–T15；原文/分析分离、URL安全、差异审核 | 真实URL负例→粘贴UI组合；UAT-A01/E1最终哨兵 |
| F08 扩展 | T22/T23；两次确认/nonce/TTL/origin/一次消费 | 真实安装权限拒绝NOT RUN |
| F09 匹配/定向 | T16/T17；证据分级、用户决定、独立变体/source零写 | Unsupported技能真API UI及重复提交唯一版本 |
| F10 投递四视图 | T18/T19；共享query/command/event/customfield/snapshot | A04历史快照展示修复与简历/变体分支回归 |
| F11 面试准备 | T20/T21；本地session/草稿、API09–12、partial非final | **ARCH-FACT-01真API事实安全红**；A03已修范围重跑；T21a仍B |
| F12 AI设置 | T24/T25；public metadata vs独立secret、调用期Auth | 全诊断组合、末配置删除后本地能力；真厂商NOT RUN |
| F13 数据中心 | T26–T28；开放ZIP/SHA/schema/dependency/conflict/atomic restore | A05不可逆确认词；T27真实UI回滚/完整图新profile |
| F14 双语/a11y/离线 | T29–T31；outLanguage/本地CRUD/SW/键盘 | Offline完整闭环、跨浏览器/人工读屏NOT RUN |

## NFR-01–NFR-12 映射

| NFR | 实际断言文件/名称与命令 | 最新main结果与未跑范围 |
|---|---|---|
| 01 性能 | E(m3-perf.spec.ts) `DOM 预览更新 P95（输入 → 预览提交）`；E(m4-perf.spec.ts) `1000 条投递 筛选查询+渲染 P95（页面内测量）` | NOT RUN；硬件/浏览器/样本/P95须保留，截图不是性能断言 |
| 02 可靠性 | T06/07/08/12/17/20/27/29；L(migration-recovery.test.ts) `rolls back atomically, keeps a readable failed checkpoint, and retries safely` | 层面断言与浏览器组合分列；新增API/SSE红须裁决 |
| 03 浏览器兼容 | T31跨真实浏览器；extension build chrome/edge产物audit | NOT RUN；两种产物不等于实装跨浏览器运行 |
| 04 可访问性 | T30；E(visual-a11y.spec.ts) `prefers-reduced-motion：动效降级规则生效`；m2-visual焦点归还；rs2键盘排序 | 自动组合待final，人工读屏NOT RUN |
| 05 隐私 | T25/T26；C(client.test.ts) `API-03、API-05、health 及常规非 AI 路由绝不携带 Authorization`；A(m5-hardening.test.ts) `M5 deployment audit and metrics omit cross-field key/content traps on success and provider failure` | 待main复跑；部署外部collector未配置不声称外部日志通过 |
| 06 安全 | T05/14/15/21/22/23/25/32；A(web-fetcher.test.ts) `fetch revalidates every redirect and blocks DNS rebinding`；extension origin/nonce tests | **ARCH-FACT-01稳定红**；SSRF/文件/CORS待final；dependency scan须独立运行不能lint替代 |
| 07 可部署性 | A(m5-hardening.test.ts) `M5 shutdown rejects new work and aborts in-flight provider calls`；Web docker-static unit；真实smoke:real-api | Docker compose同域/分域/read-only/tmpfs/SIGTERM **NOT RUN**；静态Dockerfile检查不记Docker PASS |
| 08 可观测性 | A(pre-uat-api-privacy.test.ts) T25 API failure/audit/metrics；A(m5-hardening.test.ts) M5 deployment audit traps | 日志allowlist有限实证；真实collector/容器stdout链未跑 |
| 09 可维护性 | contracts:check、contract-client check:drift/check:determinism；domain dependency lint/类型；本文跨包审查 | 规范源层级静态核对；SSE首事件/身份、duplicate拒绝与TRD去重偏差待独立裁决 |
| 10 开源治理 | 根README/LICENSE/CONTRIBUTING/CODE_OF_CONDUCT/SECURITY/.github模板、部署docs | 文档静态盘点，干净新环境15分钟启动人工 **NOT RUN**，不能文件存在记验收通过 |
| 11 数据可携带 | T26/27/28开放ZIP与完整关系；L(backup.test.ts) `merge honors per-entity approved decisions (keep-existing / use-incoming)` | 升级/损坏/回滚层面强，真实UI组合待补；A05仍须最终关闭 |
| 12 测试与发布 | T32 root FORCE无缓存5阶段、contracts、build:e2e/完整Chromium、API contract/smoke、visual/a11y、Docker/security | **最终main未跑**；真实模型/安装/跨浏览器/人工PDF/读屏各列NOT RUN影响。本地试用与公开发布裁决不同 |

## 有限追加测试优先顺序

1. ARCH-FACT-01：合法引用条件下叙述虚构的真实API红→独立修复→正反复审→浏览器UI持久化确认。它直接违反事实安全，优先于扩大词表或更多截图。
2. T27完整UI损坏检查/replace回滚 + T12母版关联图依赖删除/取消/撤销：重点防用户数据静默损坏，复用现有DB单测夹具但通过页面入口执行。
3. T29已保存后离线→编辑/搜索/四视图/PDF→联网失败提示与草稿保留→重新上线无重发。
4. T01/T02/T03/T05/T16/T24/T30按实际用户损害补有限关键组合，避免机械复制32长用例；真实环境不可用逐项NOT RUN。

最终主线执行结果、精确HEAD、退出码、数量、skip/expected-fail含义与试用/发布结论应由主持人独立验收报告提供；本草案不更新INTEGRATION-STATE，不代替主持人签字。

## 追加真实 API 正向浏览器追溯（独立测试树，main结果仍待复跑）

新增 `apps/web/e2e/full-qa-real-api-positive.spec.ts` 两条成功契约断言，运行在本线`1ad3659`生产基线上。Provider助手基于当前原文/实体/回答生成schema合法结果，真实HTTP/SSE，不消费mock返回、不调用付费服务。详细命令/失败分类见架构报告末节。

| 关联需求/用例 | 实际新测试名称/断言 | 本线实跑与缺口 |
|---|---|---|
| F07/F08/F10；T10/T11/T13/T14/T15/T16/T18 | `real API JD analysis → match → confirmed rewrite → linked application`：JD审核前后字段；匹配证据；建议收到前版本0/母版不变；用户采纳后单版本且parent/target关联；投递JD/版本两FK、两快照、一个创建事件 | **稳定红2次 / QA1-A09 CANDIDATE**：真实API06/07绿，API08合法completed后DB/UI仍rewrite，不进入review。后续版本/投递断言未到达不能记PASS；T12完整依赖删除链尚未补 |
| F11/F12；T20/T21/T22 | `real API interview candidates → confirmed bank/draft → answered turn → evidence report`：09确认前题库0/后1；10草稿0→人工确认1；11真实回答；12六维/turn证据/JD-resume关联/不预测录用/推荐题不自动入库/刷新恢复 | **本线1绿**；不同生产作者A06事实修复后的main独立复跑仍NOT RUN。此正例不替代T21b/A06恶意叙述阴性，也不覆盖取消/超时/配额矩阵 |
| F07–F12、NFR02/06/09/12 | `full-qa-real-api-provider.node-test.ts` 名称`real Fastify HTTP JSON and SSE accept dynamically bound API-06 through API-12 outputs` | 前两次各1复合test绿、14真实HTTP调用；校验入参/result/JSON/SSE/version/单terminal，0skip。不是浏览器/最新main全仓门禁PASS |

主持人已通知A08通过真实Chrome扩展profile证明合法过期handoff重启后正文残留；本作者没有运行该安装探针，上文ARCH-EXT-01仍保留静态证据身份，运行结论以主持人main对应脚本/报告为准。
