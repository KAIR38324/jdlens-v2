# 简历逐条显隐契约草案

2026-12-03 · 待产品裁决。适用母版、岗位定向稿和自定义简历。

## 产品裁决

工作、项目、教育、技能、证书、奖项、语言和自定义小节的每个条目都可以独立隐藏或恢复。隐藏后，编辑器仍显示原条目和隐藏状态。纸面、版式检查、校样文字和 PDF 只使用可见条目。即使某个栏目下的所有条目都隐藏，用户仍能打开该栏并恢复任意条目。

显隐只影响当前稿。备份保存完整事实和显隐状态。旧档的条目默认可见，原有栏目显隐继续生效。复制条目继承显隐，删除和恢复可随一次撤销同时恢复条目及其状态。默认组装选择可见条目，用户可在组装界面显式选择任意条目。确认新稿包含哪些内容时，以本次选择为准。

## 契约候选

候选采用独立的本地版本 `2.3.0`。在版式中增加可选 `hiddenEntries`，直接引用冻结 2.1 的 `ResumeAssemblyItemLocator`。内置栏目用 `category + itemId` 定位，自定义小节用 `category + sectionId + itemId` 定位。摘要沿用栏目显隐。候选上限 3480 由七个内置栏目上限和 `30 × 100` 个自定义条目推导。没有隐藏条目时省略该属性。

```json
{
  "hiddenEntries": [
    { "kind": "item", "category": "work", "itemId": "13000000-0000-4000-8000-000000000081" },
    { "kind": "item", "category": "customSections", "sectionId": "13000000-0000-4000-8000-000000000094", "itemId": "13000000-0000-4000-8000-000000000081" }
  ]
}
```

每个引用必须在当前稿的对应栏目中恰好解析到一个条目。领域写入校验拒绝重复引用、悬挂引用及栏目内歧义。操作前确认引用仍解析到原条目。数组顺序用于存储和备份的确定性，拖动条目不会改写其显隐引用。实际数据中的历史歧义应当报告到可操作的行或栏目，保持草稿可编辑。使用者先处理歧义再对该行设置显隐。

现有 `hiddenSections` 的成员是栏目 ID。`appearance` 的值是样式标量。候选采用独立生成的版本登记、严格 Schema、编译验证器、fixtures、冻结清单和审批收据。2.0、2.1 和 CCR-15 本地 2.2 的冻结文件继续用各自登记的版本和校验器。2.1 生命周期绑定总清单和脚本目录的精确内容，新增本地契约及其工具应使用单独目录。HTTP 继续使用 2.0 和 2.1。

## 存储与入口

| 路径 | 实现及验收要求 |
| --- | --- |
| 编辑与恢复 | 入口沿用条目操作菜单和编辑状态提示。隐藏前若纸面选中该条目，编辑焦点留在原条目，纸面选区随之解除。恢复后定位到折行或迁页后的真实位置。显隐、复制、删除及撤销仅用一次草稿命令，并用已有修订号原子保存。 |
| 模板、纸面、校样、PDF | 在公共版式模型建立可见条目的顺序，保留到原内容条目的映射。所有模板及 PDF 后备绘制器读取该模型。统计带、分页或内容检查仅读取可见数据。每次显隐变更使先前的布局和 PDF 缓存失效，下载前等待当前草稿的纸面就绪。 |
| 三类实体 | 第一次持久化条目显隐时升级该条简历的实体格式和 revision。既有 `2.0.0`、`2.1.0` 档案用原版本校验器读取。新实体的复制、副本、导出记录或旧版本恢复都应走确切的实体版本校验。旧稿首次应用新版时保留稳定 ID。 |
| 组装草稿与 API | 2.3 母版进入组装任务时，以 `formatVersion`、`source.sourceSchemaVersion`、`sourceContentSnapshot` 和 `sourcePresentationSnapshot` 保存实际来源。已有任务继续按原格式读取。API-13 用冻结的 2.1 事实快照，沿用同一来源 ID 和修订号，并保留原事实路径与请求内快照路径的映射。默认建议只发送允许使用的可见事实。用户明确选择隐藏条目时，该事实才进入本次组装。生成的新稿按实际选择建立自己的版式。 |
| 投递历史 | `Application.customResumeSnapshot.resume` 是完整实体。需要截取新版定制稿的投递记录与对应关系在同一事务内升级，保留 `assetId`、截取时间、显隐及事实。删除活资产后的历史仍能在新版读取。 |
| 命名版本与恢复 | 2.2 的命名版和「恢复前」自动记录保留原实体版本、记录 ID、所属简历、时间、正文和版式。捕获 2.3 稿件时保存 2.3 的历史记录及完整显隐状态。回到旧历史时旧快照没有逐条显隐设置，仍按旧版栏目显隐呈现。写入恢复结果时，在同一事务保存恢复前的新版快照。 |
| 备份和回退 | 完整备份使用 2.3，含当前稿件、有关投递快照、2.2 及 2.3 历史。新旧实体同包时按各自版本校验，核验完整归档后再计划冲突和原子写入。首次启用前，将当前可由旧版读回的 2.2 整库包保存并核对。尚未启用命名历史的资料库用 2.1 包作为恢复点。回旧版时恢复该时间点的备份，切换后的最新正文和显隐历史留在新版。单份可编辑文件也应保留新版显隐。 |

