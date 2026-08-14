---
title: JDLens V2.0 前端 M0 交付 —— 共享契约审核、缺口清单与工程初始化计划
version: 0.1.0
status: draft-for-review
owner: Kimi K3（前端负责人）
source_docs:
  - PRD-V2.0-P00.md
  - TRD-Frontend-V2.0.md
  - TRD-Backend-V2.0.md（交叉核对）
contract_version: 2.0.0（未冻结，契约文件尚未产出）
created: 2026-08-14
language: zh-CN
---

# 前端 M0：契约审核与工程初始化计划

> 本文是前端工作域的 M0 阶段交付物。范围严格限定为：契约充分性审核、缺口/歧义清单、Contract Change Request（CCR）草案、工程初始化计划、IndexedDB v1 设计、Mock 使用方案与实施分解。不修改任何契约；不开始 M1-M5 功能开发。

## 0. 结论摘要

1. **契约文件尚不存在**。已核查仓库，`packages/contracts/`（OpenAPI、JSON Schema、错误码 JSON、fixtures manifest）均未产出；当前唯一契约来源是前后端两份 TRD 的第 2 章。两章内容已逐行交叉核对，**无漂移**（API 表、信封、SSE、错误码、fixtures 清单完全一致）。
2. **规范级契约基本充分**：HTTP 约定、信封、SSE 协议、错误码表、fixtures 基线、ID/日期/枚举规则已经足够前端搭建工程骨架、任务状态机、错误映射和 Mock 工具链。
3. **字段级契约不充分，是冻结前的唯一阻塞面**。§2.5 的 Schema 注册表是"清单级"而非"字段级"：业务实体（Resume、ResumeVariant、JD、Application、BackupPackage 等）和表达层 Schema（EvidenceRef、ChangeProposal、MatchReport 等）的字段结构尚未定义。前端 IndexedDB v1 的索引层可以先行定稿，但实体写入校验、备份格式和 Mock fixtures 都依赖字段级 Schema。
4. **共识别 12 项缺口/歧义**，其中 6 项阻塞（需 CCR），6 项为非 breaking 澄清。全部以 CCR 草案形式列于第 3 章，等待契约负责人与集成负责人裁决。
5. **前端可在契约冻结前并行推进的工作**：Monorepo 骨架、CI 闸门、设计 Token、PDF 渲染技术样片（TRD §1.2 强制）、Mock Server 工具链、IndexedDB 适配层的 schema 无关部分。依赖实体 Schema 的工作（fixtures 编写、实体校验、备份实现、M1 功能）在冻结前不启动。

## 1. 契约充分性审核（前端消费者视角）

| 审核维度 | 契约现状 | 判定 |
|---|---|---|
| 契约身份与版本 | contractVersion、`X-Contract-Version` 头、base path、`$id` 规则、SemVer 与 breaking 定义均已固定 | 充分 |
| HTTP 通用约定 | 编码、camelCase、RFC 3339 / `YYYY-MM-DD`、UUID v4、Bearer Key、requestId、Content-Type、取消语义均已固定 | 充分 |
| API-01..12 路由与流式性 | 方法、路径、Request/Result Schema 名、可流式标记完整；AI 请求统一 `provider/outputLanguage/promptVersion` | 充分（路由级） |
| 成功/失败信封 | SuccessEnvelope / ErrorEnvelope 结构明确；warnings 分层规则明确（请求级 vs 局部，不重复） | 基本充分，2 处字段缺口（见 G-05、G-06） |
| SSE 协议 | 事件类型、序号单调、eventId 去重、completed 校验后才入审核区、partial 仅暂存，规则完整 | 基本充分，partial 增量语义未定义（G-03） |
| 错误码 | 31 个 code 的 HTTP/retryable/前端默认行为齐备；前后端 TRD 一致；安全阻断不得降级有明文 | 充分；缺 Warning 码注册表（G-04） |
| Mock fixtures 基线 | manifest 字段、必备 fixture 清单（common/API-01..12/API-03/API-05/API-08/API-12/扩展）完整，来源限定 synthetic | 充分（清单级）；fixture 内容依赖实体 Schema |
| 业务实体 Schema | 仅列出必须存在的 Schema 名；字段结构未定义 | **不充分，阻塞**（G-01） |
| 表达层 Schema | ResumeContent/Presentation、TemplateDescriptor、LayoutIssue、ChangeProposal、MatchReport、JdFieldEvidence 仅列名 | **不充分，阻塞**（G-01/G-02） |
| 本地流程 Schema | WizardDraft/ImportTask/MatchTask/AiTaskState/ExtensionHandoff/ConflictRecord 仅列名；状态机在 TRD §7.2 有文字定义 | **不充分，阻塞**（G-01）；另缺 CapturePayload（G-08） |
| 兼容与变更 | non-breaking/breaking 定义、审批流程、CI 双版本 fixture 验证要求明确 | 充分 |

