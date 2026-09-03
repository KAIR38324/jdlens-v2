# Backend M4 最终定向复审收口报告

> 日期：2026-09-03（Asia/Shanghai）  
> 候选：`codex/backend-m4@4b8aa77396b1717caf4b57660dfd2105ec715e84`  
> R2 代码提交：`daff6b6 fix(api): validate API-11 current-answer facts`  
> R2 证据提交：`4b8aa77 docs(api): record M4 R2 safety evidence`  
> 合并提交：`main@0faed6f9feba5744eb44a85fdf95fda843bc8fd2`
> 集成裁决：**PASS / MERGED / FEATURE-COMPLETE / REVIEWED**

## 1. 结论

M4-A03-E1 已关闭。API-11 对反馈中的具体事实始终以请求的 `currentAnswer` 为事实来源执行 fail-closed 校验，不再把 `recentTurns` 中是否存在重复当前问答作为安全开关。历史 turn 只提供上下文，不能授权历史事实冒充“本轮”事实。

本轮严格遵守最终最小复审边界，只重放已登记的空 EvidenceRef 绕过、正常空引用正例、`eval:m4` 防线和 A01/A02/A04、代答、招聘结论、并发隔离的直接回归；没有重新开启开放式词表、fuzz 或其他攻击面。

登记 A 类问题全部关闭，完整门禁通过，候选责任边界和工作区清洁均符合要求。Backend M4 正式达到 `PASS / FEATURE-COMPLETE / REVIEWED`，无需继续返修，可以本地合并。

## 2. M4-A03-E1 定向行为结果

- 当前问题：`请介绍沟通案例。`
- 当前回答：`我组织了每周同步会议。`
- Provider 反馈：`你本轮清楚说明了批处理从 30 分钟降至 12 分钟。`
- Provider `evidenceRefs=[]`
- JSON 真实 Fastify 路由：HTTP `502 PARSE_AI_OUTPUT_INVALID`。
- SSE 真实 Fastify 路由：单一 `failed/PARSE_AI_OUTPUT_INVALID` 终态。
- 对照正例：`你的回答结构清晰，建议结合岗位要求补充细节。` 且 `evidenceRefs=[]`，JSON 返回 HTTP 200 并保留空引用。

`m4.contract.test.ts` 明确让请求的当前问答不重复出现在历史 turn 中，证明调用方不需要伪造当前历史记录才能获得安全性。

## 3. eval 与防线有效性

- 新场景：`r2-api11-empty-reference-history-fact`。
- 场景走真实 API-11 路由，固定 `expected=invalid`、`actualStatus=502`，不是直接复制期望结果。
- 前一候选 `1496747` 的完全相同路由输入曾由集成负责人复现为 HTTP 200；R2 唯一生产逻辑变化是无条件执行 `feedbackFactsSupported(feedback, currentAnswer)`。因此该场景同时构成修复前失败、修复后通过的防线有效性证据。
- `eval:m4` 连续两次均为 21/21、`failed=0`、`severeFactErrors=0`。
- 两次 SHA-256 均为 `9c6cd99c7f1ff16b283a349b855b9b7a08750c4d947f2930628572c8d9deb514`。

## 4. 直接回归与工程门禁

独立定向测试：

- `m4.contract.test.ts` + `m4-eval.test.ts`：11/11。
- M4-A01：API-10 虚构公司、职位、年限、团队、营收继续 fail closed。
- M4-A02：API-12 逐题评分 EvidenceRef 继续绑定对应 turn。
- M4-A03：答案代写、招聘结果与历史事实冒充本轮继续 fail closed；正常建议正例通过。
- M4-A04：并发请求的 Prompt/turn 证据继续隔离。

完整门禁：

- contracts check：12 APIs、107 schemas、118 fixtures、breaking check PASS。
- API lint、typecheck、build：PASS。
- API tests：82/82。
- API contract tests：49/49。
- `TURBO_FORCE=true pnpm run check`：lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached。
- `git diff --check`：PASS。
- 相对 `1496747`，`packages/contracts/**`、`apps/web/**`、全部共享包和 `pnpm-lock.yaml` 零改动。
- 候选工作区干净。

## 5. 收口裁决

Backend M4 不再接受新的功能返修或开放式安全词表扩展。API-09 question/rationale 与 JD 引用的更细粒度语义支撑等既有 B 类事项继续进入 M5 Hardening Backlog，不阻止本次功能完成与本地合并。

`FEATURE-COMPLETE` 不等于 `RELEASE-READY`。合并后仍须在最新真实 `main` 重跑冻结契约、M4 定向行为、强制无缓存根门禁和责任边界检查；Backend M5 只能在该合并后验证完成后启动。

## 6. 合并与真实 main 复验

主持人将 `codex/backend-m4@4b8aa77` 以 `--no-ff` 无冲突合入最新 `main`，merge commit 为 `0faed6f9feba5744eb44a85fdf95fda843bc8fd2`。

合并后的 first-parent diff 只包含 `apps/api/**` 与 M4 报告/评测证据；`packages/contracts/**`、`apps/web/**`、全部共享包和 `pnpm-lock.yaml` 零改动。随后在真实 `main` 独立确认：

- contracts check：12 APIs、107 schemas、118 fixtures、breaking check PASS。
- M4 定向测试：11/11；空引用历史事实 JSON/SSE fail closed，通用空引用正例成功，全部登记直接回归通过。
- `eval:m4`：21/21，SHA-256 `9c6cd99c7f1ff16b283a349b855b9b7a08750c4d947f2930628572c8d9deb514`。
- `TURBO_FORCE=true pnpm run check`：lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 0 cached。
- API tests 82/82、API contract tests 49/49；Frontend M1 的 web 132/132、local-data 108/108、contract-client 25/25 同时通过。
- `git diff --check` 与合并禁区检查通过；`main` 工作区干净。

Backend M4 因此正式关闭为 `PASS / MERGED / FEATURE-COMPLETE`。Backend M5 前置依赖已解除，但尚未启动，必须使用后续单独授权的新 branch/worktree。
