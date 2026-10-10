# 自由组装：冻结契约与架构有限调查

日期：2026-10-10。性质：只读调查与实施建议，**不是 CCR 批准、生产交付或集成 PASS**。

- 调查工作树：`C:/Users/KAIR/.codex/worktrees/resume-assembly-contract-audit/JDLENS-V2`。
- 独占分支：`codex/resume-assembly-contract-audit`；调查起点：`cc16b70a57d9312e58515e32733cfe9c4a3642f5`；起始工作区 clean。
- 只写本文。未修改生产、契约、测试、锁或配置；未安装依赖、运行生成器/全仓门禁、启动服务/浏览器，未读取旧 JDLENS。
- 依据：根 AGENTS、PRD、前后端 TRD、M0 冻结报告、M0 决策日志、2026-10-10 产品决策；主持手册/INTEGRATION-STATE 只读。本文行号指调查起点的源码，不替代后续独立验证。

## 1. 推荐结论

推荐**新增 `CustomResume` 独立快照实体和 `ResumeAssemblyTask`，通过正式增量 CCR 纳入共享契约**。复用 `ResumeContent`、`ResumePresentation`、稳定 itemId、事务/CAS、渲染和 PDF。冻结 `Resume` 继续只表示事实母版，`ResumeVariant` 继续表示真实 JD 的 AI 定向版本。

自由组装纯本地即可完成；AI 按方向改写和经历选择建议是可选能力。API-02 可按方向辅助单个真实字段，API-08 不能用于无 JD。为可恢复的整份改写与结构化经历建议，建议增加一个明确无 JD 的 API（暂称 API-13，编号/路径由 CCR 裁决），结果由本地应用服务组成整份简历并在成功事务后自动保存。

这比广化 ResumeVariant 多一项本地集合/选择器适配，但避免修改既有必填、JD 关系和 AI 生成语义；现有编辑页本就只写母版，广化也不能省掉编辑适配。**新增实体/新 API 可走兼容 Minor 增量；放宽 ResumeVariant 的 targetJdId 或 generationMeta 必填按原 TRD §2.8 仍是 breaking，不能以“旧数据仍能读”为由降级。** 所有方案均需产品与集成批准 CCR，不能同版本 `2.0.0` 静默漂移。

## 2. 当前实体为什么不适用

| 证据位置 | 现行约束 | 对自由组装的影响 |
|---|---|---|
| `docs/prd-v2/PRD-V2.0-P00.md:55`、`:1120`、`:1135`、`:1139` | Resume 是母版；Variant 是独立快照，关联母版与 JD | 可以复用快照思想，不能把普通 Resume 当“非母版”或把方向伪装成 JD |
| `packages/contracts/schemas/v2/ResumeVariant.schema.json:6`、`:16`、`:127` | additionalProperties=false；targetJdId 是 UUID，required 含 targetJdId | null、缺字段、私有 direction/selection 字段均不合法 |
| 同文件 `:32`、`:66`、`:134` | generationMeta 必填，内部 generatedAt/providerId/model/promptVersion/strategySummary/sourceResumeVersion 全必填 | 无 AI 创建不能填写真实 provider/model；空串或虚构“manual provider”不是正式无 AI 语义 |
| `packages/contracts/schemas/v2/Resume.schema.json:6`、`:24` | 无类型或来源字段；targetRoles 只是母版中的目标岗位信息 | 不能用 targetRoles 存储按方向生成的表达，也不能用隐藏标记把 Resume 改作自定义版本 |
| `packages/contracts/schemas/v2/MatchTask.schema.json:18`、`:23`、`:163` | jdId、jdRevision 必填，阶段是 report/rewrite/review/completed | 不能合法承载无 JD 的组装任务或直接自动保存流程 |
| `packages/contracts/schemas/v2/ResumeRewriteRequest.schema.json:44`、`:159`、`:208` | input.jd 必填，JD 包含真实 id/title/company/rawText | 没有“不依赖 JD”的模式 |
| `packages/contracts/schemas/v2/ChangeProposal.schema.json:52`、`:93` | jdRequirement 是非空必填文本 | 方向表达不能假借 JD 要求 |
| `packages/domain/src/match.ts:512`、`:538`、`:556`、`:562` | buildResumeVariant 必须输入 JD、Provider；直接写目标 JD 与模型元数据 | 该构建器不适合作无 AI 自由组装构建器 |
| `apps/web/app/app/match/_lib/match-run.ts:591`、`:608`、`:621` | commitMatchVariant 要求 review 阶段，并向 resumeVariants 提交 | 不能绕过它的旧审核语义来实现新流程 |
| `packages/domain/src/dependencies.ts:45`、`:46` | variant→mother、variant→JD 均不可解除且不支持历史快照 | 仅改 UI 会留下错误依赖语义；图构建跳过非字符串 FK（`:96`）也不是允许 null 的契约证明 |
| `packages/local-data/src/validation.ts:35`；`packages/local-data/src/backup.ts:241` | 持久化/备份消费冻结实体 Schema | 私有 DTO 不能完整落库、备份、恢复 |