提高 Dexie 库版本号本身不足以隔离旧客户端。合成库从原生 IndexedDB 20 升为 30 后，同一旧 `BusinessDatabase` 类仍能打开并读取测试记录。当前资产库缩略图也直接读取业务表中的内容和版式。升级方案因此需要单独的数据域或经实测有等效读写隔离的做法。正式候选须在旧安装版和新版间验证完整的隔离、迁移与恢复，且将迁移前数据作为明确的恢复点供用户使用。 [旧库重开探针](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-section-visibility/2026-12-03/database-downgrade-probe.json>)

Chromium 原型在独立资料上复制并核对 15 个业务表。源库清理和指针登记后注入失败，整笔原生 IndexedDB 事务回退。重试后，生产 2.2 应用重开导出空库，恢复切换前的 2.2 包就能打开同一稿件及两种历史。新版原型库里的隐藏条目和恢复前记录仍保留。该检查覆盖迁移结构和 2.2 回退界面，兼容 Windows 安装版及正式 2.3 的清空、并发和中断恢复随后验收。 [原生资料库探针](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-visibility/2026-12-03/contract-review/visibility-native-rollback.json>)

## 回到旧版后继续编辑的候选

启用前核验的 2.2 整库继续作为回退恢复点。可额外从最新母版、定向稿或自定义稿生成一份旧版兼容副本。副本使用新的独立母版 ID，按冻结的 2.1 单份文件导出。内容以当前稿的纸面可见范围为准，保留旧版可表达的模板、纸型和样式，进入旧版后使用自动排版。2.3 整库仍完整保存原稿的来源、手工分页、文字格式和历史。旧版后续编辑归该副本。此补充路径待产品裁决。

逐条显隐和栏目显隐须在兼容副本的正文中落实。只删新增版式字段的 2.1 文件通过旧版核验后，旧版 PDF 重新显示了五处隐藏探针文字。按可见范围生成的三份兼容文件均在生产 2.2 Web 界面完成先检查、再导入、再编辑和刷新。恢复点原有的母版、定向稿、自定义稿、岗位、投递和历史记录逐项核对。A4、Letter 共 15 页的三个实际 PDF 同时保留新版及旧版的改动，并省略隐藏文字。另在 390 px 触控模拟恢复完整 2.3 包，三份原稿及三条命名版本均可读，恢复显示后原分页点与粗体链接重新出现在下载稿。 [回退往返](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visible-downgrade/2026-12-06/README.md>) · [实际 PDF 核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visible-downgrade/2026-12-06/old-independent-pdfs.json>)

Windows 客户端补验使用已验收的 2.2 生产运行资源，2.3 切换由隔离候选驱动。切换失败整体回滚，两次强制终止并重开后保留候选库及指针。旧版空库和非空库均拒收完整 2.3 包。实测恢复切换前的 2.2 整库，三类兼容副本均可继续编辑和刷新。三份实际 PDF 共 15 页保留最新可见内容和旧版新增修改，且省略隐藏内容。原稿和七条新旧历史在候选目标保持原值。该证据供回退方案及正式契约评审。 [Windows 往返与文件核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-local23-windows-rollback/2026-12-06/README.md>)

## 证据与冻结前门禁

