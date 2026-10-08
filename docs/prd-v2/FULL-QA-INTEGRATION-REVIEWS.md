# 本轮专项修复独立集成复审

主持人维护，2026-10-08。测试作者、生产作者、集成裁决分离。下表的候选PASS仅代表明确范围，不是全项目试用PASS。

| 缺陷 | 精确候选 / 本地合并 | 独立范围与负例 | 主持人执行结果 | 主线结果 |
|---|---|---|---|---|
| QA1-A04 / T19 | `1a8df5106bc364d640056cc3a722425848c14b15` / `f0f0fdd3341526e7742e4cb06c4dc513d07e66e6` | 4文件，仅Web/自有报告；原Luna红测/契约/API/共享/锁零改。null FK deleted历史、neverlinked、非deleted旧快照、同assetId匹配、最新capturedAt、有效实体优先、缺引用无快照、DB刷新/?id恢复 | 强制root check五阶段9/16/16/9/8成功全部0cached/exit0；根生产构建后build:e2e exit0；原T19+新history+m4-applications10/10，exit0 | 合并后直接回归待执行，不提前CLOSED |
| QA1-A05 / T28 | `ceb55afc80c63f22cf6aea1878822aded8e07cbd` / `62d2dce75fe58f7091b3ba7dee633b39335dc2ff` | 6文件，仅Web/自有报告；原T28/契约/API/共享/锁零改。精确词UI+动作守卫、重复提交锁、关闭卸载词清空、清空失败重试、secrets不调用。旧单测2行与原M1流程3行仅操作适配，所有旧数据/事务断言保留 | 强制root check五阶段9/16/16/9/8成功全部0cached/exit0；根生产构建后build:e2e exit0；原T28和M1第7备份清空替换恢复2/2，exit0 | 合并后直接回归待执行，不提前CLOSED |

独立命令为各候选专属工作树中 `TURBO_FORCE=true pnpm run check`，随后 `pnpm --filter @jdlens/web run build:e2e` 与对应原spec。代理清理且端口串行。两候选构建Turbo缓存写入有Windows深路径symlink warning，任务全部exit0；没有skip、放松timeout或断言。first-parent diff逐一核对责任边界且主工作区合并时clean。

主线关闭证据：Web源码合并点 `f0f0fdd`，后续至运行点 `31c3f4c` 仅测试/报告新增无生产变化；主线重新build:e2e exit0，`test:e2e -- e2e/pre-uat-workflow-applications-history.spec.ts e2e/qa1-a04-application-history.spec.ts e2e/pre-uat-api-data-clear.spec.ts e2e/m1-flow.spec.ts --grep 'T19|T28|QA1-A04|导出备份'` **4/4，exit0**。原T19真实删除与刷新历史、原T28清空确认词/十业务集合/Key、M1备份恢复及新JD/变体历史分支全部通过；两项升为 **PASS / REVIEWED / MERGED / CLOSED**。表中原“待执行”反映合并瞬间，以上新记录取代该状态；全项目门槛未通过。

本轮主线另有QA1-A06真实API叙述事实红、A07离线解析红、A08扩展运行/过期清理红，不能把两候选门禁绿冒充最新主线门禁通过。最终契约、零缓存全仓、完整Chromium、真实Fastify、跨浏览器和仍未跑环境须写最终中文验收报告。

## QA1-A06：事实叙述与评分证据独立校验

候选 `a1fc6384455992c73deeab1bf2d57ac67c2d9428`，生产点 `17c9487dcdba95316c163ece8c1f2f821f041159`；仅两处API实现、自有13项真实路由测试及报告，原架构红测、契约/共享/Web/锁零改。root逐一审阅七个叙述槽、整体事实源仅resumeFacts/用户回答、逐题仅该题答案、来源局部的量值/角色/组织/关系/方向，以及建议不得预设未知经历。首版普通“你有/You have”评价误杀经独立指出后收窄并加JSON/SSE正例；没有给予历史成就通用豁免。

独立候选 `TURBO_FORCE=true pnpm run check` 五阶段9/16/16/9/8全部成功、0cached、exit0（API112、contract67）；无skip或expected-fail。root独立运行包含原架构虚构strengths、13项七槽/来源/关系/建议正反例和旧M4安全回归，结合候选全量证明原JSON200/SSEcompleted变为502/唯一failed且合法评价不误拒。自然语言校验为有限保守规则，不声称普遍事实理解；超出有限矩阵的低影响误杀仍按B治理，不借此接受已登记虚构。

