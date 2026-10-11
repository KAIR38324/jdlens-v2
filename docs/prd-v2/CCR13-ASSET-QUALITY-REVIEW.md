# CCR-13 Task5 共用编辑与预览资产独立质量审查

日期：2026-10-11。fresh reviewer：`/root/ccr13_asset_quality_review`，独立于生产作者和 SPEC reviewer。集成负责人为 `/root`。

结论：一次有限风险源码审查及三个独立执行主题符合 Task5 的质量要求；未发现需要返修的 A 或新增 B。本报告是独立质量意见，不作集成 PASS / REVIEWED、合并或完整 AS 验收裁决。仅报告提交后 clean STOP，交 root 继续真实浏览器与 PDF 验收。

## 身份、权威与写域

- 唯一工作树：`C:/Users/KAIR/.codex/worktrees/ccr13-asset-quality/JDLENS-V2`；分支：`codex/review-ccr13-asset-quality`。
- root 组合最新 main `8fb381a`、精确作者 `e975a2cc8c6994b42433540ce6aac628ab7b2b43` 与最终 SPEC 报告 `c93e418` 后，本树实际受测 HEAD 为 **`d9d0416cab939d0d43904d9e70749e28256c5b04`**。首次 Git、identity 和主题补跑后的 Git 均保持此 HEAD，报告前 status 显式为空。
- 作者生产/自有测试最后 HEAD 为 `f41661729fda0d927200dd8b34c79707b088a355`；最终 `e975a2c` 仅追加交付报告。本树 apps/packages/scripts/锁及根配置对精确 e975 候选零 diff。报告 commit 是后续文档提交，不混作上述受测 HEAD。
- 已全文读取本树 AGENTS、AI-PROJECT-HOST-HANDBOOK、INTEGRATION-STATE、原 PRD/Frontend TRD/M0 冻结报告、批准 RESUME-ASSEMBLY-PRD/CCR13、完整 Task5 实施及 QUALITY 提示词、作者交付及最终 SPEC 报告。root 本次明确派工覆盖提示词 PREPARED 和 state 中较早的未派工状态；没有据此改运营记录。
- Tasks1–4 的独立接受结论保持关闭。未重启前置阶段或 SPEC 六组矩阵；未读取旧 JDLENS。没有生产修复或自裁自己发现的修复。
- 写入仅本报告与 ignored `temp/ccr13-asset-quality/`。未修改生产、旧测试/断言、契约、锁、配置、main、其他树、状态/手册；未启动服务/browser、merge/push 或 Task6。

## 有限风险源码审查

已读取18个生产/自有测试路径的变化与直接高风险实现；完整候选源差异保留为 `reviewed-source.diff`。本轮重点是写入归属、历史独立、失败反馈和命令别名，不重新展开模板算法或全项目审查。

| 代码位置 | 检查结果 |
| --- | --- |
| `apps/web/app/app/resumes/_lib/resume-asset.ts:7/26` | 实际 collection 命中产生 master/variant/custom 判别，两个派生类型共有的 parentResumeId 不用于猜类型。对应实体版本通过生成 schema 校验后 clone；没有把派生资产断言为 Resume。公共内容/排版使用生成 Pick。 |
| `resume-asset.ts:36` | 保存本资产 ID、真实 collection 和草稿 revision；母版单独计算 completeness。两派生类型严格校验各自 schema，保留额外历史字段；未新建资产来模拟保存，也不回写来源。 |
| `packages/domain/src/commands.ts:49/57/64/82/132/200`；Web `edit/_lib/paths.ts:23` | 栈在 execute/undo/redo 输入输出 clone；字段旧/新值在创建或 apply 捕获时 clone。泛型携带实际完整 T。可编辑根和数组索引限制阻止写 provenance/prototype；非法 apply 不入 undo 栈。旧 direct template.apply 的正文引用语义保留，栈边界提供隔离。 |
| Web `edit/_lib/commands-ext.ts:33/54/68/93/118` 及 OutlinePanel/SectionPanels/SectionPanelsRS2 | 获批兼容闭集按可见栏目操作并撤销回原 sectionOrder；条目/自定义小节恢复实际原数组、optional 缺省、hidden/order。必要调用接口继续携带完整资产。renderer、十五模板及 PDF 算法没有修改。 |
| `edit/_components/EditorClient.tsx:133/141/154/156/176/302/313` | 成功保存途中继续输入时只承接 CAS revision/updatedAt；失败/冲突不显示已保存且保留草稿，conflict 停止 debounce重复写。重载采用存储版本并清栈；显式副本仍写真实 collection。未因来源母版更新触发当前派生正文替换。原未保存离开保护仍在。 |
| `preview/_components/PreviewClient.tsx:73/113/184/214/228`；`resume-asset.ts:69` | 同一 asset 内容进入原 render/PDF 链；真实 Variant 才查询真实 JD。派生导出记录 fresh read 后 CAS，记录失败与 PDF 生成/下载失败分开显示。母版无正式 exportHistory，未伪造字段。这部分为源码审查及既有证据核对，未冒称本轮真实下载。 |

