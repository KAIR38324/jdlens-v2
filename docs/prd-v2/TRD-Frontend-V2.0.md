---
title: JDLens V2.0 前端技术需求文档
version: 2.0.0
status: approved-for-implementation
owner: Kimi K3
source_prd: PRD-V2.0-P00.md
contract_version: 2.0.0
created: 2026-08-14
language: zh-CN
---

# JDLens V2.0 前端技术需求文档（TRD）

> 本文是 Kimi K3 的前端实施基线，覆盖 Web、浏览器本地数据、简历渲染与导出、浏览器扩展及前端测试。本文只依据 JDLens V2.0 P00 PRD 制定；V2.0 必须从零实现，不读取、复制或迁移旧工程代码、路由、组件、状态、Schema 或样式。若本文与 PRD 冲突，以 PRD 为准。

## 0. 文档目标与强制约束

### 0.1 交付目标

前端工作域必须在后端未完成时，仅依赖冻结的共享契约、生成类型、Mock Server 与固定 fixtures，独立完成并验证 F01-F14 的全部前端产品行为。接入真实 API 时不得重写业务实体、错误语义或页面流程。

### 0.2 不可变约束

1. 不削减 F01-F14、NFR-01 至 NFR-12 或对应验收标准。
2. 浏览器 IndexedDB 是业务实体的唯一权威持久化源；服务端不得成为业务数据源。
3. AI 候选在用户采纳前不得写入 Resume、ResumeVariant、JD 或其他事实实体。
4. API Key 只保存在独立本地秘密区，请求时通过 `Authorization` 临时发送；不得进入 URL、普通状态、日志、备份、错误报告或扩展。
5. 共享类型只能由 `packages/contracts` 的 JSON Schema/OpenAPI 生成，不得复制或手写同名接口。
6. 自我介绍归属面试准备，不建立一级导航。
7. V2.0 不实现账号、云同步、服务端业务数据库、OCR、语音面试、自动投递、PWA 安装承诺或隐藏的 P1/Major 功能。
8. 技术阻碍 P0 时必须提交 Decision Request，不得以技术便利静默降级。

### 0.3 第 15 章责任边界

| 工作项 | 前端责任 | 后端/共享契约边界 |
|---|---|---|
| Web IA、设计系统、页面状态 | 设计并实现，A/R | 后端不规定页面结构 |
| IndexedDB、事务、迁移、备份 | A/R | 后端不存储业务数据 |
| 简历编辑、模板、预览、PDF | A/R | 后端仅可提供无状态辅助，不能成为持久化依赖 |
| 投递四视图与统计 | A/R，本地计算 | 无必需后端能力 |
| AI 交互与证据审核 | A/R UI、任务恢复与本地写入 | 后端提供 API-01/02/04/06-12 |
| 浏览器扩展 | A/R | 后端仅提供 PRD 已定义的网页/AI能力 |
| API、Provider、Prompt、抓取、文件解析 | 消费、展示、取消、重试 | 后端 A/R |
| OpenAPI、Schema、错误码、fixtures | 消费、生成类型、维护前端 Mock | 共享契约为语义权威 |

## 1. 目标架构

### 1.1 新建 Monorepo 逻辑布局

以下是 V2.0 新工程目标布局，不代表或继承现有仓库结构：

```text
apps/
  web/                    公开 Landing 与本地工作台
  extension/              Chrome/Edge Manifest V3 扩展
packages/
  contracts/              冻结的 OpenAPI、JSON Schema、错误码、fixtures
  contract-client/        从契约生成的 TS 类型与 API client
  domain/                 纯前端本地业务规则，不含 HTTP/UI
  local-data/             IndexedDB、迁移、备份、全文索引
  ui/                     设计 Token 与无业务语义基础组件
  resume-renderer/        模板注册、布局 AST、预览与 PDF 适配
  test-fixtures/          前端页面、模板、扩展 DOM 夹具
```

共享契约包由集成流程冻结；前端工作域只提交契约变更提案，不单方面改变 `$id` 或枚举。

### 1.2 技术基线

本 TRD 采用以下绿色开发基线；M0 锁定确切版本和 lockfile。选择相同类别的开源工具不构成旧代码复用，任何包迁移、源码复制或配置继承仍被禁止。

| 层 | 技术选择 | 约束 |
|---|---|---|
| Workspace | pnpm workspaces + Turborepo | Web、扩展、契约和共享包统一检查；不发布私有重复类型 |
| Web | Next.js App Router + React + TypeScript strict | Landing 静态/SSR；`/app` 客户端本地优先；只按本 TRD 新建路由 |
| 样式/组件 | CSS variables + Tailwind CSS + Radix primitives | Kimi K3 自定视觉；语义、键盘与焦点行为不可覆盖掉 |
| 表单 | React Hook Form；Schema adapter 使用生成的 JSON Schema validator | 业务 Schema 不再维护 Zod twin；表单草稿与实体提交分离 |
| 页面状态 | Zustand 仅承载 UI/任务协调 | 业务实体不复制成长期全局真值，权威数据来自 IndexedDB gateway |
| IndexedDB | Dexie 薄适配层 | 事务、索引、版本迁移、live query；组件不得直接访问 Dexie 表 |
| 契约 | OpenAPI 生成 client + Ajv 2020-12 | request/response/SSE completed 运行时校验 |
| 扩展 | WXT 构建 Manifest V3 | Chrome/Edge 独立包、最小权限、可测试适配器 |
| 测试 | Vitest + Testing Library + Playwright + axe | fixture 驱动契约/E2E/视觉/a11y；不依赖真实 AI |

简历渲染采用“语义布局 AST + DOM 预览适配器 + 浏览器 PDF 适配器”。M0 必须用中文多页、英文、混合语言和长文本做技术样片，对候选 PDF 库验证字体嵌入、文本提取、A4/Letter 与 250ms 预览预算；通过样片的具体库写入 ADR 后锁定。若无候选路径满足 P0，提交 Decision Request，不得改成图片 PDF 或删减模板。

复杂渲染、全文索引、备份校验和大数据统计在 Web Worker 中运行，避免阻塞输入。数据请求层只使用生成的 OpenAPI client；AI 流式请求由同一 client 的 SSE 适配器处理。

### 1.3 分层与依赖方向

```mermaid
flowchart LR
    pages["Routes / Features"] --> application["Application services"]
    pages --> ui["Design system"]
    application --> domain["Pure domain rules"]
    application --> local["Local data gateway"]
    application --> api["Generated contract client"]
    local --> idb["IndexedDB"]
    api --> mock["Mock Server or Stateless API"]
    renderer["Resume renderer"] --> domain
    extension["MV3 extension"] --> handoff["One-time local handoff"]
    handoff --> pages
```

