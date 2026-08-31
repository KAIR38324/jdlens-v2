# Frontend M1 集成二审

> 日期：2026-08-31  
> 候选：`codex/frontend-m1@fc4ea192ca2fa725907f17c1ea6a086a6863a043`  
> 返修起点：`0990b4f`  
> 集成裁决：**CHANGES_REQUIRED**

## 1. 结论

本轮确实关闭了 B-03（任务归属）、B-05（恢复事务回滚）和 Q-01（普通 E2E 不改写跟踪证据）。即时保存、E3/unknown 禁写、Worker 路径和备份预算也都有实质推进。但候选仍存在四项可复现阻塞，暂不可合并，Frontend M2 不得启动。

工程检查全绿不改变该裁决：现有测试没有覆盖攻击者伪造 ZIP 本地头、空 EvidenceRef、并发选文件和同一草稿多标签页写入。

## 2. 独立验证结果

- 分支与 HEAD 符合交付摘要，工作区在复审前干净。
- `0990b4f...fc4ea19` 的改动集中在 `apps/web/**`、`packages/local-data/**` 和 M1 前端报告。
- 相对 `82b9d54`，`packages/contracts/**` 与 `apps/api/**` 零改动。
- `pnpm --filter @jdlens/contracts run check`：通过，12 APIs、107 schemas、118 fixtures，breaking check 通过。
- `pnpm --filter @jdlens/local-data test`：73/73 通过。
- `pnpm --filter @jdlens/web test`：67/67 通过。
- `TURBO_FORCE=true pnpm run check`：通过；lint 8/8、typecheck 14/14、test 14/14、test:contract 8/8、build 7/7，全部 `0 cached`。
- `git diff --check` 通过；门禁结束后 `git status --short` 无输出。
- 独立深度审查：4 critical、3 warning、2 info，详见 `M1-Frontend-Code-Review-R2.md`。

## 3. 阻塞项

### F-R2-B01：ZIP 解压预算可被本地文件头伪造绕过

`packages/local-data/src/backup-archive.ts` 将 fflate 的流式 `Unzip` 当作中央目录读取器。该接口实际读取 local headers；之后 `unzipSync()` 又依据真实中央目录分配和解压。攻击者只需把 local header 的大小写小，就能通过预检查，再按中央目录中的真实大尺寸膨胀。

独立复现：中央目录声明 2 MiB，local header 的 uncompressed size 改为 1；在单条目和累计预算均为 1 KiB 时，函数仍返回完整 2 MiB。该问题直接破坏 B-04 的 zip-bomb 资源边界。

返修要求：

1. 依据 EOCD/ZIP64 中央目录取得权威条目元数据，校验 local/central 一致性。
2. 在分配和解压前同时执行压缩大小、条目数、单条目、累计大小、压缩比预算。
3. 解压过程中继续按实际输出计数 fail closed，不能在另一套解析结果通过后无约束调用 `unzipSync()`。
4. 增加 local size understatement、data descriptor、隐藏 local entry、ZIP64 和实际输出超预算回归用例。

### F-R2-B02：契约合法的空 EvidenceRef 仍可写入事实草稿

`candidateAdoptability()` 只判断 `evidenceRefs.length > 0`。冻结 Schema 允许 `quote:null`、空 quote、`range:null` 和零长度 range；当前前端视图类型还丢失了 `range` 与 `itemId`。因此 E1/E2 候选只要带一个空壳引用就会出现“采用/编辑后采用”。

返修要求：保留完整生成类型，并至少验证一个引用能解析到本次 `factualContext`；quote 必须非空且逐字命中，或 code-point range 必须 `end > start`、不越界且切片非空。错误 entity/item/path、null/empty/zero range 均按无证据处理。不得修改冻结契约。

### F-R2-B03：并发选择备份可能审核 A、恢复 B

`BackupPanel.onFileChosen()` 没有 selection generation/token，输入在检查时仍可再次选择。若大文件 A 后完成、小文件 B 先完成，最终可能出现 `inspection=A`、`fileBytes/fileName=B`。替换模式下，用户依据 A 的报告确认，却实际重新检查并恢复 B，属于破坏性操作对象错配。

返修要求：把 `{selectionId,name,bytes,digest,inspection}` 作为不可拆分状态；只接纳当前 generation 的异步结果；确认前重新核对批准的 digest；补充 A 慢/B 快的组件测试和 replace 恢复断言。

### F-R2-B04：同一向导草稿跨标签页仍会静默覆盖

当前队列只串行化单个组件实例。`saveTaskState()` 仍是无 revision 的完整快照 `put`；两个标签页恢复同一个 taskId 后，后写入的旧快照会覆盖另一页的新字段，无冲突提示或保留副本。

返修要求：为 wizard task state 增加 revision/expectedUpdatedAt CAS，或使用每草稿独占锁并做 stale-snapshot 检查；冲突时不得静默覆盖，至少保留两个快照并要求用户选择。广播 revision，让其他标签页进入只读/重载状态。增加真实双页 Playwright 与 gateway CAS 测试。

## 4. 必须同时处理的质量项

- 在读取前用 `File.size` 拒绝超过压缩预算的输入；不要先把任意大文件整体读入主线程，再交给 Worker。
- Worker 业务校验失败不得回退到主线程重复解析；只有 Worker 创建/传输故障才允许能力降级。
- AI task 的 created/running/reviewable/commit 持久化失败必须落到稳定、可见的错误状态，不得出现未处理 Promise 或非法二次状态迁移。
- 补一条真正经过 `restoreBackupZip()` 公共包装层的回滚测试；Worker 心跳测试改用确定性语料。

## 5. 下一次交付门槛

Kimi 只能在原目录、原分支修复上述事项；不得修改 `packages/contracts/**`、`apps/api/**`，不得启动 Frontend M2、push 或合并。重新交付时须提供：

1. 新 HEAD 与原子提交列表；
2. F-R2-B01～B04 的先失败后通过证据；
3. ZIP 变异矩阵、空证据矩阵、并发选文件和真实双标签页测试；
4. contracts check、包级测试、Playwright、强制无缓存根门禁、`git diff --check`；
5. 禁止目录零改动和干净工作区证明。
