# CCR-13 草案：无 JD 自定义简历、组装任务与方向 AI

日期：2026-10-10（Asia/Shanghai）。发起/集成负责人：项目主持人 /root。状态：**APPROVED / 产品与集成批准实施本草案范围；精确契约候选待独立复审，不等于功能已交付**。产品负责人本对话明确回复“批准，按这个方案开发（推荐）”；该回复对应新增无JD自定义简历、可选方向AI及旧数据/旧流程兼容的CCR-13具体方案。

## 1. 本次申请

批准新增可兼容旧数据的 **2.1.0 增量契约基线**，包含 CustomResume、ResumeAssemblyTask、结构化方向与选择、一个无 JD 方向 AI 能力及其请求/结果、备份和资产引用的可选增量字段。保留 2.0.0 冻结基线与原 fixtures 的验证能力，禁止同版本静默改变语义。正式契约作者须给出逐项 breaking diff 与版本兼容实证，不能以本文批准推定所有后续 diff 都已获批。

产品负责人需要裁决的是：在现有岗位版本之外增加无 JD 自定义版本；允许用户主动点击“按方向生成并保存”后，经过事实验证的 E1/E2 表达自动保存为新版本，预览和逐条审核可跳过。这一授权仅用于本次组装流程，不改变既有 JD 工作台的审核要求。

## 2. 为什么需要变更

冻结 ResumeVariant 必填 targetJdId，且 generationMeta 必填 providerId/model/promptVersion 等 AI 来源；无法诚实表达无 JD、无 AI 的原文组装。API-08 输入必须有真实 JD，ChangeProposal 必须有 jdRequirement。API-02 是单字段候选语义，不能通过指令中的私有协议承载整份结构或结构化选项建议。

原 PRD §9.4 定义岗位派生快照；原 TRD §2.8 将改变必填、枚举语义或路径视为 breaking；AGENTS.md 要求 `packages/contracts` 有批准 CCR 才可修改；冻结报告 §6 要求范围/破坏性变更得到产品负责人和集成负责人明确批准。

## 3. 方案比较

| 方案 | 收益 | 问题 | 裁决建议 |
|---|---|---|---|
| 新增 CustomResume 快照实体 | 原岗位版本字段/语义不变，可清楚区分非 AI 与方向 AI 来源 | 需接入本地存储、备份、依赖与选择器 | **推荐，增量方案** |
| 放宽 ResumeVariant 并添加 discriminator | 名义上只有一种派生类型 | 改必填与现有语义，旧代码假设 JD/AI 必存在，按原TRD为 breaking | 不采用 |
| 把组装产物保存成普通 Resume | 表面接入编辑器容易 | Resume 是母版事实源，会把自定义产物误当母版；缺少来源/选择/生成可追溯性 | 不采用 |

不采用空值占位的伪 JD、伪 provider/model、私有实体字段或前端手写共享 DTO。

## 4. 新实体与本地任务的字段语义

CustomResume 使用现有 EntityMeta、ResumeContent 与 ResumePresentation 定义公共字段和内容形状。新增语义如下；正式 JSON Schema 是唯一字段级实现来源。

| 字段 | 规则 |
|---|---|
| meta | 客户端 UUID、创建/更新/归档、schemaVersion，继续原 revision/CAS 策略 |
| name / language | 有名称的独立简历；名称1–200字符，同名可并存 |
| parentResumeId / sourceResumeVersion | 追溯事实母版与本次来源 revision，不能伪指向自定义产物 |
| selection / includeSummary | 各项以内容类别、可选自定义 sectionId、itemId 定位；记录母版原文路径、已选快照路径与成品目标路径映射，不靠数组位置永久引用；本任务内歧义定位拒绝，不新增旧母版全局ID唯一约束 |
| sourceContentSnapshot | 已选事实的创建时原文快照，供事实比对和历史追溯；完整母版只在本地组装任务必要时暂存 |
| content / presentation | 完整成品快照与排版，母版变化不隐式更新 |
| direction | 可选结构化职能大类、具体岗位、行业；无方向可省略，无伪 JD |
| creationMeta | 用事实组装/方向AI作为真实生成方式；事实组装没有虚构AI来源，AI模式记录provider/model/promptVersion |
| assemblyTaskId | 可追溯组装任务；与目标meta.id共同保证重复提交不新增另一份资产 |
| exportHistory | 沿用现有导出记录含义，可复用定义；不引入无限版本历史 |