M0 冻结报告 `:87` 后要求澄清也更新生成源并完整验证，breaking/P0 变化须产品和集成明确批准；前端 TRD `:269` 后明确改变必填或枚举语义为 breaking。

## 3. 三种模型的取舍

| 方案 | 优点 | 实际代价/风险 | 版本结论 |
|---|---|---|---|
| 广化 ResumeVariant | 现有集合、Application.resumeVariantId、库/预览路径最大复用 | targetJdId nullable/optional；generationMeta 可缺；新增来源模式；需重审旧 JD 消费者/删除图/备份/生成器。旧逐条审核与新自动保存容易混用 | **breaking**。即使 oneOf 保留旧形状，新无 JD 分支也改变现有实体语义与必填；需 Major CCR 或明确获批的分版本方案 |
| 新增 CustomResume + 本地组装任务（推荐） | 保留两个冻结实体语义；无 AI 没有假模型/假 JD；完整快照独立编辑；既有数据不用重分类 | 新集合及 BackupPackage 可选集合；库/选择器/编辑适配；Application 增量链接与历史快照 | 可按 **Minor 增量** 提案，条件见下文；不是“零契约变更”，旧应用不能读新资产 |
| 非母版 Resume | 表面上最少存储改动，母版编辑页可直接打开 | PRD 明定 Resume 是事实母版。所有母版选择器、数量、向导、事实引用均会误认；需要正式类型/来源/筛选迁移，AI 表达会进入事实集合 | 若重解释现有 Resume，属于语义 breaking；用私有字段/命名约定实现不合法，不推荐 |

推荐新增实体的最小字段语义（待 CCR 定稿；不可先手写生产 DTO）：

- `meta`、`name`、`parentResumeId`、`sourceResumeRevision`；来源永远是真实母版。
- `content: ResumeContent` 和 `presentation: ResumePresentation` 为独立完整快照。已选条目原 itemId 保留，不能用数组下标作持久选项 ID；自定义段落同时保留 sectionId。
- `selection` 记录所选 sectionId/itemId、顺序和允许的字段范围；首版按整卡选择，细粒度选 bullet 若产品要求须另定稳定寻址，不能把可变 bullet 下标当永久 ID。
- 可选 `direction`（本版本的行业/职能/岗位文本或正式目录引用）；母版不预存各方向表达。纯事实创建可有方向标签但原文不改。
- 可选 `aiGeneration`：仅真正调用 AI 时记录 provider/model/promptVersion/generatedAt、证据/改写摘要；无 AI 时省略，无 Key。
- `versionLabel`、`exportHistory`；如需“恢复创建时成品”，以新实体的 immutable creationSnapshot 明确定义，不能把现时母版当创建快照。

不要额外建立一套持久“方向表达素材库”或可运行覆盖层。`ResumeAssemblyTask` 是有期限的草稿/恢复记录，成功后业务实体保存整份内容，不靠母版与表达拼接实时生成。

### 3.1 Minor 提案的兼容条件与 CCR 清单

建议将请求分为 `CCR-RESUME-ASSEMBLY-ENTITY` 与 `CCR-RESUME-ASSEMBLY-AI`（临时名称，由主持分配正式编号）：

1. 新 `CustomResume`、`ResumeAssemblyTask` 及对应 Schema/fixtures；新任务有独立严格状态机，不向旧 MatchTask 塞无 JD 数据。
2. `BackupPackage.entities.customResumes` 作为新增可选集合，旧十集合必填语义不变；新版运行时规范化缺集合为 []，新版导出使用新 schemaVersion。
3. Application 增加可选 `customResumeId` 与可选自定义简历历史快照字段，旧 resumeVariantId 不改必填/null 语义；新字段与旧 ID 互斥由本地语义校验保证。旧资产的合法 shape 保持合法。
4. **不要扩展既有 `linkedAssetSnapshots.assetType` 枚举**（Application.schema.json `:96`）后仍称纯增量；另设明确自定义快照结构。也不要把新 API 编号加入旧 `AiTaskState.capability`（AiTaskState.schema.json `:30`）后忽略枚举影响；新 API 使用新增组装任务/结果/SSE Schema。若决定修改这些旧枚举，应重新列为 breaking 待裁决。
5. 新 API、成功/失败信封、请求/结果 Schema、客户端方法与 mock fixtures；共用现有 Warning/Error 语义，新增码必须正式入目录。
6. 产品增补明确：新按钮对本次 E1/E2 表达授权、成功自动保存标准、可选预览、失败保留和无 AI 原文路径；前后端 TRD、版本/来源哈希、基线和生成产物一并更新，获批后由唯一契约 owner 串行生成。

