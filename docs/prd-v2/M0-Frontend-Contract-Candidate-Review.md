---
title: JDLens V2.0 M0 契约候选前端复核报告
version: 1.0.0
status: final
owner: Kimi K3（前端负责人）
reviewed_contract: 2.0.0-draft.1（contract-candidate，frozen=false）
source_docs:
  - PRD-V2.0-P00.md
  - TRD-Frontend-V2.0.md
  - M0-Frontend-Contract-Review.md
  - M0-Backend-Contract-Delivery.md
  - M0-Contract-Decision-Log.md
  - packages/contracts/（全部机器可读产物）
created: 2026-08-14
language: zh-CN
---

# M0 契约候选前端复核报告

## 0. 最终结论

**CHANGES_REQUIRED —— 暂不建议冻结。**

候选契约质量整体良好：协议层（信封、SSE、错误/Warning 码表、fixtures）经独立验证全部真实通过；OpenAPI 与独立 Schema 零漂移；G-02 至 G-07、G-09 至 G-12 的裁决均已正确落地。但存在 **6 项阻塞问题**（实体字段缺口与 TRD 漂移，直接影响 F02/F03/F07/F08/F09/F10 的验收实现）和若干工艺问题。阻塞项全部是冻结前补全性质，不涉及 PRD 范围变更，预计一轮 small delta 即可收口。完成第 5 章列出的 CCR-11 批次后，前端支持冻结。

验证方式声明：本轮审核以真实产物为准——亲自逐字段阅读了 40+ 个核心 Schema、码表与代表性 fixtures；两个独立验证代理分别完成了 106 Schema + 192 fixture 文件的独立 Ajv 校验（含阴性对照）和 OpenAPI 结构/漂移/生成链实测。审核脚本与证据存于 `.m0-review/`，未修改 `packages/contracts/` 任何文件。

## 1. 官方检查结果

```
cd packages/contracts && npm run check
→ generate: 106 schemas, 102 fixtures
→ lint passed: 12 APIs, 106 schemas
→ validate passed: 106 schemas, 102 fixtures
→ check-breaking passed
```

官方 check 全绿，但经独立复核发现其两个盲点（详见 4.6/4.7）：`check-breaking` 的基线已过期且检查项过窄；交付方 validate 使用 `strict:false`，掩盖了非标准 `discriminator` 关键字。

## 2. G-01..G-12 / CCR-01..CCR-10 逐项复核