依赖规则：`domain` 不依赖 React、IndexedDB 或 HTTP；页面不直接拼装数据库查询、SSE 信封或 Provider 请求；`ui` 不依赖业务实体；模板不修改简历内容。

## 2. 共享契约基线（前后端一致）

### 2.1 契约身份与目录

| 项目 | 固定值 |
|---|---|
| contractVersion | `2.0.0` |
| 契约响应头 | `X-Contract-Version: 2.0.0` |
| HTTP base path | `/api/v2` |
| OpenAPI | `packages/contracts/openapi/jdlens-api.v2.yaml` |
| Schema root | `packages/contracts/schemas/v2/` |
| 错误码 | `packages/contracts/errors/error-codes.v2.json` |
| 用户行为映射 | `packages/contracts/errors/error-actions.zh-CN.v2.json` |
| Fixtures manifest | `packages/contracts/fixtures/v2/manifest.json` |
| Mock Server | 由 OpenAPI examples + fixtures 驱动，默认 `http://127.0.0.1:4010` |
| Schema dialect | JSON Schema 2020-12 |
| OpenAPI version | 3.1.x |

所有 Schema `$id` 使用 `https://schemas.jdlens.local/v2/{name}.schema.json`。生成物必须带契约版本与源文件哈希；CI 拒绝未重新生成或发生漂移的类型。

### 2.2 通用 HTTP 约定

- JSON 使用 UTF-8；字段名为 camelCase；日期时间为带时区的 RFC 3339；日期为 `YYYY-MM-DD`。
- 实体 ID、`requestId`、`taskId`、`eventId` 使用 UUID v4；本地条目 `itemId` 同样稳定且全局唯一。
- AI Key 只使用 `Authorization: Bearer <BYO_KEY>`，OpenAPI 将其声明为 `bearerAuth`，任何请求/响应 Schema 都不得出现 `apiKey`。
- 客户端可传 `X-Request-Id`；服务端验证 UUID 后回显，否则生成新值。
- `Content-Type: application/json`；文件解析仅 `multipart/form-data`；SSE 使用 `Accept: text/event-stream`。
- 单次列表型 AI 输出不采用 HTTP 分页；业务实体分页完全在本地。若未来增加服务端列表，统一使用不透明 `cursor`，不得回填到 V2 P0 实体。
- 客户端超时只是 UI 策略；取消必须触发 `AbortSignal`，关闭 SSE/请求并停止接受后续事件。

### 2.3 API-01 至 API-12

| ID | 方法与路径 | 请求 Schema | 成功 data Schema | 可流式 |
|---|---|---|---|---|
| API-01 | `POST /api/v2/ai/connections:test` | `ConnectionTestRequest` | `ConnectionTestResult` | 否 |
| API-02 | `POST /api/v2/ai/resume-fields:assist` | `ResumeFieldAssistRequest` | `ResumeFieldAssistResult` | 是 |
| API-03 | `POST /api/v2/files/resumes:parse` | multipart `file` + `options` | `FileParseResult` | 否 |
| API-04 | `POST /api/v2/ai/resumes:structure` | `ResumeStructureRequest` | `ResumeStructureResult` | 是 |
| API-05 | `POST /api/v2/web/jds:fetch` | `JdFetchRequest` | `JdFetchResult` | 否 |
| API-06 | `POST /api/v2/ai/jds:analyze` | `JdAnalyzeRequest` | `JdAnalysisResult` | 是 |
| API-07 | `POST /api/v2/ai/matches:report` | `MatchReportRequest` | `MatchReport` | 是 |
| API-08 | `POST /api/v2/ai/resumes:rewrite` | `ResumeRewriteRequest` | `ResumeRewriteResult` | 是 |
| API-09 | `POST /api/v2/ai/interview/questions:generate` | `QuestionGenerateRequest` | `QuestionGenerateResult` | 是 |
| API-10 | `POST /api/v2/ai/interview/self-intros:generate` | `SelfIntroGenerateRequest` | `SelfIntroGenerateResult` | 是 |
| API-11 | `POST /api/v2/ai/interview/turns:next` | `InterviewNextTurnRequest` | `InterviewNextTurnResult` | 是 |
| API-12 | `POST /api/v2/ai/interview/reports:generate` | `InterviewReportRequest` | `InterviewReportResult` | 是 |

AI 请求体统一含 `provider: ProviderInvocation`、`outputLanguage`、`promptVersion`（可省略以使用服务端当前稳定版）和能力输入。`ProviderInvocation` 仅含 `providerId`、`baseUrl`、`model` 与可选调用参数，不含 Key。前端保存的 provider 配置在调用前映射为该对象。

### 2.4 通用响应与 SSE

成功信封 `SuccessEnvelope<T>`：

```json
{
  "requestId": "8d8352fe-44b3-4cb6-9575-33e6a5f7c277",
  "data": {},
  "warnings": [],
  "provider": "kimi",
  "model": "user-selected-model-id",
  "usage": { "inputTokens": 0, "outputTokens": 0, "totalTokens": 0 }
}
```

顶层 `warnings` 只放请求级、可面向用户处理的警告；字段、文本块或候选的局部 warning 放在对应结果对象中。前后端不得把同一警告同时放入两处。

失败信封 `ErrorEnvelope`：

```json
{
  "requestId": "8d8352fe-44b3-4cb6-9575-33e6a5f7c277",
  "error": {
    "code": "VALIDATION_SCHEMA",
    "message": "请求字段未通过校验",
    "retryable": false,
    "details": [{ "path": "/input/title", "reason": "required" }]
  }
}
```

SSE 每个事件的 `data` 都必须通过 `StreamEvent` Schema：

```json
{
  "eventId": "89a51b3c-4071-473d-b9fd-bc3b0ca27d16",
  "requestId": "8d8352fe-44b3-4cb6-9575-33e6a5f7c277",
  "sequence": 3,
  "type": "partial",
  "capability": "API-08",
  "timestamp": "2026-08-14T10:00:00Z",
  "progress": { "stage": "rewrite", "completed": 2, "total": 5 },
  "data": {}
}
```

事件类型固定为 `started | progress | partial | warning | completed | failed`。只有 `completed.data` 通过对应成功 Schema 后才可进入审核队列；`partial` 只能显示和暂存在任务草稿中。`failed.error` 使用同一 `ErrorObject`。序号必须单调递增；重复事件按 `eventId` 去重。