**审核结论**：契约在"协议层"充分，在"数据层"不完整。前端独立开发所需的交互骨架（请求、流式、错误、取消、重试、任务恢复）已经可以设计定稿；涉及实体字段的一切实现必须等待字段级 Schema 冻结。

## 2. 缺口与歧义明细

级别说明：**B** = 阻塞前端独立开发，冻结前必须解决；**C** = 歧义/澄清，non-breaking，建议随冻结一并明确。

### G-01（B）业务实体与表达层 Schema 仅有名称，无字段级定义

- 现象：§2.5 注册表列出 12 个业务实体 + 7 个表达层 Schema，但无字段、类型、必填性、枚举值。PRD 第 9 章是产品语义，不是机器可读契约。
- 前端影响：IndexedDB 实体写入校验、BackupPackage 内容、fixtures 编写、编辑器/资产库数据形态全部无法定稿。这是最大阻塞项。
- 建议：契约负责人在冻结前产出全部实体字段级 Schema，并明确 `Resume = EntityMeta + ResumeContent + ResumePresentation + quality + lifecycle` 的组合关系（当前 Resume 与 ResumeContent/Presentation 的嵌套关系不明）。
- 处置：CCR-01。

### G-02（B）EvidenceRef 无精确定义

- 现象：规则仅说"证据引用必须包含实体、字段/条目定位与原文摘要或范围"。fieldPath 语法、itemId 定位、文本范围表示（偏移？引文？）均未定义。
- 前端影响：F09 证据审核 UI、F03 校对界面"字段—原文"映射、F11 评分证据都依赖稳定指针；指针格式若不稳定，用户编辑条目后证据会悬空。
- 建议：冻结 `EvidenceRef { entityType, itemId?, fieldPath, quote, range? }`，fieldPath 采用 RFC 6901 JSON Pointer，`quote` 为原文摘录（长度上限），`range` 为可选字符偏移。
- 处置：CCR-02。

### G-03（B）SSE `partial` 的增量语义未定义

- 现象：StreamEvent 的 `data: {}` 未规定每个能力的 partial 载荷形态——是完整结果的快照前缀，还是增量 delta？`progress.stage` 的取值集合也未按能力枚举。
- 前端影响：审核队列需要边流边渲染候选（F09 改写建议、F11 题目），增量语义不同会导致完全不同的前端缓冲与去抖设计。
- 建议：约定 partial.data = 截至当前**已完成条目数组的前缀快照**（如 `ChangeProposal[]` 前缀），每条目带临时 `proposalId`；并为每个能力枚举 stage 值（如 API-08：`analyze/evidence/draft/validate`）。
- 处置：CCR-03。

### G-04（B）Warning 无 Schema 与码表

- 现象：错误码有完整注册表，但 `Warning` 只出现在 Schema 名清单中；`PARSE_FILE_ORDER_UNCERTAIN` 这类"200 + warning"的场景没有 warning code 注册表，也没有结构定义。
- 前端影响：无法做 warning 的用户行为映射（error-actions.zh-CN.v2.json 只有 error）；无法区分"提示性 warning"与"需重点校对 warning"。
- 建议：冻结 `Warning { code, message, severity, path? }`，并建立 warning-codes 注册表（初始至少含 `PARSE_FILE_ORDER_UNCERTAIN`、上下文截断、能力降级等）。
- 处置：CCR-04。