| 项 | CCR | 裁决 | 复核结果 | 说明 |
|---|---|---|---|---|
| G-01 实体字段级 Schema | CCR-01 | accepted | **部分达成，CHANGES_REQUIRED** | 106 个字段级 Schema 已产出，Resume=content/presentation 显式组合正确，EntityMeta 含 revision（满足 CAS）。但 JD 实体缺字段、MatchTask/ImportTask/WizardDraft 过薄、TemplateDescriptor 缺字段——见 B-1/B-3/B-6。 |
| G-02 EvidenceRef | CCR-02 | modified | **PASS** | `entityType/entityId/itemId/fieldPath(RFC 6901 pattern)/quote/range(unicodeCodePoint 半开区间)` 齐备，quote 与 range 二选一由 anyOf 强制。fixture（api-08 stream-complete）中的实例可稳定定位到 `/work/0/bullets/0` + itemId。非阻塞备注 N-1。 |
| G-03 SSE partial 语义 | CCR-03 | accepted | **PASS** | 九个流式 API 各有专属 `APIxxPartialData`/`APIxxStreamProgress`/stage 枚举（如 API-08: analyze/evidence/draft/validate）；`APIxxStreamEvent` 用 if/then 将 partial.data 约束为对应 PartialData、completed.data 约束为对应 Result 并强制 provider/model/promptVersion；PartialData 带"前缀快照、后者覆盖前者"的文字语义。独立校验：27 个 NDJSON 81 行逐行通过，sequence 单调、eventId 唯一、cancelled 无终态。 |
| G-04 Warning 码表 | CCR-04 | accepted | **PASS** | Warning Schema 含 code/message/severity/path/action；10 个 warning code 与 Schema 内枚举、`warning-codes.v2.json`、`warning-actions.zh-CN.v2.json` 三方一致，无缺失映射。 |
| G-05 promptVersion 回传 | CCR-05 | accepted | **PASS** | `API02SuccessResponse` 等 AI 成功响应 required 含 `provider/model/promptVersion`；流式 completed 事件强制同三字段；usage 保持可选。fixtures（api-01 success、api-08 stream-complete）均已示范。 |
| G-06 API-03/05 字段 | CCR-06 | accepted | **PASS** | TextBlock 含 request 内稳定 `blockId`（UUID）+ `blockIndex` + 可空 `pageNumber` + bbox/styleHints/confidence；FileParseOptions 已字段化（preserveCoordinates/includeStyleHints/languageHint）；ErrorDetail 含 `upstreamStatusClass` 枚举（4xx/5xx/timeout/tls/dns/connection/content-type/too-large/unknown）；JdFetchResult 含 finalUrl/canonical/redirectCount/fetchedAt 等诊断字段。 |
| G-07 JdFieldEvidence source | CCR-10 | accepted | **PASS** | 本地 `JdFieldEvidence.source` 含 `extracted/inferred/user/unavailable/unknown`；API-06 用 `JdAnalysisFieldEvidence` 子集（无 user）。两 Schema 结构同构、边界正确。 |
| G-08 扩展交接 | CCR-07 | accepted | **部分达成，CHANGES_REQUIRED** | CapturePayload 已入注册表且 5 个站点 fixture 全部通过校验；`userConfirmed: const true` 落实双确认。但 ExtensionHandoff 缺 nonce/origin——见 B-4。 |
| G-09 health 端点 | CCR-08 | modified | **PASS（接受修改裁决）** | `/health/live` 与 `/health/ready` 已契约化，与后端 TRD §11.4 逐字一致：`security: []`、无 aiReachable、503 返回 ErrorEnvelope。前端离线/联网标记用 ready 探测 + API-01 + 请求失败三类信号即可满足 F01/F14，无信息缺口。备注：`servers` 仅 mock 地址且未含 `/api/v2` base path（路径编进 path 键），生成 client 时前端自行拼接前缀，见 N-6。 |
| G-10 PartialDate/SalaryRange | CCR-10 | accepted | **PASS（附非阻塞备注）** | PartialDate `{year required, month?, day?}` + 条目级 `current` 布尔可支撑表单与展示；SalaryRange `{minimum/maximum/currency(ISO3)/period(hour/day/month/year)}` 可用于筛选排序。备注 N-2（day 可脱离 month 出现）、N-3（"14 薪"等中国惯例需 notes 承载）。 |
| G-11 linkedAssetSnapshots | CCR-09 | accepted | **PASS** | Application 含 `linkedAssetSnapshots[]`（assetType=jd/resumeVariant、assetId、deleted、title、company、capturedAt），maxItems=2 与 jdId/resumeVariantId 两个关联位匹配，可表达"已删除"引用（F10-AC07）。 |
| G-12 杂项澄清 | CCR-10 | modified | **PASS（附 1 项工艺问题）** | outputLanguage 全部请求固定 `zh-CN/en-US`；API-11 结果为 action const 四分支 oneOf union；取消 fixtures 均无终态事件；ViewConfig.scope 枚举固定；ErrorDetail/Warning 的 path 均为 RFC 6901 pattern。工艺问题：3 个 Schema 使用非标准 `discriminator` 关键字（B-8 的子项，严格说不合 2020-12 宣称，改为 `x-discriminator` 即可）。 |

## 3. 独立结论（按产物类别）

### 4.1 OpenAPI —— PASS（附条件与备注）

