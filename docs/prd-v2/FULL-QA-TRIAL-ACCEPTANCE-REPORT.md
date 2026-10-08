# JDLens V2 本地试用验收报告

2026-10-09，集成负责人。**结论：已达到本轮提示词的本地合成数据试用门槛，可以开始本地试用；尚不具备公开发布验收结论。** `fc0755735c26cc667b55e9990736ebc95059a941`是最终受测main（生产合并`7eacf2b`）；Chrome/Edge离线增量、MV3最终产物和正常生产构建运行于`7ac31e98afb9fe400a884f90bf5b8eb2aa60a052`，二者只差文档，报告后的提交只含文档。所有数据/文件/Key/Provider均为合成，未push、部署、发布或调用付费模型。

本轮优先关闭T19快照展示与T28确认词，随后从架构/真实场景发现并独立关闭事实叙述、离线文件门禁、真实扩展TTL、匹配终局CAS竞态和生产依赖安全问题。每项测试作者与生产修复作者分离，主持人独立读实现/断言、执行负例与直接回归后才合并。原旧dirty三树仅保全；35棵登记工作树逐一核验，main最终clean，冻结337文件零变。

| 缺陷 | 原实证问题 | 修复/主线证据 |
|---|---|---|
| A01 | 未保存编辑普通导航/Link无确认 | 4a06930；原T07两红→原直接8绿→最终C/X |
| A02 | API04把普通数字UUID当事实数值拒绝 | 94e47c3；真实UUID/伪造数值日期角色正反13绿，真DOCX/PDF C/H |
| A03 | API12 partial→failed不保存可恢复草稿 | e7a89fe；原T20完整反例绿、刷新显式恢复非final、不自动重发 |
| A04/T19 | JD已删除且存历史快照，UI却显示未关联 | f0f0fdd；原T19+其他快照/neverlinked、主线4绿，最终C含变体/完整图 |
| A05/T28 | 不可逆清空未输入明确确认词 | 62d2dce；精确永久清除、错误/取消零写、刷新十业务+task零且Key按告知保留，跨标签不复活 |
| A06/ARCH-FACT-01 | 真实API12合法评分引用仍接受虚构strengths | c5b46d4；原JSON200/SSEcompleted红→502/唯一failed，七叙述槽与合法评价正反/旧M4 28绿 |
| A07 | 离线文件解析仍可点击并尝试API | a671966；原三离线/数据+自有2+旧导入6绿，主线19绿、最终C |
| A08/ARCH-EXT-01 | MV3缺alarms导致过期正文重启后仍在storage | cb9142b；最小必需权限/audit一致，真实安装probe原红→清除；lost-alarm重建且live nonce保留 |
| A09 | 真实API08合法completed抢跑partial CAS，无法审核 | 319c5f6；先等待持久链/取消守卫，原真实链绿、自有成功/failed/取消/CAS5绿、主线19绿 |
| A10 | 官方生产audit45告警，Windows Next匹配维护者RCE配置 | d1577ef；同主版本安全补丁、官方audit0/172、独立门禁/实际API11绿及主线14绿；未执行RCE |
| B01 | 投递详情按钮14×20及邻距22未满足target-size | b6e0c67；24×24，原完整axe不过滤、键盘图谱与投递11绿、主线14绿 |
| B02 | 离线已有Key仍可点JD分析，底层安全guard拒绝 | 7eacf2b；原T29两有效作者红+root独立同红，零API/task/data损害；真实network门禁+live竞态guard、原12绿、最终C/X增量 |

架构审查覆盖Web→生成client→Fastify→请求级Provider、无状态API/无业务数据库、纯domain边界、CAS/事务与索引、SSE单终态/身份/取消、事实来源、ZIP预算/回滚、扩展权限/nonce/TTL、独立秘密库与非AI不带Auth。具体历史原红与闭环见FULL-QA-ARCHITECTURE-AUDIT.md、FULL-QA-INTEGRATION-REVIEWS.md；原作者历史“NOT RUN/OPEN”由主持人末段收口取代，不重写历史取证。