ResumeAssemblyTask 是独立生成的共享本地流程 Schema，不扩展原 AiTaskState.capability 枚举。它存入现有 taskStates，以新增本地 kind=assemblyTask 和严格生成 payload validator 接入；不新增第二任务表。持久化任务 ID、目标新资产 ID、母版 ID/revision/快照、名称、条目选择、可选方向、当前阶段、请求身份、已验证生成结果、提交身份与时间。阶段覆盖 draft/generating/validating/saving/completed/failed/cancelled；请求取消/失效可判定。任务不保存 Key，原始厂商响应和本地任务均不进入业务备份。任务字段必须足以刷新恢复及事务提交防重，不再建一份手写持久化DTO。

## 5. 最小无 JD AI 能力

新增 API-13：`POST /api/v2/ai/resumes:compose`，首版使用 JSON 完整结果与 AbortSignal；不为显示 token 引入新 SSE 协议。用户看到明确生成/校验进度，完成前不保存成品。

请求遵循既有 ProviderInvocation、Authorization、requestId、outputLanguage、promptVersion 与资源/安全限制。mode 分两种：

- selection-suggestions：母版事实快照 + 结构化方向，返回可选条目建议。每项包含内容类别、可选 sectionId、稳定 itemId、理由和可解析的母版证据。建议只影响候选显示，不修改用户勾选。
- rewrite：已选事实快照 + 结构化方向 + 明确允许的字段目标及来源映射，返回字段表达提案与必要问题。提案含 ID、稳定来源定位、目标 fieldPath、originalText、suggestedText、reason、evidenceRefs 与 E1/E2；不含伪 jdRequirement，也不能操作未选条目。

新 API 的 EvidenceRef.fieldPath 明确相对于本次不可变请求的原文事实快照；rewrite 仅发送已选原文。母版 /work/3 筛选后成为请求 /work/0 时，以请求快照验证证据，再通过内容类别/sectionId/itemId 与预先固定映射追溯创建时母版。映射区分母版 sourceFieldPath、请求 snapshotFieldPath 与成品 targetFieldPath；摘要等非卡片字段有显式受控定位。不得按当前母版数组位置猜测、接受歧义来源，或将新语义偷换进旧 API-08 消费器。请求身份和映射发送前固定；用户修改选择后旧结果不得应用。

结果是上述 mode 的严格判别联合，外层用原成功/错误信封语义。客户端把已验证表达应用于选中快照，得到整份草稿；最终本地原子保存，后端不存用户数据。生成作者须保证 originalText 与输入、证据身份/path/itemId、数字/日期/公司/学校/职位/专名与事实一致，复用现有事实安全模块。E3 输出问题，E4、虚假成就、招聘保证、越界目标必须阻断。未知字段/无效结构按现有错误码失败，不伪成功。

首版没有API-13 partial成功；中断/截断/非完整响应不可落库。现有 API-01–12 的路径、DTO、错误语义与审核流程不改变。

## 6. 数据、引用与兼容

