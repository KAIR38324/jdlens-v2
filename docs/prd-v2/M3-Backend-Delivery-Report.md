# JDLens V2 M3 后端交付报告

- 状态：PASS（Backend M3 范围）
- 工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-backend-m3`
- 分支：`codex/backend-m3`
- 起点：`a830b0c5621674568aff0296fe52ff1df874ed8b`
- 契约：冻结 `2.0.0`，零修改

## 交付范围

| 能力 | 路由 | JSON / SSE | Prompt 版本 | 验证边界 |
|---|---|---|---|---|
| API-07 | `POST /api/v2/ai/matches:report` | `API07SuccessResponse` / `API07StreamEvent` | `2.0.0-prompt.1` | Resume EvidenceRef、`demonstrated`、`met`、非录用概率 |
| API-08 | `POST /api/v2/ai/resumes:rewrite` | `API08SuccessResponse` / `API08StreamEvent` | `2.0.0-prompt.1` | JSON Pointer、originalText、JD 回指、E1–E4、immutable、normalization |

每项能力都有独立不可变 Prompt 目录（system、双语 rules、examples、provider overrides、eval manifest、changelog）。未知版本返回冻结的 `VALIDATION_SCHEMA`；简历、JD 与修复输入均封装为不可信数据。两能力均复用既有五 Provider、Bearer request scope、错误归一化、白名单审计、AbortSignal、deadline 和最多一次结构修复。

## F09 后端证据

- F09-AC01：API-07 的 `score` 为输入覆盖度，`scoring.noHiringProbability=true` 由 Schema 验证；`demonstrated` 及 `met` 均需真实 Resume EvidenceRef。
- F09-AC02：API-08 只返回 `ChangeProposal`，不会采纳、写入、创建 Variant 或保存审核决定。
- F09-AC04：API-08 强制 JSON Pointer / source equality / JD requirement / EvidenceRef；拒绝 E4 与受保护事实篡改，保留合法 E1/E2/E3 和格式规范化。

本报告不声称完成前端审核队列、版本派生、刷新恢复或 PDF 导出。

## 评测与测试

- `apps/api/src/m3.contract.test.ts`：五 Provider 的 JSON/SSE、一次修复、E4、immutable、originalText、protected facts、normalization、未知 Prompt、缺 Key、timeout。
- `apps/api/src/m3-eval.test.ts`：真实 Fastify 离线路由评测的确定性、输入 trait 和 mutation before/after 路径验证。
- `apps/api/evals/reports/m3-offline-eval.json`：15/15 通过；`severeFactErrors=0`；两次运行 SHA-256 均为 `5128a4ae0755e06c6900672713e1101146958b6e075a318b03ee255861503fc4`。

该数字只代表 deterministic offline mock；没有执行真实 Provider 质量评测，也不主张在线模型达到任何百分比阈值。

## 隐私、安全与门禁

- 未新增生产依赖，故本 M3 不扩大 production dependency tree；M2 已记录的 OSV 全树结论保持适用。
- 审计事件只含 capability、状态、耗时、Provider/model、Prompt 版本和计数；不含正文、Prompt、Key、Authorization、原始输出或完整 query。
- 完成前后的 contracts check、API lint/typecheck/test/test:contract/eval:m3/build、强制无缓存根检查及 `git diff --check` 均须记录于最终执行日志。
- 禁止目录相对起点零改动：`packages/contracts`、`apps/web`、`packages/contract-client`、`packages/domain`、`packages/local-data`、`packages/mock-server`、`packages/ui`。

## 变更记录与剩余项

能力、Prompt/评测、测试和文档使用 Conventional Commit 分开提交；提交和最终 HEAD 在完成提交后由交付回执列出。没有 CCR、Decision Request 或 M3 范围阻塞项。M4 未启动；未 merge、push 或修改冻结契约。