| 最终命令/身份 | 实际结果与本地证据 |
|---|---|
| pnpm run contracts:check；fc0755735c26cc667b55e9990736ebc95059a941 | 12 APIs/107 schemas/118 fixtures，breaking PASS、冻结零diff，exit0；.qa-final-contracts.log |
| TURBO_FORCE=true pnpm run check；fc0755735c26cc667b55e9990736ebc95059a941 | lint9/9、typecheck16/16、test16/16、contract9/9、build8/8，全0cached/exit0；Web 531/531，API112、APIcontract67、local156/domain196/client28/mock58/ui43/extension77；.qa-final-check.log |
| check后Web build:e2e，完整默认test:e2e；fc0755735c26cc667b55e9990736ebc95059a941 | 完整172项＝171普通通过+T21a一个原有预期失败，exit0（7.3m），0skip/0unexpected/0flaky，Chromium147.0.7727.15；无过滤、无新增skip/xfail/timeout更改；.qa-final-chromium.log、.qa-final-chromium-result.log |
| 实际Fastify/ZIP助手tsx --test；fc0755735c26cc667b55e9990736ebc95059a941 | 7/7复合测试（5实际HTTP组合＝27调用，另2个ZIP/Schema组合），exit0/无skip；动态绑定当次UUID/item/原文/turn，验证JSON/SSE/schema/version/单terminal；.qa-final-real-http.log |
| Web smoke:real-api；fc0755735c26cc667b55e9990736ebc95059a941 | 十检查exit0，.qa-final-smoke.log；仅本地合成上游 |
| 官方pnpm audit --prod --registry=https://registry.npmjs.org --json；fc0755735c26cc667b55e9990736ebc95059a941 | 172 production dependencies、全severity0/exit0，.qa-final-security-audit.log；端点不可用不报零 |
| 真实Chrome/Edge通道 | 版本154.0.8037.99/154.0.4258.62，源码b6e0c67运行2f5edba原11各绿＝22/22，1.9m/exit0/无skip或xfail；最新B02/offline原两项各通道4/4 exit0（34.1s），0skip/0unexpected/0flaky，运行main7ac31e98afb9fe400a884f90bf5b8eb2aa60a052，仅较fc07557多文档；.qa-main-cross-browser-result.log、.qa-final-offline-cross-result.log |
| 最终真实MV3两probe；7ac31e9 | 两命令exit0，过期正文/预留物理清除、live nonce保持、恰一个一分钟alarm重建；.qa-final-extension-runtime.log、.qa-final-extension-lost-alarm.log。仍非人工四站/授权验收 |
| 正常production build；7ac31e9 | exit0；清除两个E2E NEXT_PUBLIC开关后重新构建，.qa-trial-production-build.log。未启动长期预览服务 |
| 性能/实际PDF | Windows本机headless Chromium：DOM预览20样本P95=13.3ms≤100ms；双页PDF warm11样本P95=68ms≤250ms；1000条投递20样本P95=34.3ms≤200ms，全部硬断言通过。M3 JSON的cloud sandbox环境文字为历史固定字段，本次真实平台以本报告/命令为准；生产预览/导出、文本提取和A4/Letter尺寸硬断言；使用本机pdftotext/pdfinfo，不因工具缺失跳过 |

完整Chromium中的T21a是已登记B纵深哨兵：绕过真实Fastify，直接向Web交付Schema合法但无事实支撑的恶意报告，仍能渲染。因此它是预期失败，**不计作普通产品通过**。T21b与A06证明真实API拒绝对应恶意输出；真正常API链则有回答/引用，报告才持久化。保留该哨兵，不把它改skip或削弱事实要求。

另ARCH-SSE-01两条非法上游首事件/混requestId探针，在只读架构树a96e756保留稳定红，没有把它们并入主线或报绿。生产Fastify实际输出始终started/同身份/唯一终态，主线真实H与浏览器断言校验；当前作为B纵深缺口接受有限本地试用，公开发布前需加固或明确风险裁决。有限自然语言规则仍可能对扩展英文语料低影响误杀；实际厂商质量、API06未冻进分析响应的五字段生成、人工ATS/读屏等按既有Hardening/Decision Request记录，不宣称已消除全部可能问题。


