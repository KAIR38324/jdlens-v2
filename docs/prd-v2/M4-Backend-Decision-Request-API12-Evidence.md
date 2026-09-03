# M4 后端 Decision Request：API-12 简历事实证据无法来源绑定

- 状态：BLOCKED（等待 CCR / 产品与集成裁决）
- 发现于：Backend M4 实施启动
- 权威契约：`2.0.0` frozen；未修改

## 可复现事实

`InterviewReportRequest.input` 提供 `resumeFacts: string`，但没有 Resume 的 `id` 或结构化内容。`InterviewReportResult` 要求每个非空总体/逐题评分附带 EvidenceRef；EvidenceRef 的 `entityType=resume` 必须携带 `entityId`。

冻结成功 fixture `api-12/success.response.json` 的六项非空评分均引用 `entityType=resume`、`entityId=2222...`、`fieldPath=/work/0/bullets/0`。该 Resume 实体、ID 与字段路径均不在同一 API-12 请求中。因此后端不能验证 entityId 或 fieldPath 是否真实，而 P0/M4 要求不接受无来源评分。

## 安全裁决

当前实现 fail-closed：非空评分只能引用本请求的 JD 或 `interviewTurn`。冻结 fixture 因其未提供的 Resume 引用而得到 `502 PARSE_AI_OUTPUT_INVALID`。不把 `resumeFacts` 的字符串包含关系冒充 Resume entity 的证据验证。

## 请求裁决

选择一项经过 CCR 的冻结契约修订：

1. 将 API-12 请求中的 `resumeFacts` 改为 `{ id, content | facts }`，并规定可用的 Resume EvidenceRef fieldPath；或
2. 为 API-12 增加明确的 `sourceText` evidence entity，其 ID、可引用字段与 quote/range 语义均在请求中定义；或
3. 明确将 API-12 的非空分数限制为 `interviewTurn` / JD 证据，并同步修正 frozen fixtures。

在裁决前，API-12 完整实现、契约 fixture golden acceptance 与 `eval:m4` 的通过声明均被阻断。未引入任何服务端会话、持久化、Key 复用或来源验证旁路。
