# M4 契约裁决 — CCR-12 EvidenceRef 来源绑定勘误

- 日期：2026-09-02
- 状态：**APPROVED**
- 决策人：JDLens V2 集成负责人
- 契约版本：`2.0.0`（保持不变）
- 变更类型：非破坏性 fixture 语义勘误

## 问题

API-09、API-11 与 API-12 的冻结成功 fixtures 使用了 `entityType=resume` 的 EvidenceRef，但相应请求只提供 `resumeSummary` 或 `resumeFacts` 文本，没有可验证的 Resume `id`、`itemId` 与结构化字段路径。后端无法在不伪造来源的前提下验证这些引用。

API-10 请求包含完整 Resume `id` 与结构化内容，因此不受影响。

## 裁决

批准 Decision Request 的最小修订方向，并一并修正同类 fixture：

1. API-09 的问题生成证据引用请求内 JD，使用 `entityType=jd`、JD `id`、可解析的 RFC 6901 `fieldPath` 与逐字命中的 quote。
2. API-11 的回答反馈证据引用请求内最近一轮回答，使用 `entityType=interviewTurn`、`turnId`、`/answer` 与逐字命中的 quote。
3. API-12 的所有非空评分证据引用请求内面试回答，使用 `entityType=interviewTurn`、`turnId`、`/answer` 与逐字命中的 quote。
4. API-10 继续引用请求内完整 Resume。

## 不变项

- 不修改 OpenAPI、JSON Schema、生成类型、错误码或 SSE 事件结构。
- 不增加服务端会话状态，不接受无法回溯到本次请求的 EvidenceRef。
- 不扩大 M4、P0 或 PRD 第 15 章责任边界。
- `resumeSummary` / `resumeFacts` 仍可作为 Prompt 上下文，但不能冒充具有实体身份和字段路径的 Resume 证据。

## 实施与恢复顺序

1. 只修改契约生成源中的合成 fixture 数据，并重新生成所有派生产物。
2. 由集成负责人显式刷新 `2.0.0` baseline；保留版本号，因为 wire contract 未变化且 fixture ID 未删除。
3. Terra 先在 M4 分支提交当前 WIP 检查点，再将本次主分支 CCR 合入 M4 工作树。
4. API-12 移除临时阻塞并继续实现；生产校验仍必须 fail-closed，只接受本次请求可验证的 JD / interviewTurn 证据。

## 验收条件

- `packages/contracts` 的生成、严格校验、fixture 哈希、breaking check 全部通过。
- API-09/11/12 成功 fixture 中每个 EvidenceRef 均可由同一请求的实体 ID、fieldPath 与 quote 验证。
- API-12 JSON 与 SSE 完成事件可消费修正后的冻结 fixture；伪造 entityId、fieldPath、quote/range 继续失败。