## 三个独立公开调用主题

实际命令从本树根执行：

`pnpm --filter @jdlens/api exec tsx ../../temp/ccr13-asset-quality/probes.mts`

api filter 仅借用已安装 tsx 运行时，没有 API/网络/服务调用。脚本显式用 `import.meta.url` 定位本树根，先安装锁定 fake-indexeddb，再调用真实 Dexie BusinessGateway、公开 asset adapter 和命令。新合成输入使用正式旧2.0母版/JD fixture 结构，独立分配 ID、两工作条目与旧 Variant 的非空历史信息；两个 Custom 由公开 draft/configure/validate/commit 实际创建。未导入或执行作者新测试、SPEC探针作为本轮独立输入。

| 主题 | 输入和实际输出 |
| --- | --- |
| Q1 来源更新后已加载 Custom 与后续人工编辑 | 同一母版下旧 Variant 与两 Custom 独立加载。先保存母版简介/机构变更，已加载及重新读取 Custom 均保持创建后实体；再将 Custom 两工作条目反转并手改机构、简介和 Letter 排版，正确保存到 customResumes。sourceContentSnapshot仍保留原“创建时机构甲”，现正文可不同；selection/direction/creation/source revision/task/result/export等历史逐字段相等，历史 hash前后均`6520ecf7bc8f8e9230fac8e9e4e941e20a8e02314dd38809780fada793797a6b`。另 Custom、旧 Variant、更新后的母版逐实体零写。再独立改旧 Variant 简介，仅它的 resumeVariants行变化，生成/审核/JD/标签/导出历史保持；三类各自revision从1到2，两派生不含completeness且正式 schema合法。 |
| Q2 写失败、陈旧 CAS 与明确重载 | 对 Custom revision2 草稿，通过 update边界注入一次写前 QuotaExceededError：真实 saveResumeAsset拒绝，原草稿与存储实体均保持。另一真实 gateway实例先写赢者为revision3，输家同revision2两次保存均返回conflict，赢者完整实体不变、输家内存草稿不变。公开重新加载取得赢者，再显式改名称保存为revision4，保留赢者正文及全部历史；另一Custom仍零写。此为同realm两gateway程序竞争及一次写前故障，不是原生浏览器跨标签或真实配额耗尽实证。 |
| Q3 命令输入、输出与历史别名 | 对实际完整Custom和旧Variant，执行Web field值捕获、template、hidden三步栈；改变调用者旧/新数组、原输入正文及原输入历史，不污染执行返回值。第二步后改变早先返回对象的正文/selection或accepted IDs，不污染后一步状态。逐步undo回完整原实体，redo回完整最终态，身份和来源历史hash保持、meta/content引用独立。尝试`/creationMeta/method`被公开field命令拒绝且不入undo栈；命令没有持久化或改变gateway读取实体。 |

只有上述三个主题，不以循环、路径数、assert数量或补跑次数增加案例数。有限输入/输出原件在 `probes-rerun-records.json`，结构化主题输出在 `probes-rerun-results.json`，录入主题结果时 clone。

