# CCR-15 简历命名历史与恢复

2026-12-03 · 产品及集成批准。适用母版、岗位定向稿和自定义简历。

## 批准的本地 2.2 契约

评审清单 SHA-256 为 `851ad66397ed67b0af8315789060ffc6831c4c580947bbda6d0da2c603232507`。清单绑定两份候选 Schema、生成的 TypeScript 类型、可在浏览器运行的独立验证器及现行冻结来源。两次生成字节一致，生成类型通过 TypeScript 检查。冻结的 2.0 和 2.1 纸面及元数据引用图中四份结构逐一相同，候选允许历史快照引用两个原版本。批准范围限定为本地历史扩展及其生成、存储、备份和界面接入。 [候选清单](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/candidate/manifest.json>) · [两次生成验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/candidate-determinism.json>)

- 新增 `ResumeVersion`，保存唯一版本 ID、当前稿的集合与 ID、捕获时修订号、正文、版式及其原格式。命名版有名称，恢复前自动留存记录由界面显示日期。三类资产按原 Schema 读取，历史快照不包含简历文件、账户配置或临时任务。
- 新增 2.2 整库 ZIP，包含原 11 个业务集合及 `resumeVersions`。清单和实体文件均校验，逐集合的计数和哈希须匹配。原 2.0、2.1 ZIP 先按各自的规则验签、校验结构和依赖，再在恢复视图中视为零条历史。新版提供整库备份和用于旧版回退的当前资料备份。
- 合并先在界面列明新增历史和因保留本机稿而跳过的历史。没有本机冲突或已选择使用备份稿的归属可导入对应历史。用户选择保留内容不同的本机稿时，该归属的新增备份历史仍留在 ZIP。现有相同历史只保留一份。同一版本 ID 对应不同记录时停止，等待用户处理。正式实现应核对完整资料及版本内容并在同一个事务提交归属、历史与索引。
- 候选对原 HTTP 能力、AI 请求、现行 2.0 和 2.1 实体及其审批收据的影响为零。2.2 ZIP 对旧版读器不兼容，这是按版本提示回退的行为。精确契约批准后进入本地实现，生产启用还需要实际客户端升级、回退和浏览器流程验收。

实际生成的验证器通过 20 组定向核对，含旧包签名、三类资产、归属错绑、重复版本、非法计数、篡改和资源上限。以随 alpha.2 资源运行 Electron 时生成的实际试验档复核，2.2 包带回四条历史，配套 2.1 兼容包包含同一批最新稿。同一试验档另通过 7 项只读合并计划验证，包括保留不同的本机稿、同修订号再次替换及用旧包替换时的历史删除计数。 [候选验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/candidate-verification.json>) · [合并计划验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/ccr15-review/candidate-merge-policy.json>)

首次使用命名历史或恢复带历史的备份时，明确启用新版资料库。切换前先导出旧版可读的 2.1 ZIP，重新选择已保存的文件，核对完整性和当前库指纹后再切换。切换完成后，旧客户端直接打开会看到空资料库。退回旧版时，可恢复新版导出的最新兼容包继续改稿。含历史的新包用于在新版恢复历史。迁移涉及本机任务草稿，兼容包仅迁移已保存的业务内容。

## 产品裁决

产品负责人于 2026-12-03 回复「批准随整库备份迁移（推荐）」。用户命名版和恢复前自动留存的版本都纳入整库备份。换电脑完成恢复后，可以查看旧稿、比较和恢复。超出容量时，保留已有版本并提示管理。当恢复前的版本无法保存时，当前稿继续可用，恢复操作终止。正式启用取决于下列契约及迁移门禁。

产品负责人同日回复「批准按需启用与回退（推荐）」。集成负责人批准上述评审清单绑定的两份 Schema 作为本地扩展，纳入生成、迁移与验收。生产启用及交付取决于正式候选的验收结果。

