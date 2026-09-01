# Frontend M1 集成三审

> 日期：2026-09-01
> 候选：`codex/frontend-m1@ce63bf59859f95d3069eab88b9896ef76008d5c6`
> 返修起点：`fc4ea192ca2fa725907f17c1ea6a086a6863a043`
> 集成裁决：**CHANGES_REQUIRED**

## 1. 结论

本轮对 R2 的四个主问题都有实质修复：ZIP 已改用 EOCD/ZIP64 中央目录并在解压期计数，空壳 EvidenceRef 不再直接解锁采用，备份选择对象已绑定 generation/digest，`saveTaskStateCAS()` 的单次事务也正确。契约、包级测试、强制无缓存总门禁和既有双标签页 E2E 均通过。

但候选仍有三项可复现的数据丢失级阻塞，不能合并，Frontend M2 不得启动：

1. 备份恢复会把用户较早作出的 collection 级冲突决议自动套用到确认后新出现或 revision 已变化的实体；
2. 向导恢复把旧 payload 与新 CAS stamp 拼接，首次保存可覆盖新版本；点击“创建母版”又直接绕过 CAS；
3. 默认/半填草稿虽然已写入 IndexedDB，但因按最终态 `WizardDraft` Schema 读取而被静默过滤。

此外，EvidenceRef 仍未校验 `entityType`，错误声明为 `jd` 的引用可在向导中被判为 `adoptable`。这必须与本轮阻塞一起关闭。

## 2. 独立验证结果

- 候选分支、HEAD 与八个提交符合交付摘要；候选工作区在复审前后均干净。
- `fc4ea19...ce63bf5` 的源码改动集中在 `apps/web/**`、`packages/local-data/**` 与 M1 前端报告。
- 相对 `82b9d54`，`packages/contracts/**` 与 `apps/api/**` 零改动。
- `pnpm --filter @jdlens/contracts run check`：通过，12 APIs、107 schemas、118 fixtures，breaking check 通过。
- `pnpm --filter @jdlens/local-data test`：93/93 通过。
- `pnpm --filter @jdlens/web test`：86/86 通过；仍可见既有 jsdom navigation stderr，但未导致失败。
- `TURBO_FORCE=true pnpm run check`：通过；lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部强制无缓存。
- 定向 Playwright 双标签页用例：1/1 通过；它只覆盖广播后继续编辑，不覆盖恢复 TOCTOU 与完成路径绕过 CAS。
- `git diff --check` 通过；所有门禁结束后 `git status --short` 无输出。
- 独立深度代码审查：3 critical、4 warning，详见 `M1-Frontend-Code-Review-R3.md`。

## 3. 独立反例

### 3.1 半填草稿已写入但无法恢复

运行真实 `createWizardDraft()`、冻结 validator 与 `loadResumableDrafts()`：只填写母版名、姓名仍为空时，存储 payload 中保留了用户输入，但恢复结果为 0。

```json
{"storedName":"刚填写的母版名","storedFullName":"","resumableCount":0}
```

冻结校验同时报告 `/masterResumeName` 或 `/content/basics/fullName` 的 `minLength`，具体取决于用户已填写到哪一步。现有 E2E 明确先填姓名来规避该路径，因此绿色测试不能证明“任意有效修改都可恢复”。

### 3.2 完成路径无条件覆盖新版本

`WizardClient.create()` 调用非 CAS 的 `saveDraft()`。独立模拟另一标签页先写入 `B标签新版本`，旧页面随后执行完成路径使用的保存函数，结果为：

```json
{"before":"B标签新版本","after":"A旧版本","overwritten":true}
```

### 3.3 旧 payload 配新 stamp 可骗过 CAS

选择对话框持有旧 payload；另一标签页写入新 payload；点击继续时只重新读取最新 `updatedAt`。旧页面随后用该新 stamp 保存旧 payload，CAS 正常成功：

```json
{"seededStamp":"2026-08-02T00:00:00.000Z","stalePayload":"旧快照","storedAfter":"旧快照","casAccepted":true}
```

### 3.4 错误 entityType 仍被视为可采用证据

向导 factual context 属于 resume，但引用声明 `entityType:"jd"`，其余 id/path/quote 相同，`candidateAdoptability()` 返回：

```json
{"wrongEntityType":"jd","expectedForWizard":"resume","result":"adoptable"}
```

### 3.5 备份冲突审批 TOCTOU

独立深审使用真实 `BusinessGateway` + fake-indexeddb 复现：用户检查时只有 Resume A 冲突并批准 `resumes:use-incoming`；确认前本地 Resume B 又发生变化。恢复前重检已发现 A+B，但旧 collection 决议仍自动覆盖两条，`restoreOverwritten:2`，B 的新修改丢失。

