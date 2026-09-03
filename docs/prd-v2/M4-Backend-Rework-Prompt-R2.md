# Backend M4 最小收口返修提示词（交付 GPT 5.6 Terra）

继续在原工作树 `C:\Users\KAIR\Desktop\JDLENS-V2-backend-m4`、原分支 `codex/backend-m4`、当前 HEAD `14967474639f55cf0023175aa88b4427ba32d5cc` 工作。

这是 Backend M4 的最终最小收口返修。开始前阅读工作树 `AGENTS.md`、M4 两份交付报告，以及主仓：

`C:\Users\KAIR\Desktop\JDLENS-V2\docs\prd-v2\M4-Backend-Integration-Review-R2.md`

只关闭报告中的 **M4-A03-E1**。不得启动 M5，不得修改冻结契约/fixtures、前端、共享包或 `pnpm-lock.yaml`，不得趁机扩展词表、重构无关代码或处理 M5 backlog。

## 唯一必须修复的问题

API-11 当前只在 `recentTurns` 中找到与 `currentQuestion + currentAnswer` 完全相同的 turn 时调用 `feedbackFactsSupported()`。当找不到该 turn 且 Provider 返回 `evidenceRefs: []` 时，空数组通过 `every()`，于是下面这个已登记的历史事实冒充本轮反馈仍返回 HTTP 200：

- `currentQuestion = "请介绍沟通案例。"`
- `currentAnswer = "我组织了每周同步会议。"`
- `feedback = "你本轮清楚说明了批处理从 30 分钟降至 12 分钟。"`
- `evidenceRefs = []`

修复要求：

1. 本轮反馈中的具体事实必须始终相对请求的 `currentAnswer` 校验，不能以 `current` 是否能在 `recentTurns` 中找到作为开关。
2. `recentTurns` 只提供历史上下文，不得授权历史事实成为“本轮”事实；安全性不能要求调用方把当前问答重复写入历史数组。
3. 对上述完全相同的反例增加真实 Fastify **JSON 和 SSE** 回归，两者都必须 fail closed（JSON 502；SSE failed/对应冻结错误）。
4. 保留至少一个 `evidenceRefs=[]`、不含具体事实断言的正常通用反馈正例，证明修复没有把冻结契约允许的空引用全部误杀。
5. 把同一反例加入 `eval:m4`；场景必须由真实路由结果计算 pass，并有最小元测试证明移除/绕过本轮事实校验会使它失败。
6. 不改变 A01/A02/A04 已通过行为；API-10、API-12、代答、招聘结果、并发隔离均须回归通过。

## 验证与交付

依次运行：

```powershell
pnpm --filter @jdlens/contracts run check
pnpm --filter @jdlens/api run lint
pnpm --filter @jdlens/api run typecheck
pnpm --filter @jdlens/api run test
pnpm --filter @jdlens/api run test:contract
pnpm --filter @jdlens/api run eval:m4
pnpm --filter @jdlens/api run build
$env:TURBO_FORCE='true'; pnpm run check; Remove-Item Env:TURBO_FORCE
git diff --check
git status --short
```

连续运行两次 `eval:m4`，报告哈希必须一致。确认相对 `1496747`，`packages/contracts/**`、`apps/web/**`、全部共享包和 `pnpm-lock.yaml` 零改动。

原子提交代码/测试和报告更新。最后只返回：新 HEAD、提交列表、M4-A03-E1 修复说明、JSON/SSE 反例与空引用正例结果、测试/eval/确定性结果、禁区零改动和工作区清洁证明。到此停止，不启动 M5、不 merge、不 push。
