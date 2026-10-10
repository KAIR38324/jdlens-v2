# 自由组装与独立版本 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.
> 本项目实际执行由本对话 /root 使用 subagent-driven-development 主持；AGENTS.md 的契约冻结、独立树、测试/生产职责和集成复审规则优先。不得因模板中的技能名自行建立新对话或启动未授权任务。

**Goal:** 用户从唯一事实母版点选内容，无 JD/AI 也能自动保存一份独立简历，可选择方向建议与表达改写。

**Architecture:** 新增 CustomResume 和 ResumeAssemblyTask 的生成契约，复用 ResumeContent/Presentation 与现有渲染器。事实筛选在 domain；原子创建/任务恢复/备份与引用在 local-data；Web 负责卡片组装与保存反馈；无状态 API-13 负责可选建议和按方向表达。原 JD 定制流程继续保持原审核语义。

**Tech Stack:** pnpm/Turborepo、Next.js 16.3.8/React/TypeScript、Dexie、Fastify、Ajv JSON Schema 2020-12、Vitest、Playwright/axe；不升级无关依赖。

---

状态：**CCR APPROVED / Tasks1–3 PASS/REVIEWED/MERGED且真实主线完整零缓存门禁通过，Task4 fresh作者实施中，Tasks5–9尚未启动**。产品流程与CCR-13已于2026-10-10获产品负责人明确批准。Task1精确作者4ae0034，正式冻结df05f70/main9f9bc40，详见CCR13-CONTRACT-INTEGRATION-REVIEW。Task2作者7805f6b/main受测ce98287已验收。Task3作者f087e73、fresh规格22cf178/质量59fa5ee与root五探针/全仓0cache核证已收口；main merge92eb4c9/受测922d950完整contracts86.246s、根check525.070s全exit0/五phase0cached、sourceidentity符合。Task4从验收e1ce529新建resume-assembly-data/独占codex分支，冻结offline安装exit0后已全文派工。安全同义误杀B01及后续真实AI核心门槛见CCR13-DOMAIN-INTEGRATION-REVIEW。正式字段、版本策略与目录布局以冻结manifest为准，不据计划手写共享DTO。已完成旧QA/UX/首页验收不重新深审；AS01–20新用户流程仍NOT RUN。

## 0. 输入、工作树与停止点

- 权威起点：main cc16b70a57d9312e58515e32733cfe9c4a3642f5，GitHub 已同步；main 后续只推进主持记录。
- 产品规格：docs/prd-v2/RESUME-ASSEMBLY-PRD.md；契约草案：docs/prd-v2/RESUME-ASSEMBLY-CCR13.md；用户决策：docs/plans/2026-10-10-resume-custom-assembly-design.md。
- 已完成有限调查：docs/prd-v2/RESUME-ASSEMBLY-CONTRACT-AUDIT.md，候选 d4319a513450aee7e29861a8a08d7b595664cfc2；调查不是功能PASS，后续生产候选须独立验证。
- 当前 root 规划树：C:/Users/KAIR/.codex/worktrees/resume-assembly-plan/JDLENS-V2 / codex/resume-assembly-plan。
- 独立调查树：C:/Users/KAIR/.codex/worktrees/resume-assembly-contract-audit/JDLENS-V2 / codex/resume-assembly-contract-audit。
- 每阶段从最新已验证 main 新建独占树，不借旧已完成 feature 树继续写；root只合并已独立复审候选。所有功能作者不写 main/INTEGRATION-STATE/主持手册，不 merge/push。
- 职责依次为契约作者→前端/领域/数据作者→方向API作者→独立测试作者；测试作者不能修或裁决其发现的生产问题。不同作者不能共写一树，生成器/浏览器固定端口必须串行。
- 首个必要裁决：产品负责人批准 CCR-13。批准前只做规格、独立调查与计划，不改 packages/contracts 或依赖新 DTO 的生产代码。

## Task 1: 批准变更并冻结精确增量契约