### 2.5 JSON Schema 注册表

| 分类 | 必须存在的 Schema |
|---|---|
| 公共 | `EntityMeta`、`SuccessEnvelope`、`ErrorEnvelope`、`ErrorObject`、`Warning`、`Usage`、`StreamEvent`、`EvidenceRef`、`ProviderInvocation` |
| 业务实体 | `Resume`、`ResumeVariant`、`JD`、`Application`、`ApplicationEvent`、`Question`、`SelfIntroDraft`、`MockInterviewSession`、`Activity`、`ViewConfig`、`BackupPackage`、不含 Key 的 `AIProviderConfigPublic` |
| 本地流程 | `WizardDraft`、`ImportTask`、`MatchTask`、`AiTaskState`、`ExtensionHandoff`、`ConflictRecord` |
| API | 上表 12 组 Request/Result Schema 与 API-03 multipart options |
| 表达 | `ResumeContent`、`ResumePresentation`、`TemplateDescriptor`、`LayoutIssue`、`ChangeProposal`、`MatchReport`、`JdFieldEvidence` |

Schema 强制规则：`additionalProperties: false`，仅 `customFields`、Provider 扩展参数和版本化 `metadata` 可使用受约束 map；枚举 ID 稳定；未知枚举进入显式兼容态，不能强制映射成已有值；金额与日期不得用本地化字符串存储；证据引用必须包含实体、字段/条目定位与原文摘要或范围。

### 2.6 共享错误码

| code | HTTP | retryable | 前端默认行为 |
|---|---:|---:|---|
| `VALIDATION_REQUIRED` | 400 | 否 | 聚焦缺失字段，保留全部输入 |
| `VALIDATION_SCHEMA` | 400 | 否 | 显示字段级详情，不原样重试 |
| `VALIDATION_UNSUPPORTED_MEDIA_TYPE` | 415 | 否 | 提示仅 PDF/DOCX |
| `VALIDATION_PAYLOAD_TOO_LARGE` | 413 | 否 | 显示 10MB 与部署限制 |
| `AI_KEY_MISSING` | 401 | 否 | 打开设置或选择无 AI 路径 |
| `AI_KEY_INVALID` | 401 | 否 | 要求重新输入 Key |
| `AI_KEY_PERMISSION_DENIED` | 403 | 否 | 显示权限诊断 |
| `PROVIDER_MODEL_NOT_FOUND` | 422 | 否 | 允许修改模型 ID |
| `PROVIDER_BALANCE_INSUFFICIENT` | 402 | 否 | 显示厂商余额提示 |
| `PROVIDER_CONTENT_POLICY` | 422 | 否 | 保留草稿并解释限制 |
| `PROVIDER_RESPONSE_INVALID` | 502 | 是 | 保留 partial，允许一次重试/换模型 |
| `PROVIDER_UNAVAILABLE` | 503 | 是 | 换配置或稍后重试 |
| `RATE_LIMITED` | 429 | 是 | 使用 `Retry-After` 倒计时 |
| `NETWORK_DNS_FAILED` | 502 | 是 | 展示网络诊断 |
| `NETWORK_CONNECTION_FAILED` | 502 | 是 | 保留任务并重试 |
| `NETWORK_UPSTREAM_RESET` | 502 | 是 | 保留已完成阶段 |
| `PARSE_FILE_UNSUPPORTED` | 422 | 否 | 建议合法文件或向导 |
| `PARSE_FILE_ENCRYPTED` | 422 | 否 | 要求解除加密后重试 |
| `PARSE_FILE_CORRUPT` | 422 | 否 | 建议重新导出文件 |
| `PARSE_FILE_NO_TEXT` | 422 | 否 | 说明不支持 OCR |
| `PARSE_FILE_ORDER_UNCERTAIN` | 200 warning | 否 | 重点校对块顺序 |
| `PARSE_URL_FETCH_FAILED` | 422 | 是 | 提供粘贴正文兜底 |
| `PARSE_AI_OUTPUT_INVALID` | 502 | 是 | 展示已提取原文，允许手工归类 |
| `SECURITY_URL_SCHEME_BLOCKED` | 400 | 否 | 仅允许 HTTP/HTTPS |
| `SECURITY_PRIVATE_ADDRESS_BLOCKED` | 403 | 否 | 解释内网/元数据地址被阻断 |
| `SECURITY_REDIRECT_BLOCKED` | 403 | 否 | 显示被阻断的重定向类别 |
| `SECURITY_FILE_SIGNATURE_MISMATCH` | 422 | 否 | 提示文件伪装或损坏 |
| `SECURITY_MALICIOUS_DOCUMENT` | 422 | 否 | 阻断处理，不提供绕过 |
| `SECURITY_ENDPOINT_BLOCKED` | 403 | 否 | 修改自定义端点 |
| `TIMEOUT` | 504 | 是 | 保留阶段和 partial，允许重试 |
| `INTERNAL_ERROR` | 500 | 是 | 显示 requestId，不展示堆栈 |

前端可根据页面上下文优化中文文案，但不得改变 `code`、`retryable` 或把安全阻断伪装为网络错误。

### 2.7 Mock fixtures 基线

`manifest.json` 的每项包含 `id`、`capability`、`requestFile`、`responseFile` 或 `streamFile`、`expectedStatus`、`schemaIds`、`tags`、`source=synthetic` 和 SHA-256。禁止放入真实个人简历或真实 Key。

必备 fixtures：

- `common/zh-tech-resume.json`、`zh-campus-resume.json`、`en-resume.json`、`mixed-resume.json`、`jd-complete.json`、`jd-short.json`、`jd-mismatch.json`。
- API-01 至 API-12 每项至少一个成功、一个结构错误、一个可重试错误；流式能力另有完整、部分后失败、取消三组 SSE 记录。
- API-03：合法 PDF、合法 DOCX、多栏错序、加密、损坏、扫描无文本、伪造 MIME、10MB 边界。
- API-05：正常 HTML、重定向、过大响应、登录墙、非 HTML、环回/私网/云元数据/重绑定模拟。
- API-08：E1、E2、E3 追问、E4 拒绝、数字/日期/公司变化检测。
- API-12：有证据、无证据、信息不足、部分会话报告。
- 扩展：四站匿名 DOM 快照与通用选择文本；站点夹具独立于后端抓取夹具。

前端 CI 对每个 fixture 执行 Schema 校验；Mock Server 在请求头 `X-Mock-Scenario` 下选择场景。测试不得依赖请求时随机 AI 输出。