从编辑器显示当前简历名称的位置打开「版本历史」。保存命名版前等当前稿成功保存，名称随该版本显示。出现保存冲突或校验失败时，继续提供草稿另存入口，解决后再保存命名版。打开历史不会切换当前稿。桌面可用足够宽度查看历史版和当前稿，手机可在同一视图切换。比较复用正式纸面，按照历史保存的纸型、模板和版式渲染，具体差异可导航到相应栏目。

双稿对照已在保存冲突弹窗使用，读取两套冻结正文和版式，复用实际分页。已验证桌面并排显示、手机切换、按条目定位、隐藏内容的纸面提示及比较后底稿发生变化时的再次确认。命名历史的入口、列表、版本读取与恢复事务待正式候选接入。 [桌面对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-comparison/2026-12-03/verified-production-browser/editor-restore-conflict-a--ea042--replaced-by-an-open-editor-chromium/same-revision-conflict.png>) · [320 px 触控对照](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-comparison/2026-12-03/verified-production-browser/editor-restore-conflict-to-bac7f--editing-its-restored-paper-chromium/narrow-paper-comparison.png>) · [最终生产构建复测](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-paper-comparison/2026-12-03/verified-production-browser.log>)

用户确认后恢复选定历史版的正文和已应用版式。草案沿用当前稿的资产名称、语言和身份，母版派生关系、定向岗位、生成凭据及既有导出记录也随当前稿保留。恢复会新增一份带时间的「恢复前」版本，历史列表仍可打开刚恢复的命名版。载入后可以接着改稿、试穿或下载。用户可单独删除历史并确认影响，整份简历归档时可随资产找回历史。删除整份简历时，界面展示随资产删除的本地历史数量，并沿用资料依赖和可撤销删除的规则。

## 本地数据与写入

| 范围 | 候选行为 |
| --- | --- |
| 历史记录 | 增加闭合的本地 `resumeVersions` 集合，记录类型 `ResumeVersion`。复用 `EntityMeta` 的 UUID 和时间，原型要求历史记录 `revision` 为 1、`archivedAt` 为 `null`。`owner.collection` 限 `resumes`、`resumeVariants`、`customResumes`，`owner.id` 挂到同集合现存资产。同名标签允许并显示保存时间，列表操作使用版本 ID。 |
| 版本内容 | `kind` 取 `named` 或 `before-restore`。用户命名版含 1 至 200 个字符的 `label`，至少一个非空白字符。自动版本由界面按时间显示。`capturedRevision` 为非负安全整数，`snapshotSchemaVersion` 与 `snapshot.content`、`snapshot.presentation` 被捕获时的版本对应。正文和版式保存后只读。拒绝悬挂归属、同 ID 跨归属恢复及未声明字段。 |
| 恢复事务 | 比较、确认绑定到完整当前实体和所选历史记录。恢复事务重新读取并核对两者，拦截不同正文但修订号和时间均相同的覆盖。按现有合约对目标实体校验，重新计算母版完成度。在同一事务写恢复前版本、新简历修订和搜索索引。任一步失败共同回退，当前草稿保持可用。再次确认须先刷新比较。 |
| 生命周期 | 归档通过资产状态保留历史。资产删除、撤销、清空资料的写操作覆盖相应历史和索引，失败时共同回退。整库恢复目标包含现有或待写的真实资产。当前简历正文及版式以外的派生来源与应用关联由现有业务流程处理。 |
| API | 历史读取、比较、存储、恢复在本地完成，沿用现行 API 白名单。历史条目只携带纸面所需结构。PDF 文件、原始上传、密钥和临时 AI 内容依现有本地资料生命周期管理。 |

精确 CCR 需列明可读取的快照版本及升级方式。保存原有 `2.0.0` 和 `2.1.0` 资产历史时，按对应 Schema 校验。若逐条显隐或其他已批准功能扩展纸面结构，快照跟随它实际捕获的版式版本。跨格式恢复时先构造完整候选并验证，再请求用户确认。遇到不能安全换算的内容，继续保留历史并给出可读的原因。