**Files:**
- Modify: docs/prd-v2/PRD-V2.0-P00.md 的决策、F04/F09增补及数据模型追溯；两个 TRD 的增量章节。
- Modify: docs/prd-v2/M0-Contract-Decision-Log.md，登记批准范围与2.1.0兼容策略。
- Modify: packages/contracts/scripts/contract-source.mjs、generate-contracts.mjs、lint-contracts.mjs、validate-contracts.mjs、check-breaking.mjs 及 packages/contracts/package.json，仅获批所需增量。
- Generated: 新 CustomResume、ResumeAssemblyTask、方向/选择、API-13 请求/结果与信封，以及 BackupPackage/Application 可选新增引用定义；具体输出目录在契约候选中固定。
- Test: 2.0.0原 fixtures 与新增原文/方向建议/表达/无效引用/无事实/错误模式 fixtures；保留2.0.0 baseline，增加已批准2.1.0 baseline。

**Steps:**
1. 把用户明确审批写入 CCR，核审批范围；没有审批即停止契约修改。
2. EntityMeta/BackupPackage.schemaVersion 为字符串而非版本const；按获批方案保留旧实体元数据，明确包版本分发与新2.1可写、不支持版本阻断。旧API/health保持2.0身份，新API13为2.1；先写旧fixture仍合法、新mode输入/结果严格校验的测试。
3. 运行契约验证，记录新Schema不存在/模式不支持的真实失败；不得改旧fixture或重新冻结旧baseline消除失败。
4. 按获批字段从明确版本manifest/source生成增量；保全2.0产物/fixture/baseline，2.1独立生成，不手改生成JSON/TS。新生成链不得覆盖M0历史决策/冻结记录；同$id两版本由独立Ajv消费。
5. 串行运行 `pnpm --filter @jdlens/contracts run check`；核12原API shape与所有旧合法fixture仍通过，新方向/CustomResume fixture通过。breaking命令显式指定2.0正式baseline（实际参数按脚本支持确认），不接受缺baseline的skip；补required删除/enum新增/const版本身份人工diff。超出获批范围则停并单列裁决。
6. Conventional Commit，仅契约、获批技术文档和必要生成产物；停在clean候选，不自行宣布PASS。
7. root独立契约语义/兼容/阴性复审通过后合入并验证，才启动依赖实现。

## Task 2: 生成客户端、运行时与新API接线

**Files:**
- Modify: packages/contract-client/scripts/generate.mjs（调查已确认实际入口，固定源路径/banner/META须按获批版本manifest调整）。
- Generated: packages/contract-client/src/generated/。
- Modify: packages/contract-client/src/client.ts、validator.ts、errors.ts；packages/mock-server 的现有 fixture 分派入口。
- Test: packages/contract-client 现有 validator/client 契约测试，加 API-13 两个mode和版本兼容测试。

**Steps:**
1. 从获批Schema生成类型，确认旧导入仍能编译；不得手写 CustomResume/AssemblyTask DTO。
2. 先验证旧2.0.0响应/旧API请求与新2.1.0/API-13能区分；未知版本依然阻断，不能删除恒等比较后任意接受。
3. 实现 JSON API-13 调用、AbortSignal、模式判别结果和受控 header；不扩展旧 SSE capability 枚举。
4. 执行该包 lint/typecheck/test/build及 Mock fixture 契约测试，结果附候选报告；客户端与契约版本协调提交。

## Task 3: 原文选择与安全表达应用的纯领域规则

**Files:**
- Create: packages/domain/src/resume-assembly.ts。
- Modify: packages/domain/src/index.ts。
- Create: packages/domain/src/__tests__/resume-assembly.test.ts。