“Minor 兼容”指新应用能接受原 2.0.0 合法输入与旧流程，不指旧二进制理解新资产。旧备份闭集与客户端精确版本检查要求显式升级阻断，不能承诺双向透明兼容。当前 client 在 `packages/contract-client/src/client.ts:273` 严格比较 `X-Contract-Version === CONTRACT_VERSION`；新旧 API 部署需明确版本协商/接受前一兼容 Minor 的规则，不能只换服务端 header 就声称旧流程可用。保留旧 API 2.0.0 语义及 fixtures；新 client 对旧 server 只能使用旧能力，新增能力应给出明确升级提示。

### 3.2 迁移及消费面的有限影响

| 面 | 新实体方案需要做什么 | 既有复用点/边界 |
|---|---|---|
| 旧 IndexedDB | 当前 BUSINESS_SCHEMA_VERSION=1，只有 v1 迁移（`packages/local-data/src/db/business.ts:20`、`:44`）。新增 v2 migration 加 customResumes store/索引，不改 v1 定义；旧母版/Variant/投递 ID 和内容不变 | `applyMigrations`、`openWithMigrationCheckpoints` 可复用；升级失败原子回滚/检查点恢复。不得把所有 Resume 自动重分类 |
| 旧备份 | **先按原版本验证完整哈希、checksum、Schema、依赖，再迁移内存对象**；不能在哈希验证前补 []。2.0.0 十文件包不要求新文件。新版本按声明的集合检查文件闭集、counts、hash | `inspectBackupPackage` `:182`、`:209`、`:253`；当前全局 ENTITY_COLLECTION_KEYS 驱动，需版本化集合注册；保持旧验证入口 |
| 新备份/恢复 | 含 customResumes 和对应应用链接/快照，完整往返；新 reader 识别版本，老 reader 明确升级阻断；不允许删掉新集合“降级导出”造成静默丢失 | `buildBackupPackage` / `verifyBackupPackage` / `restoreEntities`；taskStates 当前不进入业务备份，草稿恢复是本地能力而非备份承诺 |
| 资产库 | 增加第三类标签、数量、缩略、搜索、归档/恢复/复制/删除；母版选择器仍只选 Resume；无 JD 时不显示虚构公司、岗位或匹配分数 | `ResumesClient.tsx:32` 目前只有 master/variant，`:117` 仅读两个集合；须显式扩展，不能仅换文案 |
| 编辑 | 将内容/样式编辑与存储集合适配分离；generated CustomResume 读写自己的集合及 CAS，不能 cast 成 Resume 后写母版 | `EditorClient.tsx:99` 仅读 resumes，`:129` 只 update resumes；650ms 自动保存与失败缓冲/冲突 UI 可复用。CommandStack 当前签名是 Resume（commands.ts `:46`），需内容/样式接口适配，不能称原函数直接接受新实体 |
| 预览/PDF | 加新实体加载入口；仍由同一 content/presentation 生成 RenderModel，无服务器 PDF 或 JD 依赖 | `PreviewClient.tsx:75` 当前回退两个集合；`:187` 有条件查 targetJdId；`buildRenderModel` / `generateResumePdf` 可直接复用 |
| 投递/历史 | 允许不关联 JD 的手工投递选择 CustomResume，保留互斥 ID、创建事件/换版本历史；删除自定义版本时解除关联或历史快照，不能误存 assetType=resumeVariant | `ApplicationCreateDialog.tsx:29` 仅读 ResumeVariant；`:93` 写 resumeVariantId；Application.jdId 已可 null。需新增自定义关系/快照消费 |
| 搜索 | 新集合注册提取 name、方向、versionLabel、正文；提交和索引同事务。升级后 bump 索引版本并重建；旧资产匹配仍成立 | `search.ts:129` 当前只有 resumes/resumeVariants/JD/application/question；`BusinessGateway.syncSearchDocument`/`rebuildSearchIndex` |
| 依赖删除 | 新 customResumes→resumes 真实来源边，applications→customResumes nullable+snapshot 边；无 customResumes→JD 边。保留母版删除的可见影响与明确选择 | `RELATIONS` / `planDeletion` / `deleteEntityGraph`；首版建议来源边与旧 Variant 一样不可无声解除；若想删除母版仍保留独立版本，须另批准来源历史快照语义 |
| 面试等间接消费者 | 当前 SelfIntroDraft/MockInterviewSession 的 resumeId 指向 resumes（dependencies.ts `:52`、`:54`）；新资产不能冒充母版 id | 本次不得顺带重定义这些实体；要从自定义投递版本生成面试素材须另列明确增量引用/API 规格，不能声称现有引用已自然支持 |

