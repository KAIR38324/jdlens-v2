# 全项目可执行追溯矩阵

集成负责人维护，2026-10-09。最终代码点与执行身份见下方运行账；此表按真实断言列出覆盖和边界，不把合成Provider等同真实厂商，也不把历史报告当本轮结果。

运行账：`fc0755735c26cc667b55e9990736ebc95059a941`，冻结契约2.0.0、12 APIs/107 schemas/118 fixtures、337冻结文件零漂移。`Q` = `TURBO_FORCE=true pnpm run check`，lint/typecheck/test/test:contract/build五阶段9/16/16/9/8全部成功、各0cached；`C` = Q后重新build:e2e再完整Chromium，`完整172项＝171普通通过+T21a一个原有预期失败，exit0（7.3m），0skip/0unexpected/0flaky，Chromium147.0.7727.15`。`H` = 实际Fastify HTTP/SSE合成Provider与ZIP合法性助手 `7/7复合测试（5实际HTTP组合＝27调用，另2个ZIP/Schema组合），exit0/无skip`；`S` = smoke:real-api十检查；`X` = 实际Chrome/Edge复用原断言22/22 exit0，源码b6e0c67、运行2f5edba，另最后JD门禁追加跨浏览器见验收报告。

Q/C/H/S命令、日志名、精确HEAD、exit与skip/expected-fail含义集中列在 `FULL-QA-TRIAL-ACCEPTANCE-REPORT.md`，每行引用该同一执行身份。E2E文件均在apps/web/e2e，API在apps/api/src，domain/local-data/client在各packages；文件名后文字是实际断言内容。`C通过`只指这些自动化断言，不代表后列人工步骤已运行。

