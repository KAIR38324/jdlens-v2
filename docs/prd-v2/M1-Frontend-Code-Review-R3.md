---
phase: M1-Frontend-R3
reviewed: 2026-09-01T00:38:39Z
depth: deep
candidate: ce63bf59859f95d3069eab88b9896ef76008d5c6
diff_base: fc4ea192ca2fa725907f17c1ea6a086a6863a043
files_reviewed: 20
files_reviewed_list:
  - apps/web/app/__tests__/assist-boundary.test.ts
  - apps/web/app/__tests__/data-backup.test.tsx
  - apps/web/app/__tests__/wizard.test.tsx
  - apps/web/app/app/data/_components/BackupPanel.tsx
  - apps/web/app/app/data/_lib/backup-worker-client.ts
  - apps/web/app/app/resumes/new/_components/AiAssistPanel.tsx
  - apps/web/app/app/resumes/new/_components/WizardClient.tsx
  - apps/web/app/app/resumes/new/_lib/assist.ts
  - apps/web/app/app/resumes/new/_lib/draft-storage.ts
  - apps/web/e2e/helpers.ts
  - apps/web/e2e/m1-flow.spec.ts
  - packages/local-data/src/__tests__/backup-archive.test.ts
  - packages/local-data/src/__tests__/backup-rollback.test.ts
  - packages/local-data/src/__tests__/backup.test.ts
  - packages/local-data/src/__tests__/task-states.test.ts
  - packages/local-data/src/backup-archive.ts
  - packages/local-data/src/backup.ts
  - packages/local-data/src/broadcast.ts
  - packages/local-data/src/gateways/business.ts
  - packages/local-data/src/index.ts
findings:
  critical: 3
  warning: 4
  info: 0
  total: 7
status: issues_found
---

# Frontend M1 R3 Deep Code Review

**Reviewed:** 2026-09-01T00:38:39Z
**Depth:** deep
**Candidate:** `codex/frontend-m1@ce63bf59859f95d3069eab88b9896ef76008d5c6`
**Files Reviewed:** 20（交付报告不计入源码审查）
**Status:** issues_found

## Summary

本轮确实修复了 R2 的核心局部实现：ZIP 预算不再信任 fflate 的 local-header 流式元数据，实际解压输出受到计数；空壳 EvidenceRef 不再直接解锁采用；文件名/bytes/digest/inspection 已并入同一 selection；`saveTaskStateCAS` 的单次事务语义和成功后广播也正确。独立运行 `@jdlens/local-data` 93/93、`@jdlens/web` 86/86 均通过。

但是，深层调用链仍有三项可导致数据丢失的缺陷：备份合并把旧的“按集合决策”自动套用到用户确认后才出现的新冲突；恢复向导时把旧 payload 与新 CAS 时间戳拼成一个伪造快照，并且完成流程又绕过 CAS；而默认/半填草稿会被最终态 `WizardDraft` Schema 静默过滤。三项都已用真实 `BusinessGateway` + fake-indexeddb 独立复现，不能由现有绿色门禁抵消。

另有四项 warning：ZIP 仍允许未声明 payload；Worker 内业务异常会回主线程重复解析；BackupPanel 会对 invalid package 执行冲突计划；正向“事实安全”测试本身采用了上下文中不存在的数字/年限。

## Independent Reproductions

| 反例 | 实际结果 |
|---|---|
| `createWizardDraft()` 后只填写 summary，再走 `loadResumableDrafts()` | 已持久化 `savedSummary`，但 `resumed: 0`；Schema 同时报 `/masterResumeName` 与 `/content/basics/fullName` minLength |
| chooser 读取旧 payload；另一标签 CAS 写入新 payload；点击继续时读取新 row stamp；旧页面首次 CAS 保存 | CAS 成功，最终 `masterResumeName` 从 `NEWER-B` 被静默改回 `old` |
| 另一标签写入新草稿后，旧标签执行完成路径使用的 `saveDraft()` | 无条件 put 成功，最终由 `B-newer` 被改回 `A-stale` |
| 用户检查时只有 resume A 冲突并选择 `use-incoming`；确认前 resume B 被本地修改 | 重新检查发现 A+B 两项，但旧的 collection resolution 自动覆盖两项；`restoreOverwritten: 2`，B 的新修改丢失 |
| 在有效 BackupPackage 的 central directory 与 EOCD 之间插入 25 字节 | `inspectBackupPackage()` 返回 `{valid:true, issues:[]}` |
| 在有效 BackupPackage ZIP 中增加中央目录声明的 `apiKeys.txt` | `inspectBackupPackage()` 返回 `{valid:true, issues:[]}` |

## Critical Issues

### CR-01: 合并恢复把旧审批自动应用到确认后新增的冲突