### G-05（B）SuccessEnvelope 缺少 `promptVersion` 回传

- 现象：请求可省略 `promptVersion` 使用服务端稳定版，但信封只回传 `provider`/`model`/`usage`，不回传实际使用的 promptVersion。
- 前端影响：F09 要求定向版本记录"模型信息"，F11 要求模型/配置变更时提示一致性风险；没有 promptVersion 回传，ResumeVariant.generationMeta 与模拟面试的可追溯性不完整。
- 建议：AI 类响应的 SuccessEnvelope 增加必填 `promptVersion`；同时明确 `usage` 为可选（供应商可返回时才存在）。
- 处置：CCR-05。

### G-06（B）API-03/05 结果结构的关键字段缺口

- 现象：
  - `FileParseResult` 的文本块没有稳定块标识。API-04 输入引用 API-03 的块，校对界面要做"字段 ↔ 原文块"映射，块身份必须稳定（DOCX 已明确 `pageNumber=null` + blockIndex，但 blockIndex 是否即稳定 ID 未写入契约）。
  - multipart `options` 的 Schema 仅被点名，字段未定。
  - `PARSE_URL_FETCH_FAILED` 的 `error.details` 未承诺携带上游状态类别（F07-AC04 要求"提供状态码类别"）。
- 前端影响：F03 校对界面与 F07 抓取失败诊断无法实现到验收标准。
- 建议：文本块增加 `blockId`（请求内稳定）；冻结 multipart options（语言提示等）；`PARSE_URL_FETCH_FAILED` details 固定含 `upstreamStatusClass`（如 `4xx/5xx/timeout/tls`）。
- 处置：CCR-06。

### G-07（C）`JdFieldEvidence.source` 枚举在实体与 API 结果间不一致

- 现象：JD 实体要求 `source=extracted|inferred|user`，但 API-06 只返回 `extracted|inferred`（后端不接收/保存用户编辑）。
- 建议：同一枚举三值，`user` 仅在本地实体出现，API Result Schema 用子集枚举并在文档注明；避免前端在写入时做私有枚举扩展。

### G-08（B→契约范围澄清）扩展 CapturePayload 不在 Schema 注册表

- 现象：前端 TRD §6.8 定义了站点适配器统一输出 `CapturePayload`，但 §2.5 注册表只有 `ExtensionHandoff`。
- 前端影响：扩展与 Web 之间的交接校验需要共享 Schema；CapturePayload 是交接正文的结构，缺它则扩展 fixtures 无校验依据。
- 建议：`CapturePayload` 加入注册表"本地流程"分类；明确 ExtensionHandoff/CapturePayload 是本地契约产物（不经 HTTP），但同样走冻结与版本管理。
- 处置：CCR-07。

### G-09（C）健康检查端点不在 OpenAPI

- 现象：前端 TRD §11 追溯表中 F01 标注"health 可选"；后端 TRD §11.4 有健康检查（区分进程存活与外部 AI 可用性），但 API-01..12 之外没有契约化路径。
- 前端影响：工作台"联网能力标记不可用"（F01 异常态、F14 离线降级）需要一个轻量、无鉴权的存活探测端点；目前只能用 AI 请求失败来推断，体验差。
- 建议：OpenAPI 增加 `GET /api/v2/health`（non-breaking 新增），响应含 `status` 与可选 `aiReachable` 提示。
- 处置：CCR-08。

### G-10（C）日期与金额的结构化表示未定义

- 现象：规则要求"金额与日期不得用本地化字符串存储"，但简历经历日期允许"至今"、可能只有年月；JD `salaryRange` 与 Application `salary` 的结构未定。
- 建议：冻结 `PartialDate { year, month?, day? }` 或 `YYYY[-MM[-DD]]` 字符串 + `isCurrent` 标志；冻结 `SalaryRange { min?, max?, currency, period }`（period 枚举：month/year/hour 等）。

