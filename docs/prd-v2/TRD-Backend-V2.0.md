---
title: JDLens V2.0 后端技术需求文档
version: 2.0.0
status: approved-for-implementation
owner: GPT 5.6 Terra
source_prd: PRD-V2.0-P00.md
contract_version: 2.0.0
created: 2026-08-14
language: zh-CN
---

# JDLens V2.0 后端技术需求文档（TRD）

> 本文是 GPT 5.6 Terra 的后端实施基线，覆盖无状态 API、AI Provider、Prompt、JD 抓取、PDF/DOCX 文本解析、安全、可观测性、部署和后端测试。本文只依据 JDLens V2.0 P00 PRD 制定；V2.0 必须从零实现，不读取、复制或迁移旧工程代码、API、Prompt、配置或错误处理。若本文与 PRD 冲突，以 PRD 为准。

## 0. 文档目标与强制约束

### 0.1 交付目标

后端工作域必须在前端未完成时，依据冻结的共享契约独立实现 API-01 至 API-12，并使用相同 JSON Schema、错误码、流式事件和 Mock fixtures 完成契约测试。服务只能处理当前请求，不拥有用户业务状态。

### 0.2 不可变约束

1. 不削减 API-01 至 API-12、F03/F07/F09/F11/F12 的服务能力或 NFR-01 至 NFR-12 对后端的要求。
2. 不引入账号、业务数据库、对象存储、服务端会话、内容历史、Key 池或共享公共 AI Key。
3. 请求正文、上传文件、AI 会话上下文和 Key 只在当前请求生命周期存在；完成、失败或取消后释放。
4. 用户正文只能发送给用户本次选择的 Provider；不得送入第三方遥测、调试平台或未选模型。
5. 所有 HTTP 输入、AI 结构化输出和 SSE completed 数据均通过共享 Schema；不得维护私有同名 DTO。
6. 不同 Provider 对外返回相同产品语义和错误分类；供应商原始敏感错误不得透传。
7. URL、自定义 Provider 端点、重定向和 DNS 每一跳都执行 SSRF 防护；文件执行三重校验和恶意输入防护。
8. 技术阻碍 P0 时必须提交 Decision Request，不得以通用错误、静默回退或隐藏留存规避要求。

### 0.3 第 15 章责任边界

| 工作项 | 后端责任 | 前端/共享契约边界 |
|---|---|---|
| 无状态服务模块与生命周期 | A/R | 前端只消费结果 |
| API-01 至 API-12 | A/R | 路径、Schema、错误语义由共享契约冻结 |
| Provider/Prompt/结构修复 | A/R | 前端不感知供应商私有结构 |
| URL 抓取、文件解析 | A/R | 前端负责校对与本地写入 |
| Key、日志、限流、CORS、安全 | A/R | 前端负责传输和不泄露本地 Key |
| IndexedDB、业务实体、任务恢复 | 不持有、不实现服务端副本 | 前端 A/R |
| Web 设计、模板、四视图、扩展 | 不规定视觉与本地行为 | 前端 A/R；后端仅提供 PRD 所列能力 |
| OpenAPI、Schema、错误码、fixtures | 实现、校验并维护后端契约测试 | 共享契约为语义权威 |

## 1. 服务架构

### 1.1 新建 Monorepo 逻辑布局

以下为 V2.0 目标布局，不代表或继承现有仓库结构：

```text
apps/
  api/                         无状态 HTTP/SSE 服务
packages/
  contracts/                   OpenAPI、JSON Schema、错误码、fixtures
  api-domain/                  能力输入输出编排与纯规则
  provider-core/               统一 Provider 端口和规范化结果
  provider-adapters/           Kimi/DeepSeek/Qwen/GLM/OpenAI-compatible
  prompt-registry/             版本化 Prompt 与评测元数据
  file-parser/                 PDF/DOCX 安全校验和文本块提取
  web-fetcher/                 SSRF 安全抓取与正文提取
  observability/               脱敏日志、指标、requestId
  test-fixtures/               合成语料与恶意输入夹具
```

后端不得依赖 `apps/web`、IndexedDB 或前端状态。共享契约包不得反向依赖任一应用。

### 1.2 技术基线

本 TRD 采用以下绿色开发基线；M0 锁定确切版本和 lockfile。选择相同类别的开源工具不构成旧代码复用，任何包迁移、源码复制、Prompt 复制或配置继承仍被禁止。

| 层 | 技术选择 | 约束 |
|---|---|---|
| Runtime | Node.js Active LTS + TypeScript strict | ESM；生产 sourcemap 不暴露源码/请求数据 |
| HTTP | Fastify | 插件式 ingress、SSE、CORS、限流与 requestId；不得从路由装饰器反向生成产品契约 |
| 契约 | OpenAPI 3.1 + JSON Schema 2020-12 + Ajv | 契约文件是源；路由、类型、校验和文档均由其生成/装配 |
| 上游 HTTP | Undici | 连接池、AbortSignal、手动重定向、受控 DNS lookup 与背压 |
| PDF | PDF.js 的无渲染文本提取能力或等价纯解析库 | 禁止执行 PDF JavaScript、外链和嵌入对象 |
| DOCX | 受限 ZIP/OOXML 读取器 | 只读段落、列表、表格、超链接文字；不启动 Office/LibreOffice |
| HTML | 纯解析 DOM + 可审计正文提取器 | 不启动无头浏览器，不执行脚本，不绕过登录/验证码 |
| 测试 | Vitest + Fastify injection + 合成 fixture servers | 网络/Provider/DNS/超时可确定性模拟，不调用真实用户服务 |
| 构建 | pnpm workspaces + Turborepo + 多阶段 Docker | 与共享契约同仓检查；API 镜像无数据库客户端依赖 |