早期探针完成 33 项结构检查。CCR-15 冻结后，依据当前契约树 `21f27bd6ab0cf9e6463c4bc1eaf2ca9717c27b79` 重新生成 2.3 候选。九份 Schema、生成类型和浏览器静态校验器共 20 个工件，两次输出哈希一致，类型检查通过。候选清单 SHA256 为 `3f637a56821cba19f167921095e276af3e3c8594eb212a7701d4cf2c0a2bd502`。 [生成清单](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-visibility/2026-12-03/contract-review/visibility-candidate/candidate-manifest.json>) · [重生成核验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-visibility/2026-12-03/contract-review/visibility-generation-replay.log>)

以虚构资料运行 19 项隔离验证。真实 2.2 导出里的两份命名记录和一份「恢复前」记录在混合包里保持原始内容及 ID。当前 2.2 读包入口拒绝 2.3 包，也拒绝重新签校验值后标作 2.2 的包，原始 2.0、2.1、2.2 同时可读。实际 API-13 请求入口接受投影后的 2.1 事实和路径，拒绝带本地 2.3 来源标记的请求。将候选可见内容送入现有模型及矢量 PDF 后备绘制器，独立提取 A4 和 Letter 的四页文字，确认只移除指定隐藏项及空栏目，同 ID 的其他栏目和自定义小节条目仍呈现。正式实现须验收编辑器、纸面、校样、正式下载路径和跨客户端回退。 [兼容与版本核对](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-visibility/2026-12-03/contract-review/visibility-candidate-verification.json>) · [PDF 核查](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-entry-visibility/2026-12-03/contract-review/visibility-independent-pdf.log>)

联合演练在同一工作栏目保留两个分页点。隐藏其中一条时，原始条目和分页点仍随版本及整库包保留。恢复旧版与恢复前版本时，显隐和实际分页均回到对应稿。备份导入到独立资料库后，手机 Letter 和桌面共用同一份纸页分配。同 ID 的项目和另一自定义小节保留。候选校验额外拒绝放错栏目的分页点、同栏目歧义和重复的页或栏目分配。 [联合演练](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-and-layout/2026-12-03/README.md>) · [旧版读包与引用校验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-and-layout/2026-12-03/combined-original-reader.json>)

12 月 5 日补齐单份可编辑文件的隔离候选。沿用归档清单和哈希，2.3 文件使用 `source: "resume-file"` 表达用途。候选检查单一主稿及必需来源，历史随整库包迁移。母版、定向稿和自定义稿在独立库导入后保留全部逐条显隐、两处分页点及适用的来源。定向稿末步写入失败时，母版与岗位一起回退。当前生产读包器拒绝三份新文件及重算哈希后错误标为 2.1 的文件。候选在 390 px 触控模拟中离线接收了两种旧格式。 [方案与复验](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-single-file/2026-12-05/README.md>) · [精确候选 Schema](<C:/Users/KAIR/.jdlens-local-test/reviews/2026-12-02-reactive-resume-editor/workspace-visibility-layout-single-file/2026-12-05/candidate/EditableResumeFile.schema.json>)

1. 构造相同 `itemId` 跨栏目、同栏目重复、未知目标、重复隐藏引用、已隐藏最后一项、旧稿及超长续页。验证隐藏内容消失，无关联条目误隐，并能撤销。
2. 从实时编辑、独立预览、试穿、校样、PDF 下载各走真实路径。覆盖桌面、390 px 触控和键盘。A4 与 Letter 下载文件用独立工具核对文字、页码、统计及字段定位。隐去的虚构探针文字须从文本和可选层同时消失。
3. 验证实体升级、历史快照、原包恢复、新旧同包、未知版本、旧软件打开新版资料、备份损坏和恢复回滚。覆盖启用前关闭窗口、其他窗口写入、清空全部本机资料及切换中断后重开。失败路径要求原资料和有效显隐状态完整。
4. 以原有冻结校验、候选精确哈希、独立复审、包级检查和整仓门禁确认正式候选。产品裁决与精确契约批准分别记录。局部格式、手工分页、命名历史、单份编辑文件与分享按各自决策处理。

[产品决策请求](RESUME-EDITOR-DECISION-REQUEST.md) · [PRD F05、F13](PRD-V2.0-P00.md) · [前端 TRD](TRD-Frontend-V2.0.md) · [冻结规则](M0-Contract-Freeze-Report.md)