### 2.8 兼容与变更

- `2.0.0` 是并行实施冻结基线；后续变更遵循 SemVer，不允许同版本静默漂移。
- 增加可选字段/新错误码为 non-breaking；删除/重命名字段、改变必填、枚举语义或路径为 breaking。
- Breaking 变更必须提交契约变更说明、PRD 追溯影响、迁移策略，并经产品所有者与集成负责人批准。
- 前端需在 CI 同时验证当前版本与前一兼容 Minor 的 fixtures；不支持的 Major 显示明确升级阻断。

## 3. Web 信息架构与路由

### 3.1 路由

| 路由 | 页面职责 | 恢复键 |
|---|---|---|
| `/` | Landing；JS 禁用时保留价值、隐私和部署链接 | 无 |
| `/privacy` | 数据存储/发送/删除矩阵 | 无 |
| `/docs` | 使用与自托管入口 | 无 |
| `/app` | 下一步行动中心、首次引导 | `dashboardView` |
| `/app/resumes` | 母版与定向版本资产库 | 查询/筛选/滚动 |
| `/app/resumes/new` | 引导式母版 | `wizardDraftId + step` |
| `/app/resumes/import` | PDF/DOCX 导入校对 | `importTaskId + stage` |
| `/app/resumes/:id/edit` | 编辑器 | `resumeId + panel + selection` |
| `/app/resumes/:id/preview` | 只读预览与导出 | `resumeId + page` |
| `/app/jds` | JD 库 | 查询/筛选/滚动 |
| `/app/jds/:id` | JD 原文、画像、证据与关系 | `jdId + tab` |
| `/app/match` | 匹配与定向改写 | `matchTaskId + stage` |
| `/app/applications` | 表格/看板/日历/统计 | `viewConfigId` |
| `/app/interview` | 准备空间、题库、介绍、模拟面试 | `prepContextId + tab` |
| `/app/settings` | AI、本地数据、偏好、诊断 | `section` |

详情可实现为子路由或可恢复侧栏，但刷新、前进/后退和深链接必须恢复实体与任务阶段。一级导航固定为总览、简历、JD、匹配、投递、面试；底部为 AI 状态、本地数据、帮助/隐私/版本。

### 3.2 响应式策略

- `>=1280px`：完整双栏/多栏工作台；编辑器表单与成品并列。
- `768-1279px`：完整 CRUD；编辑器在编辑/预览间切换；表格保留核心列。
- `<768px`：总览、JD、投递、面试、搜索和快速记录完整可用；模板精细排版显示桌面建议，不阻断内容编辑。
- 投递表格在手机使用字段摘要列表或用户可控横向滚动；不得产生页面级不可控横向溢出。
- 所有拖拽均提供菜单和键盘等价操作。

### 3.3 页面状态统一模型

每个异步区域必须显式实现 `idle | loading | partial | success | empty | offline | error | cancelled`。错误区域包含发生事项、数据安全状态、下一步和 requestId；Toast 只用于短结果。Skeleton 应近似真实布局。长任务不得存在于不可恢复 Dialog。

## 4. 设计系统与内容

Kimi K3 对品牌、版式、Token、组件形态、动效和模板视觉拥有创造权，但必须在实施前提交设计系统章节和六类模板设计理由。最低要求：

- Token：色彩、字体、字号、行高、间距、圆角、阴影、层级、动效、断点、打印色与焦点环。
- 语义组件：Button、Link、Field、Combobox、Dialog、Drawer、Toast、InlineAlert、Progress、DataTable、Board、Calendar、Chart、Evidence、Diff、AiCandidate、OfflineBanner。
- AI 候选、用户原文、系统分析和事实证据有不同且不只依赖颜色的标识。
- 文案简洁克制；禁止“保证、必过、完美匹配”和虚构指标。
- 遵守 WCAG 2.2 AA、`prefers-reduced-motion`、可见焦点、跳转主内容、表单错误关联和 Dialog 焦点管理。
- 图表必须提供口径、样本量、文字摘要和等价数据表。

## 5. 本地数据层

### 5.1 数据库边界

建议拆为两个 IndexedDB 数据库：

1. `jdlens-business-v2`：业务实体、任务、视图和活动，可备份。
2. `jdlens-secrets-v2`：Provider 配置与 Key，独立访问模块，默认不备份、不输出完整值。

主题、语言、导航折叠等无敏感轻量偏好可放 localStorage。不得把业务正文存入 localStorage。浏览器无法对同一登录用户提供真正的本机秘密隔离，设置页必须如实说明风险；不得用可逆混淆宣称“加密安全”。

### 5.2 `jdlens-business-v2` v1 stores 与索引

| Store | 主键 | 必备索引 |
|---|---|---|
| `resumes` | `id` | `updatedAt`、`archivedAt`、`language`、多值 `targetRoles` |
| `resumeVariants` | `id` | `parentResumeId`、`targetJdId`、`updatedAt`、`archivedAt` |
| `jds` | `id` | `updatedAt`、`company`、`title`、`parseStatus`、`sourceUrlHash` |
| `applications` | `id` | `status`、`company`、`updatedAt`、`nextStepAt`、`archivedAt` |
| `applicationEvents` | `id` | `[applicationId+occurredAt]`、`type` |
| `questions` | `id` | `jdId`、`category`、`mastery`、`updatedAt`、多值 `tags` |
| `selfIntroDrafts` | `id` | `jdId`、`resumeId`、`updatedAt` |
| `mockInterviewSessions` | `id` | `jdId`、`resumeId`、`applicationId`、`status`、`updatedAt` |
| `activities` | `id` | `createdAt`、`type`、`entityId` |
| `viewConfigs` | `id` | `scope`、`updatedAt` |
| `taskStates` | `id` | `kind`、`status`、`updatedAt`、`expiresAt` |
| `searchDocuments` | `entityKey` | 多值 `tokens`、`updatedAt` |
| `meta` | `key` | 无 |

Resume 工作/项目/教育/技能条目必须保留稳定 `itemId`。ResumeVariant 保存完整快照，母版更新不得隐式改变既有版本。

### 5.3 原子写入与领域服务