既有Hardening记录已对账：M5中实际完成的skippedIds提示、快照删除入口、面试failed恢复/批量原子入库/输出语言/菜单键盘、备份Worker分类及sourceUrlHash回填，分别由当前Q的matching/interview/gateway/graph/backup套件和C的对应真实流程回归，不能继续按INTEGRATION-STATE早期§8.3条目误称未修。该节保留历史发现，最新裁决以本报告和末段记录为准。

| 仍保留的B/决策观察 | 有限影响、回归哨兵与裁决 |
|---|---|
| T21a恶意直送报告；ARCH-SSE-01非法上游序列 | 当前Web对恶意后端的纵深验证不足；真实受信Fastify有来源/事实/started/identity/单终态，Q/H/C实际正反已测。仅接受本地受信API试用，不把预期失败/隔离红计绿；公开发布前作专门加固或风险裁决 |
| 后端英文E2低影响误杀；API09引用与题目更细语义蕴含 | 可能拒绝合法改写或让合法来源的题目语义不够贴合；M5 Backend Hardening已有ACCEPTED_RISK。Q事实反例、H动态合法来源、C真实题库/版本哨兵均绿；保留有限本地试用，扩展语料/语义策略另议 |
| RS1加载瞬态纸面；人工打印/读屏/ATS及英文视觉矩阵 | 稳定前纸面可能短暂闪动；C rs1/rs3稳定纸面和真正PDF条目守恒通过。待已保存且预览稳定后导出；人工设备部分NOT RUN，视觉语料限制已如实披露 |
| 冻结范围/unknown task/本地fixture与API06五字段、API12非流式观察 | 不改契约补猜测需求；Q冻结/validator/task恢复与H真实合法输入、C本地恢复提供当前范围哨兵，未形成可复现A类；额外契约语义与AI产出走Decision Request |
| 扩展standalone日期格式的闰秒偏差 | 自动信封由正常ISO时间生成，扩展本地格式与完整ajv格式有小差异；Q扩展协议/负例77和真实TTL probe保护当前通道。完整厂商/人工安装发布验证仍待，不宣称所有格式均等价 |

T01–T32、F01–F14与NFR01–12逐行断言、同一精确命令HEAD、未覆盖步骤和缺陷号见FULL-QA-TRACEABILITY-MATRIX.md。合成Provider不是Mock Server：新增关键链真的经过Fastify HTTP/SSE与安全校验；旧Mock例仍用于状态/失败呈现。试用结论只覆盖本机和已列有限正反矩阵。

| 仍NOT RUN | 对试用/发布的裁决 |
|---|---|
| 真实付费Provider与用户简历/Key | 没有授权、未调用；本地CRUD/导入/输出/备份与合成真实API链通过，不保证厂商连通或内容质量 |
| Docker镜像/Compose/非root/read-only/tmpfs/SSE/SIGTERM | 本机无Docker CLI；静态约束与本机build/smoke不等于容器PASS，公开发布前必须实跑 |
| 人工Chrome/Edge扩展授权/拒绝权限、四外站、自托管HTTPS | 实际MV3自动runtime TTL/lost-alarm已测；仍不能称完整人工扩展发布验收 |
| NVDA/VoiceOver、Firefox/WebKit、人工灰度打印/ATS排序 | 自动axe/键盘、Chromium全仓及真实Chrome/Edge有限关键组已测；人工和额外浏览器条件留发布前 |
| 全新机器15分钟安装、真实外部代理/日志collector、断电恢复 | 不用文件存在、架构推断或本机日志代替真实环境执行 |

最短合成数据试用：当前交付提供本地启动步骤，未预先启动长期预览服务。常规production构建已恢复；自动审批审查拒绝了本机API预览启动，理由只有“blocked by policy”，未给更具体原因。该拒绝未影响已完成的实际Playwright/HTTP/API smoke，且没有换路径绕过。由你在仓库根的两个PowerShell窗口分别启动（端口如被占用，先确认拥有者）：