## 4. AI API 的合法边界与最小新增语义

### 4.1 API-02 / API-08

API-02 输入是一个 fieldPath/currentValue、factualContext 和写作 instruction（ResumeFieldAssistRequest.schema.json `:26`、`:36`、`:80`）；结果只有 candidates[].text/evidenceRefs 等与 missingQuestions（ResumeFieldAssistResult.schema.json `:8`、`:19`、`:66`）。因此 instruction 写“基于这些事实，按产品运营方向改写这条职责”是合法自然语言写作指令；方向不能当事实证据。可以用于版本后续单字段辅助。

不能把整份 ResumeContent 的 JSON/卡片 ID 清单塞入 candidates.text 再靠私有 JSON 解析，也不能造 `/assembly/selectedIds` 字段。原返回值没有结构化选项建议/整份草稿协议；把 evidenceRefs 当“建议选择的卡片 ID”同样偷换证据语义。串行逐字段调用可保持原协议，但多请求、部分失败、每字段候选分歧仍要新应用服务编排，不能说原 API 已提供整份自动生成事务。

API-08 入口 Schema 必需真实 JD；`apps/api/src/ai-m3.ts:337` 的 validateRewrite 同时要求 JD，`:351` 调用 requirementSupported 检查 jdRequirement。不能伪造“方向 JD”、空公司、临时 JD ID，也不能在 strategy.emphasis 塞私有结构绕过真实 JD 要求。保留现有按 JD 定制及逐条审核。

### 4.2 建议新增一个 API

候选路径：`POST /api/v2/ai/resume-assembly:assist`，暂称 API-13。首版可用 JSON 成功信封 + AbortSignal，减少新流式语义；若需求明确要求流式，则新增专属 partial/event Schema，不改旧 API-08 或旧 capability 枚举。

- 通用输入：provider、outputLanguage、promptVersion；`mode=selection-suggestions|rewrite`（只属于新请求）；本次 direction；真实母版 id/revision；用户允许发送的结构化事实快照/稳定条目定位。只发送本次必需上下文。
- selection-suggestions：发送允许建议的卡片集合；输出 `suggestedItems[{sectionId,itemId,rationale,evidenceRefs}]`，全部 ID 必须在输入集合；只供用户一键选择或忽略，**不能修改任务已选集合**，不能生成资格/经历事实。
- rewrite：发送用户已选卡片组成的完整 draftContent、限定 writableTargets、它们到原母版事实路径的映射；输出整批结构化字段改写（originalText、目标稳定定位、suggestedText、E1/E2、证据、理由）、missingQuestions/missingScopes/rejectedE4Count/warnings。**没有 jdRequirement**。本地一次应用整批结果形成整份草稿，不强迫逐段挑表达。
- 本次不可变请求事实快照的 sourceFieldPath 与成品 targetFieldPath 应分别表达。EvidenceRef.fieldPath 在新API中明确相对于本次请求的事实快照解析，不能按当前母版数组猜测；本地以 sectionId/itemId 映射回创建时母版快照。筛选/排序导致母版 `/work/3`→所选快照 `/work/0` 时，请求可以只发送已选原文，无须发送整个母版，但须保留可校验的稳定来源身份/映射。允许目标必须由来源稳定定位 + 当前任务映射解析；unknown/歧义 ID、越界、不在已选卡片上的写入均失败。
- 公司、职位、学校、姓名、日期、数字、资质等保持原事实；方向只指导表达。E3 只进 missingQuestions；E4 丢弃。partial/验证失败不是成功，不能新增成功资产；缺失改写可保留事实原文并明确标注，若核心结果不完整则失败并保留草稿。
- 完整结果经过共享 Schema、后端事实防线、消费端证据/目标验证，才进入本地事务；后端不保存成品、任务、正文或 Key。无 AI 路径不调用该 API。

新结果类型必须在批准契约中定义并生成；不是手写 ChangeProposal 少一个字段的 DTO。可复用 EvidenceRef/Warning/ResumeContent/Presentation 等定义，新增方向表达语义不能伪装旧 JD 改写。

### 4.3 用户授权与自动保存

2026-10-10 已确认流程允许跳过预览与逐条审核。新增规格应把点击**“按方向生成并保存”**定义为：授权当前选择、当前方向的一次 E1/E2 表达重组，验证成功后新增独立版本；可记录本地 authorization/操作时间，但不额外要求确认弹窗。它不是允许新增事实，也不是修改母版的授权。

因此新 Assembly 状态机可以在验证成功后直接进入 committing/saved，无需复用 MatchTask.review 的逐条人工门槛。产品应明确这项新流程例外；原 JD 流程 F09-AC03 逐条审核不变。E3/E4、无证据陈述、immutable 变化都不得自动保存。AI 未配置/取消/失败保留名称、选择、方向和原文；用户可直接点事实生成，**不能未经用户选择把 AI 失败标成 AI 成功或自动降级保存**。

