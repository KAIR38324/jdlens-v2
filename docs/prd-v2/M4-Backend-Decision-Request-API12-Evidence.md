# M4 后端 Decision Request：API-12 简历事实证据无法来源绑定

- 状态：**RESOLVED / CCR-12 APPROVED**
- 发现于：Backend M4 实施启动
- 权威契约：`2.0.0` frozen；未修改

## 可复现事实

`InterviewReportRequest.input` 提供 `resumeFacts: string`，但没有 Resume 的 `id` 或结构化内容。`InterviewReportResult` 要求每个非空总体/逐题评分附带 EvidenceRef；EvidenceRef 的 `entityType=resume` 必须携带 `entityId`。

冻结成功 fixture `api-12/success.response.json` 的六项非空评分均引用 `entityType=resume`、`entityId=2222...`、`fieldPath=/work/0/bullets/0`。该 Resume 实体、ID 与字段路径均不在同一 API-12 请求中。因此后端不能验证 entityId 或 fieldPath 是否真实，而 P0/M4 要求不接受无来源评分。

## 合入后的安全裁决

CCR-12 已由集成负责人批准并以 `main@7157ef5b6a5c2a3a1d4c0dad1e0850a2b3a4c949` 合入。本分支已合并该提交。API-12 的非空评分现在仅接受本请求 `turns` 中的 `entityType=interviewTurn`、对应 `turnId`、`fieldPath=/answer` 和逐字 quote/range；`resumeFacts` 继续只是 Prompt 上下文，不能作为 Resume 证据。

修正后的 API-09、API-11、API-12 冻结 JSON/SSE fixtures 均走生产路由；伪造 entityId、fieldPath、quote/range 或非空无证据评分均 fail-closed 为 `PARSE_AI_OUTPUT_INVALID`。

## 请求裁决

CCR-12 采用第 3 项：非空评分引用 `interviewTurn`，并同步修正冻结 fixtures。wire schema、OpenAPI、错误码与 SSE 结构不变。未引入服务端会话、持久化、Key 复用或来源验证旁路。
