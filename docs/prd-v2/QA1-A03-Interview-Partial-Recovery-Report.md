# QA1-A03 面试报告 partial 恢复候选报告

- 所有者：QA1-A03 前端专项
- 基线：`main@a3ef76d08a959f4aeb9bd850fe1c11152374394a`
- 范围：`apps/web` 面试任务草稿持久化、恢复展示及自有单测；冻结契约、后端、Luna C 原测试均未修改。
- 状态：候选，待集成负责人独立复审；不自行判定 PASS。

## 修复

API-12 `partial` 回调把契约客户端已校验的前缀快照写入 `aiTask.payload.draft.reportPartial`，保存会话 ID 与 `incomplete: true`。每个新快照替换旧快照，CAS 写入串行并在完成、失败或取消终局前等待。失败任务保持 `failed`；会话保持 `active`、`report: null`。刷新后的模拟面试列表可由用户点击“恢复”查看未完成草稿，并明确说明没有最终报告；不自动重新请求 API-12。

## 验证

在指定工作树根目录执行：

| 命令 | 结果 |
|---|---|
| `pnpm --filter @jdlens/web run lint` | PASS |
| `pnpm --filter @jdlens/web run typecheck` | PASS，新增测试后复跑 |
| `pnpm --filter @jdlens/web run test` | PASS，39 文件 / 489 测试（最终版本） |
| `pnpm --filter @jdlens/web run build` | PASS |
| `pnpm --filter @jdlens/web run build:e2e` | PASS |
| `pnpm --filter @jdlens/contracts run check` | PASS，12 API / 107 Schema / 118 fixture，breaking check 通过 |
| `git diff --check` | PASS |

自有 API-12 单测覆盖：两次 partial 后失败只保留最新快照；无 partial 失败不制造草稿；partial 后完成仍只将 completed 作为最终报告；partial 后取消保留草稿且无最终报告。既有 API-11、API-09/10 与面试测试随 Web 全量单测通过。

原 Luna C T20 浏览器用例在 `NO_PROXY=127.0.0.1,localhost` 后运行。真实 `started→progress→partial→failed` 路径中的本地任务草稿、`failed` 状态、会话 `active/report=null` 断言均通过；唯一失败在原测试第 181 行仍要求点击“恢复”后显示“该任务没有可恢复的草稿快照”，而第 182 行同时要求实际 partial 文本可见。第 181 行与本次恢复目标相反。原测试未改，已交由原测试所有者修正断言；修正后的完整浏览器复跑由集成负责人安排。最初一次浏览器运行受本机代理影响，所有 12 例在导航前报 `ERR_CONNECTION_REFUSED`，不计为产品失败；加入 `NO_PROXY` 后服务正常启动并走到上述产品断言。

## 边界

- partial 仍是任务草稿，不是合法最终报告，也不会自动写入会话报告或题库。
- 取消任务保存了已收到的前缀，但 `cancelled` 任务不进入现有恢复横幅；此行为在本次范围内维持原有取消语义。
- 多标签页 CAS 冲突不会静默覆盖另一标签的任务行；本次未更改本地持久化网关。