以 `c5b46d4bafbaa976d0d84b79c0aff0c654feffb9` 本地合入，真实main `tsx --test src/full-qa-architecture-report-facts.contract.test.ts src/api12-report-facts.contract.test.ts src/api04-uuid-facts.contract.test.ts src/m4.contract.test.ts` **28/28、exit0**。另 `tsx --test ../../apps/web/e2e/full-qa-real-api-provider.node-test.ts` **1组合测试/14次真实HTTP JSON+SSE、exit0**，API06–12动态输入/证据均合法成功。此项 **PASS / REVIEWED / MERGED / CLOSED**；真实浏览器报告最终回归仍列入全项目门禁，不用API通过代替UI证明。
## A07/A08 最新独立集成裁决（2026-10-08）

A07候选d5da072在组合依赖复审HEAD c8be1aa通过root强制check五阶段0cached、原离线/数据3+自有2+旧导入6共11/11浏览器；原红测未削弱、冻结契约零改、离线即时动作与异步持久化后guard有效，以a671966本地合并。真实main浏览器未执行，暂REVIEWED/MERGED，非CLOSED。

A08候选4c44b72在组合复审HEAD664bf1a通过root强制check五阶段0cached，实际MV3原过期正文红测及丢alarm重启阴性均exit0。范围7文件仅最小alarms权限、产物audit/文档与自有测试，原background维护实现及冻结契约零改。以cb9142b本地合并后真实main扩展重新build/audit及两实际runtime probe均exit0；过期正文/预留物理清除、live payload/nonce保持、1分钟alarm重建。QA1-A08 PASS/REVIEWED/MERGED/CLOSED。证据日志为ignored .qa-independent-a08-check/runtime/lost-alarm.log和.qa-main-a08-runtime/lost-alarm.log。人工Chrome/Edge安装授权、外部站点交接及自托管HTTPS仍NOT RUN，不从Chromium自动runtime推出完整T23或公开发布通过。

## A07/A09与真实导入：主线关闭（2026-10-09）

A09候选9b7abd3只在completed前等待partial持久化CAS链，并对等待中的取消显式守卫；root逐项审阅5个有限正反单测（成功、无completed、failed、取消、CAS冲突）、原真实Fastify红测未削弱。组合f572701强制check五阶段0cached/exit0、Web517/API112/contract67通过。root首轮新校招测试required label定位错误已独立修正为实际textbox；图谱非核心target-size红另登记B01，没有冒充整组PASS。最后真实API两链+真实import5+校招1 **8/8 exit0**，随后以319c5f6合入A09生产候选。

真实import测试841994b只4自有文件，root独立真实HTTP2/2、组合根check全部0cached/exit0，独立五浏览器证据及上述8项通过后以4e9bb99接收。真实PDF字节/主动内容、动态来源绑定API04、SafeWebFetcher成功/私网重定向、API02失败人工继续、删除AI配置后本地编辑/PDF/逐entryZIP均由真实HTTP与UI/IndexedDB硬断言支持。

主线在生产E2E重建源码319c5f6（之后仅测试/报告）与实际运行HEAD4e9bb99，通过 `test:e2e -- e2e/full-qa-real-import-url.spec.ts e2e/full-qa-real-api-positive.spec.ts e2e/full-qa-first-run-campus.spec.ts e2e/full-qa-data-offline.spec.ts e2e/qa1-a07-offline-import.spec.ts e2e/m2-import.spec.ts` **19/19 exit0**（1.6m、无skip/expected-fail）。日志 `.qa-main-a07-a09-real-regression.log`。A07/A09升为 **PASS / REVIEWED / MERGED / CLOSED**。A10、B01及最终全项目门禁仍待，此项范围通过不等于可试用或发布。

## A10 安全依赖补丁：独立复审与合并

候选7a53cbf，root组合复审420fdd5。范围6文件，仅Web/API/root manifest、锁、10安全版本哨兵及自有报告；业务源码/旧tests/配置/337冻结文件零改。Next16.3.1→16.3.8、Fastify5.8.5→5.12.5、Undici6.28.0→6.28.1，Ajv及限定major的sharp/source-map-js/undici/fast-uri overrides只安全补丁；React等未漂移。root逐项语义lock diff与Linux libc元数据复查，旧同版本包27字段恢复、新20字段按官方exact版本核验，冻结安装保留全部47字段。Docker真实Linux运行仍NOT RUN，元数据不是容器实证。

root官方生产audit exit0/172依赖/全severity0，原主线45条告警对照见依赖审计报告；根 `TURBO_FORCE=true pnpm run check` 五阶段9/16/16/9/8全部0cached/exit0（Web527、API112/contract67），随后build:e2e exit0。实际API JSON/SSE自有两助手3/3复合测试（22 HTTP调用）、真实API smoke10检查，均exit0；浏览器真实import5+API两链+原DOCX/保存2+CORS1+真实PDF1 **11/11 exit0**（1.5m、无skip/expected-fail）。没有调用付费Provider或执行RCE利用。