### G-11（C）Application 需承载"已删除关联"的历史快照字段

- 现象：F10-AC07 要求关联简历/JD 被删除时投递保留可理解的历史快照或"已删除"引用；PRD §9.6 与 Schema 清单均无对应字段。
- 前端影响：这是 Application 实体字段，属于共享 Schema，前端不能私自塞进 customFields。
- 建议：Application 增加可选 `linkedAssetSnapshots`（jdId/resumeVariantId + 删除时保留的标题、公司等最小显示快照）。
- 处置：CCR-09。

### G-12（C）枚举与杂项澄清

- `outputLanguage` 枚举：业务实体 language 为 `zh-CN/en-US/mixed`，AI outputLanguage 是否允许 `mixed` 未说明（建议不允许，mixed 由调用方指定主导语言）。
- `InterviewNextTurnResult` 的输出是 `clarification|followUp|nextQuestion|finishSuggested` 四选一，需定义为 discriminated union Schema；请求侧"必要最近 turns"的摘要结构也需冻结。
- 取消语义：客户端 AbortSignal 后服务端是否发终止事件？建议明确"取消即连接关闭，无 failed 事件"，前端据此区分 cancelled 与 failed。
- `ViewConfig.scope` 枚举（applications/resumes/jds/...）需固定。
- 错误 `details[].path` 建议明确为 RFC 6901 且相对于请求体。
- 处置：CCR-10（合并提交）。

## 3. Contract Change Request 草案

按 PRD §15.4 流程提交，均标记 breaking 级别。以下 CCR 针对的是"尚未冻结的首版契约"，实质是冻结前补全，不涉及已发布版本漂移。

| CCR | 内容 | 对应缺口 | breaking |
|---|---|---|---|
| CCR-01 | 产出全部业务实体 + 表达层 + 本地流程 Schema 的字段级定义；明确 Resume/ResumeContent/ResumePresentation 组合关系 | G-01 | 冻结前补全 |
| CCR-02 | 冻结 EvidenceRef 结构（entityType/itemId/fieldPath/quote/range） | G-02 | 冻结前补全 |
| CCR-03 | 定义 SSE partial 前缀快照语义与各能力 stage 枚举 | G-03 | 冻结前补全 |
| CCR-04 | 冻结 Warning Schema 并建立 warning-codes 注册表 | G-04 | 冻结前补全 |
| CCR-05 | AI 响应信封增加必填 promptVersion；usage 标记可选 | G-05 | 冻结前补全 |
| CCR-06 | FileParseResult 文本块增加 blockId；冻结 multipart options；PARSE_URL_FETCH_FAILED details 含 upstreamStatusClass | G-06 | 冻结前补全 |
| CCR-07 | CapturePayload 加入 Schema 注册表；明确扩展交接 Schema 的本地契约地位 | G-08 | 冻结前补全 |
| CCR-08 | OpenAPI 新增 `GET /api/v2/health` | G-09 | non-breaking 新增 |
| CCR-09 | Application 增加 linkedAssetSnapshots 可选字段 | G-11 | 冻结前补全 |
| CCR-10 | 杂项澄清：outputLanguage 枚举、API-11 请求/响应 union、取消无终止事件、ViewConfig.scope、details.path 语法、JdFieldEvidence.source 子集说明 | G-07/G-12 | 文档澄清 |

前端承诺：在 CCR 裁决前不手写任何上述类型的本地副本；临时开发只用 `unknown` 占位并通过生成的 validator 在运行时拒绝，不产生私有类型分叉。

## 4. 前端工程初始化计划

### 4.1 Monorepo 骨架（契约无关，可立即开始）

按 TRD §1.1 目标布局新建，不触碰旧工程：