**Files:**
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/data/_components/BackupPanel.tsx:195-220`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/packages/local-data/src/backup.ts:338-366`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/packages/local-data/src/gateways/business.ts:622-650`

**Issue:** UI 首次检查后只保存按 collection 的 `resolutions`。恢复前虽然重新检查当前数据库，但 `restoreBackupZip()` 只判断新冲突的 collection 是否已有 resolution；它不比较“用户看过的冲突集合/实体/现有 revision”和新计划。随后 `restoreEntities()` 对该 collection 的所有当前冲突应用旧 resolution。用户确认后新出现或 revision 已变化的实体因此会被无提示覆盖。

独立复现中，审批时只有 resume A 冲突；随后本地修改 resume B；恢复前重检已看到 A+B，但旧的 `{resumes:"use-incoming"}` 仍令两条都被覆盖。该行为违反“冲突计划 → 用户确认 → 写入”的顺序，并构成真实数据丢失。

**Fix:** 将审批对象绑定为不可变 plan，例如：

```ts
interface ApprovedConflict {
  collection: EntityCollectionKey;
  entityId: string;
  existingRevision: number | null; // null = 审批时不存在
  incomingRevision: number;
  resolution: MergeResolution;
}
```

恢复前重检必须与 approved plan 精确一致；任何新增、消失或 revision 变化都返回“冲突计划已过期”，要求用户重新检查和确认。更重要的是，在 `restoreEntities()` 的同一 Dexie 写事务内再次比较 `existingRevision`/不存在条件，关闭“重检完成到事务开始”之间的竞态；不匹配则 abort，不得把 collection 级决定扩散到未审批实体。

### CR-02: 向导 CAS 协议混用旧 payload/新 stamp，且完成流程绕过 CAS

**Files:**
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/resumes/new/_components/WizardClient.tsx:289-312`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/resumes/new/_components/WizardClient.tsx:242-254`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/resumes/new/_lib/draft-storage.ts:13-22`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/resumes/new/_lib/draft-storage.ts:25-36`

**Issue:** `loadResumableDrafts()` 丢弃 task row 的 `updatedAt`，只保留 payload。用户点击“继续”时，代码又 `getTaskState()` 取得**当前** stamp，却仍 `setDraft(latest)` 使用 chooser 阶段的**旧** payload。若另一标签在两次读取之间已写入，首次编辑会携带新 stamp 成功 CAS，把旧快照覆盖回去；CAS 无法检测，因为调用者主动把不属于该 payload 的新 stamp 配给了它。

即使没有上述 TOCTOU，`create()` 在第 247 行调用非 CAS 的 `saveDraft()`，完成按钮可再次无条件覆盖并发版本；广播到达存在异步窗口，且无 BroadcastChannel 的降级环境更无法靠 `conflictedRef` 阻止。`markDraftCommitted()` 也走非 CAS upsert，Resume 创建与 task terminal 标记不是同一事务。

**Fix:** chooser 必须返回原子配对 `{draft, rowUpdatedAt}`，点击继续只能使用同一次 row read 的 payload+stamp；若需要点击时刷新，就同时替换为该 row 的最新 payload，不得“旧 payload + 新 stamp”。自动保存、完成、discard、committed 标记都必须使用同一串行 CAS 队列。建议新增 gateway 完成事务：在单个 Dexie 事务内校验 draft expected stamp、创建唯一 Resume、把 draft 标成 committed；任何冲突整体 abort 并进入只读/重载流程。

### CR-03: 默认与半填草稿被最终态 WizardDraft Schema 静默丢弃

**Files:**
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/resumes/new/_lib/draft-storage.ts:13-22`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/resumes/new/_components/WizardClient.tsx:205-224`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/e2e/m1-flow.spec.ts:108-116`

**Issue:** 每次字段变化都会写 taskState，但恢复时要求整个 payload 通过最终态 `WizardDraft`。`createWizardDraft()` 的 `masterResumeName` 和 `content.basics.fullName` 初始均为空，冻结 Schema 两处都要求 `minLength:1`。因此用户先填写 summary、邮箱、目标岗位等任何其他字段，刷新后 task row 虽存在却被 `loadResumableDrafts()` 静默跳过。E2E 2e 的注释已明确承认必须先填姓名才能让测试恢复，但交付报告把它降为“非阻塞 DR 候选”；这与 TRD §6.2“WizardDraft 每次有效变更本地保存”和 PRD 中断恢复要求直接冲突。

独立执行结果：`{"savedSummary":"用户刚填的摘要","resumed":0}`。

**Fix:** 不必修改冻结契约即可避免数据丢失。taskState payload 是本地进行中表单状态，可使用独立、明确命名的 local persistence envelope/schema（或从冻结 Schema 程序化派生 draft variant），保持结构、类型、长度上限、UUID/日期等安全校验，但仅放宽“完成前必填”约束；完成事务前再用冻结 `WizardDraft`/Resume 规则做严格验证。若产品仍要 CCR/DR 澄清 Schema 语义可以并行提交，但不能在已知会丢草稿的实现上把它标为非阻塞。

## Warnings

### WR-01: ZIP 校验不是 closed-set，仍接受未声明 payload

