# CCR-13 / Task5：共用编辑、预览与PDF资产适配

状态：ASSIGNED / 实施已授权（2026-10-11）。Task1–4已独立验收且实际main契约/零cache全仓/关键回归通过；本阶段作者按下列独占分配执行，不等待再次批准。

- 唯一工作树：C:/Users/KAIR/.codex/worktrees/resume-assembly-asset/JDLENS-V2。
- 独占分支：codex/resume-assembly-asset；精确已验收main起点：b1a3e4cd6eb645dbef29dad742d292fc49f15211。
- owner：fresh /root/resume_assembly_asset_author；root只做集成/独立裁决，不共写生产树。
- managed创建82194766已completed/attached；本树frozen offline安装session74357实际exit0/30.8s，开始前clean、冻结锁不变。安装证据temp/ccr13-asset-author/install.log/.exit。
- 本分配覆盖计划或本树旧提示词的PREPARED文字；完整任务与禁区不变。最后只提交clean候选并STOP，不开始Task6。本文新分配记录在main，功能树以此精确起点及root会话指令执行，不为同步状态自行merge。

## 边界与输入

必读AGENTS、完整PRD/Frontend TRD/冻结报告、批准CCR/RESUME-ASSEMBLY-PRD、Task1–4交付与独立结论、现有编辑设计/十五模板的有限直接依赖。不读旧JDLENS。不自审/merge/push、启动服务/browser；main/运营记录/历史树只读。其他人各有树，不得回滚/覆盖他人。

允许：apps/web/app/app/resumes/_lib/resume-asset.ts；[id]/edit与preview必要加载/保存接口、_lib/paths.ts/BasicsEditor/SectionPanels/Workbench类型接口；packages/domain/src/commands.ts/index的必要泛型适配；本任务自有新tests及CCR13-ASSET-DELIVERY.md。禁止contracts/client/local-data/锁/根配置、renderer/模板/pure分页/PDF引擎算法、旧测试弱化/skip、无关页面与历史记录。库/创建/投递选择器是Task6，本任务不要抢写。

其中_lib/paths.ts指真实[id]/edit/_lib/paths.ts。同一路由内commands-ext.ts、section-meta.ts、EntryListEditor/EntryListEditorRS2、OutlinePanel、SectionPanelsRS2只允许共享asset内容/命令泛型的必要接口传递，禁止顺带UX/业务重构；PreviewClient中的实际collection导出记录也属于同一资产适配。若需要修改上述有限闭集之外的文件，先给root具体依赖/真实错误/最小diff，不自行扩大写域。

10-11 root有限兼容授权：真实Custom的合法sectionOrder可含basics且只声明所选栏目；resolveEditorSections过滤basics并补齐可编辑栏目，现组件展示索引不等于原始数组索引。允许仅在commands-ext.ts加入泛型createSectionReorderCommand、OutlinePanel/SectionPanels/SectionPanelsRS2替换相应栏目重排调用；按实际可见順序操作、undo精确恢复原sectionOrder（含原basics/其他值），正文与历史metadata不变，renderer不改。作者先保全自有真实red，补稀疏声明/fallback/undo-redo有限实证，不改旧断言；此授权不表示候选已通过。

## 完整任务

1. 修改Next路由文件/加载边界前完整读安装next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md、01-app/01-getting-started/03-layouts-and-pages.md与05-server-and-client-components.md；local DB只在client/gateway使用，params/searchParams按Next16语义处理。
2. 先写有限实际红→绿：母版/旧Variant/新Custom分别加载、正确collection保存、各自额外字段保留、重开与CAS冲突、not found；不只证明联合类型能编译。
3. 统一资产识别以真实collection/kind结果为准，不能靠parentResumeId区分两个派生类型。所有共享业务类型来自生成入口；公共编辑内容/排版接口用Pick/泛型导出，不把Custom/Variant强cast成Resume、不伪造completeness等母版字段。
4. CommandStack/EditorCommand及field/reorder/template/paper/hidden命令泛型保留实际asset类型与所有额外字段，旧默认Resume调用继续成立。编辑命令只改变明确content/presentation路径，严格字段/数组操作，不丢来源、原文snapshot、selection/direction/creationMeta/task身份。不得回写母版集合或重新创建一个新版本来模拟保存。
5. 母版继续既有完整性计算/存储；Custom与Variant按各自正式schema保存，不把母版专属字段塞进去。自定义版本独立可编辑，不要求它补足未选教育/工作才能保存。创建时原文snapshot/选择/表达 provenance 是历史事实，正常后续用户编辑不得被覆盖或回灌母版。
6. 保存调用Task4 gateway的collection/CAS接口，沿用现自动保存/多标签冲突/未保存离开保护；失败不显示已保存，重试不覆盖另一标签。源母版后续更新不影响当前版本，保存当前asset不触发source重载替换正文。
7. preview/PDF按同一asset读法，renderer与十五模板/纸张/分页/导出算法不改。无JD自定义版正常预览与导出；旧Variant的JD附属展示仍只在真实JD存在时走原语义。source/raw业务正文或Key不写URL/日志。
8. 自有有限测试证明改自定义版不改母版/其他版本、字段元数据保持、正确CAS失败；沿用原编辑/预览测试原断言。真实多页PDF/三视口由root串行浏览器验收，本阶段不得自称浏览器PASS。
9. 从根分别跑受影响domain与web的lint/typecheck/test/build，任何旧断言与合法新行为确有冲突先列精确证据给root，不自行削弱。依赖只本树冻结安装，不变锁；不扩全仓UX或模板算法。
10. 领域泛型与Web资产适配分别Conventional Commit，报告另提交；报告精确HEAD、类型出口/collection路径/实际命令失败与最终结果、禁区零diff/NOT RUN，clean停写交root。独立规格→质量→root直接回归与门禁通过才合入/启动Task6。
