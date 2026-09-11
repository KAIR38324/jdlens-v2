# Frontend M5 R1 定向复审报告（CHANGES_REQUIRED）

- 候选：`codex/frontend-m5@439f10f2b0a72dc809a53cff1b28e4ca7afc7f52`
- 返修起点：`428008de3f51dc66b03cfbb892c3da0034edef9e`
- 范围：5 个提交，35 个文件，`+1795/-244`
- 复审：GPT 项目主持人 / 集成总负责人，2026-09-11
- 隔离复审树：`C:\Users\KAIR\Desktop\JDLENS-V2-review-m5`

## 1. 裁决

**CHANGES_REQUIRED，暂不可合并或标记 FEATURE-COMPLETE。**

R1 已实质关闭 A01、A03、A04、A05，并关闭 A02 的扩展侧 alarm、启动 sweep、请求时清理和物理删除主体；但 A02 仍有一个直接同类反例：Web 在本地判断交接已过期时不向扩展发送取消/清理请求，却把本地 `expired` 当作可信终局确认，并向用户显示扩展正文“已清除”。这违反 R1 明文要求“Web/扩展文案只能在真实清除或收到可信 ack 后声称已清除”。

下一轮只验证这一条最小收口，不重新审核 A01/A03/A04/A05，不扩大到开放式视觉、a11y、性能、安全词表或新功能。

## 2. 已关闭项

- **A01 PASS**：BG 生命周期串行化、唯一 owner 预留、墓碑优先、终局 ack 与同 nonce/outcome 幂等重试已落地；双页面 resolve、finalize/create、discard/sweep 受控交错与陈旧 payload 反例通过。Web 保存前重查 TTL，扩展确定性拒绝时回滚刚创建的 JD，ack 丢失时只显示“确认状态未知”。
- **A02 PARTIAL**：BG 初始化、`onInstalled`、`onStartup` 均幂等重建 alarm 并立即 sweep；resolve/reopen/finalize 发现过期会物理删除 payload、reservation 并写 expired 墓碑；相关 71 项扩展测试通过。剩余唯一问题见第 3 节。
- **A03 PASS**：`sourceUrlHash` 回填在单一 Dexie `rw` 事务内按 id 重读最新行，只 patch 镜像字段；双 gateway 受控并发测试保留新版标题、正文、revision、updatedAt，并按最新 URL 计算 hash。
- **A04 PASS**：monitor 身份稳定，probe 通过动态引用更新；subscriber-before-configure 的 reject/success 与 offline/online 回归通过。
- **A05 PASS（FEATURE-COMPLETE 范围）**：新增可复现的 Web standalone Dockerfile 与 Compose build producer；生产 build 成功，静态测试 9/9；本机直接启动 standalone 后 `/`、`/privacy` 均返回 HTTP 200。宿主没有 Docker CLI，容器 runtime smoke 继续作为 RELEASE-READY 门槛，不阻塞候选代码收口。

## 3. 唯一剩余阻塞：M5-FE-A02-E1

确定性代码路径如下：

1. `apps/web/app/app/jds/_lib/handoff-client.ts` 的 `sendFinal()` 在 `expiresAt <= now()` 时直接返回 `{ ok:false, error:"expired" }`，并且不发送 `handoff-cancel`；既有测试还明确断言过期 accept/cancel 的 final posts 为 0。
2. `apps/web/app/app/jds/handoff/_components/HandoffClient.tsx` 的 `cancelHandoff()` 将所有非 timeout/disposed 的失败（包括上述本地 `expired`）视为 `ackConfirmed:true`。
3. 页面随后显示“扩展侧的内容已清除”，但该时刻 BG 没有收到请求，payload 是否已由 alarm 清扫并不确定。

这不是新增审计面，而是 A02 原要求的直接未关闭路径。最小正确结果应是：用户在 deliver 后过期再点取消时，要么仍向 BG 发出可幂等的 cancel/cleanup 并等待可信 ack（BG 返回 expired 前已完成物理清理），要么保持 `ackConfirmed:false` 并只说将自动清理；不得把本地 TTL 判断冒充扩展确认。优先采用前者，以保持“取消立即清除”的产品承诺。

## 4. 独立门禁

- 冻结契约：PASS，12 APIs / 107 schemas / 118 fixtures。
- extension：lint/typecheck/build PASS，Chrome/Edge MV3 权限审计 PASS，71/71 tests。
- domain / local-data / contract-client / mock-server / ui：196 / 154 / 28 / 58 / 43 全部通过。
- web：lint/typecheck/build PASS，398/398 tests；Docker 静态测试 9/9。
- 真实 API 跨栈 smoke：10 项 PASS。
- Chromium E2E：正确执行 `build:e2e` 并清除大小写代理变量后 101/101 PASS（2.9m）。
- 强制无缓存根门禁：`TURBO_FORCE=true pnpm run check` 全部 PASS；lint 9/9、typecheck 16/16、test 16/16、test:contract 9/9、build 8/8，全部 0 cached。
- 禁区：相对 `428008d`，`packages/contracts/**`、`apps/api/**`、共享根清单/锁文件、主持人状态/手册零改动；候选工作树干净。

## 5. 停止边界

Kimi K3 只修 M5-FE-A02-E1，补一条“deliver 后过期再取消”的协议/页面回归，并提交干净候选后停止。禁止合并、push、部署、发布、修改冻结契约/后端/共享锁文件、处理 DR 或重新打开 A01/A03/A04/A05。