- 创建投递与首个 `created` 事件在同一事务。
- 状态变化同时更新 Application 并追加 `status_changed` 事件；撤销产生补偿事务，不删除审计语义。
- 删除有关联实体前先运行依赖图查询，UI 必须让用户选择取消、解除关联或保存历史快照。
- 自动保存使用 revision/CAS；同一实体每次提交携带 `baseRevision`，冲突生成 `ConflictRecord`，不静默后写覆盖。
- 搜索文档与实体更新在同一事务或可靠的可重建队列中同步；索引损坏可从实体全量重建。
- 配额不足时内存草稿保持可导出，显示清理/备份路径，不继续宣称已保存。

### 5.4 多标签页

使用 `BroadcastChannel` 广播实体 revision、任务占用和数据清空事件；不支持时使用 storage event 退化。编辑锁仅为提醒，不得造成永久锁。检测远端更新后提供“查看差异、保留当前副本、重新载入”，禁止无提示覆盖。

### 5.5 迁移与备份

- 每次 Schema 升级由纯函数迁移描述，升级前建立可恢复检查点；失败不得半升级。
- 备份包选择 JSON 或带 manifest 的 ZIP；首版建议 ZIP，以流式处理降低内存峰值。
- `BackupPackage` 包含 schemaVersion、appVersion、exportedAt、实体集合、计数、依赖检查、每文件 SHA-256 和明确排除项。
- 导入顺序：全包读取 -> 哈希 -> Schema -> 依赖图 -> 冲突计划 -> 用户确认 -> 单事务/分段可回滚写入 -> 重建索引 -> 完整性复核。
- 检查模式零写入；合并逐类决策；替换先验证新包并保留旧库，全部成功后原子切换或回滚。
- Key、原始上传、缓存、AI 临时响应、日志不进入备份。

## 6. 业务功能实施要求

### 6.1 F01 Landing 与首次使用

- Landing 静态/SSR 输出 Hero、真实产品预览、四步闭环、本地优先、BYO Key、开源、自托管、FAQ、Footer。
- 无环境变量、API 不可用、JS 禁用时满足 PRD；不得追踪、登录、营销弹窗或伪造社会证明。
- 进入 `/app` 前检测 IndexedDB 能力；不可用时说明限制与修复，不创建假成功数据。
- 返回用户只在主动点击后继续上次任务。

### 6.2 F02 母版向导

- 七步字段与“暂无工作经历”完整实现；`WizardDraft` 每次有效变更本地保存。
- AI-02 候选在独立审核区，显示证据、原因与 accept/edit/reject；未确认不写入草稿字段。
- 完成检查覆盖必填、日期冲突、重复技能、空经历和事实一致性；确认事务只创建一个 Resume。

### 6.3 F03 文件导入

- 上传前在客户端校验扩展名、MIME、大小；服务端仍执行独立魔数校验。
- `ImportTask` 阶段固定为 `selected/uploading/extracting/structuring/reviewing/committing/completed/failed/cancelled`。
- 展示文本块、页码、警告、字段证据和未归类片段；用户可移动/删除/编辑。
- 取消不创建实体且清除浏览器内原始 File 引用；AI-04 失败仍保留 API-03 原文。

### 6.4 F04 资产库

- 同屏清楚区分 master/variant，展示完整度、版本数、目标 JD、匹配分数和关联投递。
- 本地全文搜索覆盖名称、公司、岗位和正文；1,000 条内 200ms。
- 新建、导入、复制、重命名、归档、恢复、预览、导出、删除全部覆盖；当前会话删除可撤销。

### 6.5 F05 编辑器、预览与 PDF

- 编辑器使用命令模型实现字段、排序、隐藏、模板、样式的撤销/重做；命令不保存 Key 或大型衍生预览。
- 输入先更新内存草稿，去抖后以 revision 原子保存；状态仅为保存中/已保存/失败。
- 预览与 PDF 基于同一语义布局 AST 和模板 Token；DOM 预览负责低延迟，PDF 渲染器负责可选择/搜索文本，二者用结构与视觉夹具保持一致。
- 预览支持 A4/Letter、分页、缩放、适宽、实际大小、页导航；布局分析器输出孤行、跨页、联系方式、长链接、低对比度、溢出等 `LayoutIssue`。
- PDF 默认浏览器端生成；若某部署提供无状态服务端路径，离线时仍保留浏览器端可用路径或清晰替代说明。
- 中文字体使用可再分发、许可证清晰的本地字体子集/完整字体；禁止远程跟踪字体。文件名安全清洗且可编辑。

性能预算：普通输入到 DOM 预览 P95 <=100ms，复杂双页 P95 <=250ms；高成本 PDF blob 在用户导出或空闲时生成，不阻塞输入。

### 6.6 F06 模板体系

`TemplateDescriptor` 至少包含 `id`、`version`、`scene`、`languages`、`columns`、`density`、`atsRisk`、`supportedPaper`、`rendererVersion` 与设计说明。六类场景各至少一个合格模板；Kimi K3 可自行决定名称、视觉、数量和构图。

模板只读取统一 ResumeContent，不得要求重复录入或修改正文。切换可预览、撤销。质量矩阵必须覆盖中文单页/多页、英文、混合、长字段、空字段、A4/Letter、灰度、文本提取和 ATS 阅读顺序，并保留走查记录。

### 6.7 F07 JD

- 粘贴/手工不依赖 AI 即可保存；URL 走 API-05；结构化走 API-06。
- 原文与分析分离；字段证据标记 `source=extracted|inferred|user`、confidence 与原文范围。
- 用户编辑字段后，重新分析必须先显示差异，不覆盖 `source=user`。
- 重复 URL 用归一化 URL hash，文本用本地相似度提示；由用户选择合并/另存/取消。

### 6.8 F08 浏览器扩展

- 权限：默认仅 `activeTab`、`scripting`、`storage`；目标站点 host permission 按需申请。不得请求 history、tabs 全量读取或后台常驻采集。
- 站点适配器输出同一 `CapturePayload`；四站适配与通用正文/选择文本兜底隔离、可独立测试。
- 一次性交接：扩展本地保存加密传输不作安全承诺的短时 payload，生成 128-bit nonce 与 `handoffId`，打开受信任 Web 地址，仅在 URL 放 `handoffId`；配置 origin 的 content script 与页面通过 nonce 握手后传递正文。Web 校验 origin/nonce/TTL，消费一次并再次确认，随后清除扩展 payload。
- TTL 建议 10 分钟；失败/取消/过期不创建 JD。扩展绝不保存 Key。自托管地址仅允许用户显式配置的 HTTPS origin；本地开发 HTTP 只在开发模式白名单。

### 6.9 F09 匹配与定向改写

