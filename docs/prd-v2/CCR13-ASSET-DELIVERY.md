# CCR-13 Task5 共用编辑、预览与 PDF 资产适配交付候选

状态：DELIVERY CANDIDATE / 等待 root 的 fresh 规格、质量与独立实证；作者不作 PASS / REVIEWED 或合入裁决。

## 精确起点、分域提交与证据

- 唯一工作树：`C:/Users/KAIR/.codex/worktrees/resume-assembly-asset/JDLENS-V2`。
- 独占分支：`codex/resume-assembly-asset`。
- 已验收起点：`b1a3e4cd6eb645dbef29dad742d292fc49f15211`。
- 领域提交：`80cdbe3aa91f35e209e51d0b1de41846a21cabae` — `feat(domain): preserve asset types in editor commands`。
- Web 提交：`ce71dd29cb12ff045c1124411480b23deda15581` — `feat(web): edit and export real resume assets`。
- 自有新测试类型修正：`f41661729fda0d927200dd8b34c79707b088a355` — `test(web): read variant history through asset adapter`。
- 最终八项门禁测试精确 HEAD：`f41661729fda0d927200dd8b34c79707b088a355`，运行前后源码/工作树 clean。本报告随后独立提交；报告提交后的精确候选 HEAD/status 见 `temp/ccr13-asset-author/final-candidate.txt` 与 root 交付消息。
- 全部原始证据目录：`temp/ccr13-asset-author/`，属于 ignored 本地证据，不提交缓存、构建输出、日志或临时测试装置。接管前已完成冻结 offline 安装，`install.log/.exit` 保留原生退出码 0，无依赖/锁变更。

已按本树完整 AGENTS、PRD、Frontend TRD、M0 冻结报告、handbook、INTEGRATION-STATE、批准 RESUME-ASSEMBLY-PRD/CCR13、Task1–4 最终交付/独立结论及 Task5 实施计划执行；只读主仓最新 ASSIGNED 派工及 operational snapshot。未读取旧 JDLENS；未同步 merge main。加载边界修改前全文读 installed Next 16 的 page、layouts-and-pages、server-and-client-components 指南；local DB 仅从现有 client/gateway 使用。

## 类型、collection 与保存路径

新增 `apps/web/app/app/resumes/_lib/resume-asset.ts`：

| 实际读取结果 | kind | 保存与显式冲突副本 collection | 正式 schema/type |
| --- | --- | --- | --- |
| `gateway.get("resumes", id)` | master | resumes | Resume |
| `gateway.get("resumeVariants", id)` | variant | resumeVariants | ResumeVariant |
| `gateway.get("customResumes", id)` | custom | customResumes | CustomResume |

`loadResumeAsset` 根据实际集合命中区分类型；两个派生类型共有的 `parentResumeId` 不参与判型。按持久实体的 schemaVersion 验证对应正式版本后 clone，再窄化为 `@jdlens/contract-client/generated/current` 的类型。公开出口为判别联合 `ResumeAsset`、其 entity 联合 `ResumeAssetData`、生成 Resume 的 `Pick<"content" | "presentation">` 公共表面 `ResumeEditableContent`。gateway 既有 legacy 静态返回类型未暴露部分正式派生字段，边界通过正式版本 schema 检查窄化；未把派生类型 cast 成母版，未手写语义 DTO。

`saveResumeAsset` 使用本资产 ID、真实集合与草稿 revision 调用 Task4 CAS update，不重新创建版本模拟保存。母版计算并保存既有 completeness；Variant/Custom 不加入该母版字段，也不因未选教育/工作而要求母版完整性。历史 `sourceContentSnapshot`、selection、direction、creationMeta、sourceResumeVersion、assemblyTaskId/resultId 及旧 Variant 的 generationMeta、accepted/rejected IDs、versionLabel、targetJdId、exportHistory 均保留。

编辑器自动保存中，若成功 CAS 返回时用户已继续输入，仅用泛型 clone 更新新草稿的 revision/updatedAt，后续 debounce 保存新内容。失败、not-found、冲突显示保存失败并保留内存草稿；冲突期间不自动反复写入。查看差异/重新载入/保留副本和既有未保存离开保护继续使用本资产。显式副本写回同集合，Custom 的新 `resultId` 对应新 meta.id，assemblyTaskId 与其他创建 provenance 保留；源母版或其他派生集合不写。

## 命令与必要栏目兼容修复

