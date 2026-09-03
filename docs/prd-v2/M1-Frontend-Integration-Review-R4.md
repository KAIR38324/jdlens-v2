# Frontend M1 集成四审

> 日期：2026-09-03  
> 候选：`codex/frontend-m1@437cd030e0c2504524995722f4d19bb01a991164`  
> 返修起点：`ce63bf59859f95d3069eab88b9896ef76008d5c6`  
> 集成裁决：**CHANGES_REQUIRED（最后一次定向返修）**

## 1. 结论

R3 要求的备份冲突计划、向导 payload/stamp 配对与完成事务、半填草稿恢复、EvidenceRef `entityType` 校验均已形成有效实现和回归测试。ZIP closed-set、Worker 错误分型、invalid package 零规划以及事实安全正例也已关闭。候选的包级测试、关键 Playwright、强制无缓存全仓门禁、禁区检查和工作区清洁全部通过。

四审只发现两个仍可导致用户新修改丢失的 A 类竞态，故暂不合并：

1. “清除无法恢复的损坏草稿”保存的只有 task id，执行时使用无条件删除；另一标签页在列表读取后写入的有效新版本会被旧页面删除。
2. 点击“创建母版”后只有提交按钮禁用，向导导航与编辑区仍可交互；完成事务启动后产生的新输入可能晚于已捕获的 `draft` 快照，实体按旧快照创建，随后草稿保存因 committed stamp 冲突，用户刚输入的内容丢失。

本次不重新开启其他功能或质量审查。修复上述两项并重放指定测试后，由集成负责人进行一次定向复审；不再进行新的开放式深审。

## 2. 独立验证

- 分支/HEAD/工作区：`codex/frontend-m1@437cd03`，检查前后 `git status --short` 均无输出。
- 返修范围：`ce63bf5..437cd03` 共 29 个文件；相对 `82b9d54`，`packages/contracts/**` 与 `apps/api/**` 零改动。
- contracts check：12 APIs、107 schemas、118 fixtures，PASS。
- local-data：108/108，PASS。
- web：126/126，PASS。
- Playwright 定向重放：2f-1～2f-4 与 2g，共 5/5，PASS。
- `TURBO_FORCE=true pnpm run check`：lint/typecheck/test/test:contract/build 全部 PASS，全部 0 cached。
- `git diff --check`：PASS。

以上绿色门禁证明主体实现稳定，但不覆盖下列两个异步窗口。

## 3. A 类阻塞项

### F-R4-B01：损坏草稿清理必须使用读取时 stamp 的 CAS 删除

`loadResumableDrafts()` 对损坏行只返回 `corruptIds: string[]`；`WizardClient.purgeCorrupt()` 随后调用无条件 `gateway.deleteTaskState(id)`。读取损坏列表与用户点击清除之间没有版本绑定。

独立行为反例：先保存损坏行，随后用 CAS 将同一 task id 更新为有效 payload，再执行旧页面当前使用的无条件删除。最终 `getTaskState(id)` 为 `undefined`，有效新版本被删除。

修复要求：

- 损坏项必须携带同一次行读取所得的 `{id, rowUpdatedAt}`；
- 清除必须调用 `deleteTaskStateCAS(id, rowUpdatedAt)`；
- stamp 冲突时不得删除，重新加载列表并提示“草稿已变化”；
- 有效项与损坏项混合、以及清理前另一标签页修复/替换同一行两类测试必须先失败后通过。

### F-R4-B02：创建进行中必须冻结整个向导写入口

`create()` 调用 `setCreating(true)` 后，页面仅在 `StepFinish` 禁用创建按钮；外层 `inert` 只绑定 `conflicted`，前后步骤按钮也不看 `creating`，`patchDraft()` 没有同步的创建中门闩。

因此用户可在 `createEntityAndCommitTask()` 等待期间返回前一步并输入。完成逻辑使用点击时渲染闭包中的旧 `draft` 创建 Resume；稍后的草稿写入可能在 committed row 上 CAS 失败。结果是“创建成功”但事务等待期的新输入没有进入 Resume，也无法从草稿恢复。

修复要求：

- 在点击事件内同步设置 `creatingRef`，避免 React state 提交前的事件窗口；
- `patchDraft()`、步骤跳转、AI assist 打开/采用等所有写入口在 creating 时 no-op；
- 向导内容容器在 `creating || conflicted` 时 inert，前后步骤按钮显式 disabled；
- 用延迟的 `createEntityAndCommitTask` 测试证明：创建期间无法导航/编辑，最终 Resume 与最后已保存快照一致，且不会产生晚到的草稿写入。

## 4. 非阻塞项（进入 M5 Hardening Backlog）

- `decodeWizardFormState()` 只校验内部 `draft`，目前会接受缺失/无效 `savedAt` 和 envelope 顶层额外字段。独立输出为：`missingSavedAt=true`、`invalidSavedAt=true`、`extraEnvelopeField=true`。应补 exact envelope schema，但该元数据不参与 CAS 或实体提交，不单独阻塞 M1。
- `getFrozenSchema()` 返回可变的共享 Schema 对象引用。当前调用方会先深拷贝且没有生产绕过，但后续应返回深拷贝或只读冻结视图，避免公共 API 意外修改 validator registry。
- 既有 jsdom 下载链接测试仍产生 navigation-not-implemented stderr；测试通过，不属于功能阻塞。

## 5. 下一次复审边界

下一次只验证 F-R4-B01、F-R4-B02、相关回归、全仓门禁和禁区零改动。不得因非阻塞项开启新一轮深审；两项关闭即裁决 `PASS / FEATURE-COMPLETE` 并进入基于最新 `main` 的合并验证。