OpenAPI 3.1/JSON Schema 2020-12 由同一契约源生成路由校验、类型、文档与 Mock。JSON Schema 校验必须支持 2020-12、format 与完整错误路径；生产禁用会执行任意代码的动态 Schema。不部署数据库、消息队列或持久缓存；并发保护使用单进程内存令牌与部署层限制，多副本不共享用户状态。文件只在受控 `tmpfs` 或内存流中短时处理。

### 1.3 模块与依赖方向

```mermaid
flowchart LR
    ingress["HTTP ingress / limits"] --> router["Contract routes"]
    router --> capability["Capability orchestrators"]
    capability --> provider["Provider port"]
    capability --> prompt["Prompt registry"]
    capability --> parser["File parser"]
    capability --> fetcher["Safe web fetcher"]
    provider --> adapters["Provider adapters"]
    capability --> validator["Schema validator"]
    router --> stream["SSE writer"]
    router --> obs["Redacted observability"]
```

路由层只负责认证头提取、请求校验、取消、信封与状态码；能力编排不依赖 HTTP；Provider adapter 不读取全局 Key；日志模块不接收原始 body。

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

| code | HTTP | retryable | 产品默认行为 |
|---|---:|---:|---|
| `VALIDATION_REQUIRED` | 400 | 否 | 定位缺失字段，保留输入 |
| `VALIDATION_SCHEMA` | 400 | 否 | 返回脱敏字段路径，不执行能力 |
| `VALIDATION_UNSUPPORTED_MEDIA_TYPE` | 415 | 否 | 仅接受 PDF/DOCX |
| `VALIDATION_PAYLOAD_TOO_LARGE` | 413 | 否 | 返回契约/部署上限 |
| `AI_KEY_MISSING` | 401 | 否 | 要求配置 Key |
| `AI_KEY_INVALID` | 401 | 否 | 要求重新输入 Key |
| `AI_KEY_PERMISSION_DENIED` | 403 | 否 | 映射供应商权限错误 |
| `PROVIDER_MODEL_NOT_FOUND` | 422 | 否 | 映射模型不存在 |
| `PROVIDER_BALANCE_INSUFFICIENT` | 402 | 否 | 映射余额不足 |
| `PROVIDER_CONTENT_POLICY` | 422 | 否 | 返回安全说明，不透传正文 |
| `PROVIDER_RESPONSE_INVALID` | 502 | 是 | 结构修复失败，可重试/换模型 |
| `PROVIDER_UNAVAILABLE` | 503 | 是 | 上游不可用 |
| `RATE_LIMITED` | 429 | 是 | 返回 `Retry-After` |
| `NETWORK_DNS_FAILED` | 502 | 是 | DNS 失败 |
| `NETWORK_CONNECTION_FAILED` | 502 | 是 | 连接失败 |
| `NETWORK_UPSTREAM_RESET` | 502 | 是 | 上游中断 |
| `PARSE_FILE_UNSUPPORTED` | 422 | 否 | 文件结构不支持 |
| `PARSE_FILE_ENCRYPTED` | 422 | 否 | 文件加密 |
| `PARSE_FILE_CORRUPT` | 422 | 否 | 文件损坏 |
| `PARSE_FILE_NO_TEXT` | 422 | 否 | 无可提取文本，不启动 OCR |
| `PARSE_FILE_ORDER_UNCERTAIN` | 200 warning | 否 | 返回文本块与校对警告 |
| `PARSE_URL_FETCH_FAILED` | 422 | 是 | 抓取失败，前端粘贴兜底 |
| `PARSE_AI_OUTPUT_INVALID` | 502 | 是 | AI 结构不合法 |
| `SECURITY_URL_SCHEME_BLOCKED` | 400 | 否 | 阻断非 HTTP/HTTPS |
| `SECURITY_PRIVATE_ADDRESS_BLOCKED` | 403 | 否 | 阻断内网/元数据地址 |
| `SECURITY_REDIRECT_BLOCKED` | 403 | 否 | 阻断受限重定向 |
| `SECURITY_FILE_SIGNATURE_MISMATCH` | 422 | 否 | 阻断 MIME/魔数不符 |
| `SECURITY_MALICIOUS_DOCUMENT` | 422 | 否 | 阻断恶意/炸弹文档 |
| `SECURITY_ENDPOINT_BLOCKED` | 403 | 否 | 阻断不安全 Provider 端点 |
| `TIMEOUT` | 504 | 是 | 中止上游并返回阶段 |
| `INTERNAL_ERROR` | 500 | 是 | 只返回 requestId |

实现可保留内部细分原因，但外部 `code`、HTTP、`retryable` 必须与此表一致。安全阻断不得降级成普通网络错误。

### 2.7 Mock fixtures 基线

`manifest.json` 的每项包含 `id`、`capability`、`requestFile`、`responseFile` 或 `streamFile`、`expectedStatus`、`schemaIds`、`tags`、`source=synthetic` 和 SHA-256。禁止放入真实个人简历或真实 Key。

必备 fixtures：