领域出口新增 `EditorDocument = Pick<Resume, "content" | "presentation">`，`EditorCommand<T>` / `CommandStack<T>` / field、reorder、template、paper、hidden factories 默认仍为 Resume。泛型变换携带完整实际资产；stack 在 execute/undo/redo 输入输出边界 clone，字段值/撤销值及 Web 条目/自定义小节参数也 clone，避免调用方数组与历史 metadata 引用别名。保留旧 direct `createTemplateCommand.apply` 的 content 引用语义，旧测试字节未改。

共享 setter 限制到既有可编辑根字段，拒绝 provenance/meta 路径、prototype 路径、非整数/负数/越界数组索引；撤销原缺省字段时恢复缺省。重复隐藏命令撤销恢复原 hidden 数组。Web 条目新增/删除及自定义小节命令恢复实际原列表、原可选字段缺省、原 sectionOrder/hidden 状态；不会因新增同 ID 条目而撤销掉原条目。

合法 Custom 的 sectionOrder 可以含 basics 或仅列选中栏目，而现编辑 UI 会过滤 basics 并补齐 fallback 栏目。旧展示索引直接用于原存储数组会移动错误栏目。root 在实证 red 后授权：仅在已允许 `commands-ext.ts` 增加泛型 `createSectionReorderCommand`，OutlinePanel、SectionPanels、SectionPanelsRS2 替换调用。它按现有 `resolveEditorSections` 展示顺序移动，undo 精确恢复原数组（包括 basics/稀疏原值）；未改 renderer、模板或其他 UX。

## 预览与导出

PreviewClient 与 EditorClient 使用同一 asset 入口，向原 buildRenderModel/PDF 链路传本资产当前 content/presentation。无 JD Custom 可以预览并进入导出；只有实际 Variant 且真实 JD 存在时沿用 JD 文件名附属展示语义。renderer、十五模板、纯分页与 PDF 生成/下载算法逐字未改。

PDF 下载调用成功后，派生资产从真实集合 fresh get，追加正式 `exportHistory` pdf 条目（schema 上限 100），再 CAS 保存。fresh read 避免用预览旧正文覆盖另一标签已保存的新正文，read/update 之间再发生竞争则 CAS conflict；母版正式 schema 无 exportHistory，因此不伪造字段。记录失败与 PDF 生成/下载失败分开显示：文件已下载而记录保存失败时明确提示，保留原业务数据。

新增 Preview 测试的 generate/download 是 mock，只验证 asset/render-model 接线与记录错误分类；不作为真实浏览器下载或多页 PDF 验收。

## 有限 red → green 与失败原件

新增自有 14 项：领域 3；Web 真实 BusinessGateway/IndexedDB 4；Custom 编辑器 5；Preview mock 接线 2。未修改/skip/弱化旧测试、断言或 timeout，未修改 Task3 guard。

- 首源：`first-domain-test.ts`、`first-web-test.ts`。`first-domain-red.log/.exit` 原生 1，旧 domain 273 项绿、新 3 项真实失败：数组别名、非法路径未拒绝、重复隐藏撤销丢原态。
- `first-web-red.log/.exit` 原生 1：新增公开 asset 模块尚不存在，suite 收集失败；旧 Web 540 项绿。明确不是新增 3 个断言已经执行失败。
- `web-green-1.log/.exit` 原生 1：fake-indexeddb 装置错误（传入不支持的选项且未在 Dexie 前安装 auto）；修正本测试装置后 `web-green-2` 原生 0，公开 gateway 3 项当时绿。
- `first-asset-editor-test.tsx`、`editor-valid-red-source-3.tsx` 保留首源码/实际有效 red 源码。`editor-red-1/2.log/.exit` 保留装置错误：jsdom 文件 URL、class gateway spread 丢 prototype、嵌套菜单查询歧义，不计生产缺陷。
- `editor-red-3.log/.exit` 原生 1：4 项中保存竞争与 Custom 冲突副本已绿；实际重排仍 work 首位（应 education）及同 ID 新条目撤销删除原条目 2 项真实 red。修复后 `editor-green-1` 原生 0，旧编辑器 7 + 自有编辑器 5 + 当时 gateway 3 共 15 项绿；随后补真实 export read/update 竞争与 Variant 正式字段断言。
- `preview-wiring-1.log/.exit` 原生 0，2 项 mocked wiring 绿，包含下载后记录失败与 PDF 失败分离。
- `web-typecheck-1/2.log/.exit` 原生 2 保留自有新测试联合字段索引和新实现联合 meta 复制类型错误；改为泛型 clone/revision 更新后 `web-typecheck-3` 原生 0。
- 首轮完整门禁 attempted HEAD 为 `ce71dd29cb12ff045c1124411480b23deda15581`：domain 四项及 web lint 原生 0，web typecheck 原生 2，之后 Web test/build 未运行。原因仅为自有新测试直接访问 gateway legacy Variant 类型的 exportHistory；修正为公开 loadResumeAsset + actual kind 窄化，独立测试提交 f416617。首轮 `<gate>.log/.exit`、`gates-tested-head.txt`、`gates-before-status.txt`、`gates-manifest.txt` 原路径完整保留；最终门禁另目录运行，不覆盖原件。