`MatchTask` 保存 resumeId、jdId、输入 revision、阶段、报告、提案、审核决定和 partial。报告中“已具备”必须有 `EvidenceRef`。`ChangeProposal` 必含目标字段、原文、建议、原因、JD 要求、证据与 E1/E2；E3 转问题，E4 拒绝。

审核支持采纳、编辑后采纳、拒绝、恢复原文；完成事务创建新的完整 ResumeVariant，来源简历零写入。刷新恢复、部分失败、取消、比较母版和创建时快照全部实现。

### 6.10 F10 投递四视图

四视图共享一个 `ApplicationQuery` 与 `ViewConfig`：筛选、分组、排序、列、卡片字段、日期范围和当前选择只定义一次。任何视图编辑调用同一领域命令，因此事件语义一致。

- 表格：行内编辑、列显隐/顺序/宽度/冻结/密度、多条件筛选、分组、批量状态/标签/归档/删除。
- 看板：按状态/来源/公司/单选字段分组，拖拽与键盘菜单等价，移动立即生成事件并可撤销。
- 日历：月/周，显示投递、测评、面试、跟进、Offer 截止；空白日期创建下一步。
- 统计：当前筛选下漏斗、周趋势、渠道比率和阶段中位停留；显示口径、分母、样本量、空数据和小样本提示。
- 自定义字段仅文本、数字、单选、多选、日期、复选框、链接；删字段先生成影响报告。

1,000 条记录的筛选、排序、视图切换需达到 <=200ms 本地计算目标；表格虚拟化，图表聚合放 Worker。

### 6.11 F11 面试准备

- 准备上下文由 JD + Resume + 可选 Application 构成；题库、介绍、模拟面试共享引用。
- API-09 候选勾选后才入库；题目掌握度三态完整。
- API-10 输出显示证据，支持中文/英文与 30/60/90/180 秒，保存为 SelfIntroDraft，可编辑、复制、下载纯文本。
- 模拟会话全部保存在本地；API-11 每轮只发送必要历史与当前回答；用户可跳过、澄清、结束，不能请求 AI 代答。
- API-12 支持完整或部分报告；评分显示回答片段证据和动作，不显示通过概率。新题回流须用户确认。
- 删除单会话和清空历史均显式确认；模型/配置变化提示一致性风险。

### 6.12 F12 AI 设置

- 五类 Provider 可保存、测试、切换、删除；模型 ID 可手输，预设只是可更新元数据。
- Key 输入组件禁止复制到普通表单状态、URL、debug、错误边界和持久化快照；保存后只显示掩码与最后更新时间，完整值不可回显。
- API-01 测试使用最小合成请求；不发送用户正文。删除默认配置需选替代或确认未配置。
- 无 AI 配置时所有非 AI 功能正常，AI 入口解释所需条件。

### 6.13 F13 数据中心

实现容量估算、实体数量、缓存、最近本地备份记录、清理预览、检查/合并/替换导入、完整导出与清空全部数据。清空需输入明确确认词；完成后关闭其他标签页编辑并复核数据库为空。

### 6.14 F14 双语、a11y、键盘与离线

- UI 默认简体中文；文案资源与组件分离。业务内容支持 zh-CN/en-US/mixed；AI 请求显式 `outputLanguage`。
- 核心流程键盘完整：建母版、粘贴 JD、创建投递、导出、排序替代、Dialog 焦点。
- 使用 Service Worker 缓存发布版本的静态 app shell 与字体，使已访问工作台在断网时可打开；不提供安装提示或 PWA 承诺。业务数据仍来自 IndexedDB。
- 离线禁用 AI、URL 抓取、服务端文件解析且不排队上传；本地 CRUD、搜索、四视图、编辑和浏览器 PDF 可用，草稿不丢。

## 7. 状态、任务恢复与错误恢复

### 7.1 状态边界

| 状态 | 权威位置 | 生命周期 |
|---|---|---|
| 业务实体 | IndexedDB business DB | 持久 |
| 表单草稿/长任务 | `taskStates` | 持久至完成、丢弃或过期 |
| API server state | 无 | 单请求 |
| UI 瞬时状态 | 组件/页面状态 | 路由生命周期 |
| 衍生缓存 | 可重建缓存 | 有版本与容量上限 |
| Key | secrets DB | 用户显式删除或站点数据清除 |

### 7.2 长任务状态机

统一 `AiTaskState`: `draft -> queued -> running -> partial -> validating -> reviewable -> committed`，旁路为 `cancelled | failed | expired`。网络重试创建新的 requestId 并记录 `retryOfRequestId`；不得把重复 completed 提交两次。页面刷新后根据本地状态恢复，不依赖服务端 session。

### 7.3 自动保存

- 有效输入 500-800ms 去抖保存，页面离开/隐藏时立即尝试 flush。
- `navigator.onLine` 只用于提示，不作为真实 API 可用性的唯一依据。
- 未保存离开提示只在内存内容领先持久 revision 时出现。
- 保存失败不得清空编辑缓冲；重试成功后校验 revision 与哈希。

## 8. 性能、可靠性与安全

### 8.1 性能预算

| 指标 | 预算 |
|---|---:|
| Landing LCP | <=2.5s |
| Landing CLS | <=0.1 |
| 已加载本地路由响应 | <=150ms 感知 |
| 编辑器普通/复杂预览 | <=100ms / <=250ms |
| 1,000 条搜索/筛选 | <=200ms |
| 主线程长任务 | 单段 <50ms，超出必须切片/Worker |

模板、图表、PDF 引擎和非当前路由按需加载；首页真实截图优化但不外链追踪。

### 8.2 前端安全

- 所有导入文本按纯文本处理；模板不得执行 HTML、脚本、远程 CSS 或资源。
- 禁止 `dangerouslySetInnerHTML` 渲染 JD/简历/AI 输出；确需 Markdown 时使用白名单 AST 渲染并禁用原始 HTML。
- CSP 默认拒绝任意脚本和远程资源；连接域由部署配置显式允许。
- 自定义 API base 与 Provider base 分开；Provider base 只发送给 JDLens API，不由浏览器直接带 Key 跨域调用。
- 错误边界、性能日志和可选监控适配器只接收脱敏结构，不接收正文、Authorization 或 Key。
- 扩展消息验证 origin、sender、nonce、Schema 和 TTL；页面普通脚本不能读取扩展存储。

## 9. 测试与质量门槛

### 9.1 测试层级