- 新本地业务集合 customResumes，组装任务复用现有 taskStates 的新本地 kind；升级在 Dexie 事务内完成，旧集合数据和 ID 不改变。新 API 与 entity-client 类型由获批Schema生成。原子提交覆盖实体/索引/任务，并在事务内检查来源存在及来源更新处理；不要求额外活动审计。
- 新版 BackupPackage 在受控增量版本中增加可选 entities.customResumes。包格式和实体版本分开：老实体的 schemaVersion 不批改，新2.1包可包含原2.0实体。先按包版本选择文件/集合闭集，完成原始 hash/checksum/Schema/依赖检查后，才在内存为旧包补空 customResumes。新版导出明确版本与新增集合，旧客户端应明确拒绝未知格式，不能静默丢弃新内容。保留旧2.0.0 fixture/baseline，不直接重写旧备份证明。
- Application 增加可选 customResumeId，并显式约束与既有 resumeVariantId 互斥；不得让同一投递同时不明确地引用两份投递简历。
- 历史快照使用新增的可选 customResumeSnapshot 字段，不扩展现有 linkedAssetSnapshots.assetType 枚举以冒充完全兼容。原 T19 语义与旧快照保持。
- 本次不扩展 SelfIntroDraft、MockInterviewSession、MatchTask 的 resumeId 来源；自定义版不能冒充其母版ID。现有面试/原JD定制入口和依赖语义保持；未来扩展须另定明确的可选资产引用及事实来源。
- 搜索、复制、改名、归档、恢复、预览、编辑、PDF、依赖删除、撤销、数据清空和业务备份必须包含新集合。只改“创建”而没有这些路径，不算完成。
- 原 API-01–12 与健康端点保持2.0.0响应身份/shape；新 API-13 使用2.1.0。2.1客户端按能力验证明确支持版本：连接旧server仍可使用旧能力，新能力明确提示需升级；未知版本仍阻断。不得全局替换 header/health const 后声称旧client透明兼容，或删除恒等比较接受任意2.x。
- 生成链分开保存旧2.0与新2.1产物/fixtures/manifest/校验入口；同$id的不同版本使用独立Ajv。2.1生成不得覆盖M0历史决策/冻结报告。breaking检查显式对比旧正式baseline，补 required 删除、enum扩展、const/版本身份等人工核验；新baseline缺失而skip不能算PASS，批准前不能先重冻结消除差异。

增加严格互斥规则可能拒绝过去只因宽松Schema才被接受的组合；契约作者必须先确认原合法集合与现有业务约束，若出现真实旧输入被拒绝，单列breaking，不得自动归入Minor审批。任何删除/放宽原必填、扩展原枚举或其他额外变更，不属于本草案授权范围。

## 7. 产品影响与质量门槛

详见 RESUME-ASSEMBLY-PRD.md 的 AS-01–20。实现次序为契约→事实组装/版本管理→方向AI/建议→独立验收与主线回归，不减少完整范围。至少实测：

- 无JD/AI/网络仍生成原文版本；方向本身不触发请求。
- 母版/旧版本零写入，重试/连点/迟到响应只提交一次，保存失败无半成品。
- 事实编造/越界条目/无效证据拒绝，用户可跳过预览但不能跳过系统验证。
- 旧库、旧备份、新版备份关系、删除影响与历史快照完整。
- 三视口/键盘/axe、十五模板/真实多页PDF、原JD审核和核心业务不回归。
- 串行contracts生成/严格校验/breaking→无缓存全仓门禁→完整浏览器→正常production build，保留受测HEAD与证据。

## 8. 批准记录

- 产品负责人：**2026-10-10本对话明确批准**，原文“批准，按这个方案开发（推荐）”。
- 集成负责人 /root：**批准上述增量CustomResume/任务/API/兼容技术范围**；正式候选仍须独立契约复审，不以作者自检代替PASS。额外breaking/职责变化须另列，不自动包含在此次批准中。
- 批准后更新原PRD决策与相关TRD、契约目录/版本/fixtures/生成产物、客户端兼容和基线；契约、前端/数据、后端、独立测试各自分支/工作树/提交。
- 本CCR不是push、Release、部署、真实用户数据/Key或付费Provider授权。