- openapi 3.1.0 + jsonSchemaDialect 2020-12；12 个业务路径方法与路径逐字正确；`/health/live`、`/health/ready` 齐备；paths 总数恰 14，无多余端点。
- bearerAuth 声明正确；全文 0 处 `apiKey` 字段（唯一命中是 BackupPackage.exclusions 枚举值 `"apiKeys"`，为排除清单语义，非凭证）。
- 全部操作 12 档错误响应引用 ErrorEnvelope 并带 `X-Contract-Version`/`X-Request-Id` 头；API-03 为 multipart；9 个流式 API 声明 `text/event-stream` 并以 `x-sse-event-schema` 指向对应 StreamEvent Schema。
- 漂移检查：OpenAPI 不内联 Schema，统一外部引用 `../schemas/v2/*.schema.json`；沙箱重生成与签入产物 **106/106 字节一致，0 漂移**。
- 备注：servers 仅 mock 地址、无 `/api/v2` base path；OpenAPI 文件实为 JSON 排版（合法 YAML 子集，不影响解析）。

### 4.2 JSON Schema —— PASS（1 项工艺问题）

- 106/106 在 Ajv 2020-12（addFormats，strict）下编译通过；`$id` 全部唯一且符合 `https://schemas.jdlens.local/v2/{Name}.schema.json` 规则；59 个内部 `$ref` 全部可解析。
- 业务实体覆盖 PRD 第 9 章全部语义：ResumeContent 七类模块 + customSections 均带稳定 itemId；ResumeVariant 完整快照 + generationMeta（含 promptVersion、sourceResumeVersion）+ accepted/rejectedChangeIds；ChangeProposal 用 if/then 强制 E1/E2 必有 suggestedText、E3 必有 question 且 suggestedText=null；MatchReport 含 score(0-100)+weights+explanation+`noHiringProbability: const true`；InterviewReportResult 六维度 + quotedAnswerExcerpt + `hiringProbabilityIncluded: const false`。
- 工艺问题 B-8：`API11StreamEvent`、`API11SuccessResponse`、`InterviewNextTurnResult` 使用非标准关键字 `discriminator`（JSON Schema 2020-12 无此关键字），strict 模式报错；建议改为 `x-discriminator` 注解。

### 4.3 错误码 —— PASS

- 31 个 code 与 TRD §2.6 表逐字一致（code/HTTP/retryable）；`error-actions.zh-CN.v2.json` 31 条映射无缺失；fixtures 中 37 处 error.code 全部在目录内且 retryable/httpStatus 与目录一致。

### 4.4 Warning —— PASS

- 10 个 code、Schema 枚举、码表、中文行为映射四方一致；`PARSE_FILE_ORDER_UNCERTAIN`（200 warningOnly）等场景与 TRD 对齐。

### 4.5 SSE —— 契约 PASS / 生成链有缺口（见 4.8）

- 契约层面无缺陷：事件条件必填、类型枚举、取消无终态、前缀快照语义均已机器可读落实。
- 独立复核更正一点：交付方 validate 脚本对流事件载荷约束验证不充分（其 strict:false + 顶层 `data: {}`），但 **Schema 本身的 if/then 分支确实约束了 completed/partial 载荷类型**（已抽查 API08StreamEvent 确认），独立校验 9 个 completed 载荷全部通过对应 Result Schema。契约无需因此修改；建议交付方增强其 validate 脚本。

### 4.6 fixtures —— PASS（1 项内容缺口）

- 102 条目、192 文件 SHA-256 全对；90 请求 + 75 响应 + 81 行 NDJSON 在独立 Ajv 严格校验下 **0 失败**；10 项阴性对照（删必填字段、改类型、乱序、重复 eventId、伪造错误码等）全部被捕获——校验链真实有效，非"只验证 JSON 可解析"。
- 覆盖清单精确命中 TRD §2.7 全部必备项（common 7、每 API 三基础场景、流式三场景、API-03 九类、API-05 SSRF 九类、API-08 E1-E4、API-12 四类、扩展 5 站点），孤儿文件 0。
- 内容缺口 B-7：API-08 `immutable-fact-detection` fixture 实际载荷为 0 提案 + `rejectedE4Count=1`，**没有任何 fixture 演示 riskFlags/normalizedOnly 的正常携带形态**（如数字变化被标记但保留为规范化建议），与 TRD §2.7"数字/日期/公司变化检测"的意图不符。