- 单元：Schema 生成类型、领域命令、依赖图、统计口径、备份、迁移、冲突、错误映射、布局检查。
- 组件：表单、审核队列、保存状态、错误态、四视图共享查询、设置、键盘操作。
- 契约：全部 request/response/SSE/error fixture 通过 Schema；生成 client 对 Mock Server 全路径测试。
- E2E：F01-F14 主流程，包括首次向导、PDF/DOCX、JD、匹配、四视图、面试、备份、离线恢复。
- 视觉：Landing、核心页面、六类模板的中文/英文/混合/长文本/A4/Letter/灰度。
- a11y：自动扫描 + 键盘 + 至少一种主流屏幕阅读器人工走查。
- 扩展：四站 DOM fixture、权限拒绝、通用选择、交接过期/取消/不可信 origin、Chrome/Edge 打包冒烟。

### 9.2 必过质量闸门

`lint -> typecheck -> unit -> component -> contract -> e2e -> visual -> a11y -> production build -> extension package -> dependency/security scan` 全部通过。真实浏览器完成混合语言两页 PDF 的复制、搜索、灰度和阅读顺序人工冒烟。

### 9.3 NFR-01 至 NFR-12 追溯

| NFR | 前端责任与证据 |
|---|---|
| NFR-01 性能 | 第 8.1 节预算；路由拆分、IndexedDB 索引/虚拟化、请求取消和性能报告 |
| NFR-02 可靠性 | 第 5、7 章事务、revision、多标签冲突、迁移、自动保存与备份回滚测试 |
| NFR-03 浏览器兼容 | Web 覆盖 Chrome/Edge/Firefox/Safari 当前及前一主要版；扩展覆盖 Chrome/Edge 当前版 |
| NFR-04 可访问性 | 第 4、6.14、9 章语义、键盘、屏幕阅读器、图表摘要和 PDF 阅读顺序 |
| NFR-05 隐私 | 第 0.2、5.1、6.12/6.13、8.2 节本地权威、Key 隔离、无默认遥测和隐私数据流表 |
| NFR-06 安全 | 第 6.8、8.2 节 CSP、纯文本渲染、扩展最小权限、依赖与恶意输入测试 |
| NFR-07 可部署性 | Web 可独立构建；支持同域/分域 API、Docker 集成和无 AI Key 启动 |
| NFR-08 可观测性 | 只处理脱敏 requestId/阶段/错误码；生产不记录正文，不默认发送外部监控 |
| NFR-09 可维护性 | 第 1、2、5 章的契约单源、领域/数据/UI/模板/适配器边界与 ADR |
| NFR-10 开源治理 | 贡献中文主 README/英文摘要、前端架构、开发、隐私、扩展、模板及仓库治理材料 |
| NFR-11 数据可携带 | 第 5.5、6.13 节开放 ZIP+JSON、完整关系恢复和用户自主清空 |
| NFR-12 测试与发布 | 第 9.1/9.2 节单元、组件、契约、E2E、视觉、a11y、安全与发布闸门 |

## 10. 里程碑与并行集成

| PRD 里程碑 | 前端结果 | 后端依赖策略 |
|---|---|---|
| M0 | 新工程、生成 client、Mock、IndexedDB v1、设计 Token、CI | 只用冻结契约和 Mock |
| M1 | Landing、向导、资产库、编辑器基础、备份、2 个代表模板 | API-02 使用 Mock，可无 AI完成 |
| M2 | 文件导入校对、六类模板、JD、AI 设置 | API-01/03-06 对 Mock 完成契约测试 |
| M3 | 匹配、证据审核、版本、版式检查、PDF | API-07/08 对流式 Mock 完成 |
| M4 | 四视图、提醒、题库、介绍、文字面试 | API-09-12 对 Mock 完成 |
| M5 | 扩展、离线、安全、性能、a11y、发布加固 | 切换真实 API，契约不得变化 |

前端完成定义不是“页面存在”，而是对应 PRD AC、全部状态、契约、测试、无障碍、隐私和真实数据走查均有证据。

## 11. P0 追溯与验收

| 功能 | 前端模块 | 主要契约 | 验收证据 |
|---|---|---|---|
| F01 | Landing/Onboarding | health 可选，不依赖 API | F01-AC01..05 + JS-off |
| F02 | Wizard | API-02 | F02-AC01..06 |
| F03 | Import Review | API-03/04 | F03-AC01..06 |
| F04 | Resume Library | Resume/Variant Schema | F04-AC01..05 |
| F05 | Editor/Renderer | API-02、LayoutIssue | F05-AC01..06 |
| F06 | Template Registry | TemplateDescriptor | F06-AC01..05 |
| F07 | JD Library | API-05/06、JD | F07-AC01..06 |
| F08 | Extension | ExtensionHandoff/CapturePayload | F08-AC01..06 |
| F09 | Match Workspace | API-07/08、ChangeProposal | F09-AC01..07 |
| F10 | Application Views | Application/Event/ViewConfig | F10-AC01..07 |
| F11 | Interview Prep | API-09..12 | F11-AC01..07 |
| F12 | AI Settings | API-01/ProviderInvocation | F12-AC01..06 |
| F13 | Data Center | BackupPackage | F13-AC01..06 |
| F14 | Cross-cutting | outputLanguage/Connectivity | F14-AC01..05 |

## 12. 前端交付物

Kimi K3 最终必须交付：

1. Web 与扩展实现、前端构建配置及 Docker Web 产物。
2. 设计系统说明、Token、组件目录与六类模板设计理由。
3. IndexedDB v1 Schema、索引、迁移、冲突、备份和恢复说明。
4. 从共享契约生成的 client/types，零手写重复类型证明。
5. API-01 至 API-12 的 Mock 场景、错误态和 SSE 状态展示。
6. F01-F14 的测试与验收证据，包含真实性能、PDF、a11y、离线和扩展报告。
7. 前端 ADR：框架、状态边界、渲染/PDF、扩展交接和离线缓存。
8. 未决 Decision Request；没有批准的范围削减不得进入发布分支。

## 13. 禁止项复核

- 不从旧项目复制代码、组件、数据、路由或视觉。
- 不创建服务端权威业务状态或隐藏云同步入口。
- 不复制契约类型，不对错误码做私有分叉。
- 不在 Key、正文、上传文件上启用遥测或调试快照。
- 不以移动端、离线、无障碍或异常态为由删减 P0。
- 不把 AI partial 或候选自动提交为事实。
- 不把原始文件放入备份，不让扩展后台采集或发送未确认正文。

## 14. CCR-13 / 2.1.0 自定义简历与多版本增量

