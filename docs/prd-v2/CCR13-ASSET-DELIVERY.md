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