## 4. 阻塞项

### F-R3-B01：冲突审批必须绑定实体和 revision，并在写事务内复核

不得继续把 `{collection -> resolution}` 当作对该集合未来所有冲突的永久授权。审批计划至少绑定 `collection + entityId + existingRevision/不存在条件 + incomingRevision + resolution`。恢复前重新检查必须与批准计划完全一致；新增、消失或 revision 变化都应返回“冲突计划已过期”，要求用户重新检查和确认。

最终前置条件还必须在 `restoreEntities()` 的同一 Dexie 写事务内复核，关闭“重检完成到事务开始”之间的窗口；任何不一致整体 abort，零写入、零成功广播。

### F-R3-B02：向导 payload/stamp 必须原子配对，完成事务不得绕过 CAS

恢复列表必须返回同一行读取所得的 `{draft,rowUpdatedAt}`；如果点击继续时刷新行，则 payload 与 stamp 必须一起替换为最新值。禁止旧 payload 配新 stamp。

自动保存、完成、discard 和 committed 标记必须服从同一版本协议。建议提供 gateway 级完成事务：在单个 Dexie 事务中验证 expected stamp、创建唯一 Resume、把 draft 标记为 committed；冲突时整体 abort 并进入只读/重载流程。`create()` 不得再调用无条件 `saveDraft()`。

### F-R3-B03：进行中表单状态不得被最终态 Schema 静默丢弃

该问题不是非阻塞观察项。PRD 要求草稿逐步保存、字段错误保留内容、恢复/丢弃由用户选择；TRD 又明确“表单草稿与实体提交分离”。因此本轮裁决为：**不修改冻结契约，前端使用明确命名、版本化的本地表单持久化 envelope/schema 保存进行中状态，只放宽完成前必填约束；完成事务前再以冻结 `WizardDraft`/Resume 规则严格校验。**

本地 envelope 不能冒充同名共享实体，也不能取消结构、长度、UUID、日期和数组预算校验；必须有迁移/损坏处理和半填字段刷新恢复 E2E。若实现方证明该路径与冻结契约存在不可消解冲突，才提交正式 Decision Request，不得继续把已知数据丢失标为非阻塞。

### F-R3-B04：EvidenceRef 必须验证 entityType

向导上下文的预期实体类型应显式进入验证（当前流程应为 `resume`），或写入 factual context 条目并逐字段匹配。错误/unknown entityType 与错误 entityId/itemId/fieldPath 一样按无证据处理。继续使用生成的 `EvidenceRef` 类型或由其精确派生，避免手写重复枚举漂移。

## 5. 同轮质量项

- 备份批准计划过期测试必须覆盖：新增冲突、已有实体 revision 变化、实体消失，以及重检后到事务内再次变化。
- ZIP parser 返回并校验 central end、ZIP64 EOCD/locator、classic EOCD 的精确布局；拒绝中央目录后隐藏字节，并将文件集合限制为 manifest + 十个允许实体路径，额外 `apiKeys.txt` 等必须 structured-invalid。
- Worker 将“运行设施故障”与“业务任务失败”分型；只有创建、传输或全局崩溃可回主线程降级，业务解析异常不得在主线程重放。
- `BackupPanel` 仅在 `base.valid && base.manifest` 时执行冲突计划；hash/checksum/entity invalid 且 manifest 非空时 gateway 读取必须为 0。
- 正向 E1/E2 测试不得再用上下文中不存在的“42%”“五年”等新增事实；后端拒绝新增事实，前端文案只声称引用可定位、仍需用户核对。
- `parseZipCentralDirectory()` 应在遍历前按 `entryCount` 尽早执行条目预算，避免先解析/分配最多 65,535 条再拒绝。

## 6. 下一次交付门槛

Kimi 只能在原目录、原分支关闭上述事项；不得修改 `packages/contracts/**`、`apps/api/**`，不得启动 Frontend M2、push 或合并。重新交付时提供：

1. 新 HEAD 与原子提交列表；
2. F-R3-B01～B04 的先失败后通过证据；
3. 备份批准计划 TOCTOU、向导恢复/完成竞态、半填草稿恢复、错误 entityType 的真实回归测试；
4. ZIP closed-set、Worker 错误分型、invalid 不规划冲突与事实安全样例修正；
5. contracts check、包级测试、Playwright 全套、强制无缓存根门禁、`git diff --check`；
6. 禁止目录零改动和干净工作区证明。