```powershell
# 窗口一：实际无状态API，仅监听本机
$env:HOST='127.0.0.1'
$env:PORT='4012'
$env:API_CORS_ORIGINS='http://127.0.0.1:3103'
pnpm --filter @jdlens/api run start
```

```powershell
# 窗口二：常规Web构建，仅监听本机
pnpm --filter @jdlens/web exec next start -p 3103 -H 127.0.0.1
```

启动后打开 http://127.0.0.1:3103；先到设置→API服务，将“覆盖 API 地址”设为 http://127.0.0.1:4012，点“保存覆盖”和“检查服务健康”。不配置真实Key；以下操作均只使用合成数据。结束可分别Ctrl+C。重开机器后沿用同样命令；若之后重跑E2E，测试后再次运行正常build再试用。。

1. 打开首页→立即开始→新建母版，按表单必填提示使用“合成用户/匿名示例大学/合成课程项目”等合成值及合法日期；勾选暂无工作经历，不配置真实Key。
2. 改两个字段，等“已保存”后刷新；切换模板/预览，导出PDF检查正文与分页。
3. 粘贴合成JD“TypeScript工程师，负责本地检索与回归测试”，保存；新建投递关联该JD，尝试四视图和一次状态变化。
4. 导出备份ZIP；用另一无痕窗口检查包、取消时确认库不变，再恢复并核对关系。仅在合成profile尝试输入永久清除。
5. 可在开发者工具设Offline，编辑本地内容/查看投递、确认AI/抓取禁用，联网后字段和事件不回滚、不重复。
6. 真厂商AI与外站扩展需单独验收；本轮不会替你填写Key或调用模型。

本地试用达标不等于RELEASE-READY；未推送、部署或发布。最终状态与恢复入口已更新并提交INTEGRATION-STATE.md，上述最终结果已实跑收口，所有登记A类关闭；可将本地试用目标登记完成，公开发布和用户实际人工体验仍须后续验收。

复核命令（在C:/Users/KAIR/Desktop/JDLENS-V2，以PowerShell执行；使用当前fc0755735c26cc667b55e9990736ebc95059a941，不改既有断言）：

```powershell
$env:CI='true'
$env:NO_PROXY='127.0.0.1,localhost'
$env:no_proxy=$env:NO_PROXY
Remove-Item Env:HTTP_PROXY,Env:HTTPS_PROXY,Env:ALL_PROXY -ErrorAction SilentlyContinue
pnpm run contracts:check
$env:TURBO_FORCE='true'
pnpm run check
pnpm --filter @jdlens/web run build:e2e
pnpm --filter @jdlens/web run test:e2e -- '--reporter=list,json'
pnpm --filter @jdlens/api exec tsx --test ../web/e2e/full-qa-real-api-provider.node-test.ts ../web/e2e/full-qa-real-import-url.node-test.ts ../web/e2e/full-qa-match-decisions.node.test.ts ../web/e2e/full-qa-offline-restore.node-test.ts ../web/e2e/full-qa-graph-roundtrip.node-test.ts
pnpm --filter @jdlens/web run smoke:real-api
pnpm audit --prod --registry=https://registry.npmjs.org --json
pnpm --filter @jdlens/web run test:e2e -- --config playwright.cross-browser.config.ts e2e/full-qa-offline-restore.spec.ts '--reporter=list,json'
```

旧22项X的完整命令在INTEGRATION-STATE末段与.qa-main-cross-browser.log；追加4项X使用上述最后命令。再次测试前先重新build:e2e；最终本地试用使用正常production构建，避免把测试Mock配置交给用户。





最终MV3复核命令（main7ac31e9，同受测生产代码）：
```powershell
pnpm --filter @jdlens/api exec tsx ../../apps/web/scripts/full-qa-extension-smoke.mts
pnpm --filter @jdlens/api exec tsx ../../apps/extension/scripts/qa1-a08-runtime-check.mjs
```

本轮材料：架构审查、独立集成复审、完整追溯矩阵和本报告已提交至主线。最新文档提交后的main HEAD可用git rev-parse HEAD核对，主持人最终交付消息同时给出该SHA；运行证据的精确代码/命令身份以上表为准，避免把文档HEAD错写成测试时的HEAD。
