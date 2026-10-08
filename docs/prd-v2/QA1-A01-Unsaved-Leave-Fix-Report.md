# QA1-A01 未保存编辑离开修复候选

- 日期：2026-10-08
- 分支：`codex/qa1-a01-unsaved-leave`
- 起点：`1f2b97c0235aae9b1e4e1b7e309a7918f97fe8e5`
- 范围：`EditorClient.tsx` 离开守卫、新增定向 Chromium E2E；未修改冻结契约、现有 T07/T08/T11 测试或其他工作树。
- 状态：**候选，待集成负责人独立审查；未合并、未推送。**

## 修复

编辑器沿用现有 `dirtyRef`：只有内存草稿领先最近成功持久化版本时，整页离开触发 `beforeunload`；站内同窗口链接在 Next.js 客户端导航前显示确认。取消链接离开会阻止该次点击继续传播；确认后尝试立即保存并允许导航。已保存状态不提示。原 650ms 去抖、CAS 写入与冲突处理、写失败保留草稿及重试、`pagehide` / `visibilitychange` flush 保持原逻辑。

实现前阅读 PRD §7.5/F05、前端 TRD §5.3/§6.5/§7.3、M0 契约冻结报告，以及安装的 Next.js 16 `Link` 与 linking/navigation 指南。验证使用测试生成的合成简历内容。

## 复现与回归

下表中退出码均为实际命令返回值。E2E 基于 production Chromium、`build:e2e` 及 fixture mock server。

| 阶段 | 命令 | 结果 |
|---|---|---|
| 修复前构建 | `pnpm --filter @jdlens/web run build:e2e` | 退出码 0 |
| 初次 T07 启动诊断 | `pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-local-t07.spec.ts --grep 'T07:'` | 退出码 1；3100 自动服务未就绪，两个用例均在进入向导前 `ERR_CONNECTION_REFUSED`，不计产品结果 |
| 修复前 T07 有效复现 | 同上；手动启动 `pnpm exec next start -p 3100` 后运行 | 退出码 1；两条均 **FAIL**：整页导航 `beforeunload` 期望 1、实际 0；资产库 Link 确认期望 true、实际 false |
| 修复后构建 | `pnpm --filter @jdlens/web run build:e2e` | 退出码 0 |
| 修复后原 T07 | `pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-local-t07.spec.ts --grep 'T07:'` | 退出码 0；**2 passed**。整页取消后仍在编辑器、末次输入继续保存且刷新恢复；Link 取消后仍在编辑器且输入保留 |
| 直接回归 T08/T11 | `pnpm --filter @jdlens/web run test:e2e -- e2e/pre-uat-local-t07.spec.ts --grep 'T08:|T11'` | 退出码 0；**3 passed**。双标签 CAS、写失败草稿/重试、PDF 失败/重试 |
| 新增正例 | `pnpm --filter @jdlens/web run test:e2e -- e2e/qa1-a01-unsaved-leave.spec.ts` | 退出码 0；**3 passed**。已保存时 Link/整页离开无误提示；未保存时确认 Link/整页离开均成功 |

## Web 门禁

| 命令 | 结果 |
|---|---|
| `pnpm --filter @jdlens/web run typecheck` | 退出码 0 |
| `pnpm --filter @jdlens/web run lint` | 退出码 0 |
| `pnpm --filter @jdlens/web run test -- app/__tests__/editor.test.tsx` | 退出码 0；7 passed |
| `pnpm --filter @jdlens/web run test` | 退出码 0；39 文件、485 passed |
| `pnpm --filter @jdlens/web run build` | 退出码 0 |

## 剩余边界

浏览器原生 `beforeunload` 提示受浏览器用户激活策略约束；本次 Chromium 实际输入路径已验证。确认离开后本地 flush 是尽力执行，不承诺在浏览器强制终止时恢复尚未写入的末次输入。程序式 `router.push`（若未来从编辑器新增）需显式接入守卫；当前编辑器和共享侧栏的可见导航均为链接。
