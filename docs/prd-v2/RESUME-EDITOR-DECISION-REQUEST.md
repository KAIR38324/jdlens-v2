# 简历编辑器持久化能力决策请求

2026-12-03 · 命名历史的整库迁移、按需启用和旧版回退方案已获产品批准，其余范围待裁决。

本次对齐以 JDLens 自有的编辑流程为验收对象。纸面、检查和 PDF 继续从当前本地简历生成。以下事项需要先确定数据语义，再进入契约设计。

| 功能 | 当前约束 | 拟验收行为 |
| --- | --- | --- |
| 同一份简历的命名历史 | 现有 `revision` 用于并发写入，备份 2.1 的集合是闭集。历史快照涉及本地存储、容量、删除和备份恢复。 | 用户能命名当前版本，打开旧版的内容和版式，再确认恢复。系统保留恢复前快照，恢复写入新 revision，多标签下对早期版本的写入继续按冲突处理。全量备份能带回命名版本。 |
| 条目显隐与手动分页 | `ResumePresentation` 的 `hiddenSections` 表达栏目，现有样式参数表达整篇版式。按条目显隐和按页布局需持久化引用。 | 原数据读取时沿用条目默认可见与自动分页。隐藏单条仍能编辑和恢复，纸面、检查和 PDF 取同一集合。手工分页按稳定条目 ID 挂接，改纸型时可预览溢出并撤销。[手工分页决策请求](RESUME-MANUAL-LAYOUT-DECISION-REQUEST.md) |
| 局部文字格式 | 摘要和要点按文本保存。搜索、AI 事实输入和 PDF 都依赖文本本身。 | 粗体、受控链接和列表有可验证的内容语义；旧文本按原意呈现。填写、搜索、PDF 文字提取与事实来源验证得到相同文本。 |
| 公开分享 | PRD §19 将只读分享链接列为 Major 决策。 | [只读投递分享](#只读投递分享待-major-决策)提出固定投递版本、有效期、口令和撤回。 |

## 首批可单独裁决的变更

F05 明确要求条目可隐藏并可恢复。建议先批准逐条显隐，采用按栏目和条目 ID 定位的可选版式属性。自定义小节采用单独的 `sectionId`。旧简历的条目默认可见，继续受栏目显隐控制。2.3 草案同时保存命名历史和显隐状态。回旧版时恢复启用前核验过的备份，切换后形成的新版资料可在新版打开。产品范围及回退方式待裁决，随后评审精确契约。 [契约草案及兼容证据](RESUME-ENTRY-VISIBILITY-CCR-DRAFT.md)

1. 编辑器目录和表单显示条目的隐藏状态，并提供单条恢复。点选已有隐藏条目仍能编辑。隐藏只改当前简历的版式。派生稿沿用创建时的母版引用、来源快照和生成记录。
2. 纸面、版式检查、文本校样和 PDF 一律读取同一份可见条目集合。排序按 ID 保持显隐。复制继承原条目的显隐状态。删除和恢复随同一条撤销命令处理。出现无法唯一定位的旧数据时，保留原资料并阻止该条目的显隐操作。
3. 新版保存、刷新、备份和恢复验证同一套显隐语义。新版可恢复无显隐属性的旧备份。旧版尝试打开带新结构的文件时应有版本提示，避免隐藏内容意外出现在纸面。
4. 批准后提交版本、JSON Schema、生成类型、各资产来源的兼容样本及门禁。先验收母版和派生稿的旧档读取、排序复制、一键撤销、切换纸型、备份恢复和实际 PDF。持久化字段在正式 CCR 中冻结。

逐条显隐、手工分页和局部格式已有联合验收证据，可在同一批 2.3 评审讨论按需启用及回退。启用前先核验 2.2 整库，供旧版恢复原资料。待裁决的补充路径是让用户另存最新可见稿为独立可编辑母版，从旧版继续修改。旧版副本使用自动排版。完整原稿、来源和历史由 2.3 整库保留。此方案在桌面及 390 px 触控模拟的生产 2.2 界面完成导入和 PDF 核对。 [回退方案及限制](RESUME-ENTRY-VISIBILITY-CCR-DRAFT.md#回到旧版后继续编辑的候选) · [复验证据](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visible-downgrade/2026-12-06/README.md>)

12 月 6 日已提请产品决定联合评审或逐条显隐先行，连同按需启用及上述回退方式一起裁决。当前两轮候选各 14 个文件的 SHA-256 与已记录清单一致，可据此审查所选范围。 [联合候选与文件哈希](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-review-and-assembly/2026-12-06/README.md>)

当前工作台的隔离复验已覆盖两处接入点。纸面、文字校样及 PDF 共用条目显隐投影，表单与撤销命令保留完整原稿。样式试穿用候选校验器和正文引用核对版式，触控会话可以从同一份备份恢复历史，再保存 Letter 纸型和三项版式数据。验收使用一份虚构母版和架构图谱模板。 [工作台、校样与实际下载](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-editor-integration/2026-12-06/README.md>)

独立预览也已接入同一候选纸面。对照中的隐藏经历曾进入实际下载，手工分页点失效。接入后，三类稿件均可从编辑器打开独立预览、更换临时纸型、读校样、下载并回到原已应用的纸型。四份候选 PDF 共 28 页，独立核对了隐藏条目、实际分页、粗体及链接区域。定向稿与自定义稿的导出记录各新增一条，三条命名历史随原专项备份保留。 [复现、浏览器和实际 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-standalone-proof/2026-12-06/README.md>)

## 命名历史与整库迁移

2026-12-03 已批准整库备份同时保留用户命名版及恢复前自动留存的版本。产品随后批准首次使用时按需启用，切换前核验旧版可读备份。旧版重开显示空库，可通过新版导出的最新兼容包继续改稿。已核验备份格式、旧网关重开、迁移和恢复故障回退。手工分页、局部格式和公开分享按表中的验收行为分别裁决。 [CCR-15 与验证](RESUME-VERSION-HISTORY-CCR-DRAFT.md)

## 单份可编辑文件

本地互通沿用 F13 的备份 ZIP，文件只含所选简历及其必需来源。自定义稿带来源母版，定向稿带来源母版和岗位，导出前逐项展示。导入在本机预览及校验，已存在的简历可另存。完全相同的来源可沿用，发生冲突的来源按文件另存并连接到导入稿。本机原记录在导入时保留。具体核验见[集成状态](INTEGRATION-STATE.md#简历编辑器竞品对标)。

## 局部文字格式的首批范围（待裁决）

建议在个人总结、工作经历和项目经历的要点中支持字重强调和有显示文字的网页链接。现有要点可另选项目符号或顺序编号。选择文字后，可通过键盘或就近的工具条调整格式。纸面预览、文本校样和实际 PDF 共用同一份文本。

格式绑定到同一版本的正文。摘要用固定字段定位，要点用栏目、条目和独立的要点标识定位。格式范围用 Unicode 码点计数，编辑选区按用户看到的字符边界对齐。排序时格式跟随要点，撤销时同时恢复受影响的文字与格式。文本替换后，只保留能够确认仍指向原字词的范围。搜索和 AI 事实引用继续读取原文。旧稿里的普通星号和方括号继续作为文字显示。

独立浏览器原型已用 JDLens 的纸面和 PDF 组件验证选字加粗、编辑或取消链接、插入编号项和撤销重做。1440 px 桌面用键盘选字和加粗。390 px 触控模拟切到 Letter 纸面后，可以一次点按下载，再一次点按返回原选区。两份实际 PDF 经独立工具核对了可复制正文、嵌入的粗体字重和 7 个链接区域。跨两行的链接在两行都可点击，同一要点里的两个链接指向各自的地址。触控测试由浏览器建立文字选区。 [原型复验与下载样例](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format/2026-12-03/README.md>)

已用合成混排稿核对 2.0 和 2.1 的实际校验器。两版都能读取含星号和方括号的旧正文，也都会拒绝临时添加格式属性或把原字符串改写为对象。 [两版结构核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-links/2026-12-03/rich-text-boundary.json>)

2.3 隔离候选在版式中保存正文的 UTF-8 SHA-256 摘要、要点标识及格式范围。命名版本和恢复前记录随整库备份迁移，单份文件携带当前稿件的格式。导入时检查正文、字符边界、链接和要点标识，确认后才写入本地。旧读包器遇到新文件时拒绝读取。实际 PDF 已分别核对 A4 和 Letter 的跨页编号及链接，虚构正文提案已核对保留与清除格式的边界。批准首批范围和回退方式后，提交精确 CCR 和全部适用资产与模板的验收矩阵。 [保存和迁移复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-history/2026-12-05/README.md>) · [异常备份验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-history/2026-12-05/inline-storage-rejection.json>)

现有 22 款模板已通过同一虚构母版的 44 份 A4、Letter 隔离下载。中英分栏、放大的摘要首字、成果数字及续页编号均核对了实际 PDF。两个 Letter 版式由两页变为三页，记录保留了开启、关闭格式的页数与纸面。三类简历的候选持久化已用实际本地网关和模拟 IndexedDB 核对，正式接入继续走 CCR 审批。 [模板与文件验证矩阵](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-templates/2026-12-06/README.md>) · [三类简历往返](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-inline-format-templates/2026-12-06/formatted-asset-roundtrip.json>)

同一份虚构母版已联验逐条显隐、手工分页和局部格式。隐藏时编辑的正文和格式可随整库备份或单份文件迁移，历史随整库保留。恢复显示后，保存的分页点和格式重新生效。实际 PDF 省略隐藏条目的正文和链接。即使文件校验值和结构通过，导入仍校验隐藏正文的格式绑定及历史快照。当前稿和历史的绑定异常分别给出重新导出的提示。 [联合演练与实际 PDF](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-format/2026-12-06/README.md>) · [错误文件验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-format/2026-12-06/joined-archive-rejections.json>)

联合候选已补齐组装边界证据。三项版式数据随本地 2.3 原稿留存。默认建议和改写向 2.1 接口提交可见事实，使用栏目与条目 ID 定位。用户明确选用的隐藏条目可参与本次组装。新增的组装稿按本次选择自动排版。隔离演练用实际接口与本地数据网关验证原稿索引、请求快照路径、异常回退和重复保存。产品裁决覆盖 2.3 本地范围及回退方式，正式装入仍须精确 CCR 批准。 [候选与组装复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-review-and-assembly/2026-12-06/README.md>)

投递快照的隔离复验覆盖同时保存旧 2.1 及新 2.3 快照、原稿修改、图删除失败回退及整库恢复。删除源简历后可在投递记录中继续读取已保存的快照。当前 2.1 投递详情已接入纸面和 PDF，2.3 投递持久化待正式契约批准。 [投递稿复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-application-snapshot/2026-12-06/README.md>)

原生 IndexedDB 隔离演练用同一份虚构母版验证三个新版版式属性同时启用时的切换与回退。另一窗口在复制后保存会作废切换。清空原库和写入指针后的故障可整体回退。核验并恢复 2.2 整库后可继续在旧版编辑，2.3 的原稿、分页点、格式和历史仍留在候选资料库。 [原生切换复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-history-resume-after-restore/2026-12-06/README.md>)

## 只读投递分享（待 Major 决策）

建议从当前简历生成一份固定的投递稿。分享者先看纸面，逐项选择邮箱、电话及作品链接，再确认发出。默认省略独立的联系方式字段，确认信息显示有效期、口令要求和拟发内容。自由正文中写入的内容由分享者在预览里核对。收件人无需账号即可预览纸面、阅读文字和下载 PDF。编辑后可另发新版，已有链接对应各自确认的版本。 [Reactive Resume 分享行为参考](https://docs.rxresu.me/guides/sharing-your-resume-publicly)

首批建议支持 24 小时、7 天和 30 天，默认 7 天，口令可选。分享服务拟只留存加密 PDF、加密标题、期限及访问管理所需的状态。收件人使用链接解密，需要口令时在浏览器内输入。撤回或到期后结束后续访问并清除受控副本。收件人已经保存的文件由收件人持有。访问统计是否启用、密文和备份的删除期限、清除本地资料后的撤回凭证找回方式，以及服务的运营方需要落入 Major 决策。 [产品范围与服务边界](PRD-V2.0-P00.md#19-后续路线图非-v20-承诺)

隔离原型已通过 1440 px 桌面和 390 px 触控模拟。分享者确认稿与收件人下载的 A4 两页、Letter 三页 PDF 逐字节一致。额外核对了隐藏备注、按选项显示联系方式、作品链接、旧链接撤回和准确到期。发送取消不会创建记录。实际记录包括六组浏览器用例和六组传输权限核对。正式接入需在 Major 决策后提交协议与审查。 [复验与样例](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-readonly-sharing/2026-12-03/README.md>)

撤回权限的候选恢复方式已验证。生成链接后可下载管理凭证。换浏览器时仍在同一服务页面选择凭证，用编号和到期时间核对后确认撤回。凭证只携该链接的管理信息，授权不依赖原浏览器资料。核验在确认前只读，撤回后开放中的收件端后续下载会被拒绝，已保存的文件仍可阅读。恢复权限依赖事先留存的凭证。试验覆盖 320 px 及 390 px 触控、键盘、权限不匹配、连接重试和核验后到期。服务主域名、重启持久化与备份清除仍需在 Major 决策中明确。 [恢复流程与核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-management-recovery/2026-12-06/README.md>)

本机单进程原型另实测密文、到期时间、管理摘要及聚合计数的持久化。强制终止并在同地址重启后，未到期链接继续可用。写入失败可重试，确认撤回后再次重启也无法通过该链接下载。启动时先清除停机期间到期的记录。试验包含收件端的停机重试、手机使用原管理凭证，以及实际 PDF 和库文件的独立核对。正式决策仍需确定服务存储及备份规则。正式验收还需覆盖多个服务节点及授权库本身的恢复。 [持久化试验与适用范围](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-durable-expiry/2026-12-06/README.md>)

丢失发布响应的候选处理已补验。确认后先为该稿保留短时编号。第一次保存密文时同时消耗该编号，并固定有效期。同一编号的相同稿件重试返回原链接。保留本机会话信息时，刷新后可只读核对上次发布。取消或到期后旧上传请求无法再激活。另核对两个并发请求只生成一条记录、空编号到期清理及接收 PDF 逐字节一致。该候选与单进程存储证据供正式协议评审。 [发布确认丢失与重试复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-idempotent-publish/2026-12-06/README.md>)

备份复验显示，回滚旧单库会重新提供已撤回的稿件。候选把当前授权与密文分开保存，密文备份按当前授权、原期限及密文摘要核对后恢复。缺失密文时仍可撤回对应授权。实测保留了备份后新发出的链接，恢复稿下载与原件一致。方案以能获取同一服务的最新授权为前提。授权库丢失或整体回滚时，正式恢复流程仍需确定可信来源及失效边界。备份留存和清理期限同属本次 Major 决策。 [候选验证及限制](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-backup-recovery/2026-12-06/README.md>)

双进程演练使用同一个环回地址和共享 SQLite 文件。发布进程退出后，另一进程重试返回同一记录。撤回和到期在两个进程均生效。在一个进程保持服务期间，另一个进程从旧密文备份恢复仍有效的稿件。 [两进程复验和收件稿](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-sharing-process-failover/2026-12-06/README.md>)

授权库无法恢复到最新可信状态时，候选先暂停分享，再显式启用空授权库。独立保留的保护记录同时校验授权批次和修订号。演练拒绝了同一批次的过时授权与密文备份，两个仍在运行的旧进程均拒绝读写。启用新库后，原访问地址上的旧链接失效，分享者可重新发送。新链接的手机收件 PDF 与确认稿一致。当前证据适用于保护记录与业务备份分开且仍可信的本机环境。正式决策须确定保护记录也丢失时的恢复来源、多机存储、备份清理与运营责任。 [授权库恢复和旧链接失效复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-share-authority-recovery/2026-12-06/README.md>)

只读分享已在实际编辑器与独立预览的隔离接入中复验。候选继承当前已保存稿和纸面设置，发布者可逐一勾选联系方式。确认后即使其他标签继续修改原稿，收件人仍下载确认时的文件。长条目阻断和撤回均覆盖到实际收件过程。产品评审需要先选定首版运营方式，当前提请在可选自托管、官方托管和暂缓之间裁决。选择运营方式后再确定正式服务域、保留和备份规则及授权库故障处理。 [编辑、确认与收件的完整复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-editor-sharing-handoff/2026-12-06/README.md>)

依据 [F05、F13 与后续路线图](PRD-V2.0-P00.md)、[前端 TRD §5.5、§6.5 与 §14.4](TRD-Frontend-V2.0.md) 和[冻结报告](M0-Contract-Freeze-Report.md)。