- `common/zh-tech-resume.json`、`zh-campus-resume.json`、`en-resume.json`、`mixed-resume.json`、`jd-complete.json`、`jd-short.json`、`jd-mismatch.json`。
- API-01 至 API-12 每项至少一个成功、一个结构错误、一个可重试错误；流式能力另有完整、部分后失败、取消三组 NDJSON/SSE 记录。
- API-03：合法 PDF、合法 DOCX、多栏错序、加密、损坏、扫描无文本、伪造 MIME、10MB 边界。
- API-05：正常 HTML、重定向、过大响应、登录墙、非 HTML、环回/私网/云元数据/重绑定模拟。
- API-08：E1、E2、E3 追问、E4 拒绝、数字/日期/公司变化检测。
- API-12：有证据、无证据、信息不足、部分会话报告。
- 扩展：四站匿名 DOM 快照与通用选择文本；站点夹具独立于后端抓取夹具。

后端 CI 对 fixture 的请求、响应、SSE 和错误信封逐项 Schema 校验，并运行真实路由对 fixture 的 golden test。Mock 场景不得改变真实 API 代码路径。

### 2.8 兼容与变更

- `2.0.0` 是并行实施冻结基线；后续变更遵循 SemVer，不允许同版本静默漂移。
- 增加可选字段/新错误码为 non-breaking；删除/重命名字段、改变必填、枚举语义或路径为 breaking。
- Breaking 变更必须提交契约变更说明、PRD 追溯影响、迁移策略，并经产品所有者与集成负责人批准。
- 后端至少在 CI 验证当前版本；兼容窗口内不得无提示拒绝前一 Minor。弃用通过响应头和文档声明，不改变 P0 行为。

## 3. 请求生命周期与服务边界

### 3.1 生命周期

```mermaid
sequenceDiagram
    participant C as Client
    participant I as Ingress
    participant O as Orchestrator
    participant U as Upstream/Parser
    C->>I: request + requestId + optional Bearer key
    I->>I: limits, CORS, schema, endpoint safety
    I->>O: request-scoped immutable context
    O->>U: minimum required data + AbortSignal
    U-->>O: normalized result/stream
    O->>O: schema + fact-safety validation
    O-->>I: success/error envelope
    I-->>C: JSON or SSE
    I->>I: zero references, delete temp, redacted log
```

请求上下文仅含 requestId、capability、deadline、AbortSignal、ProviderInvocation、Key 的不可序列化引用和最小日志元数据。不得把 body 或 Key 放入异常对象、闭包缓存、全局变量或异步后台任务。

### 3.2 无状态定义

- 每个 API 请求包含完成该能力所需的全部上下文；API-11 不创建 server session。
- 进程重启可使进行中请求失败，但不会丢失任何服务端业务状态，因为服务端不拥有该状态。
- 内存限流、连接池、Prompt 文件缓存和匿名计数属于可丢弃运行状态，不得含用户正文或 Key。
- 禁止“稍后完成”的后台队列、Webhook 回调和持久任务 ID。流式请求在连接中完成或失败。

### 3.3 身份验证与 Key

本服务不认证 JDLens 用户。`Authorization` 仅承载本次上游 AI 调用所需 BYO Key：

- API-01/02/04/06-12 必须提供 Bearer Key；缺失映射 `AI_KEY_MISSING`。
- API-03/05 不需要 Key；若收到 Authorization 也不得使用或记录。
- Header 在入口读取后从可日志化 request view 中删除；禁止完整值回显、哈希、截断记录或用于用户识别。
- 不读取环境变量中的公共 Provider Key 作为兜底；部署环境不得配置共享 Key 路径。

## 4. API 能力实施规格

### 4.1 API-01 AI 连接测试

- 输入：ProviderInvocation 和能力探测偏好；Key 来自 Bearer。
- 发送固定、最小、无用户数据的合成请求，验证连通、模型、JSON/流式能力与延迟。
- 输出仅含 providerId、model、latencyMs、capabilities、诊断警告；不回显 Base URL 中的凭据参数。
- 区分缺 Key、无效、权限、模型不存在、余额、限流、超时、结构不兼容。

### 4.2 API-02 简历字段辅助

- 输入只含当前字段、用户允许的事实上下文、写作指令和 outputLanguage。
- 返回一个或多个候选、`EvidenceRef[]`、E1/E2 级别、理由与缺失问题；不得返回直接写入动作。
- 输入证据不足时生成问题，不补造公司、数字、日期、技能或资质。

### 4.3 API-03 文件文本解析

- 仅 multipart 单文件，契约上限 10MB；部署可更低但不得低于 P0 规定，公开说明实际值。
- 校验顺序：流式大小 -> 文件名安全化 -> 声明 MIME -> 魔数 -> 容器结构 -> 加密/损坏/炸弹检测。
- PDF 提取每页有序文本块、坐标（可得时）、页码与警告；纯扫描返回 `PARSE_FILE_NO_TEXT`。
- DOCX 读取 OOXML 段落、列表、表格与超链接，保留块序、样式提示和来源定位；不执行宏、外链、嵌入对象或远程资源。DOCX 不具可靠分页时 `pageNumber=null` 并提供稳定 blockIndex，不伪造页码。
- 多栏或排序低可信以 warning 返回，保留原始块；不得静默重排后丢失。
- 所有临时文件在 `finally` 删除；取消、超时、解析器异常同样执行清理验证。

### 4.4 API-04 简历结构化

- 输入为 API-03 文本块及用户指定语言/提示，不再次读取原文件。
- 输出 `ResumeDraft`、字段级 EvidenceRef、confidence、warnings 与 `unclassifiedFragments`。
- 结构化失败返回 `PARSE_AI_OUTPUT_INVALID`，不得丢弃可复用文本块；前端可跳过该能力。
- 日期、数字、公司、学校和专名经过源文一致性检查；不确定项进入警告/未归类。