## 最终八项原生门禁

从本树 repository root 串行执行，测试 HEAD `f41661729fda0d927200dd8b34c79707b088a355`。证据均在 `temp/ccr13-asset-author/gates-final/`，每项独立 `<gate>.log/.exit`；manifest 保存命令、精确 HEAD、原生 exit 与 UTC 起止时刻，before/after HEAD/status 收据保存 clean 源码树。

| 命令（pnpm 从根调用） | 原生 exit | 实际结果 |
| --- | --- | --- |
| `pnpm --filter @jdlens/domain run lint` | 0 | 完成 |
| `pnpm --filter @jdlens/domain run typecheck` | 0 | 完成 |
| `pnpm --filter @jdlens/domain run test` | 0 | 15 files / 276 tests |
| `pnpm --filter @jdlens/domain run build` | 0 | 完成 |
| `pnpm --filter @jdlens/web run lint` | 0 | 完成 |
| `pnpm --filter @jdlens/web run typecheck` | 0 | 完成 |
| `pnpm --filter @jdlens/web run test` | 0 | 50 files / 551 tests |
| `pnpm --filter @jdlens/web run build` | 0 | 正常 production build 完成 |

Build 使用正常 `next build --webpack`，清除 E2E/Playwright、NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED、NEXT_PUBLIC_JDLENS_API_BASE 与 NODE_ENV 环境覆盖，无 build:e2e/依赖升级/超时扩张。Web 原有 PDF 算法单元测试 14 项包含十五模板 × A4/Letter 矢量生成并在 551 项中计数，不能替代真实浏览器多页验收。

## 完整 diff、禁区与未运行项目

生产/测试完整 diff 与闭集审计：`full-source-final.diff`、`boundary-final.json/.exit`。源码 18 个文件：domain commands/index/新增 test 3 个；Web 新 asset 入口 1 个、新有限 test 3 个、EditorClient/PreviewClient 2 个、BasicsEditor/EditorWorkbench/EntryListEditor/OutlinePanel/SectionPanels/SectionPanelsRS2/paths/commands-ext/section-meta 9 个。报告独立增加本文件；报告提交后的完整候选 diff 为 `full-candidate.diff`。

闭集之外零变更：contracts、contract-client、local-data（含 Task3 guard）、API、锁文件、根/Next/package 配置、renderer、十五模板、pure 分页、PDF 引擎与共享纸张组件、库/创建/投递选择器、运营记录/其他历史文档。作者审计比较的 36 个原 domain/Web 顶层 test/support blob 全部字节一致；全 diff 无旧测试修改。新测试复用已有锁定 local-data fake-indexeddb 装置，未新增依赖。

NOT RUN：独立 fresh 规格/质量评审、root 负向/变异实证、root 全仓 `pnpm run check`/契约验收、三视口真实浏览器、真实多页 PDF/下载检查。受影响 domain/web 没有独立 test:contract script；未声称执行该 gate。未启动服务/browser/固定端口，未 merge/push/部署/Release，未开始 Task6。clean 候选交 root 后 STOP。

## Task5-A01 有限返修交付候选（2026-10-11）

本节是 root 独立浏览器发现 A01 后的有限追加，前述初次交付与首证据保留。A01 仍待 root 独立裁决，作者不记录 PASS / REVIEWED 或关闭问题。

- 原精确候选：`e975a2cc8c6994b42433540ce6aac628ab7b2b43`。
- 生产与自有测试返修：`c01396c01ae33132e8eca8a70b0cf8ceda1b00b2` — `fix(web): measure asset previews at physical scale`。
- 本次四门禁精确 tested HEAD：同一 clean `c01396c01ae33132e8eca8a70b0cf8ceda1b00b2`；报告追加另提交，生产源码与该测试 HEAD 零差异。最终 docs-only 候选 HEAD/status 见本次 `final-candidate.txt` 和 root 交付消息。
- 本次作者原始证据：`temp/ccr13-asset-author/rework-a01/`。root 活体原件仍在独立 review 树 `temp/ccr13-asset-review/output/playwright/asset-flow/`；作者只读，未启动或操作服务/browser。