## 5. 可复用函数与需要新增的边界

| 能力 | exact paths/functions | 复用范围与限制 |
|---|---|---|
| 纯内容、日期/完整度 | `packages/domain/src/wizard.ts`：emptyResumeContent `:42`、validateWizardContent `:128`、computeCompleteness `:213`、defaultSectionOrder `:237` | 可以校验/构成被选内容，不能用 wizardDraftToResume `:258` 创建假母版；所选子集的必需信息门槛另定 |
| 稳定定位/证据 | `packages/domain/src/match.ts`：listAddressableTexts `:172`、evidenceRefResolvesInResume `:202`、immutableFieldPathsForContent `:108`、canApplyProposal `:335`、numbersPreserved `:256` | 复用证据解析、克隆写叶子与 immutable 集合；来源/目标映射须新增。proposalAdoptability 只接受旧 ChangeProposal，不能整个复用为新自动保存裁决 |
| 领域内容比较 | 同文件 diffResumeContents `:585`、buildVariantContent `:467` | diff 可用于可选调整；buildVariantContent 依赖 MatchTask.decisions 且 accepted-edited 与机器采纳防线不同，不能移植成“全部自动采纳”捷径 |
| 后端事实防线 | `apps/api/src/ai-m3.ts`：evidenceValid `:44`、protectedNameLedger `:215`、protectedFactsEquivalent `:246`、safeNormalization `:256`、isDefaultImmutable `:271` | 内部函数，需后端 owner 抽成纯共用校验再由新能力调用。validateRewrite `:337` 本身绑 JD；定量比较包含量纲/关系，不能只拿前端数字 token 校验代替 |
| API-02辅助与消费防线 | `apps/api/src/api02.ts`：validateEvidence `:43`；`apps/web/app/app/resumes/new/_lib/assist.ts`：evidenceRefResolves `:115`、candidateAdoptability `:149`、runFieldAssist `:251`、createAssistAbort `:420` | 适合真实单字段；只验证可解析引用不等于全部事实安全证明，不适合把整份 JSON 当 text |
| 任务 CAS/恢复 | `packages/local-data/src/gateways/business.ts`：saveTaskStateCAS `:768`、deleteTaskStateCAS `:804`、getTaskState `:1117`、getResumableTaskStates `:1148` | 可直接复用基础网关；TaskStateRow.kind 当前固定四种（types.ts `:115`），新增 assemblyTask 本地种类及生成的 payload validator，不伪装 matchTask |
| 原子新增+任务+搜索 | 同文件 createEntityAndCommitTask `:842` | 单事务验证/插入实体、索引、终态；CAS 拒绝并发旧任务。新 collection 注册后复用；**现函数不读母版存在/revision**，若要求来源删除 race 阻断，必须把该读和语义检查纳入事务，不只 UI 预检查 |
| 实体编辑/冲突 | 同文件 update `:488` / updateInternal `:385`；`apps/web/.../EditorClient.tsx:119` save | 可复用 baseRevision/CAS 和失败保留缓冲；适配新实体不要写错 collection |
| 搜索/删除/历史 | 同文件 syncSearchDocument `:325`、rebuildSearchIndex `:1166`、deleteEntityGraph `:538`、createApplicationWithEvent `:996`、updateApplicationWithEvent `:1046`；`packages/domain/src/dependencies.ts` buildDependencyGraph `:83`、planDeletion `:160` | 注册新关系、快照类型/集合后复用；不能以字符串 FK 扫描替代完整 Schema 校验 |
| 备份与迁移 | `packages/local-data/src/backup.ts`：inspectBackupPackage `:182`、restoreBackupZip `:388`；gateway.restoreEntities `:1283`；`migrations.ts` prepareMigrationCheckpoints `:117`、openWithMigrationCheckpoints `:212`、applyMigrations `:243` | 保持先校验后单事务；需版本化集合集合与实体迁移，不能直接让旧包缺新文件时报错 |
| 显示/导出 | `apps/web/app/app/_lib/render/model.ts` buildRenderModel `:141`；`apps/web/app/app/_lib/pdf/export.ts` generateResumePdf `:21`；`packages/domain/src/commands.ts` CommandStack | 渲染/PDF 直接消费内容/样式，既有模板不改；CommandStack 需通用内容接口适配 |

