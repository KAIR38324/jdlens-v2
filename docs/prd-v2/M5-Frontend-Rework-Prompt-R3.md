# JDLens V2 Frontend M5 最终最小收口提示词 R3（Kimi K3）

工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m5`

分支：`codex/frontend-m5`

当前候选：`353fe313e8ad7a8d96594a9f218018cb0f15fe4e`

复审报告：`C:\Users\KAIR\Desktop\JDLENS-V2\docs\prd-v2\M5-Frontend-Integration-Review-R3.md`

你现在只关闭 A02-E1 的最后一个结果分类分支。不要重新审查 A01/A03/A04/A05，不启动新功能，不改扩展存储主体，不处理 DR，不合并、不 push。

## 唯一问题

`HandoffClient.cancelHandoff()` 当前把除 `ack-timeout`/`disposed` 外的所有失败都视为 `ackConfirmed:true`：

- 快速重复点击取消时，第二次 `sendCancel()` 会本地返回 `busy`，没有新的 BG 确认，但页面立即声称扩展正文已清除。
- BG 返回 `nonce-mismatch` 时不会删除 payload，页面却同样声称已清除。

## 最小修复要求

1. 对“扩展侧已清除”使用明确白名单，不得用“排除少数错误”的黑名单。只有 `ack.ok===true`，或 BG 语义明确保证当前已无活动 payload 的终局（例如 `expired`、`consumed`、`cancelled`；如保留 `not-found`，必须以 BG 已确认记录不存在的语义单独说明）才可 `ackConfirmed:true`。
2. `busy`、`no-delivery`、`nonce-mismatch`、`ack-timeout`、`disposed` 和未知错误必须保持“状态未知/未确认清除”，不得显示“已清除”。
3. 用户开始取消后，立即进入 cancelling/pending 状态或用等价互斥方式锁定按钮，避免重复点击产生并发终局；不得影响 ack 自动重试。
4. 新增两个页面级确定性反例：
   - 双击取消、首个请求无 ack：等待全过程不得出现“扩展侧内容已清除”，JD 始终为零；
   - 收到匹配信封但 `error=nonce-mismatch` 的 BG ack：不得声称已清除，JD 始终为零。
5. 保持 R2 已通过行为：过期 accept 不发送；过期 cancel 发到 BG；BG expired ack 后确认已清除；无 ack 三次重试后状态未知。
6. 不修改 `packages/contracts/**`、`apps/api/**`、共享包、根清单、`pnpm-lock.yaml`、`INTEGRATION-STATE.md` 或主持人文档。

## 验证与停止点

运行受影响的 Web handoff 单测、定向 M5 handoff E2E、Web lint/typecheck/build、extension handoff 回归和 `git diff --check`。建议 1 个代码/测试提交加 1 个报告提交。报告新 HEAD、提交、两条反例和门禁，确认禁区零改动、工作树干净，然后停止等待主持人最终复审。
