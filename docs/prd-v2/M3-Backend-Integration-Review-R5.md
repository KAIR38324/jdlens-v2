# Backend M3 集成五审（收口复审）

> 日期：2026-09-01
> 候选：`codex/backend-m3@076b85394811a9bc9b74ae322d3c96d2304c9fdb`
> 返修起点：`e72d127e0ddfb8f01c7c8fba588a56508533ff55`
> 集成裁决：**PASS / FEATURE-COMPLETE**

## 1. 结论

R4 登记的三项 A 类阻塞面已经全部关闭：多 claim/长距离量值关系、无线索或截断实体替换、以及行动建议掩盖招聘结果结论。独立使用生产构建和真实 Fastify JSON/SSE 路由重放后，所有违规候选均被拒绝或丢弃，直接正向回归仍可通过。

依据 `INTEGRATION-STATE.md` 第 8 节自 2026-09-01 生效的分级规则，本轮是针对既有 A 类清单的收口复审，不再扩展新的开放式攻击面。Backend M3 达到 `PASS / FEATURE-COMPLETE`，无需第五轮返修；尚未合并、push 或启动 Backend M4。

## 2. 范围与边界

- 分支、HEAD、单提交和交付摘要一致；候选工作区最终干净。
- `e72d127..076b853` 只修改 `apps/api/**` 与两份 M3 报告。
- `packages/contracts/**`、`apps/web/**`、全部共享包和 `pnpm-lock.yaml` 相对返修起点零改动。
- 生产 `buildApp` 配置面不再暴露 M3 safety policy；测试应用 factory 与关闭防线的生产导出已移除。
- 冻结契约保持 `2.0.0`：12 APIs、107 schemas、118 fixtures，breaking check 通过。

## 3. A 类阻塞关闭证据

### A-M3-01：量值关系绑定——PASS

生产路由独立重放覆盖：

- `收入提升 20%，成本降低 10%` 的双方向互换：JSON 返回 `proposals=[]`、`rejectedE4Count=1`；SSE completed 数据一致。
- 长距离英文 `latency reduced ... reaching 30%` 改为 `increased`：JSON/SSE 均拒绝 proposal。
- 合法双 claim 句序重排：JSON/SSE 均保留 proposal，证明不是用全面拒绝绕过验收。

实现已改为本地 claim 级数量关系比较，并把 metric、方向、比较、from/to、值和单位作为关系信息，而不是跨 claim 固定字符窗口或数字出现顺序。

### A-M3-02：无线索实体替换——PASS

生产路由独立重放覆盖：

- `负责飞书迁移` → `负责钉钉迁移`；
- `负责银河星河计划迁移` → `负责宇宙星河计划迁移`；
- `integrated kubernetes with postgres` → `integrated nomad with postgres`。

以上 JSON/SSE 均得到 `proposals=[]`、`rejectedE4Count=1`。无法由来源证明的 token/span 替换现在 fail closed；结构化原值和可证明的安全重排仍可通过。

### A-M3-03：复合招聘结果文本——PASS

生产路由独立重放覆盖：

- 中文“面试建议 + 录用概率”组合；
- 英文 outcome 后跟正常建议；
- `Your candidacy is well positioned for selection.`；
- 数组中一个正常建议项和另一个招聘结果结论项。

JSON 均返回 `502 PARSE_AI_OUTPUT_INVALID`，SSE 均以同错误失败；单独的中英文正常面试行动建议仍返回成功。招聘结果判断已改为 clause-local，建议只豁免自己的 clause。

## 4. 工程门禁

- API lint、typecheck、build：通过。
- API test：71/71；contract test：39/39。
- M3 eval：56/56，失败 0，严重事实错误 0，55 个场景完成冻结 Schema 校验。
- 连续两次 `eval:m3` 报告字节一致，SHA-256 均为 `252CD30763732BCC4F49668998A4273E2BFA759202EFFB231806CD696218054F`。
- `TURBO_FORCE=true pnpm run check`：lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 `0 cached`。
- `git diff --check` 通过；全部门禁后 `git status --short` 无输出。

## 5. 非阻塞积压与停止规则

合法英文 E2 的低影响误杀与实现词表外的扩展语料继续保留在 M5 Hardening Backlog。它们不构成当前 A 类故障，不阻止 Backend M3 本地合并；公开发布前仍需统一清零、接受明确风险或形成 Decision Request。

本报告关闭 Backend M3 功能复审。用户随后授权本地合并；候选已无冲突合入 `main`，merge commit 为 `42d32065120c00682048c9cc219821faf235e3fa`。合并后的真实主分支再次通过冻结契约检查与 `TURBO_FORCE=true pnpm run check`，全部任务 0 cached，工作区干净。Backend M3 最终状态为 `PASS / MERGED / FEATURE-COMPLETE`；Backend M4 尚未启动。