### 4.7 基线与 breaking 检查 —— 工艺问题（冻结前必须处理）

- `baselines/jdlens-api.2.0.0-draft.1.json` 是旧版生成器产物（绝对 URL $ref、无 jsonSchemaDialect、无 examples），与当前 yaml 仅语义等价、字面不一致；生成器"baseline 已存在则跳过"导致其从未刷新。
- `check-breaking.mjs` 只检查 path/方法/状态码/requestBody.required 四项，对 Schema 字段、枚举、$ref 风格变化无感；且 check 流程是先 generate 再比对陈旧基线，**对 Schema 级漂移为永真检查**。冻结前需刷新基线并加强检查项（至少覆盖字段删除/重命名、必填变化、枚举变化），否则"CI 拒绝漂移"的承诺不成立。

### 4.8 前端生成链验证 —— 有条件 PASS（不需要手写重复业务类型；SSE 需自定义适配）

实测（openapi-typescript 7.13.0 + typescript 5.9.3，strict）：

- **HTTP 主体可生成**：14 个操作的请求/响应类型生成后 `tsc --noEmit` 零错误；API-11 oneOf 正确生成为可辨识联合。**前置条件**：独立 Schema 内部 `$ref` 使用虚构绝对 URL（`https://schemas.jdlens.local/...`），生成前必须做一步 base 重写或配置 resolver——这应固化进 `packages/contract-client` 的生成脚本，不构成契约修改理由。
- **本地实体类型可生成**：Resume/JD/Application/BackupPackage 等 29 个非 HTTP Schema 不在 OpenAPI 面内，经 `json-schema-to-typescript` 从独立 Schema 全量生成（106/106 编译通过）。两条生成链均以契约为单一来源，**前端不需要手写任何重复业务类型**。
- **SSE 必须由前端自定义适配（明确清单）**：①`text/event-stream` 在生成物中仅为 `string`，27 个流式类型需经 json-schema-to-typescript 另行生成；②事件分类型判别（if/then）不进 TS 类型，前端 SSE 适配器须自行实现 eventId 去重、sequence 校验、按 type 的运行时 Ajv 窄化；③`allOf if/then` 条件约束（E1/E2/E3、ProviderInvocation custom 必填 baseUrl 等）在所有生成路径下都丢失，**运行时 Ajv 校验是必须项而非可选项**——这与前端 TRD §1.2"Ajv 2020-12 运行时校验"的既定设计一致，不因此要求修改契约。

## 5. 阻塞问题（CHANGES_REQUIRED，冻结前必须解决）

以下构成 **CCR-11 批次**草案，均为冻结前补全/对齐，无 PRD 范围变更。

### B-1（CCR-11a）JD 实体无法完整承载 API-06 分析结果

- 证据：`schemas/v2/JD.schema.json` 顶层字段仅 hardSkills/softSkills/keywords 等；`schemas/v2/JdAnalysisResult.schema.json` 返回 `skills`（单一列表）、`education[]`、`experienceYears`、`languageRequirements[]`。
- 影响：PRD F07 核心字段明确含 education、experienceYears、languageRequirements；分析结果三个字段无处落库，`skills`→`hardSkills/softSkills` 的拆分映射也无契约定义，前端只能私造规则（违反"不擅自接受有歧义的字段"）。
- 建议：JD 实体补齐 `education[]`、`experienceYears`（可空结构化或字符串+证据）、`languageRequirements[]`；API-06 输出的 `skills` 拆分为 `hardSkills/softSkills` 两列表，与实体对齐。