| 用例/需求 | 实际自动化断言、执行与结果 | 尚未执行范围/缺陷裁决 |
|---|---|---|
| T01/F01 | C: full-qa-first-run-campus、visual-a11y；新profile CTA不需Key、首次进入/无AI调用，JS关闭产品与隐私可读、三视口axe | 人工断开API后Landing全流程未单独成例；本地无AI入口已测 |
| T02/F02 | C: first-run-campus + m1-flow；无工作经历→项目日期错误草稿、关页重开最后步骤/字段/错误→纠正后唯一校招母版，刷新原实体一致；半填/CAS | 非所列职业/学校/日期组合未穷举 |
| T03/F02 | C: real-import-url T03真API02失败保留字段/手动唯一建档；m1-flow显式采用、E3只追问/unknown拒绝/取消；Q API02契约 | 实际厂商润色质量与连接未运行；UI采用正例用Mock，真实API失败已测 |
| T04/F03 | C/H: pre-uat-local-t04-t06与real-import-url；真DOCX/PDF→API03/04动态证据与普通数字UUID→校对/未归类→确认唯一母版/刷新；PDF取消零实体 | 合成文件，无真实用户文件；A02已关闭 |
| T05/F03 | C/H: real-import-url主动内容PDF拒绝且原母版不变、取消零实体；m2-import加密/扫描/伪签名分类；Q file-parser ZIP炸弹/路径/重复/10MiB边界 | 容器/tmpfs外部清理未跑，错误UI的部分例用Mock，真实解析安全负例由API执行 |
| T06/F05 | C/X: pre-uat-local-t04-t06；两字段收到保存回执、实体/revision、刷新及重开一致 | 未承诺强杀未保存输入恢复 |
| T07/§7.5 | C/X: pre-uat-local-t07、qa1-a01-unsaved-leave；普通导航/Link取消与确认离开、已保存无误提示 | A01关闭；无提示强杀不算已保存承诺 |
| T08/F05/NFR02 | C/X: pre-uat-local-t07；双标签CAS不覆盖另一提交、真实写失败保留内存/重试保存；Q gateway冲突/原子性 | 系统突然断电未模拟 |
| T09/F05/F06 | C: rs2-editor、m2-templates、rs3-templates；三栏/拖拽菜单键盘排序/撤销、折叠隐藏恢复、模板切换正文不变/纸张边界 | 人工审美沿用此前用户批准；不称本轮重新批准 |
| T10/F05/F06 | C/X: rs3-templates；十五模板长文A4/Letter条目守恒、长链接/零裁切、真正PDF尺寸/文字提取/正文与预览一致；m3-export阻断导出 | 人工灰度打印、不同ATS排序、PDF编辑器复制搜索未单独验收 |
| T11/F05 | C/X: pre-uat-local-t07实际字体metrics503→重试200下载，预览不丢；m3-export不可绕过阻断 | 此例隔离SW以使故障注入实际到达，未改产品SW |
| T12/F04 | C: full-qa-graph-roundtrip两个完整图；母版全依赖预览/取消零变/级联删除/undo恢复所有ID/FK/content，变体snapshot解绑/第二标签刷新可读；Q graph-delete冲突回滚 | complete种子是Schema合法合成图，不冒称API生成；A04与B01关闭 |
| T13/F07 | C: m2-jd、real-api-positive；粘贴无需AI、重复URL合并/另存/取消、user字段保留；真实API06字段确认前后变化 | 外部招聘网站反爬/真实内容未跑 |
| T14/F07/NFR06 | C/H: real-import-url；实际SafeWebFetcher取合成HTTP页过滤script、私网重定向403且未请求目标，UI拒绝后粘贴无Key保存原文；Q DNS rebinding | 开发loopback正例限定测试端口，不扩大生产HTTP/私网权限 |
| T15/F07/contract | C/X: pre-uat-api-cors；实际允许/拒绝Origin、JS可读版本2.0.0及failed错误，拒绝来源不能读SSE | UAT-A01/E1关闭；外部HTTPS代理未跑 |
| T16/F09 | C/H: full-qa-match-decisions T16、real-api-positive；真API07 demonstrated精确来源与unsupported技能missing/追问区分，源Resume/JD整行深等、刷新无重发 | 合成Provider非真实厂商语料质量 |
| T17/F09 | C/H: full-qa-match-decisions T17 + m3-match；真API08 source完成但delivery partial后EOF，failed草稿3条→刷新→显式审核→编辑/拒绝/恢复→双click唯一完整版本，源不变；取消/failed/CAS单测 | 代理只在真实合法partial边界截断，非伪造SSE或Provider失败；A09关闭 |
| T18/F10 | C: m4-applications、pre-uat-workflow-applications、offline-restore；四视图同过滤集合、状态/日历命令事件唯一、刷新/统计样本；Q commands与200ms预算 | 合成时间按当前月份，未穷举时区 |
| T19/F10 | C: pre-uat-workflow-applications-history、qa1-a04-application-history、graph-roundtrip；真实JD/变体删除后快照+自定义值/ZIP/刷新可读，neverlinked准确 | A04关闭；全图关系断言不只看UI |
| T20/F11 | C: interview-recovery真实API12 partial→failed持久草稿、刷新显式恢复非final/不重发；real-api-positive实际09/10/11/12题库/自我介绍/回答/报告/会话FK | A03关闭；合成回答无需真实简历 |
| T21/F11事实 | Q: architecture-report-facts/API12事实13正反/旧M4契约；真合法score下虚构七叙述槽拒绝，合法评价通过。C: T21b真API拒绝且零报告，real-api-positive实际有来源评分 | A06关闭；T21a绕过真实API恶意流仍为B预期失败，绝不计普通产品绿；见报告裁决 |
| T22/F08/F07 | C/Q: m5-handoff与pre-uat-workflow-handoff；两次确认、过期/取消/nonce/replay/结果白名单、未获ack不宣称清除、零JD或回滚 | 页面协议例含模拟扩展，不代替全部实装交接 |
| T23/F08 | Q扩展77测试、真实chrome/edge build audit；独立实际MV3启动过期正文物理清理/lost-alarm重建/live nonce保留（最终main7ac31e9两真实probe exit0，已CLOSED） | 人工稳定浏览器安装授权/拒权、四外站与自托管HTTPS **NOT RUN**，公开发布前验证；A08关闭 |
| T24/F12 | C/H: m2-settings/real-import-url T24；配置/默认/错误诊断，真删除最后Key后编辑保存/PDF/decoded ZIP照常且零AI调用；Q provider资源错误 | 真实付费Provider/用户Key未授权未跑，不把合成Key当厂商连接 |
| T25/F12/NFR05 | Q/H/C: API/Web/local-data privacy，非AI请求无Auth、日志/错误/metrics无Key正文；graph ZIP逐entry排除独立secret/transient task/文件cache/log哨兵 | 外部stdout/collector链未跑；无独立原始文件持久表，不冒称真实原文件存储验证 |
| T26/F13 | C/X/H: graph-roundtrip；键盘投递/event/custom字段→实际ZIP逐entry ID/FK/meta/正文→独立新context全零→inspect/cancel零写→恢复全图/刷新/Key不迁移 | 完整业务图含10集合但部分view/activity种子为空；不声称每表皆非空 |
| T27/F13 | C/H: data-offline与offline-restore；损坏/未来版零写、重hash缺依赖只dependency、原生晚event.put quota在clear/前序put后失败，13store/index/task/meta全回滚及刷新；Q backup merge审批/CAS | merge冲突完整UI未另成例，由真实gateway事务/审批测试覆盖 |
| T28/F13 | C/X: pre-uat-api-data-clear、clear-cross-tab；错误词/取消零写、精确永久清除后10业务+task清空/refresh；旧向导/editor CAS或广播撤下阻止复活、独立Key按告知保留 | A05关闭；此操作仍不可逆，先用合成数据 |
| T29/F14/NFR02 | C: data-offline、qa1-a07-offline-import、offline-restore；真实SW断网编辑/PDF/搜索过滤四视图/单事件、AI/file/URL禁用/零请求任务、刷新重连13store深等；Q B02四边界 | A07/B02关闭；不是浏览器在线提示代替API可达性 |
| T30/F14/NFR04 | C/X: graph-roundtrip键盘Tab/Enter/Space/Esc与焦点/ZIP；workflow calendar、visual-a11y、m2-visual、rs2；投递/面试axe WCAG22AA | 自动axe不等于NVDA/VoiceOver，人工读屏 **NOT RUN** |
| T31/NFR03/04 | X真实已安装Chrome/Edge各11同断言，版本与22项JSON见运行账；C Chromium全仓 | Firefox/WebKit未安装/未跑、读屏未跑；不使用模拟设备冒充浏览器 |
| T32/NFR06/07/12 | Q冻结/生成确定性/跨包边界、API文件/SSRF/CORS/SSE/取消/资源/事实/隐私反例，S/H、C完整；官方prod audit全severity0 | Docker容器真实部署 **NOT RUN**，本地试用与公开发布分开 |