AS-18 明确 PDF 页数与预览一致。root 实际 Custom（12 经历/60 bullet，中英混合）使用 inkline-ats：A4 预览/PDF 同为 3 页；临时 Letter 适宽预览 3 页而真产品 PDF 4 页。Letter PDF 四页均 612×792，内容/末尾 token 无丢失或重复；实际 A4/Letter 均自动当前标准，错载资产、混纸张及密度变化已由 root 独立排除。

根因是 PreviewClient 的 ZoomedSheets 调用未传既有 `measurementScale={1}`。默认隐藏树随视觉缩放，PaginatedPaper 的 getBoundingClientRect 高度被缩小，却仍与未缩放的物理 mm 容量比较。root `081-letter-fit-geometry.log` 实测 scale=0.892157、页面 rect.width=728/offsetWidth=816、反缩放变量=1；`087-actual-letter-controls.log` 在实际大小下通过 A4→Letter 触发重测后，Letter 为 4 页/自动标准。单点切实际大小不触发布局 signature，因此未把 082/083 的旧 3 页结果当作重测。

root 明确只授权 PreviewClient 一处调用补 `measurementScale={1}`，沿用 EditorWorkbench 已有接线与现有 CSS。生产修改只有这一行；未改 ZoomedSheets、PaginatedPaper、renderer、十五模板、纯分页、密度状态机或 PDF 字体/布局/生成算法。导出 PDF 字节与纸张事实不因视觉缩放而改变。

自有实际有限 red → green：

- `first-probe-source.ts` / `native-red-2.log/.exit`：正式 render-model、PDF 生成与产品字体，同实际 seed/已编辑摘要；A4=3 页绿，Letter=4 页对历史实际预览 3 页断言红，原生 exit 1。探针 A4/Letter PDF 与 root 真 UI 下载文件分别字节相等（`pdf-byte-equality.json`）。`native-red-1` 是配置路径装置错误，原件保全，不计生产缺陷。
- `valid-zoom-probe-source.ts` / `zoom-red-2.log/.exit`：真实 ZoomedSheets/PaginatedPaper 的受控 DOM 几何，scale 1 为 4 页绿、scale .85 默认为 3 页红、scale .85 + measurementScale=1 为 4 页绿，原生 exit 1。首 `zoom-red-1` 为 React 导入装置错误，0 用例执行，首源/原退出码保全。
- 新增自有 `asset-preview-scale.test.tsx` 通过真实 PreviewClient → ZoomedSheets → PaginatedPaper、真实 gateway 和正式 Custom fixture 验证调用及分页。`first-preview-scale-source.tsx` / `preview-scale-red-1.log/.exit` 原生 1，三个实际用例在舞台宽 728/512/358 下分别错计 Letter 为 3/3/2 页（物理应 4）。一行生产修改后 `preview-scale-green-1.log/.exit` 原生 0，3 项绿：每项同时验证 A4=3 / Letter=4、适宽→实际大小→适宽，以及测量尺度隔离。该测试使用受控物理几何，不冒充实际浏览器字体/PDF 验收。

从根在上述 clean fix HEAD 串行完整执行受影响 Web 四项，每项独立原始 `.log/.exit`、manifest、前后 HEAD/status 位于 `rework-a01/gates-final/`：

| 命令 | 原生 exit | 实际结果 |
| --- | --- | --- |
| `pnpm --filter @jdlens/web run lint` | 0 | 完成 |
| `pnpm --filter @jdlens/web run typecheck` | 0 | 完成 |
| `pnpm --filter @jdlens/web run test` | 0 | 51 files / 554 tests |
| `pnpm --filter @jdlens/web run build` | 0 | 正常 production `next build --webpack` 完成 |

运行前清除 E2E/Playwright、NEXT_PUBLIC_JDLENS_MOCK_SCENARIO_ENABLED、NEXT_PUBLIC_JDLENS_API_BASE 和 NODE_ENV 环境覆盖；无依赖、锁、配置或超时变更。本次未重新执行 domain（零差异）或全仓 gate；原八项记录仍保留，本次独立无缓存全仓与真实浏览器/PDF回归由 root 执行。

相对 e975a2c 的 source diff 仅 PreviewClient 一行与新增自有测试，报告追加后候选共 3 个文件。`fix-source.diff`、`fix-source-files.txt`、`boundary.json/.exit` 与最终候选 diff 保全。所有旧测试、历史 metadata、contracts/client/local-data/API、库/创建/投递、共享纸张组件及 renderer/PDF/模板/纯分页保护域零修改。

NOT RUN（作者本次）：fresh SPEC/QUALITY、独立全仓无缓存 gate、真实三视口适宽/实际大小 A4/Letter UI/PDF页数及内容/资产隔离实证。未开始 Task6、未 merge/push/部署/Release；最终 clean 候选交 root 后停止写入，root 验收后才裁决 A01。