### B-2（CCR-11b）AiTaskState 与 TRD §7.2 状态机漂移

- 证据：`AiTaskState.schema.json` status 枚举为 `idle|running|partial|completed|failed|cancelled|unknown`；前端 TRD §7.2 统一状态机为 `draft→queued→running→partial→validating→reviewable→committed`，旁路 `cancelled|failed|expired`。
- 影响：`reviewable`（待审核）与 `committed`（已写入）是 AI 候选"未确认不写入事实实体"（TRD 0.2 约束 3）和刷新恢复的关键状态，当前 Schema 无法持久化；`expired` 缺失使过期清理语义不完整。另 AiTaskState 无 `retryOfRequestId`（TRD §7.2 要求）与 `expiresAt`。
- 建议：按 TRD §7.2 枚举对齐，并补 `retryOfRequestId`、`expiresAt`（可空）。

### B-3（CCR-11c）MatchTask / ImportTask / WizardDraft 过薄，刷新恢复无载体

- 证据：
  - `MatchTask` 仅 taskId/resumeId/jdId/stage/reviewedChangeIds/updatedAt——无 MatchReport、ChangeProposal[]、审核决定明细、输入 revision、partial 暂存（TRD §6.9 明确要求这些入 MatchTask）。
  - `ImportTask` 仅 result=FileParseResult——无 ResumeStructureResult/校对编辑态/未归类片段归置；stage 枚举缺 `committing`（TRD §6.3 九阶段）。
  - `WizardDraft` 仅 content=ResumeContent——母版名称、language、模板场景/纸张选择不在 ResumeContent 内，F02-AC01"恢复全部字段"缺载体。
- 影响：F09-AC07、F03 主流程异常恢复、F02-AC01 均无法按验收标准实现。
- 建议：MatchTask 增加 report（可空）、proposals[]、decisions[]（proposalId+decision+editedText）、inputRevisions、partialData（受约束 map）；ImportTask 补 `committing` 阶段与 structureResult/校对状态字段；WizardDraft 增加 name、language、templateId、paper 等完成页字段。

### B-4（CCR-11d）ExtensionHandoff 缺 nonce 与目标 origin

- 证据：`ExtensionHandoff.schema.json` 仅 handoffId/createdAt/expiresAt/payload/consumedAt；前端 TRD §6.8 要求 128-bit nonce 握手、URL 只放 handoffId、校验 origin/nonce/TTL。
- 影响：F08 一次性交接的安全语义（防重放、来源校验）无法在共享 Schema 层表达与持久化，扩展 fixtures 也无从覆盖 nonce 错误场景。
- 建议：增加 `nonce`（128-bit，hex/base64 格式约束）与 `targetOrigin`（https origin 格式约束）必填字段。

### B-5（CCR-11e）ViewConfig 无法持久化 F10 视图配置

- 证据：`ViewConfig.schema.json` 的 columns 仅为 `string[]`；无列宽、冻结、显隐（数组顺序只能表达顺序）、密度、看板卡片字段、日历日期范围。
- 影响：F10 表格"列显隐、列排序、列宽、冻结核心列、密度切换"与看板"卡片显示字段可配置"刷新后不可恢复（F10-AC01 同一数据同一筛选的跨视图一致也依赖完整 ViewConfig）。
- 建议：columns 改为对象数组 `{id, visible, width?, frozen?}`；增加 `density` 枚举、`boardCardFields: string[]`、可选 `calendarRange`。filters 当前为无约束 object，建议加 `x-jdlens-map` 受约束 map 或显式结构，至少文档化键空间。

### B-6（CCR-11f）TemplateDescriptor 缺 TRD §6.6 强制字段

- 证据：现有 id/version/name/supportedLanguages/scenarios（六场景枚举齐全）/columns/density/atsRisk；TRD §6.6 要求"至少包含 id、version、scene、languages、columns、density、atsRisk、**supportedPaper、rendererVersion** 与设计说明"。
- 影响：F06 模板注册缺纸张能力与渲染器版本声明，模板质量闸门与渲染器升级兼容性无契约依托。
- 建议：补 `supportedPaper: ["A4","Letter"]` 子集枚举数组、`rendererVersion: string`、`designRationale: string`。