F01→T01；F02→T02/03；F03→T04/05；F04→T12；F05→T06–11；F06→T09/10；F07→T13–15；F08→T22/23；F09→T16/17；F10→T18/19；F11→T20/21；F12→T24/25；F13→T26–28；F14→T29–31。P0未删减，未跑内容保留为上述边界和发布条件。

| NFR | 实際证据与结果 | 未跑边界 |
|---|---|---|
| 01 性能 | C m3-perf DOM/PDF硬预算100/250ms，m4-perf真实1000条查询渲染P95≤200ms；Windows本机headless Chromium：DOM预览20样本P95=13.3ms≤100ms；双页PDF warm11样本P95=68ms≤250ms；1000条投递20样本P95=34.3ms≤200ms，全部硬断言通过。M3 JSON的cloud sandbox环境文字为历史固定字段，本次真实平台以本报告/命令为准 | 本机headless样本，非用户硬件保证 |
| 02 可靠性 | Q migration/backup/gateway/CAS + C T06/08/12/17/20/27/29真实UI/DB | 系统断电/各旧版本迁移未穷举 |
| 03 兼容性 | C完整Chromium、X真实stable Chrome/Edge原11各绿 | Firefox/WebKit与人工扩展安装未跑 |
| 04 可访问性 | C多视口axe/键盘/焦点/减动，X键盘图谱；B01已关 | 人工读屏未跑 |
| 05 隐私 | Q/C/H T25/26/29 Key正文/非法披露/备份隔离，真实offline零APIattempt | 外部日志基础设施未跑 |
| 06 安全 | Q文件/SSRF/CORS/权限/nonce/事实/资源正反 + 官方生产依赖audit0 | 未做RCE利用；合成攻击矩阵非无限攻击面证明 |
| 07 可部署性 | Q production/standalone构建、S实API健康/契约/关停，Dockerfile静态约束 | 镜像/Compose/只读rootfs/tmpfs/SSE/SIGTERM容器 **NOT RUN** |
| 08 可观测性 | Q m5-hardening与privacy实际audit/低基数metrics无Key正文；S | 外部collector/容器stdout未跑 |
| 09 可维护性 | Q generated drift/determinism/domain依赖lint/types、冻结337文件不变；架构审核 | ARCH-SSE-01非法上游started/requestId纵深B哨兵留独立树，真实API自身单terminal/身份已测 |
| 10 开源治理 | LICENSE/README/CONTRIBUTING/CODE_OF_CONDUCT/SECURITY/.github静态核对，构建通过 | 人工全新机器15min启动未跑；禁止把文件存在报完整验收 |
| 11 数据携带 | Q真实ZIP/SHA/closed set/迁移/merge审批；C/X完整新context关系恢复与晚写全回滚 | 外部版本兼容与非空activity/view追加样本未穷举 |
| 12 测试发布 | Q/C/H/S/X明确执行身份、红绿独立作者/裁决/主线回归；验收报告区分试用/发布 | 真实厂商/容器/人工浏览器与读屏条件留发布前 |