```text
apps/web/            Next.js App Router（Landing 静态 + /app 客户端本地优先）
apps/extension/      WXT + Manifest V3
packages/contracts/  由集成流程提供，前端只消费（占位等待冻结）
packages/contract-client/  生成类型 + OpenAPI client + Ajv 校验 + SSE 适配器
packages/domain/     纯业务规则（无 React/HTTP/IndexedDB 依赖）
packages/local-data/ Dexie 适配、迁移、备份、全文索引
packages/ui/         设计 Token + 无业务语义组件
packages/resume-renderer/  布局 AST + DOM 预览 + PDF 适配
packages/test-fixtures/    页面/模板/扩展 DOM 夹具
packages/mock-server/      fixtures 驱动的本地 Mock（见第 6 章）
```

工具链锁定（M0 完成确切版本 + lockfile，写入 ADR-001）：

- pnpm workspaces + Turborepo；Node LTS；TypeScript strict。
- Next.js（App Router）、React Hook Form、Zustand（仅 UI/任务协调）、Dexie、Ajv 2020-12、Tailwind CSS + Radix、Vitest + Testing Library、Playwright + axe。
- 生成链：OpenAPI → TS client（选型在 M0 评估 openapi-typescript / orval，以"SSE 适配 + Ajv 运行时校验"为标准，结论写 ADR-002）。

### 4.2 CI 闸门（M0 建立空管线，逐里程碑填充）

`lint → typecheck → unit → component → contract → e2e → visual → a11y → production build → extension package → dependency/security scan`

M0 阶段先落地：lint、typecheck、unit 骨架、contract-fixture 校验（Ajv 对 manifest 全部 fixture 跑 Schema）、build、依赖扫描。生成物漂移检查（契约版本 + 源文件哈希比对）随 contract-client 一起落地。

### 4.3 PDF 渲染技术样片（M0 强制，TRD §1.2）

候选路径：浏览器端生成（评估 pdf-lib 自绘、Playwright/Chromium print-to-PDF 不可用于用户浏览器，故重点评估 pdf-lib / 自研布局到 PDF 绘制）对比 DOM→打印路径。样片夹具：中文多页、英文、中英混合、超长公司名/链接、五段经历两页。验证项：字体嵌入与文本可复制搜索、A4/Letter 尺寸、250ms 预览预算、灰度可读。结论写 ADR-003；无候选满足 P0 则提交 Decision Request，不降级为图片 PDF。

### 4.4 设计 Token（M0 交付最小集）

色彩/字体/字号/行高/间距/圆角/阴影/层级/动效/断点/打印色/焦点环，CSS variables 输出，亮暗两色域预留。AI 候选、用户原文、系统分析、事实证据四类标识在 Token 层区分（不只依赖颜色）。完整设计系统章节与六类模板设计理由在 M1 前提交评审。

## 5. IndexedDB v1 设计

### 5.1 双库边界（按 TRD §5.1 落定）

- `jdlens-business-v2`：全部业务实体、任务、视图、活动、搜索文档；可备份。
- `jdlens-secrets-v2`：Provider 配置与 Key；独立访问模块 `secretsGateway`，只暴露掩码与写入接口，不输出完整值，不进备份、不进日志。设置页如实说明浏览器无法提供本机秘密隔离，不宣称加密安全。
- localStorage 仅放主题、语言、导航折叠等轻量偏好。

### 5.2 `jdlens-business-v2` v1（Dexie schema）

索引层不依赖实体字段级契约，**本表即 v1 定稿**；实体写入时的 Ajv 校验在契约冻结后接入。

```text
resumes:              id, updatedAt, archivedAt, language, *targetRoles
resumeVariants:       id, parentResumeId, targetJdId, updatedAt, archivedAt
jds:                  id, updatedAt, company, title, parseStatus, sourceUrlHash
applications:         id, status, company, updatedAt, nextStepAt, archivedAt
applicationEvents:    id, [applicationId+occurredAt], type
questions:            id, jdId, category, mastery, updatedAt, *tags
selfIntroDrafts:      id, jdId, resumeId, updatedAt
mockInterviewSessions:id, jdId, resumeId, applicationId, status, updatedAt
activities:           id, createdAt, type, entityId
viewConfigs:          id, scope, updatedAt
taskStates:           id, kind, status, updatedAt, expiresAt
searchDocuments:      entityKey, *tokens, updatedAt
meta:                 key
```