**Steps:**
1. 用现有合成母版夹具写有限测试：只选一段工作和一个项目；隐藏条目可主动选择；自定义条目保留section归属；未知/重复ID/空选择拒绝；summary不选时移除；所有输出独立clone，源对象不变。
2. `pnpm --filter @jdlens/domain exec vitest run src/__tests__/resume-assembly.test.ts`，预期新模块缺失失败，记录真实基线。
3. 实现纯筛选函数：以内容类别/可选sectionId/itemId定位过滤，保持原顺序，拒绝本任务歧义定位；姓名和联系方式原文保持，未选条目不进入结果。创建source/snapshot/target路径映射，测试母版work3变请求work0的引用；主动勾选的隐藏条目/段落必须在成品可见，隐藏/顺序元数据按选中集合整理，不改变母版。
4. 写表达应用测试：originalText、目标fieldPath、稳定来源定位、证据和不可变request snapshot必须一致；证据相对于请求快照验证，本地追溯创建时母版。只允许已选文本表达字段，拒绝组织/数字/日期/职位/学校变动及越界字段；用户可整份生成，系统校验不能跳过。
5. 实现先验证全部提案再应用到clone；不顺序应用一半后失败；E3问题与E4陈述不得进成品。必要时复用已验证事实工具，domain仍不得依赖HTTP/React/IndexedDB。
6. 定向测试通过后执行 domain lint/typecheck/test/build，独立提交并停clean候选。

验收代码意图（输入工厂与selection类型在获批生成Schema下实现，禁止临时DTO）：

```ts
it("原文组装不改变母版并且只包含所选条目", () => {
  const source = makeAssemblySource();
  const before = structuredClone(source);
  const selection = makeSelectionForWorkItem(source.content.work[0]);
  const result = assembleSelectedContent(source.content, selection);
  expect(result.work).toEqual([source.content.work[0]]);
  expect(result.projects).toEqual([]);
  expect(source).toEqual(before);
  result.work[0].company = "仅修改成品";
  expect(source).toEqual(before);
});
```

## Task 4: 本地事务、任务恢复和数据兼容

**Files:**
- Modify: packages/local-data/src/db/business.ts、types.ts、validation.ts、migrations.ts、gateways/business.ts、index.ts。
- Modify: packages/local-data/src/backup.ts、backup-archive.ts；packages/domain/src/types.ts、dependencies.ts、backup.ts、search.ts。
- Create: packages/local-data/src/__tests__/resume-assembly-commit.test.ts、resume-assembly-migration.test.ts；扩充原 graph-delete/backup/cas/search tests。

**Steps:**
1. 从真实旧库和老2.0.0备份夹具写升级测试，保全母版/JD版本/投递/引用的ID与内容；新自定义集合从空开始，不重解释旧实体。
2. 定向测试先红后实现新增customResumes事务升级及新实体Schema；任务用taskStates新kind=assemblyTask的generated payload validator，不建第二任务store。沿用既有gateway层，UI不直接访问Dexie。
3. 扩展/复用createEntityAndCommitTask：事务内校验task/current request、来源存在/版本更新的明确处理、生成结果，创建稳定目标ID的CustomResume、搜索与task completed；任何throw整笔回滚，不要求新增活动审计。
4. 测试连点/同task重试/重复响应/已提交后刷新只得一份；不同task同名得两份；注入中途失败/配额异常无半套记录，草稿仍可读；取消/失效request不提交。
5. 备份按包版本选择Schema/文件闭集/hash/counts/依赖，先校验原始2.0包再在内存补空新集合；新2.1包允许旧2.0实体元数据。合并/替换保全新增集合与关系，未知/损坏数据零写，恢复失败原库不变；本地taskStates不进入业务备份。
6. 把新集合接入依赖图、删除计划、历史快照、撤销、搜索重建、归档和清空；证明没有静默级联/漏清空/孤立索引。
7. `pnpm --filter @jdlens/local-data run lint/typecheck/test/build`分别执行；domain受影响检查亦执行；提交数据层独立候选。root复审后再进入依赖UI。

## Task 5: 共用编辑与预览资产适配