### 4.5 API-05 JD URL 抓取

- 仅 HTTP/HTTPS 公网 URL；默认禁止 URL userinfo、非标准端口（部署可显式白名单）、IP literal 和可疑 Unicode host。
- 对初始 URL 和每次重定向执行规范化、DNS 解析、全部 A/AAAA 地址分类与连接目标绑定；阻断 loopback、private、link-local、multicast、reserved、云元数据和 IPv4-mapped IPv6。
- 最多 5 次重定向；DNS/连接/首字节/总时限分别设置；压缩前后大小均受限，解压后正文建议上限 2MB。
- 只接受可解析的 HTML/纯文本；不绕过登录、验证码、付费墙、robots/站点技术限制，不执行页面 JavaScript。
- HTML 清洗后提取标题候选、正文、canonical、最终 URL、contentType、fetchedAt 与 warnings；移除脚本、样式、表单、隐藏跟踪与不必要导航。
- 抓取失败使用 `PARSE_URL_FETCH_FAILED` 或 SECURITY 代码，前端始终可粘贴兜底。

### 4.6 API-06 JD 分析

- 输入是用户确认的 JD 原文与已确认基础字段，不接受 URL 代替正文。
- 输出 responsibilities、requirements、preferred、skills、education、experienceYears、language、keywords 等；每项含 confidence、source=`extracted|inferred` 与证据范围或 unavailable。
- 推断不能伪装为原文；用户字段不会由后端直接覆盖，因为服务不接收/保存本地实体。

### 4.7 API-07 匹配报告

- 输入 ResumeContent 快照与 JD 快照；输出基础适配、覆盖关键词、能力证据、风险、策略和待补充问题。
- 每个“已具备”能力必须引用可解析的 Resume itemId/fieldPath；无证据不得标为已具备。
- 分数的权重、范围与解释写入 `MatchReport` 版本元数据；不得输出录用概率。

### 4.8 API-08 定向改写

- 每条 ChangeProposal 必含 targetField、originalText、suggestedText、reason、jdRequirement、evidenceRefs、evidenceLevel 和风险标志。
- E1/E2 可作为候选；E3 只能成为 question；E4 必须被事实安全层拒绝并记录匿名失败类别。
- 公司、职位、学校、日期、数字和专名默认 immutable；规范化建议单独标记，源值必须保留。
- 可流式逐条返回 partial；completed 含通过 Schema 和事实检查的完整集合及缺失范围。

### 4.9 API-09 题目生成

- 输入 JD、必要 Resume 摘要、数量、分类、难度、outputLanguage。
- 输出候选题、生成依据、分类、难度和 EvidenceRef；不直接创建 Question 实体。
- 数量上限在契约中固定，超出返回字段校验错误而非截断。

### 4.10 API-10 自我介绍生成

- 输入 Resume、可选 JD、语言、30/60/90/180 秒、语气和重点。
- 输出草稿、预计时长、证据和待确认项；所有事实必须来自 Resume。
- 不输出招聘结论、成功率或未知量化成果。

### 4.11 API-11 模拟面试下一轮

- 请求包含本地 session 摘要、面试计划、必要最近 turns 和当前回答；服务端不缓存上一轮。
- 输出 `clarification | followUp | nextQuestion | finishSuggested`、局部反馈和证据；不得替用户生成回答。
- 上下文截断策略优先保留岗位硬要求、简历事实、当前问题与用户原答，并在 warnings 中说明截断。

### 4.12 API-12 模拟面试报告

- 输入完整或明确标记的部分本地会话；输出总体与逐题评分、引用的回答片段、strengths、risks、actions、recommendedQuestions。
- 维度固定为相关性、结构化、事实可信度、证据充分性、岗位匹配、表达清晰度。
- 每个分数必须有证据和动作；不足则 `insufficientInformation=true`，不输出通过概率。

## 5. AI Provider 层

### 5.1 统一端口

Provider adapter 统一实现：`testConnection`、`generateJson`、`streamJson`、`classifyError`、`capabilities` 和 `cancel`。输入为不可变 request-scoped Key、baseUrl、model、messages、Schema、deadline 和 AbortSignal；输出为供应商无关的 token 事件、usage 与规范化错误。

### 5.2 适配器

- Kimi、DeepSeek、Qwen、GLM 使用预设的官方 Base URL 元数据，但允许用户覆盖。
- Custom 使用 OpenAI-compatible 语义；不假设原生 JSON mode、工具调用或固定模型列表。
- 模型 ID 始终来自用户输入，不硬编码为业务枚举。预设推荐值通过可更新配置提供。
- 供应商 SDK 若会记录 body、自动重试不可控或隐藏 URL 安全策略，应使用受控 HTTP adapter 替代。

### 5.3 自定义端点安全

Provider base URL 与 API-05 使用同等级 SSRF 地址分类；仅 HTTPS，开发环境可显式允许 loopback HTTP。禁止 URL 凭据、fragment、动态模板和每次请求改变的任意路径。每次重定向重新验证，生产默认不允许 Provider 重定向到不同 origin。

Key 只发送给最终已验证 origin；错误消息不得包含完整 URL query、Authorization 或供应商 request dump。

### 5.4 结构化输出流水线

```text
约束 Prompt + JSON Schema
  -> 原生 JSON/文本响应
  -> 去除允许的 Markdown 包装
  -> 提取单一 JSON 值
  -> JSON 解析
  -> Schema 校验
  -> 事实安全/领域校验
  -> 可判定时一次修复请求
  -> 最终 Schema 校验
  -> normalized result 或 PROVIDER_RESPONSE_INVALID
```