首次实际命令 exit1 / 3.354s：自有locator遗漏正式`kind:"item"`，setup在configure时报`Invalid ResumeAssemblyItemLocator`；`probes-first-results.json`明确`results=[]`，三个主题尚未开始。尾部pnpm的“tsx not found”是包装器提示，tsx已启动并有真实生产栈。没有生产缺陷声明。首源码/log/.exit保全；只加入kind并另设输出文件名，同三主题补跑exit0 / 3.030s。`evidence-summary.mjs`实际exit0精确核首次→补跑只有这几处装置改动，没有改生产或覆盖首原件。

## 身份核证、原件与门禁边界

`node temp/ccr13-asset-quality/identity.mjs` 本树实际native exit0。它只读root候选前oracle并在本树重新计算SHA，不把报告路径存在当作通过：

- oracle：`C:/Users/KAIR/.codex/worktrees/ccr13-asset-review/JDLENS-V2/temp/ccr13-asset-review/baseline-before.json`，实际SHA256为`1cc0a628df924852513c7327f59ce9c26e0d3b757c702c6bbe4cab9c843f6486`。
- 157旧test/support原件与27 renderer/PDF/template路径实际SHA全部相等，different均0。它们是保护路径数，不是执行测试案例数；旧断言没有改/删/skip。
- 冻结contracts tree仍为`a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`；本树生产对作者精确e975零diff。root/Next/package配置、client/local-data/API/UI/mock、锁及生成工件没有本轮变更。
- `git diff --check`为0；identity JSON和evidence-manifest显式记录报告前空status，未使用空管道冒充不存在的收据。

作者八受影响包gate、SPEC八gate和root精确045f33b契约84.471s→无cache全仓469.881s→身份exit0是上游证据，记录在各交付/规格报告及root原始目录；本树没有重复运行或计入本轮独立主题。由于本树只新增review报告/ignored探针、生产对精确候选零diff，有限风险主题已实际执行，本轮没有再跑整包typecheck/build或Next build。domain/web没有独立test:contract script，不虚报执行。

所有本轮原始证据在ignored `temp/ccr13-asset-quality/`；`evidence-manifest.json`保存逐文件SHA、真实native退出码、精确HEAD及显式status。关键原件SHA256如下：

| 原件 | SHA256 |
| --- | --- |
| probes-first-source.mts | `005ad8fc8cff912f664cc58845b7c3b3bd582266cab23a1723e4506fc596f8f1` |
| probes-first.log | `46be1c88dfb40c9d0e185ad2b0ce6de6406d58d5dbf7a82382dd944d07a4442c` |
| probes-rerun-source.mts | `8ca40fafed1a3bbfe512bea344e6a26b526837dca1c9acb682a25e36211a305e` |
| probes-rerun-results.json | `e33a700b7e522ee8dd39f8d4c64cc982bf1905b386b904f36a77762eb6742df6` |
| probes-rerun-records.json | `6f591e3216bd2f4f6e86022aca6480d85269d5a3c3866bb24a0bdbce8ac09b29` |
| identity-first.json | `af983671a2b598aa0951942821e4997b4b1b13f29a71046f5df14cc328881b7d` |
| reviewed-source.diff | `a259c18577a078c6e2d1a5f6f21c0573c84c516785c34ef54aa325b20b1bcbd4` |

## 分级与停止

A登记：0。B登记：0。有限输入没有复现集合错误归属、数据覆盖/损坏、历史回写、命令别名或核心保存失败的生产证据；不扩展无限fuzz、来源事务审查、词表或已关闭矩阵。

NOT RUN：真实浏览器/原生跨标签IndexedDB、三视口/axe/键盘视觉、真实PDF下载/多页文字/纸张/分页/视觉、真实API13/Provider/Key、完整AS01–20、root或main门禁。作者Preview测试生成/下载是mock，本轮不以程序调用代替真实PDF验收。没有merge/push/部署/Release或Task6。root已明确授权最终只stage/Conventional commit本报告；commit后核clean、生产零diff及diff-check，STOP并交精确commit与证据。

## Task5-A01 定向独立 QUALITY 续审（2026-10-11）