本章依据 PRD §22 与 2026-10-10 已批准 CCR-13，覆盖此前“所有 AI 候选必须逐条审核”的本次组装流程例外；原 JD/向导流程保持。共享字段以 `packages/contracts/scripts/contract-source-2.1.mjs` 生成 Schema 为唯一来源，消费者不得手写 CustomResume、任务或新 API DTO。

### 14.1 版本注册与消费

`packages/contracts/manifest.json` 明定 current=2.1.0 与 legacy=2.0.0、各 Schema/OpenAPI/fixture 路径与每能力响应版本白名单。旧原件保留 `schemas/v2` / `fixtures/v2` / `openapi/jdlens-api.v2.yaml`；新 bundle 位于 `schemas/v2.1` / `fixtures/v2.1` / `openapi/jdlens-api.v2.1.yaml`。相同 `$id` 的不同版必须使用独立 Ajv，不能混注册。原 API-01–12/health 只接受 2.0.0；API-13 只接受 2.1.0，旧服务新能力提示升级。EntityMeta 的旧形状和旧实体版本不批改；新 CustomResume 与新增引用的 Application 标记 2.1.0。新 baseline 是 candidate-not-frozen，需 root 精确审核；生成器不改 M0 决策/冻结报告及旧 sourceHashes。

### 14.2 本地集合、来源与任务事务

新增 customResumes 业务集合，索引至少覆盖 parentResumeId、updatedAt、archivedAt、language。编辑/模板/PDF 直接消费生成的内容/排版类型，不 cast 为 Resume、不改母版。任务用现 taskStates 新 kind=assemblyTask 与 ResumeAssemblyTask validator，保留旧 task kind 与 AiTaskState。组装草稿允许临时清空选择；生成/成品至少一个非基本信息条目。任务记录捕获母版 sourceContentSnapshot、选中 selectedContentSnapshot、sourcePresentationSnapshot、inputRevision、snapshotId、稳定 resultId；成品只保留选中原文 sourceContentSnapshot。sourceResumeVersion 是整数 CAS revision，与 sourceSchemaVersion/包格式版本不同。

首次草稿即固定 taskId/resultId/inputRevision/snapshotId/更新时间与期限，draft 可持久化空名称、未选母版和空选择，failed/cancelled 也保留不完整输入；active generating/validating/saving/completed 才要求完整名称、母版/快照/排版与非空选择。该判别联合由同一 ResumeAssemblyTask Schema 生成，不新增私有草稿 DTO，用户刷新不会因成品门槛丢失半填表单。

类别/sectionId/itemId 是本次稳定来源身份，sourcePath / snapshotPath / targetPath 为创建时固定路径，已保存后不按这些数组索引回写编辑结果。本次涉及的重复或歧义定位失败，不增加旧母版全局 ID 唯一新约束。切母版/选择/方向使旧请求失效，输入 revision 增加并重分 snapshotId；requestId 重试可变，resultId 不变。母版更新明确选择 use-captured 或 reload-required；不混两个 revision。主动选用的原隐藏条目/段落须在新 presentation 中可见，不改母版 presentation。

最终保存单事务覆盖 customResumes、searchDocuments、taskStates，事务内读母版存在/revision 决策、检查任务 CAS/inputRevision，写同 resultId 与 commitId。saving 失败保留 validatedResult，completed 重试返回原资产；取消/迟到响应不落库。生成 payload 有 requestSnapshot（无 Key）与请求身份、完整 validatedResult 和 commit，不新增第二持久化 DTO/表或活动审计要求。

### 14.3 API-13 与事实安全

JSON 两 mode：selection-suggestions 发必要母版事实、availableItems 与方向，结果仅建议显示；rewrite 发 selected 原文 snapshot、selection、方向及 allowedTargets。每 target 有 targetId、mapping（locator/sourceFieldPath/snapshotFieldPath/targetFieldPath）和 originalText；可写目标限简介和已存在的 bullet 字符串，事实字段不开放。证据 entityId 为创建母版，fieldPath **只解析本次 input.snapshot**，再由本地捕获快照映射追溯母版；不得把此语义代入旧 API-08。消费者核 request/mode/inputRevision/snapshotId/resultId、目标闭集、原文、scoped item、quote/range、数字/日期/机构/角色/学校/专名与事实关系，完整系统校验后才应用 E1/E2 并原子保存。E3 只显示问题，E4/未知目标拒绝，核心不完整整体失败；未改写可选目标保持原文并明确提示。事实校验不能只由数字 token 或 Schema 替代。

### 14.4 投递、版本备份与迁移

Application 保留全部旧 required 与 linkedAssetSnapshots.assetType 枚举，只新增可选 customResumeId、customResumeSnapshot；非 null customResumeId 与非 null resumeVariantId 不得同时存在。customResumeSnapshot 包含完整生成 CustomResume；删除活资产后清空 live ID并保存历史，依赖/搜索/清空/复制/恢复均接入新集合。旧面试/MatchTask 来源保持 resumes。

备份 `schemaVersion` 是包格式，实体 `meta.schemaVersion` 独立：2.1 包可包含原 2.0 实体。受资源预算保护读取 ZIP 后先安全解析 manifest 中支持版本，再选集合与文件闭集。2.0 只允许 manifest.json 加原十个 `entities/{collection}.json`；2.1 格式最多增加 customResumes，十个旧集合仍必填，新集合可选，缺省时其文件/数量/hash也不得伪声明。新版导出总是显式包含空或非空 customResumes及文件。文件 hash仍用 counts 的 `fileSha256.{collection}`；包 checksum 继续按原 canonical manifest 规则，不能先补集合再核 checksum。按原始包验证哈希、文件/manifest一致、Schema、每实体精确支持版本和依赖图成功后，**才**在内存为旧包/可选缺集合补 customResumes=[]，形成恢复计划。未知格式/实体版本、额外文件/集合、悬挂关系在写入前失败，检查零写；合并/替换沿用事务/检查点回滚。taskStates、请求草稿、原始 AI 响应和 Key 不进备份。

### 14.5 验证要求

当前/legacy 都真实执行 Schema/fixture 验证并用独立 Ajv；原 118 fixture 的已有阴性按原断言执行。2.1 的真实有限阴性覆盖 mode、额外字段、目标越界/歧义、work/3→snapshot/work/0、原文/证据错绑、任务终态身份和新引用互斥。默认契约 check 串行运行且显式比较正式 2.0 baseline，补 required 删除/enum 增加/const/header 差异；缺 baseline 不可 skip 成功。契约通过不代替 AS-01–20、浏览器/PDF/备份故障注入和主线验收。
