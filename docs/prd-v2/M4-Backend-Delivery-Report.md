# JDLens V2 Backend M4 交付报告

- 状态：候选交付，等待集成复审
- 工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-backend-m4`
- 分支：`codex/backend-m4`
- 起点：`b98ca26697c56f2a88be6829d77c4d9d68153264`
- CCR-12 基线：`main@7157ef5b6a5c2a3a1d4c0dad1e0850a2b3a4c949`
- 契约：2.0.0 frozen；本分支未修改 `packages/contracts/**`

## 交付范围

| API | 路由 | Prompt | 核心边界 |
|---|---|---|---|
| API-09 | `questions:generate` | `api09/2.0.0-prompt.1` | 题目只为候选；数量、类别、难度、请求内 JD 的 `/rawText` EvidenceRef 与去重验证 |
| API-10 | `self-intros:generate` | `api10/2.0.0-prompt.1` | 完整 Resume 引用、确定性时长估算、无招聘结果结论 |
| API-11 | `turns:next` | `api11/2.0.0-prompt.1` | 无服务端 session；`recentTurns` 的 `/answer` 引用；禁止代答；确定性截断和 `CONTEXT_TRUNCATED` |
| API-12 | `reports:generate` | `api12/2.0.0-prompt.1` | 完整/部分报告、六维唯一性、非空评分必须由 request-scoped interview-turn answer 证据支持、逐题 answer quote 与无招聘结果结论 |

JSON 和 SSE 皆在写出前使用冻结成功/事件 Schema 校验。SSE 有单调序号、唯一 terminal、客户端断开 AbortSignal 传播和 deadline `TIMEOUT` 处理。服务不保存 session、回答、正文或 Key；audit 仅记录允许的最小元数据。

## CCR-12 接入

已合入批准的 CCR-12。API-09 只接受 JD `id` + `/rawText`；API-11/12 只接受请求内 interview `turnId` + `/answer`；API-10 保持完整 Resume 引用。`resumeSummary` 与 `resumeFacts` 仅为不可信 Prompt 上下文。原 Decision Request 以 `RESOLVED / CCR-12 APPROVED` 保留。

## 固定离线评测

`eval:m4` 是真实 Fastify 路由的确定性离线 mock，不外推真实 Provider 质量。它覆盖四项成功、API-12 信息不足、四 API 伪造实体/路径/quote/range、无证据非空评分、Prompt injection、招聘保证、答案代写、上下文截断、超时和真实客户端取消。

已提交报告：`docs/prd-v2/evidence/m4-backend/eval-m4-report.json`。R1 追加 API-10 虚构履历、API-11 历史反馈/照读答案及 API-12 跨题引用反例；离线评测结果和确定性哈希以该文件为准。

## R1 定向返修

M4-A01 以 request-scoped Resume 保护事实检查拒绝虚构公司、职位、年限、团队人数和营收；M4-A02 把每个 `perTurn` score 的 EvidenceRef 绑定同一 turnId；M4-A03 将本轮反馈限定为 `currentQuestion/currentAnswer` 对应 turn，并递归阻止 answer-writing 与招聘结果；M4-A04 修正并发测试的 Prompt 读取路径，两个并发请求各自返回自己的 turnId/quote。

## R2 最小收口

M4-A03-E1 不再依赖 `recentTurns` 含有当前问答：API-11 始终以请求的 `currentAnswer` 校验反馈中的具体事实。登记的历史事实、空 `evidenceRefs` 反例在真实 JSON 路由返回 `502 PARSE_AI_OUTPUT_INVALID`，SSE 写出冻结 `failed` 终态；无具体事实的通用反馈保留允许空引用的成功路径。该反例同时进入真实路由 `eval:m4`，其断言固定为 `expected=invalid`、`actualStatus=502`，以防移除本轮事实校验。

## 责任边界

本交付未实现前端题库保存、自我介绍保存/下载、本地面试恢复、历史删除、投递四视图、IndexedDB 或服务端持久化；这些均不属于后端 M4。