## 整库备份、容量与客户端迁移

1. 整库备份提议采用专门的包版本，例如 `2.2.0`，为 `resumeVersions` 提供集合计数、归属、成员和校验和。现有 HTTP 版本独立处理。新读器先按原规则验证 `2.0.0` 或 `2.1.0` 包，再按空历史处理。未知包版本、孤立记录、版本字段非法或校验失败在写入前提示。
2. 合并计划按精确内容跳过已有的相同版本。相同版本 ID 但内容或归属不同，暂停受影响的导入并说明冲突。若资料冲突的解决方式为另存，必须绑定新的目标 ID 并明确说明历史归属。全量替换旧包前显示会替换的历史数量。执行前复核整套计划。单份可编辑 ZIP 继续代表一个当前稿及其依赖，历史随整库备份迁移。
3. 现有 ZIP 读器约束为压缩包 64 MiB、单成员 32 MiB、解压总量 128 MiB 及压缩比上限 100。当前清单内嵌实体且另外存实体成员。合成样本的一条历史在清单中占 1040 字节，对应数组成员 1042 字节。正式候选须按包布局和实际写入估算空间，验证恰好可容纳、超限和系统存储不足的情形。达到上限时提示处理历史，恢复仍需原子保护。
4. 建议将历史资料库与原资料库隔离。在首次启用历史或恢复带历史的备份时，先导出并验证旧版可读的回退 ZIP，再把 14 张业务表完整复制到新资料库并验证。在原库的单个事务内核对来源、清除已迁出副本并写入激活指针。源记录有新写入时放弃当前计划。只有提交过激活指针的目标可作为新版资料库。目标库准备后遇到中断，以指针判断重试切换或继续使用原库。迁移控制表只存阶段、目标库标识和校验值。
5. 旧客户端直接重开时仍访问原资料库。切换完成后原库为空，旧端写入和清空作用在本代资料库。新版发现旧库新增资料后，可提供本机检查和导入。拟在回退前导出当前稿件的旧版兼容备份和含历史的整库备份。旧客户端恢复当前兼容备份，即可继续使用切换后更新的稿件。启用前留存的旧包是当前客户端无法再次导出时的恢复点。兼容入口须列出该包的覆盖范围，尤其要说明未完成的本地任务草稿仍在新版资料库。新版清空需要覆盖两代资料库，先持久化清空意图，失败后恢复清空流程，完成前暂停重新启用资料库。

## 已核验与正式验收

候选 Schema 用严格校验和真实 ZIP 读器通过 19 项对照，含三类简历、旧版本先验证后补空历史、孤立版本、重复 ID、ZIP 篡改及容量边界。两版旧 Schema 的正文和版式验证形状一致。既有读器会拒收重新计算过校验和却夹带新集合的 2.1 包，并在尝试写入前拒收候选格式。 [候选 Schema 哈希与包验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/candidate-format-proof.json>) · [旧备份探针](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/proposal-probe.json>)

真实 Chromium 原型注入一次索引约束错误，已执行的历史和资产写入一起回退。成功恢复后，重开库仍可查看恢复前的 Letter 稿，当前稿为 A4，新 revision、派生来源和索引均正确。迁移另外通过 12 项原生 IndexedDB 检查，包括用实际 V2 网关模拟旧客户端写入和清空、目的库写入失败、源库清理失败、切换中断后的重开，以及补做未完成的跨库清空。原型采用隔离资料和虚构记录。安装版与新版用户界面仍需正式验收。 [恢复事务](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/native-proposal-proof.json>) · [隔离迁移与清空](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/native-generation-cutover.json>)

