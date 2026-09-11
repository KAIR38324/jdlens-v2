# Frontend M5 R2 最终单点复审（CHANGES_REQUIRED）

- 候选：`codex/frontend-m5@353fe313e8ad7a8d96594a9f218018cb0f15fe4e`
- 起点：`439f10f2b0a72dc809a53cff1b28e4ca7afc7f52`
- 范围：2 个提交，8 个文件，`+268/-18`
- 复审：GPT 项目主持人 / 集成总负责人，2026-09-11

## 1. 裁决

**CHANGES_REQUIRED，暂不可合并。**

R2 已正确关闭最初登记的“本地 expired 不发 cancel 却声称已清除”路径：过期 accept 仍 fail closed；过期 cancel 会送到 BG；BG 在串行段内物理删除 payload/reservation、写 expired 墓碑后回 ack；无 ack 时页面保持状态未知；JD 始终零写入。

但同一 A02-E1 的“只有真实清理/可信终局才宣称已清除”仍有一个直接分支未关闭：页面把除 `ack-timeout`/`disposed` 外的所有失败都当作已清理，包括根本没有再次发往 BG 的本地 `busy`，以及 BG 明确拒绝且保留正文的 `nonce-mismatch`。

本轮没有重开 A01/A03/A04/A05，也没有扩大到其他功能、视觉、a11y、性能或攻击面。

## 2. 直接反例

1. `sendFinal()` 在已有终局请求未决时本地返回 `{ok:false,error:"busy"}`，不发送新的 BG 请求。
2. 取消按钮在等待 ack 时没有进入 disabled/pending 状态；快速重复点击会命中 `busy`。
3. `cancelHandoff()` 将所有非 timeout/disposed 的失败设为 `ackConfirmed:true`，页面立即显示“扩展侧的内容已清除”，此时首个 BG 请求尚未得到任何确认。
4. BG 的 `nonce-mismatch` 路径直接拒绝且不删除 payload；页面当前同样会把该结果显示为已清除。

这仍是 A02-E1 的原清理真实性要求，不是新增问题类别。

## 3. 已验证证据

- Git：候选 HEAD、2 个提交与 8 文件范围属实；冻结契约、后端、共享包、根清单、锁文件和主持人文档零改动；候选工作树干净。
- Web 定向测试：`handoff-client.test.ts` + `handoff-cancel-expired.test.tsx`，35/35 PASS。
- Extension 定向测试：`handoff-service.test.ts`，23/23 PASS。
- 已确认 R2 正向：expired cancel 确实发出原 handoffId/nonce；匹配的 expired ack 才确认；无 ack 三次重试后状态未知；过期 accept 不发送；BG expired 分支物理清除正文、预留并写墓碑。
- 上述现有测试没有覆盖 `busy` 与 `nonce-mismatch` 页面反例，因此绿色计数不能关闭该分支。

## 4. 最后收口边界

只允许把“已清除”判断改为明确的清理结果白名单，并在取消等待期锁定重复点击；补 `busy`/双击与 `nonce-mismatch` 页面级回归。完成后主持人只复跑这些新反例和固定定向门禁；不得再扩大审查。