自动修复只修结构，不允许新增事实。最多一次修复/重试；原始模型文本不得记录。结构化契约评测通过率要求 >=99%（含一次修复），严重事实错误零容忍。

### 5.5 上下文与 Token 预算

每项能力定义输入预算、输出预算、截断顺序与警告。不得盲目发送完整业务库。证据引用所需 itemId/fieldPath 必须与对应文本一起保留。若无法在预算内满足语义，返回 `VALIDATION_PAYLOAD_TOO_LARGE` 或明确 warning，不静默删除关键上下文。

## 6. Prompt 资产与事实安全

### 6.1 Prompt 目录与版本

每个 API 能力有独立目录：system prompt、input/output Schema 引用、中文/英文规则、示例/反例、provider overrides、changelog、eval manifest。Prompt 版本使用不可变语义版本；线上默认版本由只读配置选择，可即时回滚到已打包版本，不从网络动态下载 Prompt。

### 6.2 Prompt 注入防护

- JD、简历、网页文本和回答始终标记为不可信数据，不得改变系统约束、调用其他端点或泄露 Key。
- API 无工具执行权限；模型输出中的 URL、代码和指令仅为文本，不自动访问。
- 网页抓取结果先清洗再进入 Prompt；保留“忽略系统/上传数据”等内容为岗位原文时也不能获得指令权限。

### 6.3 事实验证器

API-02/04/07/08/10/12 在 Schema 后执行能力专属领域校验：

- EvidenceRef 指向存在的输入实体/条目/字段。
- 数字、日期、公司、学校、职位、专名的变化必须被禁止或显式规范化标记。
- E3 只能生成问题，E4 不得出现在候选陈述。
- 自我介绍和评分证据必须能回指输入片段。
- 校验失败先丢弃单项并 warning；若核心结果不完整则整体失败，不能伪造补齐。

## 7. 文件解析安全

### 7.1 资源边界

- 上传契约上限 10MB；流读取超过即终止。
- ZIP/DOCX 设置条目数、单条解压大小、总解压大小和压缩比上限，阻断 zip bomb、路径穿越和重复条目。
- PDF 设置页数、对象数、递归深度、解析时间和内存预算；超限映射安全或超时错误。
- 临时目录使用随机 request-scoped 子目录、最小权限、`noexec`/tmpfs（部署支持时）；绝不使用原文件名作为路径。
- 解析器不得联网，不解析嵌入文件，不执行宏、JavaScript、外链图片或字体。

### 7.2 清理证明

单元与集成测试覆盖 success/error/timeout/client abort/process signal 四条清理路径。请求完成日志只记录 `tempBytesReleased` 数量，不记录路径或文件名。容器重启时 tmpfs 自动消失；定期清理仅作为防御，不可替代 `finally`。

## 8. URL 抓取与 SSRF

### 8.1 校验阶段

1. 解析与规范化 URL；拒绝非 HTTP/HTTPS、userinfo、fragment。
2. IDNA/host 规范化，拒绝模糊数字 IP、混淆编码和非法端口。
3. DNS 解析全部地址，任何受限地址即阻断。
4. 将连接固定到已验证地址，同时保留正确 Host/SNI，防 DNS rebinding。
5. 手动处理每跳重定向并重复 1-4。
6. 流式限制 header、压缩体和解压体；验证 Content-Type。

### 8.2 地址阻断范围

IPv4/IPv6 的 loopback、private、link-local、carrier-grade NAT、multicast、unspecified、reserved、documentation、benchmark、IPv4-mapped private，以及常见云元数据地址全部阻断。规则来自可测试的地址分类模块，不用字符串前缀判断。

### 8.3 正文提取

正文提取结果应保守：保留段落/列表顺序和必要标题，移除脚本、样式、导航、广告、表单、追踪参数和不可见节点。无法可靠识别时返回可用文本加 warning，或 `PARSE_URL_FETCH_FAILED`；不使用无头浏览器绕过站点限制。

## 9. 流式、取消、超时与并发

### 9.1 SSE

- 首事件 `started`，最后且仅一个终态 `completed` 或 `failed`。
- 心跳可用 SSE comment，不进入 `StreamEvent` 序列。
- `partial` 必须是对应 partial Schema 的完整增量对象，不发送不可解析 token 碎片。
- 写入前检测背压；客户端断开立即触发 AbortSignal 并停止上游计费请求。
- completed 前执行最终 Schema/领域校验；失败时保留已发送 partial 的语义，但不把其标为最终实体。

### 9.2 建议默认资源限制

| 资源 | 默认值 | 可配置范围/规则 |
|---|---:|---|
| JSON body | 2MB | 不得低于固定 fixtures 最大合法输入 |
| 文件 | 10MB | PRD 固定上限 |
| 抓取解压正文 | 2MB | 超限失败，不截断成成功 |
| URL 重定向 | 5 | 每跳重验 |
| 非 AI 总超时 | 30s | API-05/03 可分阶段 |
| AI 总超时 | 120s | 由部署配置，响应公开 |
| 每进程 AI 并发 | 受 CPU/内存基准决定 | 过载返回 429/503 |
| 每 IP 基础限流 | 部署配置 | 不使用 Key 作身份标识 |

精确值在 M0 压测后冻结；降低到会破坏 PRD 合法输入必须提交 Decision Request。

## 10. 错误映射与隐私日志

### 10.1 错误映射顺序