root 明确续派覆盖此前 STOP，本节只审 A01 一行测量修复及直接持久化风险。此前三独立主题保持 closed，原全文及原证据未改；追加前本报告 SHA256 为 `a5b7e08458cf31207e7404cdee1d6bf6520a1cb158bd714454a24113c711047e`。A01 实际浏览器/PDF 裁决仍由 root 完成，本报告不关闭 A01、不记录集成 PASS / REVIEWED。

本轮独占同一 QUALITY 树/分支，精确 clean tested HEAD 为 `4970eda12fb37f79af278dc550135889f268bfb0`（root 组合 main `f5c7dd4`、最终作者 `83afeb987532977f28d9c6177783632be087c77f`、最终 SPEC `6a1a73a3766ad81170ef6a73acce94f26a8acc3c`）。实际生产对最终作者零 diff；作者唯一生产返修在 `c01396c01ae33132e8eca8a70b0cf8ceda1b00b2`。已恢复读取本树 AGENTS/INTEGRATION-STATE、原 QUALITY/implementation prompt、作者及 SPEC 新 A01 节，并只读最新主仓 `CCR13-ASSET-INTEGRATION-REVIEW.md`。权威 PRD/Frontend TRD/M0 冻结报告及批准 RESUME-ASSEMBLY PRD/CCR 已在初次审查全文读取；未重启 Tasks1–4 或扩展原三主题。

### 有限源码结论

- `PreviewClient.tsx:431` 只为既有 `ZoomedSheets` 调用补 `measurementScale={1}`。本树实际移除这一精确参数后，PreviewClient 全文等于 `e975a2cc8c6994b42433540ce6aac628ab7b2b43` 原件；生产 SHA256 为 `4ba8e8f3daef2911a16fa29e5a8551c33f2e2558e3d293eb32621640beb22dac`。相对 e975 的 source 路径只新增作者 `asset-preview-scale.test.tsx` 和这一 PreviewClient 行。
- `ZoomedSheets.tsx:46–50` 使用 `(measurementScale ?? scale) / scale` 设置 `--jdlens-zoom-unscale`；现有 `globals.css:189` 仅对 `.pp-measure` 隐藏树反缩放。该属性不传 gateway、不改 render model、正文、presentation 或 provenance；视觉 scale 保留原值。纸张和 zoom 控制仍是 PreviewClient `:304/:348` 的本地 state setter。
- 导出 `PreviewClient.tsx:223–231` 仍先生成/下载，再调用 `recordResumeAssetExport`。`resume-asset.ts:69–76` 按资产实际集合 fresh get 当前实体，只追加 history，再沿原 `saveResumeAsset` CAS；本次未修改旧 model/density/export 记录路径、renderer/PDF/模板/共享纸张算法。

### 一项真实组件与 gateway 阴性

ignored 原件位于 `temp/ccr13-asset-quality/a01/`。自编一项有限测试运行真实 PreviewClient → ZoomedSheets → PaginatedPaper、正式 `custom-facts.json` 和两个真实 BusinessGateway/fake-indexeddb 连接；未导入作者/SPEC 测试或复制其几何矩阵。只 mock next 的 id/runtime 接线及 PDF 生成/下载，在生成 Promise 中设置暂停边界，不模拟 gateway get/update 或 asset 记录函数，不声称生成真实 PDF。

输入与实际结果保全在 `component-rerun-results.json`（含全实体，而非只看标题/计数）：

1. 正式 Custom fixture 的 template 改为 inkline-ats，原持久纸张 A4，真实 create 得 revision 1。打开后临时选 Letter，按 150%→实际大小→适宽；组件 gateway update 调用 0 次，读取完整实体与初载逐字段相等。
2. 点击实际导出对话框按钮，生成端收到 Letter model，但在 PDF Promise 未完成时仍 update 0 次。另一连接以 expected revision 1 保存摘要 `另一标签在 PDF 生成期间保存的正文 A01 concurrent winner`，实际得到 revision 2。
3. 释放生成 Promise 后，组件只调用一次 `customResumes` update，CAS expected revision **2**，最终 revision **3**。当前正文与赢家完整 content 相等，持久 presentation 仍原 A4，sourceContentSnapshot、creationMeta、selection、parentResumeId、sourceResumeVersion 全相等；只新增一项 pdf exportHistory，下载 mock 调用一次，无记录失败提示。临时 Letter/zoom 未回写实体，异步晚到导出未用初载正文覆盖新正文。