防重提交的新增要求：任务在开始生成前持久化稳定 `resultResumeId`；重试/重复 completed 使用相同 ID，第一次事务存 saved/resultId，之后读该终态返回同资产。不按点击或 requestId 每次 randomUUID。现 commitMatchVariant/buildResumeVariant 默认新 UUID，不能直接宣称已有端到端幂等（match-run.ts `:611`，domain match.ts `:548`）；基础事务 + 稳定任务 ID/CAS 可用，但仍要写新编排。刷新后只从持久状态恢复；生成中保留输入快照/选择，已选数据不被实时母版更新偷偷改变。

## 6. 有限验收矩阵与职责

以下为后续实现的有限门槛，本次均 **NOT RUN**，不重复已关闭全仓 QA/UX：

| 场景 | 必须观察到的结果 | 验证层 |
|---|---|---|
| 无 JD/方向/AI，离线点选并命名 | 整份事实简历自动保存一次；选中原文与 itemId 保留，未选卡片不进入；母版/已有版本内容、revision、数量不被改写 | domain/local-data + 浏览器 |
| 方向但不用 AI | 方向仅存该版本标签，事实原文相同；无 API 请求 | domain + 浏览器请求观察 |
| 按方向 AI，跳过预览 | 本次授权的 E1/E2 通过双侧校验后完整保存新版本，无逐条审核强制步骤；来源零写 | 新 API + local-data + 浏览器 |
| 可选经历建议 | 输入外/重复 ID、伪证据被拒；合法建议仅展示，不替换现有选择；用户点选后才生效 | API/domain + 浏览器 |
| 事实阴性 | 无证据、错 itemId/来源路径、公司/日期/数字/关系变化、E3/E4、未选条目写入不可进成功成品；有效 E1/E2 正常通过 | 独立 API/消费端阴性与去防线 mutation |
| 取消/失败/AI 未配置/部分结果 | 名称、选择、方向、原文可恢复；不出现伪成功资产，用户可选择事实路径重试；partial 不自动提交 | task/local-data + 浏览器 |
| 刷新/双标签/重复请求/提交中断/配额不足 | 稳定 resultId，成功仅一条；CAS 拒旧 stamp；实体/任务/搜索全有或全无；失败缓冲保持，来源删除 race 不生悬挂成功资产 | local-data 故障注入 + 浏览器 |
| 独立编辑/预览/真实 PDF | 新版本读写自有集合；重命名/内容/CAS/未保存离开正确；A4/Letter/中文/英文/多页走原渲染与文本 PDF | Web 有限直接回归 |
| 旧库升级与旧/新备份 | 2.0.0 包完整验证后迁移成功；新包完整往返；损坏哈希/依赖/新旧未知版本零写入，失败旧库恢复；Key 不入包 | local-data 版本 fixtures/故障注入 |
| 搜索/归档/投递/删除 | 方向/正文可检索；归档不出默认选择器；无JD投递可选新版本；母版/自定义资产删除影响可见且历史快照正确 | domain/local-data + 浏览器 |
| 原 JD 定制直接回归 | 真实 JD、逐条审核、来源零写、旧版本备份/PDF仍成立，旧 API fixtures 合法 | 原 API/包门禁及有限直接回归 |

职责建议：

1. 产品/主持：批准流程 AC 与实体/API CCR、兼容版本及来源删除策略；独立裁决候选，维护 main 记录。未批 CCR 前不修改 packages/contracts。
2. 唯一契约 owner：独立 branch/worktree，获批后更新 Schema/OpenAPI/fixtures/生成器/基线；串行生成与 contracts 检查，再冻结新基线。不能与消费者门禁并发重写生成目录。
3. 前端/本地数据 owner：独立树，CustomResume 集合、迁移、版本备份、任务事务、防重提交、组装卡片/可选预览、编辑适配、搜索与投递/删除；不得实现后端 Provider 或私有 DTO。
4. 后端 owner：独立树，新能力的 Prompt/事实校验/无状态 JSON 或正式 SSE；只消费批准新契约，不存任务/成品。
5. 独立测试作者：独立树，只新增本功能测试/合成 fixtures，维护上表与关键 mutation。发现问题交生产 owner 修，**不得实施或裁决自己的生产修复**，不得弱化断言、skip/xfail/改预算掩盖失败。
6. 集成 owner：候选停写后核边界、独立验证高风险阴性/防线 mutation 与有限直接回归；按实际变更包 lint/typecheck/test/contract/build，最后串行 contracts→完整根 check。获授权后合并再核真实 main；各 feature owner 只交候选，不自宣 PASS，不替主持维护 INTEGRATION-STATE。

停止点：本文候选提交与 clean/禁区零 diff 证明；不实施功能，不批准 CCR，不合并/推送，不重启旧全仓审查。

## 7. 2.1.0 落地版本策略补查

以下是在主持追加问题后对生成链的只读补查，仍未执行生成器。

### 7.1 数据版本没有旧 const，HTTP/健康版本有