**Files:**
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/packages/local-data/src/backup-archive.ts:160-210`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/packages/local-data/src/backup-archive.ts:315-318`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/packages/local-data/src/backup-archive.ts:425-444`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/packages/local-data/src/backup.ts:208-237`

**Issue:** parser 校验了 local data 到 central-directory start 的连续性，却没有校验 central-directory end 到 EOCD（或合法 ZIP64 EOCD/locator）之间的布局；`findEocd()` 也不把记录位置返回给调用者。于是任意 payload 可插在 central directory 后、EOCD 前，完整备份仍判 `valid:true`。同时，inspect 只检查 11 个必需文件，从不拒绝额外中央目录条目，加入 `apiKeys.txt` 后仍 `valid:true`。这与本轮“隐藏条目/尾随垃圾全部拒绝”和明确排除项的声明不一致，也可用 padding 稀释 `totalUncompressed / bytes.length` 的压缩比检查。

**Fix:** 解析结果应返回 central end、ZIP64 EOCD/locator 与 classic EOCD 的精确区间，并要求它们按允许的结构相邻；拒绝其间任何未知字节。`inspectBackupPackage()` 还应把 `Object.keys(files)` 与严格允许集合（manifest + 十个 entity paths）比较，额外、缺失、目录别名或保留敏感名全部 structured-invalid。

### WR-02: Worker 内业务异常仍会回主线程重复解析

**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/data/_lib/backup-worker-client.ts:72-95`

**Issue:** `callInWorker()` 把 worker 返回的 `{ok:false}` 与 worker 创建/传输/崩溃故障都折叠成普通 rejection；外层 `catch` 对所有 rejection 都调用 `inspectBackupPackage(bytes)`。常规 invalid 目前通常作为 `{ok:true,result:{valid:false}}` 返回，但任一业务解析、哈希或验证内部异常仍会让同一个不可信包在 UI 主线程重跑。这未满足返修要求“只有 Worker 创建/传输故障才允许降级；业务校验失败不得重复解析”。

**Fix:** 使用带 kind 的错误通道，例如 `worker-operational` 与 `task-failed`。只有 Worker 无法创建、postMessage/clone 失败或 worker 全局崩溃时能力降级；任务已开始后返回的业务异常应映射为 bounded invalid/error UI，不在主线程重放。为两类错误分别增加测试并断言业务异常时 in-process inspector 零调用。

### WR-03: BackupPanel 对 invalid package 仍执行冲突计划

**File:** `C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/data/_components/BackupPanel.tsx:169-177`

**Issue:** 纯 `inspectBackupZip()` 已正确要求 `base.valid && base.manifest` 才计划冲突，但 Worker UI 路径只判断 `base.manifest`。Schema 合法但哈希、checksum、依赖图或实体校验失败时，manifest 非 null，Panel 仍读取本地数据库生成并展示 additions/conflicts。它虽然不写入，但违反“invalid package 不做冲突计划”的 WR-02 边界，并向用户混入不可信包的派生报告。

**Fix:** 两处 Worker inspector（首次检查及 restore delegate）统一使用：

```ts
const plan = gateway && base.valid && base.manifest
  ? await planBackupConflicts(gateway, base.manifest)
  : { conflicts: [], additions: 0 };
```

增加“Schema valid、hash/checksum invalid、manifest non-null”用例，断言 gateway.get 零调用。

### WR-04: 正向事实安全测试把无证据新事实标成 E1/E2 并允许采用

**Files:**
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/app/resumes/new/_lib/assist.ts:153-161`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/app/__tests__/wizard.test.tsx:256-285`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/e2e/m1-flow.spec.ts:396-459`
`C:/Users/KAIR/Desktop/JDLENS-V2-frontend-m1/apps/web/e2e/m1-flow.spec.ts:499-597`

**Issue:** `candidateAdoptability()` 只要求“至少一个引用命中上下文中的某段文本”，不证明候选内其余事实受到该证据支持。后端是主要事实安全责任方、用户也必须显式确认，因此前端不必实现自然语言事实判定；但本轮正向测试恰好把这个限制误当作事实安全成功：上下文只有“订单系统重构/稳定性治理”，候选却新增“P99 延迟降低 42%”或“五年全栈经验”，仍标为 E1/E2 并断言可采用。测试因此会为一个 E4 语义样本发放绿色证据，不能作为“事实安全边界”验收材料。

**Fix:** 把正向组件/E2E candidate 改为仅重组上下文中真实存在的事实；新增后端集成/fixture 阴性场景，证明带一个合法 quote 但额外新增年限/数字的 Provider 输出在到达 adoptable UI 前已被 API-02 拒绝或降级。前端文案应准确表达“引用可定位，仍需用户核对”，不要暗示一条命中 quote 已覆盖整段候选。

---

_Reviewed: 2026-09-01T00:38:39Z_
_Reviewer: Codex (gsd-code-reviewer)_
_Depth: deep_
_Source files were not modified; report was written only to the integration repository._