首次 `component-first` 是 Windows 绝对 include 的反斜杠装置错误，Vitest 原生 exit **1**、**0 tests**，未执行生产主题，也未产生结果实体原件。首源/config/log/exit/before 身份保全；仅把 ignored config 的根路径规范为正斜杠，另名保存 rerun。first/rerun 测试源 SHA 相同，输入与断言没有改变，重跑仍只算 **1 项**有限主题。

| 本树真实命令/原件 | 原生 exit | 实际结果 |
| --- | --- | --- |
| `pnpm --filter @jdlens/web exec vitest run --config ../../temp/ccr13-asset-quality/a01/vitest.config.mts` / component-first | 1 | include 装置失败，0 tests |
| 同一命令 / component-rerun | 0 | 1 file / 1 test，9.01s |
| `node.exe temp/ccr13-asset-quality/a01/identity.mjs` / identity-first | 0 | 精确 HEAD/clean、来源/旧路径/契约身份均实际断言通过 |

本轮没有重复 SPEC 三类 zoom 几何/撤参矩阵、作者五定向项、整包八 gate、全仓或 Next build。root 已提供新候选 contracts 120.961s→无 cache 全仓 467.005s→identity 原生 0 的完成收据；这是上游执行，未算本树新增用例。本轮真实组件执行与既有源码身份足以支持上述有限质量结论，未另作类型断言替代运行。

### 身份、证据与范围结论

本树实际读取 root 前候选 oracle，SHA256 仍为 `1cc0a628df924852513c7327f59ce9c26e0d3b757c702c6bbe4cab9c843f6486`；重新计算 **157 旧测试/support 路径**与 **27 renderer/PDF/模板路径**逐个 SHA 全同。这些是路径数，不是案例数。contract tree 仍 `a289d77a3dae28e11ba0c3f4c4360fe66dbdf728`，对最终作者83afeb9 source 零 diff，移除唯一新参数后 PreviewClient 对 e975 全文零 diff；`identity-first.json` 保留完整路径/原 SHA/实际 SHA，`source-diff-e975.patch` 保存实际 source diff。

`evidence-manifest.json` 保全本次原件逐文件 SHA、native exit 与身份。关键 SHA256：

| 原件 | SHA256 |
| --- | --- |
| component-first-source.tsx / component-rerun-source.tsx | `cb3d377b8062805d5c391c9e26eddd00f3836093279741dc40b3f537983ec312` |
| config-first-source.mts | `e5013bea45cc90751054f8214c6f320a1567a8dee91e517dbf62d3749d75de7a` |
| component-first.log | `deb62112390ebcfcaf386a081f536ae3c29e00756cf98e5d8b7a5f61cd117b07` |
| config-rerun-source.mts | `98a51b8be1e58c8225466a3274e833245b3ede8421423a173eb7c451a0caa0f8` |
| component-rerun.log | `2d546fa6c5071105bd15a859d64f00f651a3be3c72d02233314cef1573abab29` |
| component-rerun-results.json | `c2ba1a303e8d389cac42d8ec514c5381024e109e616554f14982ee8cf7895061` |
| identity-first.json | `fdb09042dfffd57b39b8c191e20bfd38874f64583a0c6fd060296929cd43f62d` |
| source-diff-e975.patch | `78e1fca369255435a795f8ff9636473076e628f962e59547882c90e8b3010026` |

本轮新 A 登记 **0**、B 登记 **0**。上述有限输入没有持久化/并发正文覆盖的 red；首装置失败不算生产缺陷。没有生产修复、旧断言/契约/锁/状态/手册修改，没有服务/browser、merge/push、Task6。真实浏览器三视口、实际 A4/Letter PDF 页数/内容/视觉与 root/main gate 不由本轮代替；**A01 仍待 root 实际验收裁决**。仅追加并 commit 自有报告，核 clean/source 零 diff/diff-check 后 STOP。