**Files:**
- Create: apps/web/app/app/resumes/_lib/resume-asset.ts。
- Modify: apps/web/app/app/resumes/[id]/edit/_components/EditorClient.tsx、相关EditorWorkbench持久化接口。
- Modify: apps/web/app/app/resumes/[id]/preview/_components/PreviewClient.tsx。
- Modify: packages/domain/src/commands.ts 和编辑器 _lib/paths.ts、BasicsEditor/SectionPanels 的必要内容/样式接口适配；通用接口从生成类型Pick/泛型导出，不cast成母版或伪造母版字段。
- Test: apps/web/app/__tests__/editor相关现有tests及新 resume-asset.test.ts。

**Steps:**
1. 当前Editor只读取/更新resumes，先写CustomResume加载/保存和原母版编辑不回归测试；不要假设新版本自然能编辑。
2. 实现统一资产读取和按kind正确CAS保存，保留每种资产自己的来源/方向/生成元数据；编辑命令只对content/presentation工作，泛型返回保留原资产其余字段。新资产不能cast成Resume后插入母版集合；复制新版本时保持来源/原文追溯，使用新的实体ID，不重解释为母版。
3. 将preview/导出按同一资产适配加载，renderer/pure分页/PDF引擎不改，保证新类型与母版内容切换不丢字段。
4. 实测CustomResume改写后的保存/重开/冲突与原母版/岗位版本路由，类型check、组件测试通过后提交。若原岗位版本需要适配，限定为共用加载保存路径，不启动旧编辑器全面重构。

## Task 6: 组装界面与资产管理闭环

**Files:**
- Create: apps/web/app/app/resumes/assemble/page.tsx、_components/ResumeAssemblyClient.tsx、ContentSelectionCards.tsx、OptionalDirectionPanel.tsx、_lib/assembly-run.ts。
- Modify: apps/web/app/app/resumes/_components/ResumesClient.tsx、_lib/library-view.ts。
- Modify: apps/web/app/app/applications 的简历选择/引用/历史快照适配；不新增interview/match自定义版输入。
- Test: apps/web/app/__tests__/resume-assembly.test.tsx；新route下 _lib/__tests__/assembly-run.test.ts。

**Steps:**
1. 修改路由前完整读安装的 Next16 docs/01-app/03-api-reference/03-file-conventions/page.md、01-app/01-getting-started/03-layouts-and-pages.md、05-server-and-client-components.md；使用既有Token与语义Field/错误区域。
2. 写名称/母版/卡片选择/不需要AI/完成已保存/保存失败/刷新恢复测试，先红后实现。
3. 第一屏可原文生成，方向/AI采用可选展开区域；无母版/无内容/离线/配置缺失有可操作入口，不把新建母版强加给已有母版用户。
4. 调用纯domain与gateway组装/提交；未完成事务不导航/不Toast已保存；未保存离开保护、切source/request失效和持续错误区完整。
5. 资产库分清三类、名称/来源/方向/内容数量，并接通预览/编辑/PDF/复制/改名/归档/恢复/删除/检索。
6. 新类型可用于投递；依赖共享引用/互斥与数据层历史快照，不在组件内造私有字段。面试和旧JD改写仍按原母版来源运行，本次不扩其输入语义。
7. Web lint/typecheck/test/build通过，三视口有限作者自检报告；停clean候选，由root独立视觉与浏览器验证。

## Task 7: API-13 方向建议与表达

**Files:**
- Create: apps/api/src/api13.ts、api13.contract.test.ts、api13-facts.test.ts、api13-prompts.ts。
- Modify: apps/api/src/app.ts、contracts.ts、prompts.ts 及现有Provider/事实工具的必要可复用导出。
- Add: apps/api现有eval入口的API-13固定正/反例，Mock fixture消费沿用Task1/2。

**Steps:**
1. 用真实Fastify injection/provider stub测试两mode成功、错误mode/schema、无Key、安全端点、取消、上游超时、结构截断，先红后实现。
2. 选择建议返回可解析内容类别/sectionId/itemId/证据/理由；表达只针对已选事实，请求原文快照/预固定目标映射/证据必须一致。EvidenceRef相对于该请求原文快照，不能按当前母版索引猜测；返回字段提案，不输出整份自由格式文本。
3. 复用事实校验模块，增加销售/技术跨方向同经历正例，以及虚假业绩/数字/职位变动/无证据/未选条目/招聘保证阴性；严重无事实结果整体失败。
4. 保持请求级Key与正文释放、白名单日志、Provider安全和AbortSignal；不持久化任务或业务资产，不改旧API-08。
5. API lint/typecheck/unit/contract/build/eval分别执行；新实现独立提交，root独立反例与契约复审。