规则：

- 所有实体主键 UUID v4，客户端生成；Resume 各条目保留稳定 `itemId`。
- 实体统一携带 `schemaVersion`、`revision`（单调递增，CAS 用）、`createdAt/updatedAt/archivedAt`。
- `meta` 存放：`schemaVersion`、`lastBackupAt`、`searchIndexVersion`、迁移检查点。
- `searchDocuments`：`entityKey = "{store}:{id}"`，tokens 由 Worker 分词（中文按 bigram + 英文按词）；与实体写入同事务，损坏时按实体全量重建（`searchIndexVersion` 变更即触发重建）。
- `taskStates.kind`：`wizardDraft | importTask | matchTask | aiTask`；`expiresAt` 供过期清理（扩展交接类 TTL 10 分钟）。

### 5.3 `jdlens-secrets-v2` v1

```text
providerConfigs: id, providerId, isDefault, updatedAt
```

Key 作为记录字段仅存于此库；导出诊断信息走 `AIProviderConfigPublic`（契约 Schema，不含 Key）。

### 5.4 事务与并发

- 领域服务统一入口，组件不直连 Dexie 表（TRD §1.2 强制）。
- 原子写入：创建投递 + 首个 `created` 事件同事务；状态变更 + `status_changed` 事件同事务；撤销 = 补偿事务。
- 自动保存：500–800ms 去抖，携带 `baseRevision` CAS；冲突生成 `ConflictRecord`，UI 提供"查看差异/保留当前副本/重新载入"。
- 多标签页：BroadcastChannel 广播实体 revision、任务占用、数据清空；降级 storage event；编辑锁仅提醒。
- 配额不足：内存草稿保持可导出，明确提示未保存，不谎称已保存。

### 5.5 迁移与备份策略

- 迁移 = 纯函数链，升级前写可恢复检查点，失败回滚不半升级。
- 备份格式：**ZIP + manifest**（首版选定，流式读写降低内存峰值）。manifest 含 schemaVersion、appVersion、exportedAt、实体集合与计数、依赖检查结果、每文件 SHA-256、明确排除项（Key、原始上传、缓存、AI 临时响应、日志）。
- 导入顺序：全包读取 → 哈希 → Schema → 依赖图 → 冲突计划 → 用户确认 → 分段可回滚写入 → 重建索引 → 完整性复核。检查模式零写入。
- BackupPackage 的实体集合结构依赖 CCR-01，冻结前排除了实现以外的设计均可定稿。

## 6. Mock 使用方案

### 6.1 Mock Server（packages/mock-server）

- 形态：轻量 Node 服务，默认 `http://127.0.0.1:4010`，读取 `packages/contracts/fixtures/v2/manifest.json` 路由到 fixture 文件；不用 Prism（其 SSE 支持不足）。
- 场景选择：请求头 `X-Mock-Scenario: <fixture-id>`；缺省返回该能力的默认成功 fixture。
- SSE：stream fixture 以 NDJSON 存储（每行一个 StreamEvent），Mock Server 按行回放为 `text/event-stream`，行间注入可配置延迟；支持"完整 / 部分后失败 / 取消"三组记录。取消场景由客户端 Abort 触发，Mock 检测到连接关闭即停止发送。
- 响应头固定 `X-Contract-Version: 2.0.0`；requestId 回显或生成。
- 严格模式：Mock Server 对**请求体**也跑 Ajv 校验，请求不合法返回契约 ErrorEnvelope——让前端在 Mock 阶段就发现请求构造错误。
- Mock 场景不得进入真实 API 代码路径（与后端 TRD §2.7 对齐）。

### 6.2 分层使用