责任边界、版本/来源、冻结契约及有限负例通过，以d1577ef本地合入。状态 **REVIEWED / MERGED / MAIN REGRESSION PENDING**；最终主线依赖审计、完整门禁和上述直接浏览器回归仍待，不提前CLOSED。root日志为 `.qa-independent-a10-check/audit/build-e2e/browser/real-http/smoke.log`（各独立文件，ignored），未提交缓存、Key、env、build产物。

## B01与图谱测试：独立复审合并

B01原候选4ac5e56，只一行按钮class和自有报告，原graph/axe/旧tests均零改。root组合c5e1b1独立强制check五阶段0cached/exit0（Web517、API112/contract67）、build:e2e exit0，原graph3+applications8 **11/11 exit0**（37s）。root只读真实trace附件确认viewport1280×720，点击框24×24（x213/y353），完整axe violations=[]。没有规则过滤、skip或expected-fail；原键盘、四视图、状态事件、行内编辑、CAS、字段与提醒全通过。

同时复核原graph候选eb446ca四自有文件、实际冻结Schema种子与双context/原生IndexedDB/逐ZIP entry/完整关系硬断言：母版级联删除取消与undo恢复全ID/content，变体snapshot detach刷新可读，全新context检查/取消零写、恢复全图ID/FK/meta/正文一致、task与Key排除，原测试作者与B01生产作者分离。最初独立2绿1axe红仅B01，不掩盖完整图数据已绿事实；修复后root三条均通过。

以b6e0c67本地合入6文件（4graph+1生产+1B01报告），**REVIEWED / MERGED / MAIN REGRESSION PENDING**；主线同新版安全依赖组合的最终浏览器待执行。此范围自动键盘/axe与隔离存储通过不代替人工读屏或真实扩展授权。

## A10/B01：真实主线关闭（2026-10-09）

main源码b6e0c67、运行HEADd95c38d，安全补丁与图谱生产组合重新build:e2e后，实际运行 six specs（full-qa-real-import-url、full-qa-real-api-positive、pre-uat-local-t04-t06、pre-uat-api-cors、rs3-templates、full-qa-graph-roundtrip），grep `real|T04|T06|T24 deleting|allowed Web|PDF 真实导出|T12|T26`：**14/14 exit0、1.2m、无skip/expected-fail**。包括真实API03/04/05/06–12、DOCX、配置删除后本地PDF/ZIP、允许拒绝CORS及完整图谱三项，原axe不过滤。日志 `.qa-main-a10-b01-regression.log`。

结合root候选各自零缓存全仓门禁与责任边界复审、main官方生产audit172依赖/全severity0、smoke10检查/HTTP3组合22calls exit0，QA1-A10与QA1-B01正式 **PASS / REVIEWED / MERGED / CLOSED**。Docker/Linux与人工读屏仍NOT RUN，不由此范围推出可公开发布；最新主线最终五阶段零缓存、完整Chromium及跨浏览器仍须执行。

### 2026-10-09 B02独立通过并进入最终主线门禁

- root组合347a262强制check五阶段9/16/16/9/8全0cached/exit0；仅报告合入最终341bd4a后形成d184af0，build:e2e exit0，原offline2/data3/JD7+真API2/match2 **16/16 exit0（1.0m）**，JSON expected16/unexpected0/flaky0/skipped0。root原晚native-event quota、全部13store/index/task/meta回滚及offline SW四视图/单事件/零APIattempt/联网不回滚硬断言完成。日志在独立match复审树 .qa-independent-b02-{check,build,browser}.log。
- 作者341bd4a仅3授权文件，原测试作者6927eda与生产作者分离；冻结337文件/旧tests/API/shared/lock零改。以7eacf2b本地合入main，first-parent仅7文件（4原offline测试报告+3修复自有文件），main clean。B02 REVIEWED / MERGED / MAIN REGRESSION PENDING，暂不CLOSED。
- 所有35树功能作者停止，原3历史dirty证据保留。最终主线contracts:check和TURBO_FORCE全仓五阶段之后重建E2E，再无grep/无新增skip/xfail/timeout修改完整Chromium；实际HTTP/smoke/audit与Chrome/Edge离线追加、中文矩阵/报告仍待。持续goal active，未push/部署/发布。

### 2026-10-09 最终主线完整门禁与浏览器收口