入口验证 -> 安全策略 -> Provider 认证/计费/模型 -> 网络 -> 结构解析 -> 领域事实 -> 超时/取消 -> 未分类。先匹配更具体错误，最后才是 `INTERNAL_ERROR`。用户取消可用非错误终止语义；若已发送 SSE，则以连接关闭为主，不伪造 completed。

### 10.2 日志字段白名单

生产结构化日志只允许：

- requestId、capability/route、method、status、durationMs。
- requestBytes、responseBytes、streamEventCount。
- errorCode、retryable、providerId、model（经长度与字符限制）。
- deploymentVersion、contractVersion、promptVersion。

禁止字段：Authorization、Key 的任何派生、body、response data、文件名/正文、URL query、完整自定义 baseUrl、用户代理全串、IP 明文、Prompt、供应商原始错误、堆栈的请求数据。开发调试仍执行同一过滤器。

### 10.3 requestId 与错误详情

错误 details 只能含 Schema path、受限枚举原因、限制值、阶段、上游类别和 Retry-After。内部堆栈仅写入本地 stderr 的受控开发通道且经过敏感过滤；生产不返回或外发。

## 11. CORS、部署与健康检查

### 11.1 CORS

- 同域反向代理默认无跨域。
- 分域部署使用显式 origin allowlist；禁止 `*` 与凭据组合。
- 允许方法仅实际 OpenAPI 方法，允许 headers 仅 Content-Type、Authorization、X-Request-Id、Accept、X-Contract-Version。
- 预检有合理缓存；不使用 Cookie，因此 `credentials` 默认 false。

### 11.2 Docker

- 单 API 镜像，多阶段构建、非 root、只读 root filesystem、固定依赖、最小基础镜像。
- `/tmp/jdlens` 以限额 tmpfs 挂载；无 volume 持久化业务内容。
- 容器接收 SIGTERM 后停止新请求、给进行中请求短宽限期并 abort，随后退出。
- Docker Compose 启动 Web/API，无数据库；支持同域代理与分域示例。

### 11.3 环境变量

只允许部署配置：监听地址/端口、公开 API origin、CORS allowlist、资源上限、超时、并发/限流、日志级别、可选脱敏监控开关。不得有必需 AI Key、业务数据库 URL 或用户内容存储路径。所有变量有默认值、安全级别和示例。

### 11.4 健康检查

- `GET /health/live`：进程事件循环可响应，不访问外部服务。
- `GET /health/ready`：契约、Prompt、解析器注册和临时目录可用；不使用用户 Key 测试 AI。
- AI Provider 可用性只能通过用户主动 API-01 检测；健康页不得暗示所有外部模型可用。

## 12. 可观测性与监控接入

提供匿名部署级 counter/histogram 接口：请求数、状态、耗时、大小、错误码、Provider ID/model、并发和取消数。默认不启用外部遥测 SDK。部署者接入监控时必须经过同一白名单事件适配器，禁止 span body、HTTP header、Prompt 和正文。隐私回归测试验证 SDK 未收到禁止字段。

## 13. 测试与评测

### 13.1 测试层级

- 单元：Schema、错误映射、Provider 规范化、事实验证、URL/IP 分类、重定向、文件魔数/炸弹、清理、Prompt 选择。
- 契约：12 API 成功/失败/SSE 与共享 fixtures；OpenAPI lint、breaking diff、examples 校验。
- Provider mock：Kimi、DeepSeek、Qwen、GLM、custom 的成功、Markdown JSON、缺字段、截断、拒答、错误分类、取消。
- 抓取：正常、重定向、登录墙、非 HTML、过大、慢响应、DNS rebinding、IPv6/metadata/private。
- 文件：合法 PDF/DOCX、中文/英文、多栏、加密、损坏、扫描、MIME 伪装、zip bomb、超时和 abort。
- 并发：连接池、SSE 背压、限流、客户端断开、内存上限与无残留。
- 安全：SSRF、提示注入、日志脱敏、CORS、请求走私相关框架配置、依赖漏洞。
- Docker smoke：只读文件系统、tmpfs、健康检查、SIGTERM、同域/分域。

### 13.2 AI 固定评测

覆盖中文技术、中文校招、英文和混合简历；充分/不足事实；短/重复/不匹配 JD；合法 JSON、Markdown 包装、缺字段、截断、拒答；数字、日期、公司、学校变化；评分有/无证据和信息不足。

发布门槛：结构化契约通过率 >=99%（含一次修复）；E4 陈述、无证据“已具备”、数字/日期/公司/学校被静默改变均为严重缺陷，出现即阻断发布。

### 13.3 性能与容量

在固定硬件档记录 JSON、文件、抓取、AI 首事件、SSE 吞吐、取消传播和峰值内存。非 AI 路由 P95 目标由实际解析语料定义；AI 延迟分离 JDLens overhead 与供应商耗时。禁止用缩小合法输入范围掩盖资源问题。

## 14. 里程碑与并行集成

| PRD 里程碑 | 后端结果 | 前端解耦方式 |
|---|---|---|
| M0 | 新工程、OpenAPI/Schema、错误码、Mock、requestId、日志、Docker | 前端只消费冻结 contract/client |
| M1 | API-02 基础 Provider/Prompt、无状态与隐私基线 | 前端可持续使用 Mock |
| M2 | API-01/03-06、文件/抓取安全、五 Provider | fixture 与真实 API 可互换 |
| M3 | API-07/08、证据和事实验证、SSE | 共享 stream fixture 验证 |
| M4 | API-09-12、无会话文字面试、评测 | 前端本地 session 不变 |
| M5 | 限流、并发、安全、Docker、开源发布加固 | 集成矩阵切真实 API |