## Task 8: 接方向AI、建议与恢复

**Files:**
- Modify: assemble/_components/ResumeAssemblyClient.tsx、OptionalDirectionPanel.tsx、ContentSelectionCards.tsx、_lib/assembly-run.ts。
- Test: 新组件/runner tests，冻结旧JD审核测试原断言。

**Steps:**
1. 建议区解释选择理由，不自动勾选；用户操作才应用建议；方向输入本身不发请求。
2. “按方向生成并保存”明确授权该次表达；mode rewrite输入只含选中快照，schema/事实校验后组装整份，原子自动保存；结果预览不是前置。
3. AI未配置/失败/取消保持勾选与名称；主动提供重试或原文生成，不能静默降级；迟到响应与改变selection/direction后结果失效。
4. JSON完整结果才能保存；重复完成/重试、刷新、切母版、网络失败和保存失败组件/runner测试通过；提交并停止。

## Task 9: 独立验收、合并和主线回归

**Files:**
- Independent test author Create: apps/web/e2e/resume-assembly.spec.ts、resume-assembly-data.spec.ts、resume-assembly-ai.spec.ts。
- Independent test author Report: docs/prd-v2/RESUME-ASSEMBLY-QA-DELIVERY.md。
- root Report: docs/prd-v2/RESUME-ASSEMBLY-INTEGRATION-REVIEW.md、RESUME-ASSEMBLY-TRIAL-ACCEPTANCE.md、INTEGRATION-STATE.md。

**Steps:**
1. 测试作者独占branch/worktree，以AS-01–20为有限矩阵，实现真实UI/IndexedDB/HTTP/PDF断言，不修改生产，不弱化旧断言。root单独调度固定端口；独立test可先写，只有正式契约冻结才可依赖新DTO。
2. root核每个candidate HEAD/status/full diff、禁区/契约与职责、代码与原断言，顺序完成规格符合性与代码质量复审；缺陷只返相应生产作者，测试作者不得自行裁决修复。
3. 先运行contracts check，结束后清loopback代理、正常build:e2e，跑新功能与直接旧回归、三视口截图/axe/键盘及事实/提交阴性实证；一次完整深审+有限针对性返修，不无限扩大旧QA。
4. 通过后root本地合并独立提交；真实main再串行完整验证。

```powershell
pnpm --filter @jdlens/contracts run check
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
$env:TURBO_FORCE = 'true'
try { pnpm run check; $mainCheckExit = $LASTEXITCODE }
finally { Remove-Item Env:TURBO_FORCE -ErrorAction SilentlyContinue }
if ($mainCheckExit -ne 0) { exit $mainCheckExit }
```

5. main正确build:e2e→完整既有浏览器+新增有限场景，原T21a已知预期失败单列，不报为普通PASS；无unexpected/skip/flaky。不得与contracts generate并行。
6. 清E2E变量后正常production build；核源码clean、受测main、生成契约版本/旧数据兼容、真实PDF/性能预算，保存日志/JSON/图和报告，不提交temp/cache/build。
7. root记录本机试用通过的准确边界；真实厂商/Key、Docker/Linux、人工环境未跑仍列NOT RUN，不宣称公开发布。
8. 给产品负责人具体更新摘要，**主动问是否推送**。未另行授权不push、不创建Release、不部署；不把上批同步授权延续到本功能。

## 开发启动后的首个可见成果

用户从母版卡进入组装页，命名、点选混合背景经历，不选方向也不配置AI，点“生成并保存”得到新的独立事实简历，在资产库中重开、编辑、备份和导出PDF。之后在同一入口接上可选方向建议与表达，不做强制多步骤流程。
