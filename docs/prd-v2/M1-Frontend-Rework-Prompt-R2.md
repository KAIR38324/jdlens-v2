# Frontend M1 三轮返修执行提示词（交付 Kimi K3）

你继续负责 JDLens V2 Frontend M1 返修。请在**现有原工作树、原分支**继续，不要创建新项目、复制旧代码或切换分支。

## 固定环境

- 工作目录：`C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m1`
- 分支：`codex/frontend-m1`
- 当前候选 HEAD：`fc4ea192ca2fa725907f17c1ea6a086a6863a043`
- 权威 V2 主仓：`C:\Users\KAIR\Desktop\JDLENS-V2`
- 禁止读取或复用旧项目：`C:\Users\KAIR\Desktop\JDLENS`

开始前完整阅读：

1. 工作树根 `AGENTS.md`；
2. `docs/prd-v2/PRD-V2.0-P00.md`；
3. `docs/prd-v2/TRD-Frontend-V2.0.md`；
4. `docs/prd-v2/M1-Frontend-Integration-Review-R2.md`；
5. `docs/prd-v2/M1-Frontend-Code-Review-R2.md`；
6. `docs/prd-v2/M1-Frontend-Delivery-Report.md`。

## 本轮唯一目标

关闭 F-R2-B01～B04 和报告中的三项 warning，保留已通过的 B-03、B-05、Q-01，不扩大至 Frontend M2。

### F-R2-B01：建立真实 ZIP 资源边界

- 不得继续把 fflate `Unzip` 当作中央目录读取器。
- 使用可靠的 EOCD/ZIP64 中央目录解析取得条目数、压缩/未压缩大小、方法与偏移，并校验 local/central 元数据一致。
- 在任何大分配/解压前执行压缩大小、条目数、单条目、累计输出和压缩比预算；解压过程中按实际输出继续计数并 fail closed。
- 覆盖 local compressed/uncompressed size understatement、data descriptor、隐藏 local entry、重复 entry、ZIP64、实际输出超预算和良性归档。
- 先写能在当前 HEAD 失败的真实变异测试，再修实现；不得用 sleep、重试或降低预算掩盖问题。

### F-R2-B02：EvidenceRef 必须具有可验证语义

- 保留完整的生成 `EvidenceRef` 类型，不得只保留 quote。
- E1/E2 只有在至少一个引用能解析到本次 `factualContext` 时才可采用。
- quote 必须非空并逐字命中；或 unicode code-point range 满足 `end > start`、不越界且切片非空。
- null、空 quote、null/零长度/越界 range、错误 entityId/itemId/fieldPath 均视为无证据；E3 仍只追问，unknown 仍禁写。
- 增加单测和拦截 SSE/组件用例，证明所有契约合法但不可用的引用都不会出现采用入口。
- 不修改冻结 Schema；这是消费端语义校验。

### F-R2-B03：绑定用户审核与实际恢复对象

- 将 selectionId/generation、文件名、bytes、digest、inspection 作为同一不可拆分状态。
- A/B 两次选择交错时只允许当前 generation 更新 UI；过期 Worker/冲突计划结果必须丢弃。
- 确认前重新核对批准 digest；replace 模式绝不能出现“审核 A、恢复 B”。
- 文件检查/恢复期间可禁用或显式取消再次选择，但必须有确定性状态机。
- 增加 A 慢/B 快组件测试，并断言最终展示、确认文案、digest 和传给 restore 的 bytes 全部属于 B。

### F-R2-B04：向导草稿多标签页不得静默覆盖

- 为 wizard taskState 增加 revision/expectedUpdatedAt CAS 事务，或等价的每草稿独占锁 + stale snapshot 检查。
- 冲突时不允许最后写入者静默覆盖；保留双方快照并给出明确解决路径，或让旧标签页只读并要求重载。
- 广播 taskState revision/ownership 变化。
- 增加 gateway CAS 单测和两个真实 Playwright page 同时编辑同一草稿的测试。

### 同轮质量要求

- 在读取文件前先用 `File.size` 执行压缩预算；避免主线程无界整体分配，并优先 transfer buffer。
- 只有 Worker 创建/传输故障才允许主线程降级；业务校验失败直接返回结构化 invalid，不重复解析。
- AI task 的所有持久化阶段都必须落在稳定错误边界内；注入 created/running/reviewable/commit 保存失败测试。
- 补经过公开 `restoreBackupZip()` 包装层的失败/回滚测试。
- Worker 心跳 E2E 改用确定性语料，不使用 `Math.random()`。

## 不可违反的边界

- 不修改 `packages/contracts/**`、`apps/api/**`、冻结 fixtures、OpenAPI、错误码。
- 不启动 Frontend M2，不实现 JD/匹配/投递/面试/扩展等后续功能。
- 不读取、参考、复制 `C:\Users\KAIR\Desktop\JDLENS` 的任何代码。
- 不 push、不合并 main、不改其他工作树，不用 destructive git 命令。
- 保留并回归验证已通过的 B-03、B-05、Q-01。

## 完成门槛

按顺序至少执行：

1. `pnpm --filter @jdlens/contracts run check`
2. 前端和 local-data 全部单测
3. 新增 ZIP/EvidenceRef/并发选择/CAS 阴性测试
4. Playwright 全套至少连续两轮
5. `TURBO_FORCE=true pnpm run check`
6. `git diff --check`
7. 证明 `packages/contracts/**`、`apps/api/**` 零改动
8. `git status --short` 无输出

原子提交，更新 `docs/prd-v2/M1-Frontend-Delivery-Report.md`，清楚记录每个阻塞的根因、修复、先失败后通过证据、真实限制和测试结果。最后只返回：新 HEAD、提交列表、逐项修复对照、门禁结果、禁止目录证明、工作区清洁证明。到此停止，不启动 M2、不 push、不合并。

