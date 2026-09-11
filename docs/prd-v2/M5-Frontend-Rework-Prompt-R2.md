# JDLens V2 Frontend M5 最小收口提示词 R2（Kimi K3）

> 工作树：`C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m5`
> 分支：`codex/frontend-m5`
> 当前候选：`439f10f2b0a72dc809a53cff1b28e4ca7afc7f52`
> 主持人复审：`C:\Users\KAIR\Desktop\JDLENS-V2\docs\prd-v2\M5-Frontend-Integration-Review-R2.md`

你现在只关闭 `M5-FE-A02-E1`，不要重新审查或重做 A01/A03/A04/A05，不启动新功能，不处理 DR，不合并、不 push。

## 唯一问题

当前 Web 的 `sendFinal()` 在 deliver 已过期时直接本地返回 `expired`，不发送 `handoff-cancel`；`cancelHandoff()` 却把这个本地结果当成可信 ack，并显示“扩展侧内容已清除”。实际 BG 没收到请求，正文可能要等 alarm 才清除，文案不真实。

## 最小修复要求

1. 保持过期 `accept` fail closed：不得创建 JD，不得把 accept 当成功。
2. 用户在 deliver 后过期再点“取消”时，仍应向 BG 发送带原 handoffId/nonce 的幂等 cancel/cleanup 请求并等待终局 ack；BG 必须先物理删除 payload/reservation、写 expired 墓碑，再回 `expired`。
3. Web 只有收到匹配 handoffId+nonce+outcome 的可信 BG ack 后，才可显示“扩展侧内容已清除”。ack timeout/disposed 必须继续显示状态未知/将自动清理。
4. 新增确定性回归：推进时钟越过 `expiresAt` 后调用 cancel，断言确实发出 `handoff-cancel`；收到 BG `expired` ack 后页面可确认已清除；不回 ack 时不得声称已清除；JD 库始终为零。
5. 不修改 `packages/contracts/**`、`apps/api/**`、共享包、根清单、`pnpm-lock.yaml`、`INTEGRATION-STATE.md` 或主持人文档。

## 验证与交付

至少运行受影响的 Web handoff 单测/E2E、extension handoff 测试、Web lint/typecheck/build、`git diff --check`，并核对禁区零改动和工作树清洁。建议 1 个代码/测试提交加 1 个报告提交；提交后报告新 HEAD、提交、反例结果和门禁，然后停止等待主持人最终定向复审。