三个同源 Chromium 窗口验证迁移期间以 Web Locks 协调新版访问。另一个窗口在迁移锁内无法进入，持锁窗口关闭后锁释放。只完成准备时，重新进入仍使用原资料库。激活指针提交后关闭窗口，重新进入可接续新版资料库。正式实现要在这些路径上核对所有读写入口和中断后的提示。 [跨窗口验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/native-cross-window-guard.json>)

用已解包的 `2.0.0-alpha.2` Web 生产资源运行实际资料库和数据中心，核对了原运行清单中的 `server.js` 和 `BUILD_ID` 哈希。旧界面导出的 2.1 ZIP 可恢复母版和自定义稿。选取候选 2.2 ZIP 时，点「查看无效原因」会看到版本提示。直接打开已腾空的旧库时，旧界面显示空资料库。迁移确认和降级说明应交代这一行为。 [旧版界面验证](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/alpha2-rollback-ui-proof.json>)

Electron 44.8.0 的开发壳使用现有桌面启动源码和随 alpha.2 交付的 Web/API 资源，关闭在线更新并指定临时资料目录。15 项检查覆盖四次启动、真实 Chromium 持久化分区、跨窗口锁及释放、准备后重启、真实编辑使旧计划失效、切换事务中止、切换后重启、旧界面拒收 2.2、旧界面恢复 2.1 和恢复后再重启。旧版恢复 2.1 后，母版、定向稿及自定义稿均可打开，新版隔离库保留三个历史版本和一条本地组装草稿。部署和安装器验收仍需在正式功能候选上执行。 [桌面切换核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/electron-rollback/desktop-history-rollback.json>) · [旧版实际恢复](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/electron-rollback/desktop-rollback-restored.yaml>)

在同一试验资料上，候选原型继续修改纸型并保存第四个历史版本，导出保留最新稿的 2.1 兼容包和经候选 Schema、依赖与哈希核验的 2.2 整库包。旧桌面从 2.1 包恢复后下载了 Letter PDF，独立提取工具核对了纸型和切换前补写的正文。新版资料库仍有四个历史版本和一条本机组装草稿。Windows 上使用 171 字符的试验资料路径时复现了 IndexedDB 后端存储打开错误，76 字符的临时路径实测可写，本轮正向试验使用较短的路径。 [最新稿回退及完整历史备份](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/electron-rollback/desktop-current-compatible-export.json>) · [实际 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/electron-rollback/desktop-compatible-pdf-proof.json>) · [长路径复现](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-named-history/2026-12-03/electron-rollback/native-data-entry-long.json>)

1. 使用虚构母版、定向稿和自定义稿在桌面及触控视口命名、比较、恢复，再找回恢复前的稿件。检查键盘焦点、不同纸型、超长续页、已隐藏内容、实际 PDF 文本和恢复后的继续编辑。
2. 用两个窗口验证同时恢复、旧标签页写入、相同 revision 与时间、历史版本被删和保存中断。校验记录归属、修订、来源和投递关联，验证故障后无部分写入。
3. 用原包、新旧混合档案、损坏包、碰撞、备份恢复和迁移中断验证正反例。实际在支持的旧版和新版上验证降级、清空、恢复点和切换说明。正式候选需经冻结契约的生成验证、独立复审和整仓门禁。

[产品决策请求](RESUME-EDITOR-DECISION-REQUEST.md) · [产品基线](PRD-V2.0-P00.md) · [前端 TRD](TRD-Frontend-V2.0.md) · [冻结规则](M0-Contract-Freeze-Report.md)

## 本地主线交付

本地存储、数据中心和编辑器的正式实现分别验证了兼容包核验、旧窗口晚写、启用中途失败、从历史恢复时的事务失败、合并冲突以及删除后撤销。Windows 用隔离资料目录实际复测旧运行资源和主线生产运行资源往返。旧版从最新 2.1 兼容包恢复后下载的 PDF 含最新正文，重开新版可查看完整历史。正式浏览器与整仓门禁结果见[集成状态](INTEGRATION-STATE.md#简历编辑器竞品对标)。