- `packages/contracts/schemas/v2/EntityMeta.schema.json:13` 与 `BackupPackage.schema.json:8` 都是 `type=string,minLength=1,maxLength=40`，**不是 const=2.0.0，也没有 SemVer pattern**。生成源相同：`contract-source.mjs:148`、`:188`。因此不能宣称只改 CONTRACT_VERSION 会直接使老 EntityMeta/BackupPackage 的版本字段校验失败；真正风险是实体新必填、集合闭集、文件清单、HTTP header 与版本分发。
- 数据版本约束宽松不等于接受任意版本。必须在导入/加载语义层分发支持版本，未知 Major/不支持版本明确阻断且零写，不把 Schema 的“字符串合法”当“版本可恢复”。旧元数据不需要批量改写 schemaVersion。
- `contract-source.mjs:198` 的 HealthStatus.contractVersion 和 `generate-contracts.mjs:353` 的 X-Contract-Version **确为 const 当前 CONTRACT_VERSION**；client.ts `:53`、API contracts.ts `:15`、mock contracts.ts `:18` 又各自硬编码 `2.0.0`。仅改生成源常量会制造现实客户端/服务端不同步。

### 7.2 生成链目前只能生成一版

| exact path / 行 | 实况 | 需要的有限调整 |
|---|---|---|
| `packages/contracts/scripts/contract-source.mjs:1`、`:2`、`:285` | 单一 CONTRACT_VERSION、SCHEMA_BASE、makeSchemaDocument 注解 | 把发布版本/历史受支持版本显式化；版本由唯一源提供，不随意复制常量 |
| `generate-contracts.mjs:25`–`:35` | 会删除并重写 openapi、schemas/v2、errors、warnings、fixtures/v2、review | 正式作者先保全获批 2.0.0 产物/哈希/fixture baseline 与校验入口，再生成 2.1；不能运行旧脚本后以丢失的旧 fixtures 当“兼容” |
| 同文件 `:153`、`:348`、`:389` | fixture.meta.schemaVersion、manifest 与 OpenAPI 全用当前常量 | 原 fixture 原件保留，不把全部旧证据重新标记2.1；新 fixture 使用新版本。原12API payload/SSE语义保持 |
| 同文件 `:420`、`:424`、`:468` | 生成器会覆盖 M0 决策/交付/CCR11 历史文档 | 2.1 生成阶段不得重写历史批准记录，应另产本次发布记录；历史事实不能被“当前版本”模板改写 |
| `packages/contract-client/scripts/generate.mjs:31`–`:39`、`:123` | 固定单个源目录/Schema base，banner 与 META硬编码2.0.0 | 从明确版本manifest生成 current 与 legacy校验产物/身份；业务类型仍从Schema生成 |
| `packages/contract-client/src/validator.ts:27`、`:35`；`apps/api/src/contracts.ts:6`、`:82` | 每个运行时是单一 Ajv/单目录，按title或固定 $id查 | 如果新旧Schema同$id但shape不同，要分开的Ajv实例/版本化bundle；不能把两版同$id注册到同一实例 |
| `lint-contracts.mjs:12`、`:45`；`validate-contracts.mjs:21` | 当前版本单目录、单manifest检查 | current与previous Minor两条真实校验链，旧fixtures不得跳过 |
| `check-breaking.mjs:8`、`:12`、`:47`–`:60` | 默认找当前版本baseline；不存在会exit0说skip；只检测required新增，不检测required删除、enum新增或const变化 | 新2.1冻结前显式比较2.0正式baseline，再人工按TRD审diff；新baseline只有批准后建立，不允许先生成新baseline遮掉breaking或把skip算通过 |

一种可落地的策略（推荐，不预先锁定物理目录布局）：

1. 保留可定位、不可被当前生成覆盖的 `2.0.0` Schema/OpenAPI/fixtures/catalog/baseline 及 hashes，提供 legacy validator。2.1新增独立版本manifest/source和生成目标；可复用旧定义产生增量，但不把手写DTO当版本适配。正式作者提交目录/生成命令方案与逐项diff，由主持复核。
2. 不改变 EntityMeta 的旧字段约束；旧 Resume/Variant/原投递保持 ID/content/meta.schemaVersion。新 CustomResume 标记2.1；投递引入新可选引用时该条实体标记2.1。2.1实体schema接受原合法形状，禁止因新增可选字段而改变旧required/enum。
3. `BackupPackage.schemaVersion` 是包格式版本；新版导出明确2.1，允许其中保留旧2.0实体。先从受资源预算控制的归档读取manifest，安全识别支持版本，再选对应文件闭集/Schema/checksum/依赖/每实体校验。2.0包走十集合/十文件路径并核原始checksum；**验证成功之后**才在内存补customResumes=[]和适配当前数据结构。2.1包声明新集合、文件hash/counts，不能由全局新ENTITY_COLLECTION_KEYS反推旧包缺文件。未知版本零写入。
4. 对HTTP采用显式兼容协商：原API-01–12继续给2.0响应身份/DTO与原健康端点2.0 shape，新API-13给2.1；2.1 client按能力接受明确支持版本，API-13必须2.1。若需要暴露新增能力，用新增能力端点或新请求头/约定申请正式契约，不改旧HealthStatus.const。这样旧client仍能使用旧API，新client能用旧server的旧能力，新能力提示升级。另一方案是服务整体2.1而旧client明确升级阻断；那属于部署兼容窗口决定，不能称旧客户端运行透明兼容。
5. current/legacy产物分别验证；同$id分离Ajv，归档版本分发明确。新baseline之外仍保留并实际运行与2.0baseline的差异检查，补人工required放宽/enum扩展/header身份检查。生成器、API/client/mock常量与路由header的每处版本策略都需一致实证，不能用“非恒等比较”接受任意2.x版本。