| 层 | 用法 |
|---|---|
| 开发 | `apps/web` 指向 Mock Server；全部 AI/抓取/解析能力可操作 |
| 单元/组件测试 | MSW 按 manifest 注册 handler，直接引用 fixture 文件，不起服务 |
| 契约测试 | 生成 client 对 Mock Server 全路径调用；每个 fixture 的请求/响应/SSE 双向 Ajv 校验；manifest 完整性（必备清单 + SHA-256）纳入 CI |
| E2E | Playwright 启动 web + mock server；用 `X-Mock-Scenario` 覆盖成功、结构错误、可重试错误、流式中断 |
| 扩展测试 | 四站匿名 DOM 快照 + 通用选择文本夹具，独立于后端抓取夹具 |

约束：fixture 全部 `source=synthetic`，禁止真实简历与真实 Key；测试不依赖随机 AI 输出。

## 7. 实施分解

### 7.1 M0 工作分解（契约冻结前后分组）

**A 组：契约无关，立即开始**

| # | 工作项 | 产出 |
|---|---|---|
| A1 | Monorepo 骨架 + pnpm/Turbo + TS strict + lockfile | 仓库可一条命令安装/启动/检查 |
| A2 | CI 空管线（lint/typecheck/unit/build/dep-scan） | 闸门可运行 |
| A3 | 设计 Token 最小集 + `packages/ui` 骨架 | Token 包 + Storybook 或等价目录 |
| A4 | PDF 技术样片与 ADR-003 | 样片报告 + 渲染路径锁定 |
| A5 | Mock Server 工具（manifest 路由、X-Mock-Scenario、SSE 回放、请求校验） | packages/mock-server 可用（先用占位 fixture） |
| A6 | IndexedDB v1 双库 + Dexie 适配层 + 迁移/检查点框架 + BroadcastChannel | local-data 包，实体校验接口预留 |
| A7 | ADR-001 工具链版本、ADR-002 生成链选型 | 决策记录 |

**B 组：契约冻结后启动（M0 收尾）**

| # | 工作项 | 依赖 |
|---|---|---|
| B1 | contract-client 生成链 + 漂移检查 | CCR 全部裁决、契约冻结 |
| B2 | 实体写入 Ajv 校验接入 local-data | CCR-01 |
| B3 | 全套 fixtures 联调（前端侧校验与场景补齐建议） | CCR-01..06 |
| B4 | 备份 ZIP 读写 + 导入检查模式 | CCR-01（BackupPackage） |
| B5 | M0 DoD 验收：本地与 Docker 启动、契约生成与完整检查可运行 | A 组 + B1 |

### 7.2 M0 完成定义（对齐 PRD M0 DoD + 前端 TRD §10）

- 本地与 Docker 均能启动；契约生成与完整检查可运行。
- IndexedDB v1、实体 ID/版本策略、隐私日志基线落地。
- Mock Server 覆盖 API-01..12 路由骨架，契约测试管线就绪。
- PDF 样片结论入 ADR；设计 Token 最小集交付。

### 7.3 M1–M5 状态

不启动。等待：契约冻结 + 本计划中 CCR 全部裁决。M1 启动条件额外包括 B1/B2 完成，确保向导与资产库直接长在生成类型上，不产生任何手写重复类型。

## 8. 风险与前提

1. **契约冻结时间未定**是 M0 关键路径：A 组预计不依赖外部，但 B 组与 M1 全部被 CCR 裁决阻塞。建议集成负责人给出冻结日期。
2. **实体 Schema 与 IndexedDB 索引的耦合**：v1 索引已按 TRD §5.2 定稿；若 CCR-01 的字段级定义改动了已索引字段（如 `sourceUrlHash`、`mastery`），将触发 Dexie 版本升级——冻结前完成字段定义可避免 v2 迁移。
3. **PDF 路径**是 M0 最大技术不确定项，已按 TRD 预留 Decision Request 出口。
4. 本文不修改 PRD/TRD/契约任何内容；CCR 经产品所有者与集成负责人批准后，由契约负责人落文件，前端重新生成类型。