- 最终受测main fc0755735c26cc667b55e9990736ebc95059a941（生产合并7eacf2b），pnpm contracts:check exit0/12 APIs/107 schemas/118 fixtures/2.0.0 breaking PASS；337文件逐项SHA与已验证候选零byte差异、相对接管1ad3659 frozen零diff。TURBO_FORCE check五阶段9/16/16/9/8全成功、全0cached/exit0；Web531/API112/APIcontract67/local156/domain196/client28/mock58/ui43/extension77。
- check后build:e2e exit0，默认Chromium147.0.7727.15完整39文件172项（无grep、默认1worker/retry0、未新增skip/xfail/timeout修改），exit0/7.3m。JSON与逐case确认 **171普通通过+T21a一个原有预期失败**，0skip/0unexpected/0flaky。原T19/T28、A01/A02/A03、原B02 offline2及全部直接相关项均在main通过，B02正式PASS / REVIEWED / MERGED / CLOSED。不把CLI的172 passed当172普通产品绿。
- 本机硬性能预算：DOM20样本P95 13.3ms≤100；双页PDF warm11样本68ms≤250；1000投递20样本34.3ms≤200全部绿。M3 JSON环境字符串是历史固定cloud sandbox，本次实际Windows/headless，M4环境win32/24CPU已记录。
- 实际Fastify/ZIP/Schema五助手7/7组合、HTTP实际27calls、smoke10（6本地上游call）、官方生产audit172依赖/全severity0皆exit0。日志.qa-final-{contracts,check,build-e2e,chromium,chromium-result,real-http,smoke,security-audit,m3-perf,m4-perf}.log均ignored保存。完整JSON在根另存，后续Playwright正常清理不会丢失；两份由测试自动重写的旧M4 perf/PNG已先保全temp/final-qa再精确恢复，main clean，原三处旧dirty树未动。
- 正在最后stable Chrome/Edge原offline-restore2×2增量，随后最终产物MV3复核与中文报告/本地合成试用入口收口。goal仍active，未push/部署/发布/真实付费调用；没有遗留A阻塞，不提前称公开发布通过。

### 2026-10-09 全项目本地试用交付收口

- 最后Chrome154.0.8037.99 / Edge154.0.4258.62在main7ac31e9（相对最终受测fc07557只有文档）原offline-restore每种2项 **4/4 exit0（34.1s）**，JSON expected4/skip0/unexpected0/flaky0。结合此前2f5edba的原11×2＝22项，清楚记录为两个不同运行HEAD，不伪称同一次26项；源代码直接修改的最后JD网络边界已在两真实stable浏览器回归。
- 最终Q重建的真实WXT MV3产物，root原startup/expiry probe与lost-alarm probe均exit0（.qa-final-extension-runtime.log、.qa-final-extension-lost-alarm.log）：真实chrome.alarms可用、过期正文/预留物理清除、无正文墓碑、live record/nonce完整、恰一个period1分钟alarm。不是人工权限对话框/外站/HTTPS安装验收。
- 所有浏览器结束后清除E2E两个NEXT_PUBLIC开关，正常Web production build exit0，.qa-trial-production-build.log；供本地合成试用使用。尝试启动长期本机API预览被自动审批审查拒绝，返回仅“blocked by policy”无具体原因；未换路径绕过，不作为项目A故障。最终3100/4010/4011/3103/4012均无监听，提供两个窗口手动启动命令和设置页准确操作，不声称已运行长期服务。
- 再逐一核对全部35树HEAD/status/branch，只有原pre-uat-qa/rs3-review/uat-a01-review三处历史dirty证据原样，其余clean、无活跃功能写权。完整审计存.qa-final-git-audit.log。验收报告/矩阵/架构收口/状态提交后main必须clean，337frozen相对接管零diff；缓存/env/Key/build/runtime日志无提交。
- FULL-QA-TRIAL-ACCEPTANCE-REPORT.md包含中文红绿表、精确Q/C/H/S/X/extension/build身份、171普通+1预期失败真实含义、剩余B的影响/哨兵/试用裁决、NOT RUN发布条件与最短合成数据试用。FULL-QA-TRACEABILITY-MATRIX.md完整32T/14F/12NFR逐项对应实际断言/命令/HEAD/结果/缺陷/未跑边界。
- 主持人最终裁决：**PASS / REVIEWED / LOCAL TRIAL READY**。所有已登记A类及B01/B02关闭，没有已知未闭合A；T21a与ARCH-SSE-01等已明示B纵深风险只接受受信本机API有限试用，不能计普通绿。真实厂商/用户真实数据或Key、Docker、人工扩展/外站/读屏/打印、额外浏览器仍NOT RUN；不等于RELEASE-READY。仅本地提交/合并，未push、部署、发布、付费调用。持续goal达到本地试用完成门槛，工具完成登记为最后步骤。