后端完成定义不是“端点返回 200”，而是对应 PRD 结果、Schema、错误、取消、清理、隐私、安全、fixture、评测和部署均有可复核证据。

## 15. P0 追溯与验收

### 15.1 F01-F14 服务边界

下表用于确认全部 P0 功能均被纳入整体方案；“无新增 API”表示该功能按 PRD 由浏览器本地完成，不表示从 V2.0 范围删除。

| 功能 | 后端责任 | 不得越界 |
|---|---|---|
| F01 Landing | 保证 API 不可用不影响静态页面；提供独立健康检查 | 不要求账号、Cookie 或服务端档案 |
| F02 母版向导 | API-02 字段辅助，失败可手工降级 | 不保存向导草稿，不直接写母版 |
| F03 文件导入 | API-03/04，无状态解析与结构化 | 不保存原件/正文，不实现 OCR |
| F04 资产库 | 无新增 API；共享实体 Schema 供契约校验 | 不建立服务端资产库或搜索索引 |
| F05 编辑器/PDF | API-02 可选辅助；支持无状态调用边界 | 不持久化编辑内容，不要求服务端 PDF 才可离线使用 |
| F06 模板 | 无新增 API | 不定义视觉、不托管用户模板状态 |
| F07 JD | API-05/06 抓取与分析 | 不保存 JD，不绕过站点限制 |
| F08 扩展 | 无新增交接 API；仅复用已定义网页/AI能力 | 不建立服务端正文中转、handoff session 或历史 |
| F09 匹配 | API-07/08，证据与事实安全 | 不覆盖来源简历，不保存定向版本 |
| F10 投递四视图 | 无新增 API；统计在本地 | 不建立投递数据库或服务端统计 |
| F11 面试 | API-09-12，无状态逐轮输入 | 不建立会话、不保存问答历史 |
| F12 AI 设置 | API-01；Provider 统一适配 | 不保存/复用 Key，不提供公共 Key |
| F13 数据中心 | 无新增 API；共享 BackupPackage Schema | 不接收或托管备份包 |
| F14 双语/a11y/离线 | AI 接口尊重 outputLanguage；标准 HTTP/SSE/CORS | 不让本地功能依赖服务端在线 |

### 15.2 API-01 至 API-12

| 能力 | 支持功能 | 关键输出 | 服务端验收重点 |
|---|---|---|---|
| API-01 | F12 | ConnectionTestResult | 无用户正文、错误可诊断、Key 零日志 |
| API-02 | F02/F05 | 候选 + EvidenceRef | 未知事实不生成陈述 |
| API-03 | F03 | 文本块/页码/警告 | 三重校验、无残留、差异错误 |
| API-04 | F03 | ResumeDraft/未归类 | 原文证据、结构失败可降级 |
| API-05 | F07 | 清洗正文/抓取元数据 | SSRF、重定向、限制与粘贴兜底 |
| API-06 | F07 | 画像/置信/证据 | 提取与推断分离 |
| API-07 | F09 | MatchReport | 每个已具备能力可定位证据 |
| API-08 | F09 | ChangeProposal[] | E1/E2、E3 问题、E4 阻断 |
| API-09 | F11 | QuestionCandidate[] | 候选不直接入库 |
| API-10 | F11 | Draft + EvidenceRef | 事实安全、双语/时长 |
| API-11 | F11 | 下一题/追问/反馈 | 无 server session、可取消 |
| API-12 | F11 | 报告/证据/动作 | 部分报告、信息不足、无通过概率 |

### 15.3 NFR-01 至 NFR-12

| NFR | 后端落实 |
|---|---|
| NFR-01 性能 | 取消、超时、SSE、资源预算、压测与开销分离 |
| NFR-02 可靠性 | 请求级清理、终态唯一、取消传播、无半成功结构 |
| NFR-03 浏览器兼容 | 标准 HTTP、SSE、CORS；目标浏览器集成测试 |
| NFR-04 可访问性 | 后端不生成 UI；错误 message/details 可被无障碍界面理解且不只返回状态码 |
| NFR-05 隐私 | 无业务留存、无正文日志、无默认遥测 |
| NFR-06 安全 | SSRF、文件、端点、CORS、限流、提示注入与依赖扫描 |
| NFR-07 可部署性 | 无数据库 Docker、同域/分域、健康检查、环境变量文档 |
| NFR-08 可观测性 | 白名单结构化日志与可选脱敏监控接口 |
| NFR-09 可维护性 | 契约单源、能力/Provider/Prompt/解析器分层 |
| NFR-10 开源治理 | 后端架构、部署、安全、贡献与变更材料进入统一仓库 |
| NFR-11 数据可携带 | 不创建服务器封闭格式；BackupPackage 仅共享 Schema |
| NFR-12 测试与发布 | 契约、Provider、抓取、文件、并发、安全和 Docker 闸门 |

## 16. 后端交付物

GPT 5.6 Terra 最终必须交付：