### B-7（CCR-11g）API-08 变化检测 fixture 内容不符意图

- 证据：`fixtures/v2/api-08/immutable-fact-detection.response.json` 为 `proposals: []`、`rejectedE4Count: 1`；全套 102 个 fixture 中没有任何 riskFlags 非空或 `normalizedOnly: true` 的实例。
- 影响：前端无从对"数字/日期/公司变化被标记但保留为规范化建议"的 UI（F09 风险标志展示、单独确认）做 fixture 驱动开发与契约测试。
- 建议：修订该 fixture（或新增）使其包含带 `riskFlags: ["number-change"]` 且 `normalizedOnly: true` 的提案。

### B-8（CCR-11h）工艺项合并

- 3 个 Schema 的非标准 `discriminator` 关键字改为 `x-discriminator`（见 4.2）。
- 刷新 baseline 并加强 `check-breaking.mjs` 检查项（见 4.7）；建议交付方 validate 开启 strict 并补流事件载荷校验。

## 6. 非阻塞建议（不阻塞冻结，可冻结后以 non-breaking 方式处理或仅文档化）

- **N-1** EvidenceRef 当 `entityType=sourceText` 时 `entityId` 仍为必填 UUID，调用方需临时造 ID；建议文档说明或允许 sourceText 时 entityId 可空。
- **N-2** PartialDate 允许 `{year, day}` 缺 month 的语义非法组合；建议加 `day 依赖 month` 的 if/then 约束。
- **N-3** SalaryRange 无法表达"14 薪"等中国惯例倍数；可用 notes/details 承载，文档化即可。
- **N-4** ChangeProposal.targetField 是自由字符串，但 fixture 实际使用 JSON Pointer（`/work/0/bullets/0`）；建议加 RFC 6901 pattern 并考虑增加可选 `itemId`，避免排序后指针漂移。
- **N-5** Resume.targetRoles 与 ResumeContent.targetRoles 重复定义，需文档说明权威来源（建议以 Resume 顶层为准）。
- **N-6** OpenAPI servers 仅 mock 地址且无 `/api/v2` base path；冻结时建议补说明或 server 模板，避免各端拼接不一致。
- **N-7** ResumeVariant.targetJdId 为必填；若未来支持"无 JD 的派生副本"会受限，当前 F09 流程均有 JD，可接受。
- **N-8** ImportTask/MatchTask/WizardDraft/AiTaskState 均无 `expiresAt`（B-2 已要求为 AiTaskState 补）；建议四个本地流程 Schema 统一过期字段策略。
- **N-9** FileParseRequest 是 fixture 的 JSON 表示法（contentBase64/syntheticContent），不进入 OpenAPI multipart 面；Mock Server 需自行完成 multipart↔JSON 映射，前端 M0 Mock 计划已预留。
- **N-10** QuestionGenerateRequest.count 已固定 maximum=30，符合后端 TRD"数量上限契约化"要求，无需处理，仅记录确认。

## 7. 冻结建议

**不建议当前冻结。** 建议集成负责人按以下顺序收口：

1. 裁决并落实 CCR-11a..11h（全部为冻结前补全，无 breaking 争议——契约尚未冻结）；
2. 重新生成产物、刷新 baseline、以加强后的检查链复跑 `npm run check` 与前端独立校验脚本（`.m0-review/` 可复用）；
3. 前端对 delta 做快速复审（预计 1 个工作日内）；
4. 双方确认后冻结 `2.0.0`，前端随即启动 M0 B 组（contract-client 生成链、实体校验接入、fixtures 联调、备份实现）。

在冻结完成前，前端不启动 M1-M5，不实现依赖真实后端的业务逻辑，不手写任何契约类型的本地副本。
