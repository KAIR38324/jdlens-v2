# Frontend M1 四轮返修执行提示词（交付 Kimi K3）

你继续负责 JDLens V2 Frontend M1 返修。请在**现有原工作树、原分支**继续，不创建新项目、不复制旧代码、不切换分支。

## 固定环境

- 工作目录：`C:\Users\KAIR\Desktop\JDLENS-V2-frontend-m1`
- 分支：`codex/frontend-m1`
- 当前候选 HEAD：`ce63bf59859f95d3069eab88b9896ef76008d5c6`
- 权威 V2 主仓：`C:\Users\KAIR\Desktop\JDLENS-V2`
- 禁止读取或复用旧项目：`C:\Users\KAIR\Desktop\JDLENS`

开始前完整阅读：

1. 工作树根 `AGENTS.md`；
2. `docs/prd-v2/PRD-V2.0-P00.md`；
3. `docs/prd-v2/TRD-Frontend-V2.0.md`；
4. 主仓 `docs/prd-v2/M1-Frontend-Integration-Review-R3.md`；
5. 主仓 `docs/prd-v2/M1-Frontend-Code-Review-R3.md`；
6. 工作树 `docs/prd-v2/M1-Frontend-Delivery-Report.md`。

## 本轮唯一目标

关闭 F-R3-B01～B04 与四项 warning，保留已经通过的 R2 修复，不扩大到 Frontend M2。

### F-R3-B01：把备份恢复审批绑定到精确计划

- 禁止继续把 collection 级 resolution 自动套用到用户确认后才出现的冲突。
- 审批对象至少绑定 `collection + entityId + existingRevision/不存在条件 + incomingRevision + resolution`。
- 恢复前重检与批准计划必须完全一致；新增、消失、revision 变化都返回“冲突计划已过期”，要求重新检查与确认。
- 在 `restoreEntities()` 同一个 Dexie 写事务内再次验证批准的 existing revision/不存在条件；重检后发生竞态必须整体 abort、零写入、零成功广播。
- 增加四类先失败后通过测试：新增冲突、revision 变化、实体消失、重检后到事务开始之间再次变化。必须经公共 `restoreBackupZip()` 路径。

### F-R3-B02：完成真正端到端的向导 CAS 协议

- `loadResumableDrafts()` 不得丢掉 row stamp；恢复选择项使用同一次读取所得的 `{draft,rowUpdatedAt}`。
- 点击继续若重新读取当前行，必须同时采用该行的最新 payload 与 stamp，禁止“旧 payload + 新 stamp”。
- 自动保存、完成、discard、committed 标记必须进入同一版本协议和串行队列。
- 删除 `create()` 中无条件 `saveDraft()` 绕过；实现 gateway 级完成事务：同一 Dexie 事务内校验 expected stamp、创建唯一 Resume、标记 draft committed。任何冲突整体 abort，进入只读/重载，不得创建 Resume 后再单独失败。
- 增加真实行为测试：chooser TOCTOU、点击完成前另一标签更新、无 BroadcastChannel 降级、完成事务中途故障回滚。

### F-R3-B03：恢复任意半填表单，不改冻结契约

- 这是 P0 阻塞，不是“非阻塞 DR”。
- 依据 TRD“表单草稿与实体提交分离”，为进行中的前端表单建立明确命名、版本化的本地 persistence envelope/schema；不得把它冒充为冻结 `WizardDraft`。
- 本地 schema 只放宽完成前必填约束；结构、类型、长度上限、UUID、日期、数组预算、额外字段拒绝仍必须执行。
- 完成母版前必须再使用冻结 `WizardDraft`/Resume 规则严格校验。
- 需要版本迁移、损坏数据 fail-safe 和明确错误/恢复行为。
- 增加真实 Playwright：只填母版名、只填 summary、只填 email、姓名为空时分别立即刷新/关页重开，所有已输入字段与步骤均恢复。
- 不修改 `packages/contracts/**`。若你能证明本地 envelope 仍无法遵守共享契约，停止实现并提交正式 Decision Request；不得自行改 Schema。

### F-R3-B04：EvidenceRef 完整匹配实体类型

- 使用生成的 `EvidenceRef` 类型或其精确派生，避免手写重复枚举。
- factual context 明确携带预期 entityType，或由调用点固定传入 `resume`；验证必须同时匹配 entityType/entityId/itemId/fieldPath。
- `jd`、`sourceText`、`unknown` 等错误类型即使 quote 命中也必须 blocked。
- 保留已有 quote/range code-point 边界，补 entityType 矩阵单测和组件/E2E 阴性场景。

### 同轮质量要求

1. ZIP 校验改为 closed-set：中央目录末端、ZIP64 记录、locator、classic EOCD 必须按允许布局相邻；拒绝夹在其间的任意字节。文件集合必须精确等于 manifest + 十个实体路径，额外 `apiKeys.txt`、目录别名或未知文件 structured-invalid。`entryCount` 应在完整遍历前尽早受 maxEntries 预算约束。
2. Worker 错误分型：只有 worker 创建/传输/全局崩溃可降级；任务已开始后的解析、哈希、校验异常直接返回有界 invalid/error，不在主线程重跑。分别测试两类错误。
3. `BackupPanel` 首次检查与恢复 delegate 都只在 `base.valid && base.manifest` 时调用 `planBackupConflicts()`；hash/checksum/entity invalid 且 manifest 非空时 gateway.get 为 0。
4. 修正事实安全正例：上下文未出现的 `42%`、`五年` 等不得作为 E1/E2 可采用成功样例。正例只能重组已有事实；新增事实必须由后端合同测试证明在到达 UI 前被拒绝/降级。前端文案写清“引用可定位，仍需用户核对”。

## 不可违反的边界

- 不修改 `packages/contracts/**`、`apps/api/**`、冻结 fixtures、OpenAPI、错误码。
- 不启动 Frontend M2，不实现 JD/匹配/投递/面试/扩展等后续功能。
- 不读取、参考、复制 `C:\Users\KAIR\Desktop\JDLENS` 的任何代码。
- 不 push、不合并 main、不改其他工作树，不用 destructive git 命令。
- 不删除或弱化已经通过的 ZIP 输出预算、selection digest、AI task 持久化边界、恢复事务回滚、截图清洁与双标签广播测试。

## 完成门槛

按顺序至少执行：

1. `pnpm --filter @jdlens/contracts run check`
2. local-data、domain、web 全部单测
3. 上述所有新增负向/竞态/事务测试
4. Playwright 全套至少连续两轮，且包含半填草稿和完成竞态
5. `TURBO_FORCE=true pnpm run check`
6. `git diff --check`
7. 证明 `packages/contracts/**`、`apps/api/**` 零改动
8. 每轮 E2E 后 `git status --short` 无输出

原子提交并更新 `docs/prd-v2/M1-Frontend-Delivery-Report.md`，删除“半填草稿不阻塞”的错误结论，记录每项根因、修复、先失败后通过证据、真实限制和门禁结果。最后只返回：新 HEAD、提交列表、逐项修复对照、门禁结果、禁止目录证明、工作区清洁证明。到此停止，不启动 M2、不 push、不合并。