1. API-01 至 API-12 实现和生成的 OpenAPI 文档端点。
2. 共享 Schema 校验接入、错误码映射和 SSE 实现，零私有重复 DTO 证明。
3. 五类 Provider adapter、连接检测、错误分类、取消和结构修复。
4. 版本化 Prompt、事实验证器、固定评测集、评测报告与回滚说明。
5. PDF/DOCX 解析器、SSRF 安全抓取器及其恶意输入测试报告。
6. 脱敏日志、requestId、健康检查、限流/并发/超时和 CORS 配置。
7. 非 root/只读/tmpfs Docker 镜像、Compose、同域/分域部署说明。
8. 契约、Provider、抓取、文件、并发、安全、Docker 测试证据。
9. 后端 ADR：框架、Provider、结构修复、文件解析、SSRF、资源限制。
10. 未决 Decision Request；没有批准的范围削减不得进入发布分支。

## 17. 禁止项复核

- 不从旧项目复制代码、Prompt、API、错误码或部署配置。
- 不增加账号、数据库、session、队列、Key 池、内容缓存或业务历史。
- 不将用户正文发送给未选择 Provider、遥测或调试服务。
- 不记录、哈希、截断记录或复用 Key。
- 不绕过登录/验证码/付费墙，不为 SSRF/安全阻断提供绕过开关。
- 不执行文档宏、脚本、嵌入对象或远程资源。
- 不把 partial、Schema 失败或无证据 AI 输出包装成成功。
- 不用 `INTERNAL_ERROR` 掩盖已定义错误分类，不以 Provider 差异改变产品语义。

## 18. CCR-13 / 2.1.0 无 JD 方向表达增量

依据 PRD §22、RESUME-ASSEMBLY-PRD.md 与已批准 CCR-13，新增 `POST /api/v2/ai/resumes:compose`（API-13），首版仅 JSON 完整结果，无 SSE/partial、服务端任务表、成品保存、缓存或后台队列。旧 API-01–12 和 health 的路径、DTO、2.0.0 header/HealthStatus const 保持；API-13 成功与错误响应头为 2.1.0。`packages/contracts/manifest.json` 是有限版本/路径/操作身份来源，相同 `$id` 的 v2/v2.1 以独立 Ajv校验，不全局放开任意2.x。旧 catalogs 继续原件，新2.1 baseline仅候选，不重写M0历史。

### 18.1 输入和完整结果

- 两严格 mode：selection-suggestions 包含当前必要母版原文 snapshot、source母版 ID/revision、snapshotId/inputRevision/taskId/resultId、方向、availableItems；rewrite 只包含 selected 原文 snapshot、selection、方向和 allowedTargets。方向不是 JD/事实，不接受私有 jdRequirement。
- 继续 ProviderInvocation、Authorization Bearer Key、可选 X-Request-Id、outputLanguage、promptVersion 和原错误/Warning政策。无事实组装不调用本端点，后端不伪造 provider。JSON body/AI timeout/并发/SSRF/限流沿原资源边界；不能静默截断证据或关键事实成成功。
- mapping 严格区分 mother sourceFieldPath、不可变 request snapshotFieldPath、初始 result targetFieldPath，locator 为类别与 custom sectionId/itemId或受控 summary。allowedTargets 的 targetId、mapping与 originalText 必须存在且唯一，目标只允许简介及现有 bullet 字符串；标题/角色/机构/学校/联系方式/日期/details/keywords不能成为表达写入目标。
- selection-suggestions 返回稳定条目 locator、理由与至少一条证据，只是建议，服务端不输出勾选/保存指令。rewrite 返回 E1/E2 结构化提案（targetId、mapping、originalText、suggestedText、reason、evidenceRefs）、E3 missingQuestions 和 rejectedE4Count。每结果回显固定输入身份；结构/事实校验后完整返回，失败/取消/截断没有部分成功资产。

### 18.2 证据、目标与事实防线

API-13 EvidenceRef 的 entityId 是捕获母版 ID，fieldPath 相对于本次 input.snapshot；rewrite 不依赖实时母版索引。`source /work/3 → snapshot /work/0 → target /work/0` 时先解析快照，再核 locator/绑定/目标；母版原路径由本地捕获快照校验追溯，后端不能无依据声明已验证未发送的完整母版。重复/歧义的本次 selected identity 或未知/越界 target 入口失败，但不施加旧母版全局 itemId 唯一新要求。

Provider 调用前校验两 mode/原文/目标身份/快照所选闭集；输出后核原文逐字相等、quote/Unicode半开range可解析、itemId匹配、提案只落允许目标、重复 target/proposal ID/建议定位拒绝。source/snapshot/target的 leaf位置一一对应，不能从quote碰巧存在推定正确条目。复用现事实安全模块验证数字及量纲关系、日期、公司、角色、学校、专名、技能/资质和新增事实，不能以Schema或简单数字token检查替代事实防线。E3只进问题，E4拒绝；可选未改写目标保留原文并解释，核心不完整则 PROVIDER_RESPONSE_INVALID，未知输入/目标为 VALIDATION_SCHEMA，沿原code/retryable/status。

请求结束/取消即释放Key/正文/Provider响应，日志仍只白名单结构。后端不保存或提交CustomResume/ResumeAssemblyTask；客户端系统校验后依据本次主动生成授权在本地提交E1/E2，原JD逐条审核保持。新的类型与validators只能从正式2.1 Schema生成，不手写少一个jdRequirement的ChangeProposal副本。

### 18.3 有限验证与兼容

默认契约check串行执行保留的2.0原118fixtures/107Schema/官方baseline，以及2.1新增fixtures/严格编译/目标证据阴性/精确结构diff。原required/enums/Health const/header不得变化，sourceHash与版本注解单独列为2.1生成信息。新fixture/目录不得替代原2.0实证；baseline缺失为失败。后续API实现须补真实route负例与防线移除mutation、取消和隐私隔离，契约候选自检不等于功能或发布验收。