第4项是具体建议，待 CCR作者与主持选择统一策略；不能一面宣布保留旧HTTP运行兼容，一面全局header/health const改2.1。这与旧备份兼容是两个独立保证。

## 8. 主持草案有限对照

只读对照了主持专属树的 `docs/prd-v2/RESUME-ASSEMBLY-PRD.md` 和 `RESUME-ASSEMBLY-CCR13.md` 初稿，未改它们。总体 CustomResume + JSON两mode + 新可选Application引用/单独快照 + 用户本次授权的方案可成立。以下有限项需要收口，不据此扩展旧QA：

1. 初稿 PRD `:64` 宣布自定义版本直接用于“现有面试上下文/原JD输入”，CCR `:65` 只提出按ID跨集合解析。冻结依赖仍是 SelfIntroDraft/MockInterviewSession→resumes（dependencies.ts `:52`、`:54`），旧MatchTask.resumeId也没有资产类型。**全局唯一ID不能解决关系/证据/来源语义**，旧备份图会报悬挂或错误归属。建议本次首版明确母版JD流程保留，自定义投递/编辑/PDF先接通；如必须扩展面试/自定义版再次JD定制，单列正式可选引用与fact-source语义并补依赖/备份/API规格，而不是一句跨集合查找视为已覆盖。不要把自定义UUID写进旧resumeId骗过Schema。
2. 初稿 CCR `:61` 新建 resumeAssemblyTasks 专用store；复用 createEntityAndCommitTask `:842` 则仍只操作taskStates。建议首版新增AssemblyTask Schema作 `taskStates.kind=assemblyTask` 的generated payload，复用现事务/恢复/清空机制，**不新增第二任务表**。若要专用store，必须明确改专用跨表事务、purge/恢复/清空等，不能称现事务自然覆盖。
3. 初稿 selectedItemIds/API itemId+fieldPath需补 sectionId 与 source/target 映射；ResumeContent没有全局itemId唯一性Schema。须按稳定来源定位解析、拒绝本次歧义，而不是施加未获批旧实体全局唯一新限制。原母版路径与筛选后的成品路径分别表达。
4. 原 createEntityAndCommitTask没有活动写入；初稿 PRD `:48` 若要求资产/索引/**活动**/任务同事务，要正式增加该事务写集合，而不是创建后另写活动并宣称原子。若不需要活动，可从本次成功原子要求移除；用户核心需求不是新增活动审计系统。
5. 2.1增量/旧2.0兼容应落为上一节的实际版本分发；保留旧shape与旧原件，尤其当前生成器覆盖M0历史、check-breaking缺当前baseline会skip、exact header const的差异不能遗漏。

本文记录的是调查证据和建议，主持后续修改草案后以正式获批版本为准；上述行号只标识本次读到的初稿，不声称问题在后续版本仍存在。

主持已通过消息接受前3项收口：首版不新增自定义版作面试/原JD改写输入；AssemblyTask存现taskStates typed payload；增加section/itemId与source/target路径映射。**这三个收口与本调查推荐一致，可形成有限实施规格**。新API证据路径相对于不可变请求的已选原文快照、本地再用稳定来源定位回创建时母版的做法可行，前提是Schema与双侧校验同时明定这一语义，source/target映射和request身份在请求发出前固定，迟到响应不得应用于已改变选择的任务。不能把新API路径定义偷换到旧API-08/EvidenceRef消费器而使其按实时母版索引验证。

客户端类型/Schema生成入口的确切路径是 `packages/contract-client/scripts/generate.mjs`，契约源/生成入口分别为 `packages/contracts/scripts/contract-source.mjs`、`packages/contracts/scripts/generate-contracts.mjs`；它们不是推测目录。物理多版本布局仍由获批CCR实施方案提出，本文没有批准任何生产改动。
